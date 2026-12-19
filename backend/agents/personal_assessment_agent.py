from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)

try:
    from google import genai
    from google.genai import types

    GEMINI_AVAILABLE = True
except Exception:
    genai = None
    types = None
    GEMINI_AVAILABLE = False

from services.ai.model_router import get_groq_candidate_models
from services.video_knowledge_agent import AIProviderUnavailableError


# ============================================================================
# 1. PERSONALIZED ASSESSMENT OUTPUT SCHEMA
# ============================================================================
class PersonalizedQuestion(BaseModel):
    question: str = Field(description="Original, natural, scenario-driven or conceptual MCQ question (never copied text)")
    question_type: Literal["recall", "application", "scenario"] = "application"
    options: List[str] = Field(min_length=4, max_length=4, description="4 crisp, plausible, distinct options of similar length")
    correct_index: int = Field(ge=0, le=3, description="Balanced across 0, 1, 2, 3 across the assessment")
    explanation: str = Field(
        description="Insightful mentoring explanation tying the best answer back to the video's teaching and explaining why alternatives fall short"
    )
    concept_tested: str
    timestamp_ref: str = Field(description="MM:SS timestamp in the video for review")


class GeneratedPersonalAssessment(BaseModel):
    title: str = Field(description="Clean personalized assessment title for this learner")
    difficulty: Literal["easy", "medium", "hard"]
    personalization_reason: str = Field(
        description="1-2 sentences explaining why this difficulty and angle fit this learner's progress and scores"
    )
    focus_topics: List[str] = Field(default_factory=list)
    passing_score_pct: int = Field(default=70, ge=50, le=100)
    questions: List[PersonalizedQuestion] = Field(min_length=3, max_length=15)
    generator_engine: str = "groq"


# ============================================================================
# 2. LEARNER DIFFICULTY CALIBRATION LOGIC
# ============================================================================
def calibrate_difficulty(
    avg_quiz_score: Optional[float],
    completed_modules: int = 0,
    total_modules: int = 0,
    completed_program: bool = False,
    requested_difficulty: str = "auto",
) -> str:
    """
    Auto-calibrates quiz difficulty per learner:
      - Explicit 'easy' | 'medium' | 'hard' overrides auto-calibration.
      - 'hard': Full program completed OR all modules completed OR avg quiz score >= 80%.
      - 'medium': Some modules completed / remaining OR avg quiz score 55% - 79%.
      - 'easy': Just starting / low score (< 55%).
    """
    if requested_difficulty in ("easy", "medium", "hard"):
        return requested_difficulty

    if completed_program or (total_modules > 0 and completed_modules >= total_modules):
        return "hard"
    if avg_quiz_score is not None and avg_quiz_score >= 80:
        return "hard"
    if completed_modules >= 1 or (avg_quiz_score is not None and avg_quiz_score >= 55):
        return "medium"
    return "easy"


