from __future__ import annotations

import json
import os
import tempfile
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from agents.personal_assessment_agent import (
    calibrate_difficulty,
    generate_personal_assessment,
)
from auth import get_current_user
from database import get_db, supabase as supabase_client
from models import User
from services.video_knowledge_agent import (
    AIProviderUnavailableError,
    extract_from_local_file,
    extract_from_video_url,
    is_youtube_url,
)

SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "learning-assets")

router = APIRouter(
    prefix="/api/video-ai",
    tags=["Video Knowledge & Personal Assessments"],
)

ADMIN_ROLES = {1, 2, 3, 6}  # Master Admin, Admin, Team Leader, Franchise Developer


# ============================================================================
# AUTH HELPER (get_current_user returns int user_id)
# ============================================================================
def _require_user(db: Session, current_user_id: int) -> User:
    user = db.query(User).filter(User.user_id == int(current_user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="Authenticated user not found.")
    return user


# ============================================================================
# REQUEST MODELS
# ============================================================================
class ExtractVideoRequest(BaseModel):
    video_id: int
    module_id: Optional[int] = None
    program_id: Optional[int] = None
    video_url: Optional[str] = None
    storage_path: Optional[str] = None
    lesson_title: Optional[str] = ""
    mime_type: str = "video/mp4"
    force_refresh: bool = False


class GenerateAssessmentRequest(BaseModel):
    video_id: int
    target_user_ids: List[int] = Field(min_length=1)
    difficulty: str = "auto"  # 'auto' | 'easy' | 'medium' | 'hard'
    num_questions: int = Field(default=10, ge=3, le=15)
    custom_focus: Optional[str] = None
    save_to_vault: bool = False  # False by default so Admin verifies & edits before assigning
    save_mode: Optional[str] = None  # 'draft' | 'assigned' | 'preview'


class UpdateVaultQuizPayload(BaseModel):
    title: Optional[str] = None
    difficulty: Optional[str] = None
    passing_score: Optional[int] = Field(default=None, ge=10, le=100)
    time_limit_mins: Optional[int] = Field(default=None, ge=2, le=120)
    questions: Optional[List[AssignVerifiedQuestion]] = None


class AssignVerifiedQuestion(BaseModel):
    id: Optional[str] = None
    question: str
    options: List[str] = Field(min_length=2)
    correctIndex: Optional[int] = None
    correct_index: Optional[int] = None
    explanation: Optional[str] = ""
    concept: Optional[str] = None
    concept_tested: Optional[str] = None
    timestamp_ref: Optional[str] = None


class AssignVerifiedAssessmentItem(BaseModel):
    user_id: int
    title: str
    topic: Optional[str] = None
    difficulty: str = "medium"
    passing_score: int = Field(default=70, ge=10, le=100)
    time_limit_mins: int = Field(default=15, ge=2, le=120)
    questions: List[AssignVerifiedQuestion] = Field(min_length=1)


class AssignPersonalTestRequest(BaseModel):
    video_id: Optional[int] = None
    knowledge_id: Optional[int] = None
    program_id: Optional[int] = None
    module_id: Optional[int] = None
    items: List[AssignVerifiedAssessmentItem] = Field(min_length=1)


# ============================================================================
# HELPERS
# ============================================================================
def _resolve_accessible_video_url(
    video_url: Optional[str], storage_path: Optional[str]
) -> str:
    if storage_path and supabase_client:
        try:
            signed = supabase_client.storage.from_(SUPABASE_BUCKET).create_signed_url(
                storage_path.lstrip("/"), 1200
            )
            signed_url = signed.get("signedURL") or signed.get("signedUrl")
            if signed_url:
                return signed_url
        except Exception:
            pass

    if video_url:
        if supabase_client and f"/object/public/{SUPABASE_BUCKET}/" in video_url:
            rel_path = (
                video_url.split(f"/object/public/{SUPABASE_BUCKET}/", 1)[1].split("?")[0]
            )
            try:
                signed = supabase_client.storage.from_(SUPABASE_BUCKET).create_signed_url(
                    rel_path, 1200
                )
                signed_url = signed.get("signedURL") or signed.get("signedUrl")
                if signed_url:
                    return signed_url
            except Exception:
                pass
        return video_url

    raise HTTPException(
        status_code=400, detail="Provide either video_url or storage_path."
    )


def _normalize_vault_questions_from_any(raw_questions: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    normalized: List[Dict[str, Any]] = []
    for idx, q in enumerate(raw_questions or []):
        opts = [
            o.get("text", "") if isinstance(o, dict) else str(o)
            for o in (q.get("options") or [])
        ]
        while len(opts) < 2:
            opts.append(f"Option {len(opts) + 1}")
        raw_c = q.get("correctIndex")
        if raw_c is None:
            raw_c = q.get("correct_index", 0)
        c_idx = int(raw_c or 0)
        if c_idx < 0 or c_idx >= len(opts):
            c_idx = 0
        ts = str(q.get("timestamp_ref") or "").strip()
        expl = str(q.get("explanation") or "").strip()
        if ts and f"[{ts}]" not in expl:
            expl = f"[{ts}] {expl}".strip()
        normalized.append(
            {
                "id": str(q.get("id") or f"pvq-{idx + 1}"),
                "question": str(q.get("question") or f"Question {idx + 1}").strip(),
                "options": opts,
                "correctIndex": c_idx,
                "explanation": expl,
                "concept": q.get("concept") or q.get("concept_tested") or "",
                "timestamp_ref": ts,
            }
        )
    return normalized


def _upsert_video_knowledge(
    db: Session,
    video_id: int,
    module_id: Optional[int],
    program_id: Optional[int],
    source_type: str,
    source_url: str,
    extracted_by: int,
    kit_dict: dict,
) -> int:
    sql = text("""
        INSERT INTO public.video_knowledge_base (
            video_id, module_id, program_id, source_type, source_url,
            source_engine, status, title, summary, teaching_style,
            transcript_timestamped, visual_slide_notes, concepts, chapters,
            common_misconceptions, assessment_seeds, raw_knowledge_json,
            extracted_by, error_message, updated_at
        )
        VALUES (
            :video_id, :module_id, :program_id, :source_type, :source_url,
            :source_engine, 'ready', :title, :summary, :teaching_style,
            :transcript_timestamped, CAST(:visual_slide_notes AS jsonb),
            CAST(:concepts AS jsonb), CAST(:chapters AS jsonb),
            CAST(:common_misconceptions AS jsonb), CAST(:assessment_seeds AS jsonb),
            CAST(:raw_knowledge_json AS jsonb), :extracted_by, NULL, NOW()
        )
        ON CONFLICT (video_id) DO UPDATE SET
            module_id = COALESCE(EXCLUDED.module_id, public.video_knowledge_base.module_id),
            program_id = COALESCE(EXCLUDED.program_id, public.video_knowledge_base.program_id),
            source_type = EXCLUDED.source_type,
            source_url = EXCLUDED.source_url,
            source_engine = EXCLUDED.source_engine,
            status = 'ready',
            title = EXCLUDED.title,
            summary = EXCLUDED.summary,
            teaching_style = EXCLUDED.teaching_style,
            transcript_timestamped = EXCLUDED.transcript_timestamped,
            visual_slide_notes = EXCLUDED.visual_slide_notes,
            concepts = EXCLUDED.concepts,
            chapters = EXCLUDED.chapters,
            common_misconceptions = EXCLUDED.common_misconceptions,
            assessment_seeds = EXCLUDED.assessment_seeds,
            raw_knowledge_json = EXCLUDED.raw_knowledge_json,
            extracted_by = EXCLUDED.extracted_by,
            error_message = NULL,
            updated_at = NOW()
        RETURNING id;
    """)
    row = db.execute(
        sql,
        {
            "video_id": video_id,
            "module_id": module_id,
            "program_id": program_id,
            "source_type": source_type,
            "source_url": source_url,
            "source_engine": kit_dict.get("source_engine", "gemini_video"),
            "title": kit_dict.get("title", ""),
            "summary": kit_dict.get("summary", ""),
            "teaching_style": kit_dict.get("teaching_style", ""),
            "transcript_timestamped": kit_dict.get("transcript_timestamped", ""),
            "visual_slide_notes": json.dumps(kit_dict.get("visual_slide_notes", [])),
            "concepts": json.dumps(kit_dict.get("concepts", [])),
            "chapters": json.dumps(kit_dict.get("chapters", [])),
            "common_misconceptions": json.dumps(kit_dict.get("common_misconceptions", [])),
            "assessment_seeds": json.dumps(kit_dict.get("assessment_seeds", [])),
            "raw_knowledge_json": json.dumps(kit_dict),
            "extracted_by": extracted_by,
        },
    ).fetchone()
    db.commit()
    return int(row[0])


def _insert_vault_quiz(
    db: Session,
    *,
    target_user_id: int,
    created_by: int,
    program_id: Optional[int],
    module_id: Optional[int],
    batch_key: str,
    title: str,
    topic: str,
    difficulty: str,
    questions: List[Dict[str, Any]],
    passing_score: int,
    time_limit_mins: int,
    source_video_id: Optional[int],
    knowledge_id: Optional[int],
    status: str = "assigned",
) -> str:
    qid = str(uuid.uuid4())
    clean_status = status if status in ("draft", "assigned") else "assigned"
    db.execute(
        text("""
            INSERT INTO public.personal_vault_quizzes (
                id, target_user_id, created_by, program_id, module_id, batch_key,
                title, topic, difficulty, questions, passing_score, time_limit_mins,
                status, source_video_id, knowledge_id, created_at
            )
            VALUES (
                CAST(:id AS uuid), :target_user_id, :created_by, :program_id, :module_id, :batch_key,
                :title, :topic, :difficulty, CAST(:questions AS jsonb), :passing_score, :time_limit_mins,
                :status, :source_video_id, :knowledge_id, NOW()
            )
        """),
        {
            "id": qid,
            "target_user_id": int(target_user_id),
            "created_by": int(created_by),
            "program_id": program_id,
            "module_id": module_id,
            "batch_key": batch_key,
            "title": title,
            "topic": topic or title,
            "difficulty": difficulty if difficulty in ("easy", "medium", "hard") else "medium",
            "questions": json.dumps(questions),
            "passing_score": int(passing_score),
            "time_limit_mins": int(time_limit_mins),
            "status": clean_status,
            "source_video_id": source_video_id,
            "knowledge_id": knowledge_id,
        },
    )
    return qid


def _load_module_reference_quiz(
    db: Session, module_id: Optional[int]
) -> List[Dict[str, Any]]:
    """Fetch existing module quiz questions (e.g., M1- Quiz) as style/tone examples for Agent 2."""
    if not module_id:
        return []
    try:
        rows = db.execute(
            text("""
                SELECT q.title AS quiz_title, qq.question, qq.options, qq.explanation
                FROM public.quizzes q
                JOIN public.quiz_questions qq ON qq.quiz_id = q.id
                WHERE q.module_id = :mid
                ORDER BY q.id ASC, qq.question_order ASC, qq.id ASC
                LIMIT 8
            """),
            {"mid": int(module_id)},
        ).mappings().all()
        refs: List[Dict[str, Any]] = []
        for r in rows:
            raw_opts = r.get("options") or []
            if isinstance(raw_opts, str):
                raw_opts = json.loads(raw_opts)
            refs.append(
                {
                    "quiz_title": r.get("quiz_title") or "",
                    "question": r.get("question") or "",
                    "options": raw_opts,
                    "explanation": r.get("explanation") or "",
                }
            )
        return refs
    except Exception:
        return []


def _load_learner_profile(
    db: Session,
    uid: int,
    program_id: Optional[int] = None,
    module_id: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    row = db.execute(
        text("""
            SELECT u.user_id, u.full_name, u.email, u.role_id,
                   (SELECT ROUND(AVG(COALESCE(qa.percentage, CASE WHEN qa.total_questions > 0 THEN (qa.score::numeric * 100.0 / qa.total_questions) ELSE NULL END))::numeric, 1)
                      FROM public.quiz_attempts qa
                     WHERE qa.user_id = u.user_id) AS avg_quiz_score,
                   (SELECT COUNT(*)
                      FROM public.module_completions mc
                     WHERE mc.user_id = u.user_id AND mc.is_completed = TRUE
                       AND (:pid IS NULL OR mc.program_id = :pid)) AS completed_modules,
                   (SELECT COUNT(*)
                      FROM public.modules m
                     WHERE (:pid IS NULL OR m.program_id = :pid)) AS total_modules,
                   (CASE WHEN :pid IS NOT NULL THEN EXISTS (
                       SELECT 1 FROM public.user_program_progress upp
                        WHERE upp.user_id = u.user_id AND upp.program_id = :pid
                          AND (upp.completed = TRUE OR upp.completed_percentage >= 100)
                   ) ELSE FALSE END) AS completed_program,
                   (CASE WHEN :mid IS NOT NULL THEN EXISTS (
                       SELECT 1 FROM public.module_completions mc2
                        WHERE mc2.user_id = u.user_id AND mc2.module_id = :mid
                          AND mc2.is_completed = TRUE
                   ) ELSE FALSE END) AS completed_module
            FROM public.users u
            WHERE u.user_id = :uid
        """),
        {"uid": uid, "pid": program_id, "mid": module_id},
    ).mappings().first()

    if not row:
        return None

    avg_score = float(row["avg_quiz_score"]) if row["avg_quiz_score"] is not None else None
    comp_mods = int(row["completed_modules"] or 0)
    tot_mods = int(row["total_modules"] or 0)
    comp_prog = bool(row["completed_program"])
    comp_mod = bool(row["completed_module"])

    return {
        "user_id": int(row["user_id"]),
        "name": row["full_name"] or f"Learner #{uid}",
        "email": row["email"],
        "role_id": row["role_id"],
        "avg_quiz_score": avg_score,
        "completed_modules": comp_mods,
        "total_modules": tot_mods,
        "completed_program": comp_prog,
        "completed_module": comp_mod,
        "recommended_difficulty": calibrate_difficulty(
            avg_quiz_score=avg_score,
            completed_modules=comp_mods,
            total_modules=tot_mods,
            completed_program=comp_prog,
            requested_difficulty="auto",
        ),
    }


# ============================================================================
# ENDPOINT 0: LIST LEARNERS FILTERED BY COMPLETION STATUS
# ============================================================================
@router.get("/candidates")
def list_video_assessment_candidates(
    program_id: Optional[int] = Query(None),
    module_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only Admins/Trainers can view candidate targeting lists.",
        )

    rows = db.execute(
        text("""
            SELECT u.user_id, u.full_name, u.email, u.role_id,
                   (SELECT ROUND(AVG(COALESCE(qa.percentage, CASE WHEN qa.total_questions > 0 THEN (qa.score::numeric * 100.0 / qa.total_questions) ELSE NULL END))::numeric, 1)
                      FROM public.quiz_attempts qa
                     WHERE qa.user_id = u.user_id) AS avg_quiz_score,
                   (SELECT COUNT(*)
                      FROM public.module_completions mc
                     WHERE mc.user_id = u.user_id AND mc.is_completed = TRUE
                       AND (:pid IS NULL OR mc.program_id = :pid)) AS completed_modules,
                   (SELECT COUNT(*)
                      FROM public.modules m
                     WHERE (:pid IS NULL OR m.program_id = :pid)) AS total_modules,
                   (CASE WHEN :pid IS NOT NULL THEN EXISTS (
                       SELECT 1 FROM public.user_program_progress upp
                        WHERE upp.user_id = u.user_id AND upp.program_id = :pid
                          AND (upp.completed = TRUE OR upp.completed_percentage >= 100)
                   ) ELSE FALSE END) AS completed_program,
                   (CASE WHEN :mid IS NOT NULL THEN EXISTS (
                       SELECT 1 FROM public.module_completions mc2
                        WHERE mc2.user_id = u.user_id AND mc2.module_id = :mid
                          AND mc2.is_completed = TRUE
                   ) ELSE FALSE END) AS completed_module
            FROM public.users u
            WHERE u.is_active = TRUE
              AND u.role_id IN (3, 4, 5, 6, 7)
            ORDER BY u.full_name ASC, u.user_id ASC
        """),
        {"pid": program_id, "mid": module_id},
    ).mappings().all()

    candidates = []
    for r in rows:
        avg_score = float(r["avg_quiz_score"]) if r["avg_quiz_score"] is not None else None
        comp_mods = int(r["completed_modules"] or 0)
        tot_mods = int(r["total_modules"] or 0)
        comp_prog = bool(r["completed_program"])
        comp_mod = bool(r["completed_module"])
        rec_diff = calibrate_difficulty(
            avg_quiz_score=avg_score,
            completed_modules=comp_mods,
            total_modules=tot_mods,
            completed_program=comp_prog,
            requested_difficulty="auto",
        )
        candidates.append(
            {
                "user_id": int(r["user_id"]),
                "full_name": r["full_name"] or f"User {r['user_id']}",
                "email": r["email"],
                "role_id": r["role_id"],
                "avg_quiz_score": avg_score,
                "completed_modules": comp_mods,
                "total_modules": tot_mods,
                "completed_program": comp_prog,
                "completed_module": comp_mod,
                "recommended_difficulty": rec_diff,
            }
        )

    return {
        "candidates": candidates,
        "counts": {
            "all": len(candidates),
            "completed_program": sum(1 for c in candidates if c["completed_program"]),
            "completed_module": sum(1 for c in candidates if c["completed_module"]),
        },
    }


# ============================================================================
# ENDPOINT 1 (AGENT 1): EXTRACT & STORE KNOWLEDGE FROM MODULE VIDEO URL
# ============================================================================
@router.post("/extract")
def extract_video_knowledge(
    req: ExtractVideoRequest,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403, detail="Only Admins/Trainers can index module videos."
        )

    if not req.force_refresh:
        existing = db.execute(
            text(
                "SELECT * FROM public.video_knowledge_base "
                "WHERE video_id = :vid AND status = 'ready' "
                "  AND source_engine NOT LIKE 'deterministic%'"
            ),
            {"vid": req.video_id},
        ).mappings().first()
        if existing:
            return {"cached": True, "knowledge": dict(existing)}

    video_url = req.video_url
    module_id = req.module_id
    program_id = req.program_id
    lesson_title = req.lesson_title or ""
    video_context_parts: List[str] = []

    vrow = db.execute(
        text("""
            SELECT v.id, v.youtube_url, v.title, v.module_id,
                   v.description, v.explanation_text, m.program_id
            FROM public.videos v
            LEFT JOIN public.modules m ON m.id = v.module_id
            WHERE v.id = :vid
        """),
        {"vid": req.video_id},
    ).mappings().first()

    if vrow:
        video_url = video_url or vrow.get("youtube_url")
        lesson_title = lesson_title or vrow.get("title") or ""
        module_id = module_id or vrow.get("module_id")
        program_id = program_id or vrow.get("program_id")
        if vrow.get("explanation_text"):
            video_context_parts.append(str(vrow["explanation_text"]))
        if vrow.get("description"):
            video_context_parts.append(str(vrow["description"]))
    elif not video_url and not req.storage_path:
        raise HTTPException(status_code=404, detail=f"Video {req.video_id} not found.")

    accessible_url = _resolve_accessible_video_url(video_url, req.storage_path)
    source_type = "youtube" if is_youtube_url(accessible_url) else "storage_mp4"

    try:
        kit = extract_from_video_url(
            video_url=accessible_url,
            mime_type=req.mime_type,
            lesson_title=lesson_title,
            video_context_text="\n\n".join(video_context_parts),
        )
        kit_dict = kit.model_dump()
        kb_id = _upsert_video_knowledge(
            db=db,
            video_id=req.video_id,
            module_id=module_id,
            program_id=program_id,
            source_type=source_type,
            source_url=video_url or req.storage_path or "",
            extracted_by=current_user.user_id,
            kit_dict=kit_dict,
        )
        saved = db.execute(
            text("SELECT * FROM public.video_knowledge_base WHERE id = :id"),
            {"id": kb_id},
        ).mappings().first()
        return {"cached": False, "knowledge": dict(saved)}
    except AIProviderUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=502, detail=f"Video knowledge extraction failed: {exc}"
        )


# ============================================================================
# ENDPOINT 1B (AGENT 1): DIRECT FILE UPLOAD EXTRACTION
# ============================================================================
@router.post("/extract-upload")
async def extract_uploaded_video_knowledge(
    video_id: int = Form(...),
    module_id: Optional[int] = Form(None),
    program_id: Optional[int] = Form(None),
    lesson_title: str = Form(""),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403, detail="Only Admins/Trainers can upload & index videos."
        )

    suffix = os.path.splitext(file.filename or "lesson.mp4")[1] or ".mp4"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            while chunk := await file.read(1024 * 1024):
                tmp.write(chunk)

        kit = extract_from_local_file(file_path=tmp_path, lesson_title=lesson_title)
        kit_dict = kit.model_dump()
        kb_id = _upsert_video_knowledge(
            db=db,
            video_id=video_id,
            module_id=module_id,
            program_id=program_id,
            source_type="direct_upload",
            source_url=file.filename or "uploaded_video",
            extracted_by=current_user.user_id,
            kit_dict=kit_dict,
        )
        saved = db.execute(
            text("SELECT * FROM public.video_knowledge_base WHERE id = :id"),
            {"id": kb_id},
        ).mappings().first()
        return {"cached": False, "knowledge": dict(saved)}
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass


# ============================================================================
# ENDPOINT 2: FETCH STORED KNOWLEDGE FOR A VIDEO
# ============================================================================
@router.get("/knowledge/{video_id}")
def get_video_knowledge(
    video_id: int,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    _require_user(db, current_user_id)
    row = db.execute(
        text(
            "SELECT * FROM public.video_knowledge_base "
            "WHERE video_id = :vid AND source_engine NOT LIKE 'deterministic%'"
        ),
        {"vid": video_id},
    ).mappings().first()
    if not row:
        return {"indexed": False, "knowledge": None}
    return {"indexed": True, "knowledge": dict(row)}


# ============================================================================
# ENDPOINT 3 (AGENT 2): GENERATE PERSONALIZED 10-QUESTION ASSESSMENT DRAFTS
# ============================================================================
@router.post("/generate-personal-test")
def generate_personal_assessment_from_video(
    req: GenerateAssessmentRequest,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    caller_role = current_user.role_id
    caller_id = current_user.user_id

    if caller_role not in ADMIN_ROLES:
        if len(req.target_user_ids) != 1 or req.target_user_ids[0] != caller_id:
            raise HTTPException(
                status_code=403,
                detail="Learners can only generate a personal assessment for their own account.",
            )

    kb_row = db.execute(
        text(
            "SELECT * FROM public.video_knowledge_base "
            "WHERE video_id = :vid AND status = 'ready' "
            "  AND source_engine NOT LIKE 'deterministic%'"
        ),
        {"vid": req.video_id},
    ).mappings().first()
    if not kb_row:
        raise HTTPException(
            status_code=404,
            detail="Video knowledge has not been extracted yet by a real AI model. Configure GEMINI_API_KEY or a valid GROQ_API_KEY and extract first.",
        )

    kb_dict = dict(kb_row)
    pid = kb_dict.get("program_id")
    mid = kb_dict.get("module_id")
    reference_quiz_qs = _load_module_reference_quiz(db, mid)
    batch_key = str(uuid.uuid4())
    generated_results = []
    avoid_questions: List[str] = []

    for uid in dict.fromkeys(req.target_user_ids):
        profile = _load_learner_profile(db, int(uid), program_id=pid, module_id=mid)
        if not profile:
            continue

        try:
            assessment = generate_personal_assessment(
                video_knowledge=kb_dict,
                learner_profile=profile,
                num_questions=req.num_questions,
                requested_difficulty=req.difficulty,
                custom_focus=req.custom_focus,
                reference_quiz_questions=reference_quiz_qs,
                avoid_questions=avoid_questions,
            )
        except AIProviderUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc))

        assessment_dict = assessment.model_dump()
        normalized_qs = _normalize_vault_questions_from_any(assessment_dict["questions"])
        avoid_questions.extend(q["question"] for q in normalized_qs if q.get("question"))

        effective_mode = (
            req.save_mode
            if req.save_mode in ("draft", "assigned", "preview")
            else ("assigned" if req.save_to_vault else "preview")
        )
        saved_quiz_id = None
        if effective_mode in ("draft", "assigned"):
            try:
                saved_quiz_id = _insert_vault_quiz(
                    db,
                    target_user_id=int(uid),
                    created_by=caller_id,
                    program_id=pid,
                    module_id=mid,
                    batch_key=batch_key,
                    title=assessment_dict["title"],
                    topic=kb_dict.get("title") or assessment_dict["title"],
                    difficulty=assessment_dict["difficulty"],
                    questions=normalized_qs,
                    passing_score=assessment_dict["passing_score_pct"],
                    time_limit_mins=15 if assessment_dict["difficulty"] == "hard" else 10,
                    source_video_id=req.video_id,
                    knowledge_id=kb_dict["id"],
                    status=effective_mode,
                )
                db.commit()
            except Exception:
                db.rollback()

        generated_results.append(
            {
                "user_id": int(uid),
                "learner_name": profile["name"],
                "learner_email": profile["email"],
                "completed_program": profile["completed_program"],
                "completed_module": profile["completed_module"],
                "avg_quiz_score": profile["avg_quiz_score"],
                "completed_modules": profile["completed_modules"],
                "total_modules": profile["total_modules"],
                "saved_vault_quiz_id": saved_quiz_id,
                "status": effective_mode,
                "assessment": {
                    **assessment_dict,
                    "questions": normalized_qs,
                },
            }
        )

    return {
        "video_id": req.video_id,
        "knowledge_id": kb_dict["id"],
        "program_id": pid,
        "module_id": mid,
        "saved_to_vault": req.save_to_vault,
        "generated_count": len(generated_results),
        "results": generated_results,
    }


# ============================================================================
# ENDPOINT 3B: SMART FALLBACK QUIZ GENERATOR (EASY / MEDIUM / HARD)
# ============================================================================
class GenerateFallbackRequest(BaseModel):
    video_id: int
    target_user_ids: List[int] = Field(min_length=1)
    difficulty: str = "auto"  # 'auto' | 'easy' | 'medium' | 'hard'
    num_questions: int = Field(default=10, ge=3, le=15)
    save_mode: str = "preview"  # 'draft' | 'assigned' | 'preview'


@router.post("/generate-fallback-test")
def generate_fallback_assessment_from_video(
    req: GenerateFallbackRequest,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    from agents.fallback_quiz_generator import generate_fallback_quiz

    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only Admins/Trainers can trigger fallback quiz generation.",
        )

    kb_row = db.execute(
        text("SELECT * FROM public.video_knowledge_base WHERE video_id = :vid"),
        {"vid": req.video_id},
    ).mappings().first()
    if not kb_row:
        raise HTTPException(
            status_code=404,
            detail=f"No stored video knowledge found for video #{req.video_id}.",
        )

    kb_dict = dict(kb_row)
    pid = kb_dict.get("program_id")
    mid = kb_dict.get("module_id")
    batch_key = str(uuid.uuid4())
    effective_mode = req.save_mode if req.save_mode in ("draft", "assigned", "preview") else "preview"
    avoid_questions: List[str] = []
    results = []

    for uid in dict.fromkeys(req.target_user_ids):
        profile = _load_learner_profile(db, int(uid), program_id=pid, module_id=mid)
        if not profile:
            continue

        resolved_diff = calibrate_difficulty(
            avg_quiz_score=profile["avg_quiz_score"],
            completed_modules=profile["completed_modules"],
            total_modules=profile["total_modules"],
            completed_program=profile["completed_program"],
            requested_difficulty=req.difficulty,
        )
        fb = generate_fallback_quiz(
            video_knowledge=kb_dict,
            learner_profile=profile,
            difficulty=resolved_diff,
            num_questions=req.num_questions,
            avoid_questions=avoid_questions,
        )
        fb_dict = fb.model_dump()
        clean_qs = _normalize_vault_questions_from_any(fb_dict["questions"])
        avoid_questions.extend(q["question"] for q in clean_qs if q.get("question"))

        saved_quiz_id = None
        if effective_mode in ("draft", "assigned"):
            saved_quiz_id = _insert_vault_quiz(
                db,
                target_user_id=int(uid),
                created_by=current_user.user_id,
                program_id=pid,
                module_id=mid,
                batch_key=batch_key,
                title=fb_dict["title"],
                topic=kb_dict.get("title") or fb_dict["title"],
                difficulty=fb_dict["difficulty"],
                questions=clean_qs,
                passing_score=fb_dict["passing_score_pct"],
                time_limit_mins=fb_dict["time_limit_mins"],
                source_video_id=req.video_id,
                knowledge_id=kb_dict["id"],
                status=effective_mode,
            )
            db.commit()

        results.append(
            {
                "user_id": int(uid),
                "learner_name": profile["name"],
                "saved_vault_quiz_id": saved_quiz_id,
                "status": effective_mode,
                "assessment": {
                    **fb_dict,
                    "questions": clean_qs,
                },
            }
        )

    return {
        "video_id": req.video_id,
        "knowledge_id": kb_dict["id"],
        "save_mode": effective_mode,
        "generated_count": len(results),
        "results": results,
    }


# ============================================================================
# ENDPOINT 4: ADMIN VERIFY, EDIT & ASSIGN TO LEARNERS
# ============================================================================
@router.post("/assign-personal-test")
def assign_verified_personal_tests(
    req: AssignPersonalTestRequest,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only Master Admin / Admin / Trainers can assign verified assessments.",
        )

    batch_key = str(uuid.uuid4())
    assigned = []

    try:
        for item in req.items:
            raw_qs = [q.model_dump() for q in item.questions]
            clean_qs = _normalize_vault_questions_from_any(raw_qs)
            qid = _insert_vault_quiz(
                db,
                target_user_id=item.user_id,
                created_by=current_user.user_id,
                program_id=req.program_id,
                module_id=req.module_id,
                batch_key=batch_key,
                title=item.title.strip() or "Personal Assessment",
                topic=(item.topic or item.title).strip(),
                difficulty=str(item.difficulty or "medium").lower().strip(),
                questions=clean_qs,
                passing_score=item.passing_score,
                time_limit_mins=item.time_limit_mins,
                source_video_id=req.video_id,
                knowledge_id=req.knowledge_id,
            )
            assigned.append(
                {
                    "user_id": item.user_id,
                    "quiz_id": qid,
                    "title": item.title,
                    "difficulty": item.difficulty,
                    "question_count": len(clean_qs),
                }
            )
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500, detail=f"Failed to assign verified assessments: {exc}"
        )

    return {
        "status": "assigned",
        "batch_key": batch_key,
        "assigned_count": len(assigned),
        "assigned": assigned,
    }


# ============================================================================
# ENDPOINT 5: PERSONAL ASSESSMENT VAULT (PROGRAM OVERVIEW - DRAFTS & ASSIGNED)
# ============================================================================
@router.get("/vault")
def list_program_personal_vault(
    program_id: Optional[int] = Query(None),
    module_id: Optional[int] = Query(None),
    unscoped_only: bool = Query(False),
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only Admins/Trainers can access the program assessment vault.",
        )

    rows = db.execute(
        text("""
            SELECT pv.id, pv.target_user_id, pv.program_id, pv.module_id,
                   pv.source_video_id, pv.knowledge_id, pv.title, pv.topic,
                   pv.difficulty, pv.questions, pv.passing_score, pv.time_limit_mins,
                   pv.status, pv.best_score, pv.created_at, pv.completed_at,
                   u.full_name AS learner_name, u.email AS learner_email,
                   m.title AS module_title
            FROM public.personal_vault_quizzes pv
            LEFT JOIN public.users u ON u.user_id = pv.target_user_id
            LEFT JOIN public.modules m ON m.id = pv.module_id
            WHERE (:pid IS NULL OR pv.program_id = :pid)
              AND (
                (:unscoped_only = TRUE AND pv.module_id IS NULL)
                OR (:unscoped_only = FALSE AND (:mid IS NULL OR pv.module_id = :mid))
              )
            ORDER BY
                CASE WHEN pv.status = 'draft' THEN 0 ELSE 1 END,
                pv.created_at DESC
        """),
        {"pid": program_id, "mid": module_id, "unscoped_only": unscoped_only},
    ).mappings().all()

    items = []
    for r in rows:
        raw_qs = r["questions"] or []
        if isinstance(raw_qs, str):
            raw_qs = json.loads(raw_qs)
        items.append(
            {
                "id": str(r["id"]),
                "user_id": r["target_user_id"],
                "learner_name": r["learner_name"] or f"User {r['target_user_id']}",
                "learner_email": r["learner_email"] or "",
                "program_id": r["program_id"],
                "module_id": r["module_id"],
                "module_title": r["module_title"] or "",
                "source_video_id": r["source_video_id"],
                "knowledge_id": r["knowledge_id"],
                "title": r["title"],
                "topic": r["topic"],
                "difficulty": r["difficulty"] or "medium",
                "passing_score": r["passing_score"] or 70,
                "time_limit_mins": r["time_limit_mins"] or 15,
                "status": r["status"] or "assigned",
                "best_score": r["best_score"],
                "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                "completed_at": r["completed_at"].isoformat() if r["completed_at"] else None,
                "questions": raw_qs,
                "question_count": len(raw_qs),
            }
        )

    return {
        "items": items,
        "counts": {
            "total": len(items),
            "draft": sum(1 for i in items if i["status"] == "draft"),
            "assigned": sum(1 for i in items if i["status"] == "assigned"),
            "completed": sum(1 for i in items if i["status"] == "completed"),
        },
    }


@router.put("/vault/{quiz_id}")
def update_vault_draft_or_quiz(
    quiz_id: str,
    req: UpdateVaultQuizPayload,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(status_code=403, detail="Admin privileges required.")

    existing = db.execute(
        text("SELECT * FROM public.personal_vault_quizzes WHERE id = CAST(:qid AS uuid)"),
        {"qid": quiz_id},
    ).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Vault assessment not found.")

    clean_title = (req.title or existing["title"]).strip()
    clean_diff = (req.difficulty or existing["difficulty"] or "medium").lower().strip()
    if clean_diff not in ("easy", "medium", "hard"):
        clean_diff = "medium"
    clean_pass = int(req.passing_score if req.passing_score is not None else (existing["passing_score"] or 70))
    clean_time = int(req.time_limit_mins if req.time_limit_mins is not None else (existing["time_limit_mins"] or 15))
    if req.questions is not None:
        clean_qs = _normalize_vault_questions_from_any([q.model_dump() for q in req.questions])
    else:
        raw_qs = existing["questions"] or []
        clean_qs = json.loads(raw_qs) if isinstance(raw_qs, str) else raw_qs

    db.execute(
        text("""
            UPDATE public.personal_vault_quizzes
            SET title = :title,
                difficulty = :diff,
                passing_score = :passing,
                time_limit_mins = :tmins,
                questions = CAST(:qs AS jsonb)
            WHERE id = CAST(:qid AS uuid)
        """),
        {
            "qid": quiz_id,
            "title": clean_title,
            "diff": clean_diff,
            "passing": clean_pass,
            "tmins": clean_time,
            "qs": json.dumps(clean_qs),
        },
    )
    db.commit()
    return {
        "status": "updated",
        "id": quiz_id,
        "title": clean_title,
        "difficulty": clean_diff,
        "question_count": len(clean_qs),
    }


@router.post("/vault/{quiz_id}/assign")
def assign_single_vault_draft(
    quiz_id: str,
    req: Optional[UpdateVaultQuizPayload] = None,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(status_code=403, detail="Admin privileges required.")

    existing = db.execute(
        text("SELECT * FROM public.personal_vault_quizzes WHERE id = CAST(:qid AS uuid)"),
        {"qid": quiz_id},
    ).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Vault assessment not found.")

    clean_title = ((req.title if req else None) or existing["title"]).strip()
    clean_diff = ((req.difficulty if req else None) or existing["difficulty"] or "medium").lower().strip()
    if clean_diff not in ("easy", "medium", "hard"):
        clean_diff = "medium"
    clean_pass = int((req.passing_score if req and req.passing_score is not None else None) or existing["passing_score"] or 70)
    clean_time = int((req.time_limit_mins if req and req.time_limit_mins is not None else None) or existing["time_limit_mins"] or 15)
    if req and req.questions is not None:
        clean_qs = _normalize_vault_questions_from_any([q.model_dump() for q in req.questions])
    else:
        raw_qs = existing["questions"] or []
        clean_qs = json.loads(raw_qs) if isinstance(raw_qs, str) else raw_qs

    db.execute(
        text("""
            UPDATE public.personal_vault_quizzes
            SET title = :title,
                difficulty = :diff,
                passing_score = :passing,
                time_limit_mins = :tmins,
                questions = CAST(:qs AS jsonb),
                status = 'assigned'
            WHERE id = CAST(:qid AS uuid)
        """),
        {
            "qid": quiz_id,
            "title": clean_title,
            "diff": clean_diff,
            "passing": clean_pass,
            "tmins": clean_time,
            "qs": json.dumps(clean_qs),
        },
    )
    db.commit()
    return {"status": "assigned", "id": quiz_id, "title": clean_title}


@router.delete("/vault/{quiz_id}")
def delete_vault_quiz(
    quiz_id: str,
    db: Session = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    current_user = _require_user(db, current_user_id)
    if current_user.role_id not in ADMIN_ROLES:
        raise HTTPException(status_code=403, detail="Admin privileges required.")

    deleted = db.execute(
        text("DELETE FROM public.personal_vault_quizzes WHERE id = CAST(:qid AS uuid)"),
        {"qid": quiz_id},
    ).rowcount
    db.commit()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Vault assessment not found.")
    return {"status": "deleted", "id": quiz_id}