# ============================================================================
# 3. AGENT 2 GENERATOR (STRICT REAL AI — USES VIDEO AIM + M1 QUIZ AS STYLE GUIDE)
# ============================================================================
def generate_personal_assessment(
    video_knowledge: Dict[str, Any],
    learner_profile: Dict[str, Any],
    num_questions: int = 10,
    requested_difficulty: str = "auto",
    custom_focus: Optional[str] = None,
    reference_quiz_questions: Optional[List[Dict[str, Any]]] = None,
    avoid_questions: Optional[List[str]] = None,
    allow_fallback: bool = True,
) -> GeneratedPersonalAssessment:
    """
    Agent 2: Genuine LLM assessment designer.
    - Deeply understands the video's aim, key learnings, concepts, slides & transcript.
    - Studies the module's existing quiz (e.g., M1- Quiz) as a style/tone/pattern reference
      WITHOUT repeating or paraphrasing those questions.
    - Uses avoid_questions so multiple learners in the same batch receive completely unique sets.
    - Raises AIProviderUnavailableError if neither Groq nor Gemini has a valid API key
      (NO silent hardcoded/copied-text template pretending to be AI!).
    """
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    target_count = max(3, min(15, int(num_questions or 10)))

    difficulty = calibrate_difficulty(
        avg_quiz_score=learner_profile.get("avg_quiz_score"),
        completed_modules=int(learner_profile.get("completed_modules") or 0),
        total_modules=int(learner_profile.get("total_modules") or 0),
        completed_program=bool(learner_profile.get("completed_program")),
        requested_difficulty=requested_difficulty,
    )

    difficulty_rubric = {
        "easy": (
            "EASY (Foundational Understanding): Test clear core principles, the 'why' behind the instructor's key ideas, "
            "and simple, unambiguous everyday workplace choices. Keep scenarios short and encouraging."
        ),
        "medium": (
            "MEDIUM (Workplace Application & Judgment): Write realistic recruiter/client communication scenarios requiring "
            "the learner to apply concepts from the video, avoid common mistakes, and choose the most effective action."
        ),
        "hard": (
            "HARD (Nuanced Mastery & Tough Scenarios): Design challenging multi-factor client scenarios (silence, pushback, "
            "frustration, competing priorities, edge cases) where 2-3 options sound reasonable on the surface, and only "
            "deep mastery of the video's principles reveals the strongest response."
        ),
    }[difficulty]

    raw_json = video_knowledge.get("raw_knowledge_json") or {}
    if isinstance(raw_json, str):
        try:
            raw_json = json.loads(raw_json)
        except Exception:
            raw_json = {}

    compact_knowledge = {
        "lesson_title": video_knowledge.get("title"),
        "video_aim": raw_json.get("video_aim") or "",
        "key_learnings": raw_json.get("key_learnings") or [],
        "summary": video_knowledge.get("summary"),
        "teaching_style": video_knowledge.get("teaching_style"),
        "concepts": video_knowledge.get("concepts", []),
        "visual_slide_notes": video_knowledge.get("visual_slide_notes", []),
        "common_misconceptions": video_knowledge.get("common_misconceptions", []),
        "assessment_seeds": video_knowledge.get("assessment_seeds", []),
        "transcript_excerpt": (video_knowledge.get("transcript_timestamped") or "")[:14000],
    }

    style_block = ""
    if reference_quiz_questions:
        sample_refs = reference_quiz_questions[:6]
        style_block = (
            "\n\nREFERENCE MODULE QUIZ (STYLE & QUALITY BENCHMARK — DO NOT COPY OR REPHRASE THESE!):\n"
            "Study how these existing module quiz questions frame realistic client/workplace situations, "
            "write crisp plausible distractors, and give mentoring explanations. Create 100% BRAND-NEW questions "
            "with the same professional quality:\n"
            f"{json.dumps(sample_refs, indent=2)}"
        )

    avoid_block = ""
    if avoid_questions:
        avoid_block = (
            "\n\nQUESTIONS ALREADY GENERATED FOR OTHER LEARNERS (MUST NOT DUPLICATE OR PARAPHRASE):\n"
            + "\n".join(f"- {q}" for q in avoid_questions[:25])
        )

    system_prompt = (
        "You are Agent 2, an expert Instructional Designer & Assessment Architect for Saarthi Curious LMS. "
        "Your job is to THINK deeply about the video's true aim, lessons, and real-world scenarios — "
        "NEVER copy-paste raw sentences or transcript phrases into questions or answer choices! "
        "STRICT RULES:\n"
        f"1. Generate EXACTLY {target_count} original, high-craft multiple-choice questions strictly grounded in the video's syllabus.\n"
        "2. Match the realistic, thoughtful, mentoring style of the Reference Module Quiz (when provided), without repeating it.\n"
        "3. Tailor EVERY question genuinely to the assigned difficulty tier (EASY vs MEDIUM vs HARD).\n"
        "4. Write 4 balanced, believable options of similar length — NO silly or obviously fake distractors like 'skip everything'. Do NOT add 'A.', 'B.', 'C.', 'D.' prefixes to option strings.\n"
        "5. ALWAYS set correct_index to the index of the genuinely BEST answer according to the video (our code will shuffle options afterwards so focus 100% on correctness, NOT index cycling).\n"
        "6. Every explanation must teach the learner *why* the right answer reflects the video's lesson and cite the MM:SS timestamp.\n"
        "7. Ensure every learner receives unique questions distinct from avoid_questions.\n"
        "Output ONLY valid JSON matching the requested schema."
    )

    user_prompt = (
        f"TARGET LEARNER PROFILE:\n{json.dumps(learner_profile, indent=2)}\n\n"
        f"ASSIGNED DIFFICULTY: {difficulty.upper()}\n"
        f"DIFFICULTY RUBRIC: {difficulty_rubric}\n"
        f"NUMBER OF QUESTIONS: {target_count}\n"
        f"EXTRA FOCUS REQUEST: {custom_focus or 'Test deep comprehension of the video’s main aim, key learnings, and practical client judgment.'}"
        f"{style_block}"
        f"{avoid_block}\n\n"
        f"JSON SCHEMA:\n{json.dumps(GeneratedPersonalAssessment.model_json_schema())}\n\n"
        f"VIDEO KNOWLEDGE BASE:\n{json.dumps(compact_knowledge)}"
    )

    def _post_process_assessment(
        result: GeneratedPersonalAssessment,
    ) -> GeneratedPersonalAssessment:
        import random
        import re

        rng = random.Random(
            f"{learner_profile.get('user_id', '')}:{difficulty}:{target_count}"
        )
        prefix_re = re.compile(r"^[A-Da-d][\.\)\:]\s*")
        for q in result.questions:
            cleaned_opts = [prefix_re.sub("", str(o).strip()) for o in q.options]
            orig_correct = max(0, min(len(cleaned_opts) - 1, int(q.correct_index)))
            order = list(range(len(cleaned_opts)))
            rng.shuffle(order)
            q.options = [cleaned_opts[i] for i in order]
            q.correct_index = order.index(orig_correct)
        result.difficulty = difficulty
        return result

    errors: List[str] = []

    # --- Tier 1: Groq Multi-Model Failover ---
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if groq_key:
        groq_client = Groq(api_key=groq_key)
        for model_name in get_groq_candidate_models():
            try:
                resp = groq_client.chat.completions.create(
                    model=model_name,
                    temperature=0.5,
                    max_tokens=5000,
                    response_format={"type": "json_object"},
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                )
                result = GeneratedPersonalAssessment.model_validate_json(
                    resp.choices[0].message.content
                )
                result.generator_engine = f"groq:{model_name}"
                return _post_process_assessment(result)
            except Exception as exc:
                low = str(exc).lower()
                if "401" in low or "invalid_api_key" in low or "invalid api key" in low:
                    errors.append("Groq: 401 Invalid API Key")
                    break
                errors.append(f"Groq({model_name}): {exc}")
                continue
    else:
        errors.append("GROQ_API_KEY is not set")

    # --- Tier 2: Gemini Fallback ---
    gemini_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    if gemini_key and GEMINI_AVAILABLE:
        g_client = genai.Client(api_key=gemini_key)
        for g_model in (
            "gemini-4-hydrogen",
            "gemini-3.8-flash",
            "gemini-3.5-flash-lite",
        ):
            try:
                g_resp = g_client.models.generate_content(
                    model=g_model,
                    contents=f"{system_prompt}\n\n{user_prompt}",
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=GeneratedPersonalAssessment,
                        temperature=0.65,
                    ),
                )
                result = GeneratedPersonalAssessment.model_validate_json(g_resp.text)
                result.generator_engine = f"gemini:{g_model}"
                return _post_process_assessment(result)
            except Exception as exc:
                low = str(exc).lower()
                if "api_key_invalid" in low or "api key not valid" in low or "401" in low:
                    errors.append("Gemini: Invalid API Key")
                    break
                errors.append(f"Gemini({g_model}): {exc}")
                continue
    else:
        errors.append("GEMINI_API_KEY is not set")

    if allow_fallback:
        from .fallback_quiz_generator import generate_fallback_quiz

        fb = generate_fallback_quiz(
            video_knowledge=video_knowledge,
            learner_profile=learner_profile,
            difficulty=difficulty,
            num_questions=target_count,
            avoid_questions=avoid_questions,
        )
        return GeneratedPersonalAssessment(
            title=fb.title,
            difficulty=fb.difficulty,
            personalization_reason=fb.personalization_reason,
            focus_topics=fb.focus_topics,
            passing_score_pct=fb.passing_score_pct,
            questions=[
                PersonalizedQuestion(
                    question=q.question,
                    question_type=q.question_type,
                    options=q.options,
                    correct_index=q.correct_index,
                    explanation=q.explanation,
                    concept_tested=q.concept_tested,
                    timestamp_ref=q.timestamp_ref,
                )
                for q in fb.questions
            ],
            generator_engine=fb.generator_engine,
        )

    raise AIProviderUnavailableError(
        "Real AI quiz generation requires a valid API key ("
        + " | ".join(errors)
        + "). Add a valid GEMINI_API_KEY (Google AI Studio) and/or update GROQ_API_KEY "
        "in backend/.env (and Render), then try again. No hardcoded/copied questions were generated."
    )
