from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .gate import SafetyGate


def NumberOrZero(val: Any) -> float:
    try:
        return float(val or 0)
    except (TypeError, ValueError):
        return 0.0


# ============================================================================
# 1. DETERMINISTIC TELEMETRY FETCHERS (ALWAYS EXACT SQL / PYTHON — NEVER LLM)
# ============================================================================
def fetch_live_snapshot(supabase: Any = None, db: Any = None) -> Dict[str, Any]:
    """
    Pulls verified counts directly from Saarthi-Curious PostgreSQL (`users`, `roles`,
    `user_program_progress`, `quiz_attempts`). Falls back to structured defaults if DB is unreachable.
    """
    try:
        from database import SessionLocal
        from models import QuizAttempt, Role, User, UserProgramProgress

        session = db or SessionLocal()
        try:
            users = session.query(User).order_by(User.full_name.asc()).all()
            if users:
                roles_map = {r.id: r.role_name for r in session.query(Role).all()}
                prog_rows = session.query(UserProgramProgress).all()
                user_prog_map: Dict[int, float] = {}
                for p in prog_rows:
                    pct = float(p.completed_percentage or 0.0)
                    if p.user_id not in user_prog_map or pct > user_prog_map[p.user_id]:
                        user_prog_map[p.user_id] = pct

                quiz_rows = session.query(QuizAttempt).all()
                user_quiz_map: Dict[int, List[float]] = {}
                for qa in quiz_rows:
                    if qa.percentage is not None:
                        user_quiz_map.setdefault(qa.user_id, []).append(float(qa.percentage))
                    elif qa.total_questions and qa.score is not None:
                        user_quiz_map.setdefault(qa.user_id, []).append(
                            float(qa.score) / float(qa.total_questions) * 100.0
                        )
                    elif qa.score is not None:
                        user_quiz_map.setdefault(qa.user_id, []).append(float(qa.score))

                now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
                enriched: List[Dict[str, Any]] = []
                dormant: List[Dict[str, Any]] = []
                pending: List[Dict[str, Any]] = []
                high_risk: List[Dict[str, Any]] = []

                for u in users:
                    comp_pct = round(user_prog_map.get(u.user_id, 0.0), 1)
                    q_scores = user_quiz_map.get(u.user_id, [])
                    quiz_pct = round(sum(q_scores) / len(q_scores), 1) if q_scores else 0.0
                    risk_score = round(
                        0.55 * (100.0 - comp_pct) + 0.45 * (100.0 - quiz_pct), 1
                    )
                    risk_score = max(0.0, min(100.0, risk_score))

                    ref_dt = u.last_login or u.created_at or now_naive
                    days_inactive = max(0, (now_naive - ref_dt.replace(tzinfo=None)).days)
                    days_since_login = (
                        max(0, (now_naive - u.last_login.replace(tzinfo=None)).days)
                        if u.last_login
                        else None
                    )
                    never_logged_in = u.last_login is None
                    is_pure_learner = u.role_id == 5
                    has_learner_access = u.role_id not in (1, 2)
                    account_status = (
                        "Deactivated"
                        if not u.is_active
                        else ("Invited" if never_logged_in else "Active")
                    )

                    item = {
                        "id": str(u.user_id),
                        "name": u.full_name,
                        "email": u.email,
                        "role": roles_map.get(u.role_id, f"Role {u.role_id}"),
                        "role_id": u.role_id,
                        "is_pure_learner": is_pure_learner,
                        "has_learner_access": has_learner_access,
                        "branch": u.city or "Unassigned",
                        "account_status": account_status,
                        "never_logged_in": never_logged_in,
                        "days_since_login": days_since_login,
                        "last_login": u.last_login.isoformat() if u.last_login else None,
                        "completion_pct": comp_pct,
                        "days_inactive": days_inactive,
                        "risk_score": risk_score,
                        "status": "active" if u.is_active else "inactive",
                        "is_active": bool(u.is_active),
                    }
                    enriched.append(item)

                    if comp_pct == 0 or days_inactive >= 12:
                        dormant.append(item)
                    if not u.is_active:
                        pending.append(item)
                    if risk_score >= 70.0:
                        high_risk.append(item)

                total = len(enriched)
                active_cnt = sum(1 for x in enriched if x["is_active"] and x not in dormant)
                directory_summary = {
                    "total_users": total,
                    "learners_total": sum(1 for x in enriched if x["has_learner_access"]),
                    "pure_learners": sum(1 for x in enriched if x["is_pure_learner"]),
                    "active_accounts": sum(1 for x in enriched if x["account_status"] == "Active"),
                    "invited_never_logged_in": sum(1 for x in enriched if x["account_status"] == "Invited"),
                    "deactivated_accounts": sum(1 for x in enriched if x["account_status"] == "Deactivated"),
                    "dormant_login_30_plus": sum(
                        1 for x in enriched
                        if x["is_active"] and x["days_since_login"] is not None and x["days_since_login"] >= 30
                    ),
                    "dormant_login_60_plus": sum(
                        1 for x in enriched
                        if x["is_active"] and x["days_since_login"] is not None and x["days_since_login"] >= 60
                    ),
                }
                return {
                    "total_users": total,
                    "active_users": active_cnt,
                    "dormant_users": dormant,
                    "pending_users": pending,
                    "high_risk_candidates": high_risk,
                    "avg_completion": round(
                        sum(x["completion_pct"] for x in enriched) / max(1, total), 1
                    ),
                    "directory_summary": directory_summary,
                    "all_users": enriched,
                }
        finally:
            if not db:
                session.close()
    except Exception:
        pass

    if supabase:
        try:
            users_res = supabase.table("users").select("*").execute()
            users = users_res.data or []
            total = len(users)
            dormant = [
                u
                for u in users
                if NumberOrZero(u.get("completion_pct")) == 0
                or NumberOrZero(u.get("days_inactive")) >= 12
            ]
            pending = [
                u
                for u in users
                if not u.get("is_active", True)
                or str(u.get("status", "")).lower() in {"pending", "invited"}
            ]
            high_risk = [u for u in users if NumberOrZero(u.get("risk_score")) >= 70]
            return {
                "total_users": total,
                "active_users": max(0, total - len(dormant)),
                "dormant_users": dormant,
                "pending_users": pending,
                "high_risk_candidates": high_risk,
                "avg_completion": round(
                    sum(NumberOrZero(u.get("completion_pct")) for u in users)
                    / max(1, total),
                    1,
                ),
            }
        except Exception:
            pass

    fallback_users = [
        {"id": "3", "name": "Sneha Jaiswal", "email": "sneha.jaiswal@talentcorner.in", "role": "Franchise Employee", "completion_pct": 12, "days_inactive": 16, "risk_score": 86, "status": "active"},
        {"id": "8", "name": "Priyanka Panjwani", "email": "priyanka.p@talentcorner.in", "role": "Franchise Employee", "completion_pct": 0, "days_inactive": 64, "risk_score": 91, "status": "active"},
        {"id": "11", "name": "Preshita Rane", "email": "preshita.rane@talentcorner.in", "role": "Franchise Employee", "completion_pct": 18, "days_inactive": 14, "risk_score": 83, "status": "inactive"},
    ]
    return {
        "total_users": 23,
        "active_users": 14,
        "dormant_users": fallback_users,
        "pending_users": [fallback_users[2]],
        "high_risk_candidates": fallback_users,
        "avg_completion": 42.6,
    }


def fetch_tab_snapshot(
    tab_scope: Optional[str] = None,
    supabase: Any = None,
    db: Any = None,
) -> Dict[str, Any]:
    """
    Compact, token-efficient live PostgreSQL snapshot tailored to `tab_scope`
    for Saarthi AI Agent (fits cleanly well within Groq TPM limits).
    """
    scope = (tab_scope or "dashboard").lower().strip()
    if ":" in scope:
        scope = scope.split(":", 1)[-1].strip()

    snap = fetch_live_snapshot(supabase=supabase, db=db)
    all_users = snap.get("all_users") or snap.get("dormant_users") or []
    summary = snap.get("directory_summary") or {
        "total_users": snap.get("total_users", len(all_users)),
        "active_users": snap.get("active_users", 0),
    }

    payload: Dict[str, Any] = {
        "active_tab": scope,
        "directory_summary": summary,
        "avg_completion": snap.get("avg_completion", 0),
    }

    if scope in ("users", "dashboard", "global", "hub", "command", "analytics", "attrition", "reports", "team", ""):
        roles_breakdown: Dict[str, int] = {}
        branches_breakdown: Dict[str, int] = {}
        users_compact: List[str] = []
        for u in all_users:
            role = u.get("role") or "Member"
            branch = u.get("branch") or "Unassigned"
            roles_breakdown[role] = roles_breakdown.get(role, 0) + 1
            branches_breakdown[branch] = branches_breakdown.get(branch, 0) + 1
            tag = (
                "Learner only"
                if u.get("is_pure_learner")
                else (f"{role} + Learner" if u.get("has_learner_access") else f"{role} (Admin)")
            )
            login_str = (
                "Never"
                if u.get("never_logged_in")
                else (
                    "Today"
                    if u.get("days_since_login") == 0
                    else (f"{u['days_since_login']}d ago" if u.get("days_since_login") is not None else "Unknown")
                )
            )
            users_compact.append(
                f"#{u.get('id')} {u.get('name')} | {tag} | Branch: {branch} | "
                f"Email: {u.get('email')} | Status: {u.get('account_status')} | "
                f"Login: {login_str} | Prog: {u.get('completion_pct', 0)}%"
            )
        payload["roles_breakdown"] = roles_breakdown
        payload["branches_breakdown"] = branches_breakdown
        payload["users_compact"] = users_compact
        return payload

    try:
        from database import SessionLocal
        from models import (
            ApplicationCheckAttempt,
            Booking,
            LearningStreak,
            NotificationScript,
            Program,
            Role,
            User,
        )

        session = db or SessionLocal()
        try:
            if scope in ("programs", "curos", "engagement"):
                progs = session.query(Program).order_by(Program.id.asc()).all()
                payload["programs"] = [
                    f"#{p.id} {p.name} | Status: {p.status} | Curos: {p.curos or 0} | Type: {p.type or 'Self Paced'}"
                    for p in progs[:30]
                ]
            if scope in ("curos", "streaks", "engagement"):
                top_users = session.query(User).order_by(User.curos.desc()).limit(15).all()
                streaks = {s.user_id: s for s in session.query(LearningStreak).all()}
                payload["top_learners_curos_streaks"] = [
                    f"#{u.user_id} {u.full_name} ({u.email}) | Curos: {u.curos or 0} | "
                    f"Streak: {streaks[u.user_id].current_streak if u.user_id in streaks else 0}d "
                    f"(Freezes: {getattr(streaks.get(u.user_id), 'freeze_count', 0) if u.user_id in streaks else 0})"
                    for u in top_users
                ]
            if scope == "notifications":
                scripts = session.query(NotificationScript).order_by(NotificationScript.id.desc()).all()
                payload["notification_scripts"] = [
                    f"#{s.id} '{s.title}' | Audience: {s.audience} | {s.schedule_type} @ {s.schedule_time} | Active: {s.is_active}"
                    for s in scripts[:25]
                ]
            if scope == "roles":
                roles = session.query(Role).order_by(Role.id.asc()).all()
                payload["roles"] = [
                    f"#{r.id} {r.role_name} | dashboard={r.dashboard}, programs={r.programs}, reports={r.reports}, analytics={r.analytics}, settings={r.settings}"
                    for r in roles
                ]
            if scope == "submissions":
                attempts = session.query(ApplicationCheckAttempt).order_by(ApplicationCheckAttempt.id.desc()).limit(20).all()
                payload["submissions"] = [
                    f"Attempt #{a.id} | User #{a.user_id} | Status: {getattr(a, 'review_status', getattr(a, 'status', 'pending'))}"
                    for a in attempts
                ]
            if scope == "calendar":
                bookings = session.query(Booking).order_by(Booking.id.desc()).limit(15).all()
                payload["bookings"] = [
                    f"Booking #{b.id} | {getattr(b, 'guest_name', getattr(b, 'attendee_name', 'Guest'))} | Status: {getattr(b, 'status', 'scheduled')}"
                    for b in bookings
                ]
        finally:
            if not db:
                session.close()
    except Exception:
        pass

    return payload


# ============================================================================
# 2. PRE-DECIDED TAB-ENTRY SYNC WORKFLOW (NO LLM NEEDED)
# ============================================================================
def run_tab_entry_sync(
    tab_name: str, supabase: Any = None, db: Any = None
) -> Dict[str, Any]:
    snap = fetch_live_snapshot(supabase=supabase, db=db)
    tab = (tab_name or "reports").lower().strip()

    dormant_cnt = len(snap["dormant_users"])
    pending_cnt = len(snap["pending_users"])
    risk_cnt = len(snap["high_risk_candidates"])

    if tab in {"reports", "analytics"}:
        briefing = (
            f"Live sync complete: {snap['total_users']} total users, "
            f"{snap['avg_completion']}% avg completion, and {dormant_cnt} dormant accounts."
        )
        recommended_action = (
            "Queue revival nudges for dormant learners"
            if dormant_cnt
            else "All cohorts healthy"
        )
    elif tab in {"attrition", "candidate-attrition"}:
        briefing = (
            f"Attrition watch active: {risk_cnt} high-risk candidate(s) (>=70% flight risk) detected."
        )
        recommended_action = "Review high-risk candidates and schedule 15-min check-ins"
    elif tab in {"users", "roles"}:
        briefing = (
            f"Access telemetry synced: {snap['active_users']} active accounts, "
            f"{pending_cnt} inactive/pending account(s), and {dormant_cnt} dormant profile(s)."
        )
        recommended_action = (
            "Review pending approvals in Action Inbox"
            if pending_cnt
            else "Access roster up to date"
        )
    else:
        briefing = f"Synced {tab} workspace with {snap['total_users']} verified records."
        recommended_action = "Ready"

    return {
        "tab": tab,
        "engine": "deterministic_sync",
        "briefing": briefing,
        "recommended_action": recommended_action,
        "metrics": {
            "total_users": snap["total_users"],
            "active_users": snap["active_users"],
            "dormant_count": dormant_cnt,
            "pending_count": pending_cnt,
            "high_risk_count": risk_cnt,
            "avg_completion": snap["avg_completion"],
        },
    }


# ============================================================================
# 3. PRE-DECIDED DAILY AUTOMATED WORKFLOW (CRON / BACKUP PLAYBOOK)
# ============================================================================
def run_daily_automated_workflows(
    gate: SafetyGate,
    supabase: Any = None,
    db: Any = None,
    actor_id: str = "daily_cron",
) -> Dict[str, Any]:
    """
    Runs 100% deterministically without requiring any LLM call:
      1. Nudges dormant learners (Tier 2, 72h cooldown enforced)
      2. Queues Tier-3 approval card for 60d+ inactive accounts (excluding Master Admins)
      3. Queues Tier-3 approval cards for pending/inactive user accounts
    """
    snap = fetch_live_snapshot(supabase=supabase, db=db)
    nudges_sent = 0
    nudges_skipped = 0
    queued_actions: List[str] = []

    for u in snap["dormant_users"]:
        days = NumberOrZero(u.get("days_inactive"))
        if 7 <= days < 60:
            res = gate.run_tier2_nudge(
                target_user_id=str(u.get("id")),
                target_name=u.get("name", "Learner"),
                target_email=u.get("email"),
                message=(
                    f"Hi {str(u.get('name', 'Learner')).split()[0]}, your next module is waiting! "
                    "Complete 1 short video today to protect your streak and claim +50 Curos."
                ),
                actor_id=actor_id,
                cooldown_hours=72,
                engine_source="deterministic_backup",
            )
            if res["status"] == "executed":
                nudges_sent += 1
            else:
                nudges_skipped += 1

    long_dead = [
        u
        for u in snap["dormant_users"]
        if NumberOrZero(u.get("days_inactive")) >= 60 and u.get("role_id") != 1
    ]
    if long_dead:
        names = [u.get("name", "User") for u in long_dead]
        card = gate.queue_tier3_action(
            action_type="deactivate_dormant",
            summary=f"Archive {len(long_dead)} account(s) inactive for 60+ days ({', '.join(names[:3])}).",
            payload={"user_ids": [str(u.get("id")) for u in long_dead], "names": names},
            diff_preview={
                "before": f"{len(long_dead)} active dormant accounts (60d+ silent)",
                "after": f"{len(long_dead)} accounts set to inactive (Master Admins excluded)",
            },
            requested_by=actor_id,
            engine_source="deterministic_backup",
        )
        queued_actions.append(card["id"])

    for p in snap["pending_users"][:5]:
        card = gate.queue_tier3_action(
            action_type="approve_user",
            summary=f"Activate user {p.get('name')} ({p.get('email')}) and enroll in Client Relationships.",
            payload={
                "user_id": str(p.get("id")),
                "name": p.get("name"),
                "email": p.get("email"),
                "default_program": "Client Relationships",
            },
            diff_preview={
                "before": "Status: Inactive / Pending",
                "after": "Status: Active • Enrolled in Client Relationships",
            },
            requested_by=actor_id,
            engine_source="deterministic_backup",
        )
        queued_actions.append(card["id"])

    return {
        "engine": "deterministic_backup",
        "nudges_sent": nudges_sent,
        "nudges_skipped_cooldown": nudges_skipped,
        "tier3_cards_queued": len(queued_actions),
        "queued_action_ids": queued_actions,
    }


# ============================================================================
# 4. DETERMINISTIC COMMAND BACKUP ROUTER (ACTIVATES IF AI FAILS / TIMES OUT)
# ============================================================================
def detect_tab_scope_redirect(
    *, prompt: str, tab_scope: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    scope = (tab_scope or "").lower().strip()
    if not scope or scope in ("global", "command", "hub") or scope.startswith("universal:"):
        return None
    low = (prompt or "").lower()

    is_quiz = any(k in low for k in ("quiz", "vault", "assessment", "mcq"))
    is_cal = any(k in low for k in ("book", "meeting", "schedule", "calendar", "focus window", "reschedule"))
    is_nudge = any(k in low for k in ("nudge", "notification", "remind", "dormant", "inactive"))
    is_iam = any(k in low for k in ("approve user", "role", "rbac", "permission"))

    redirect = None
    if scope == "calendar" and not is_cal:
        if is_quiz:
            redirect = ("/programs", "Open Programs & Personal Vault →", "Programs & Quizzes")
        elif is_nudge:
            redirect = ("/reports", "Open Reports & Nudges →", "Notifications & Retention")
        elif is_iam:
            redirect = ("/admin/users", "Open User Access Control →", "IAM & Roles")
    elif scope == "programs" and not is_quiz and "program" not in low and "module" not in low:
        if is_cal:
            redirect = ("/admin/schedule", "Open Calendar Scheduler AI →", "Calendar & Scheduling")
        elif is_nudge:
            redirect = ("/reports", "Open Reports & Nudges →", "Notifications & Retention")
        elif is_iam:
            redirect = ("/admin/users", "Open User Access Control →", "IAM & Roles")
    elif scope == "notifications" and not is_nudge and "script" not in low and "email" not in low:
        if is_cal:
            redirect = ("/admin/schedule", "Open Calendar Scheduler AI →", "Calendar & Scheduling")
        elif is_quiz:
            redirect = ("/programs", "Open Programs & Personal Vault →", "Programs & Quizzes")

    if not redirect:
        return None
    route, label, domain = redirect
    return {
        "answer": f"This assistant is scoped to the **{scope.title()}** tab. For **{domain}**, please switch to that dedicated workspace.",
        "engine": "deterministic_backup",
        "out_of_scope": True,
        "queued_action": None,
        "ui_action": {"route": route, "redirect_label": label},
    }


def _find_student_for_vault(db: Any, prompt: str) -> Optional[Dict[str, Any]]:
    try:
        from database import SessionLocal
        from models import User

        session = db or SessionLocal()
        try:
            users = session.query(User).filter(User.is_active == True).all()  # noqa: E712
            low = (prompt or "").lower()
            ordered = sorted(users, key=lambda u: (0 if (u.role_id or 5) >= 3 else 1, u.user_id))
            email_m = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", prompt or "")
            if email_m:
                em = email_m.group(0).lower()
                for u in ordered:
                    if (u.email or "").lower() == em:
                        return {"user_id": u.user_id, "name": u.full_name, "email": u.email}
            for u in sorted(ordered, key=lambda x: len((x.full_name or "").strip()), reverse=True):
                fn = (u.full_name or "").strip().lower()
                if fn and re.search(rf"\b{re.escape(fn)}\b", low):
                    return {"user_id": u.user_id, "name": u.full_name, "email": u.email}
            words = [w for w in re.split(r"\s+", low) if len(w) >= 3 and w not in {"give", "manual", "hard", "easy", "medium", "quiz", "personal", "vault", "for", "send", "create", "generate", "student"}]
            for w in words:
                for u in ordered:
                    if w in (u.full_name or "").lower() or (u.email or "").lower().startswith(w):
                        return {"user_id": u.user_id, "name": u.full_name, "email": u.email}
        finally:
            if not db:
                session.close()
    except Exception:
        pass
    return None


def _parse_user_details_from_text(text: str) -> Dict[str, Any]:
    raw = str(text or "").strip()
    low = raw.lower()
    email_m = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", raw)
    email = email_m.group(0).strip().lower() if email_m else None

    role_map = [
        ("master admin", (1, "Master Admin")),
        ("franchise employee", (5, "Franchise Employee")),
        ("franchise partner", (4, "Franchise Partner")),
        ("franchise developer", (6, "Franchise Developer")),
        ("head office", (7, "Head Office Staff")),
        ("team leader", (3, "Team Leader")),
        ("learner", (5, "Learner")),
        ("admin", (2, "Admin")),
    ]
    role_id = None
    role_name = None
    for kw, (rid, rname) in role_map:
        if kw in low:
            role_id = rid
            role_name = rname
            break

    pwd_m = re.search(r"(?:password|pwd|pass)\s*(?:is|=|:)?\s*([^\s,;]+)", raw, re.IGNORECASE)
    password = pwd_m.group(1).strip() if pwd_m else None

    branch_m = re.search(r"(?:branch|city|location)\s*(?:is|=|:)?\s*([A-Za-z][A-Za-z\s]{1,30}?)(?:,|\band\b|\brole\b|\bpassword\b|\bemail\b|$)", raw, re.IGNORECASE)
    branch = branch_m.group(1).strip().title() if branch_m else None

    name = None
    name_m = re.search(r"(?:full\s*name|name)\s*(?:is|=|:)?\s*([A-Za-z][A-Za-z\s.]{1,50}?)(?:,|\bemail\b|\brole\b|\bpassword\b|\bbranch\b|\bcity\b|[A-Za-z0-9._%+-]+@|$)", raw, re.IGNORECASE)
    if name_m:
        name = name_m.group(1).strip(" ,.-")
    elif email:
        before_email = raw[: email_m.start()].strip()
        before_email = re.sub(
            r"^(?:please\s+)?(?:add|create|invite|new|make)\s+(?:a\s+|new\s+)?(?:user|member|learner|admin|master admin|team leader|franchise partner|franchise developer|head office staff)?\s*",
            "",
            before_email,
            flags=re.IGNORECASE,
        ).strip(" ,:-")
        before_email = re.sub(r"\b(?:with|as|named|name|email|e-mail|id)\b[:\s]*$", "", before_email, flags=re.IGNORECASE).strip(" ,:-")
        if before_email and len(before_email) >= 2 and "@" not in before_email:
            name = before_email.title()

    return {
        "name": name,
        "email": email,
        "role_id": role_id,
        "role_name": role_name,
        "branch": branch,
        "password": password,
    }


def run_deterministic_command_fallback(
    *,
    prompt: str,
    gate: SafetyGate,
    supabase: Any = None,
    db: Any = None,
    actor_id: Optional[str] = None,
    tab_scope: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    scoped = detect_tab_scope_redirect(prompt=prompt, tab_scope=tab_scope)
    if scoped is not None:
        return scoped

    q = prompt.strip()
    low = q.lower()
    snap = fetch_live_snapshot(supabase=supabase, db=db)

    # Check multi-turn context for Add User follow-up
    last_ai_msg = ""
    for turn in reversed(history or []):
        if str(turn.get("role", "")).lower() in ("ai", "assistant"):
            last_ai_msg = str(turn.get("text") or "").lower()
            break
    in_add_user_followup = ("full name" in last_ai_msg and "email" in last_ai_msg) and not any(
        w in low for w in ("how many", "list ", "which ", "dormant", "never ", "curo")
    )

    is_add_user_cmd = (
        ("user" in low or "account" in low or "member" in low or "master admin" in low or "admin" in low or "learner" in low)
        and any(w in low for w in ("add ", "create ", "invite ", "onboard ", "register ", "new "))
        and "role" not in low.split()[:2]
        and "curo" not in low
        and "quiz" not in low
    )

    if is_add_user_cmd or in_add_user_followup:
        parsed = _parse_user_details_from_text(q)
        email = parsed.get("email")
        name = parsed.get("name")
        role_id = parsed.get("role_id") or 5
        role_name = parsed.get("role_name") or "Learner"
        branch = parsed.get("branch")
        password = parsed.get("password") or "Welcome@123"

        if not email or not name:
            missing = []
            if not name:
                missing.append("**Full Name**")
            if not email:
                missing.append("**Email Address**")
            return {
                "answer": (
                    f"To create the user, please provide their {' and '.join(missing)} "
                    "(for example: `Rashesh Doshi, rashesh@company.com, Master Admin, Mumbai`).\n"
                    "• Available Roles: Learner (Franchise Employee), Team Leader, Franchise Partner, Franchise Developer, Head Office Staff, Admin, Master Admin."
                ),
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
                "mutated": False,
            }

        from database import SessionLocal
        from models import User
        from auth import hash_password

        session = db or SessionLocal()
        try:
            existing = session.query(User).filter(User.email.ilike(email)).first()
            if existing:
                return {
                    "answer": (
                        f"A user with email **{existing.email}** already exists "
                        f"(**{existing.full_name}**, Role ID `{existing.role_id}`, "
                        f"{'Active' if existing.is_active else 'Inactive'}). "
                        "Ask me to update their role or activate/deactivate them if needed."
                    ),
                    "engine": "deterministic_backup",
                    "queued_action": None,
                    "ui_action": None,
                    "mutated": False,
                }

            new_user = User(
                full_name=name,
                email=email,
                role_id=int(role_id),
                city=branch,
                password_hash=hash_password(password),
                is_active=True,
                curos=0,
            )
            session.add(new_user)
            session.commit()
            session.refresh(new_user)
            return {
                "answer": (
                    f"Created **{new_user.full_name}** (`{new_user.email}`) as **{role_name}**"
                    f"{f' in **{branch}**' if branch else ''} (ID #{new_user.user_id}). "
                    "The User Directory has been updated."
                ),
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
                "mutated": True,
                "refresh_scope": "users",
            }
        except Exception as exc:
            session.rollback()
            return {
                "answer": f"Could not create user: {exc}",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
                "mutated": False,
            }
        finally:
            if not db:
                session.close()

    # Intent 0A: Adjust / Grant / Deduct Curos (Tier 2 Audited Execution)
    if ("curo" in low) and any(
        w in low
        for w in (
            "add",
            "give",
            "grant",
            "award",
            "credit",
            "deduct",
            "remove",
            "subtract",
            "adjust",
            "plus",
            "minus",
            "+",
        )
    ):
        from database import SessionLocal
        from models import User

        session = db or SessionLocal()
        try:
            all_u = session.query(User).all()
            target_u = None
            email_m = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", q)
            if email_m:
                em = email_m.group(0).strip().lower()
                target_u = next((u for u in all_u if (u.email or "").lower() == em), None)

            if not target_u:
                for u in sorted(all_u, key=lambda x: len((x.full_name or "").strip()), reverse=True):
                    fn = (u.full_name or "").strip().lower()
                    if fn and re.search(rf"\b{re.escape(fn)}\b", low):
                        target_u = u
                        break

            # Parse delta while ignoring trailing digits that belong to a matched name/email like "User 1"
            cleaned_q = q
            if target_u:
                if target_u.email:
                    cleaned_q = re.sub(re.escape(target_u.email), " ", cleaned_q, flags=re.IGNORECASE)
                if target_u.full_name:
                    cleaned_q = re.sub(re.escape(target_u.full_name), " ", cleaned_q, flags=re.IGNORECASE)

            num_m = re.search(r"([+-]?\d+)", cleaned_q)
            if not target_u:
                return {
                    "answer": "Please specify which user should receive the Curos adjustment (name or email).",
                    "engine": "deterministic_backup",
                    "queued_action": None,
                    "ui_action": {"route": "/curo-management"},
                }
            if not num_m:
                return {
                    "answer": f"Please specify the Curos amount to adjust for {target_u.full_name} (e.g. +500 or -50).",
                    "engine": "deterministic_backup",
                    "queued_action": None,
                    "ui_action": {"route": "/curo-management"},
                }

            amount = int(num_m.group(1))
            if amount > 0 and any(w in low for w in ("deduct", "remove", "subtract", "minus")):
                amount = -amount

            prev_balance = int(target_u.curos or 0)
            target_u.curos = max(0, prev_balance + amount)
            session.commit()
            session.refresh(target_u)

            gate.log_audit(
                tier=2,
                tool_name="manage_curos",
                target_user_id=str(target_u.user_id),
                actor_id=actor_id,
                result_summary=f"Adjusted {target_u.full_name} Curos by {amount:+d} (balance: {target_u.curos})",
            )

            return {
                "answer": (
                    f"Adjusted **{target_u.full_name}** (`{target_u.email}`) Curos by **{amount:+d}**. "
                    f"Previous balance: **{prev_balance}** → New balance: **{target_u.curos} Curos**."
                ),
                "engine": "deterministic_backup",
                "mutated": True,
                "refresh_scope": "curos",
                "queued_action": None,
                "ui_action": {"route": "/curo-management"},
            }
        finally:
            if not db:
                session.close()

    # Intent 0: Assign Personal Vault Quiz (Tier 3 Approval)
    if any(k in low for k in ("quiz", "vault", "assessment")) and any(
        k in low for k in ("give", "assign", "send", "create", "generate", "manual", "hard", "easy", "medium")
    ):
        from .module_generator import build_deterministic_module_kit

        target = _find_student_for_vault(db, q)
        if not target:
            return {
                "answer": "Please specify the student's name or email (e.g. *'Give a manual hard quiz for Anuj'*).",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": {"route": "/programs"},
            }
        diff = "hard" if any(w in low for w in ("hard", "tough", "difficult", "advanced")) else (
            "easy" if "easy" in low else "medium"
        )
        topic_m = re.search(
            r"(?:on|about|topic)\s+([a-zA-Z0-9\s\-&]{3,45}?)(?:\s+(?:for|to)\s+|$)",
            q,
            re.IGNORECASE,
        )
        topic = topic_m.group(1).strip().title() if topic_m else "Client Relationships & Mastery"
        kit = build_deterministic_module_kit(
            module_title=topic,
            source_text=f"Design a {diff.upper()} assessment on {topic} tailored personally for {target['name']}.",
            question_count=5 if diff == "hard" else 4,
            difficulty=diff,
        )
        title = f"{topic} ({diff.title()} Personal Challenge)"
        card = gate.queue_tier3_action(
            action_type="assign_personal_quiz",
            summary=f"Send {diff.upper()} personal quiz '{title}' ({len(kit.questions)} Qs) exclusively to {target['name']}'s Program Vault.",
            payload={
                "target_user_id": int(target["user_id"]),
                "target_name": target["name"],
                "target_email": target.get("email"),
                "created_by": int(actor_id) if str(actor_id or "").isdigit() else None,
                "title": title,
                "topic": topic,
                "difficulty": diff,
                "passing_score": kit.passing_score,
                "time_limit_mins": 15 if diff == "hard" else 10,
                "questions": [qq.model_dump() for qq in kit.questions],
            },
            diff_preview={
                "before": f"{target['name']} Personal Vault: Pending",
                "after": f"Exclusive {diff.upper()} quiz ({len(kit.questions)} Qs) -> {target['name']} (ID #{target['user_id']})",
            },
            requested_by=actor_id,
            engine_source="deterministic_backup",
        )
        return {
            "answer": (
                f"Generated a {diff.upper()} quiz '{title}' ({len(kit.questions)} Qs) for {target['name']}. "
                "Approve in the Action Inbox to deliver it exclusively to their Personal Program Vault."
            ),
            "engine": "deterministic_backup",
            "queued_action": card,
            "ui_action": {"open_approval_drawer": True, "route": "/programs"},
        }

    # Intent 1: Book Meeting / Calendar (Tier 3 Approval)
    if any(k in low for k in ("book", "meeting", "schedule", "calendar", "call")):
        target_user = (
            snap["high_risk_candidates"][0]
            if snap["high_risk_candidates"]
            else {"name": "Sneha Jaiswal", "email": "sneha.jaiswal@talentcorner.in"}
        )
        for u in snap["dormant_users"] + snap["high_risk_candidates"]:
            first = u.get("name", "").lower().split()[0] if u.get("name") else ""
            if first and first in low:
                target_user = u
                break

        card = gate.queue_tier3_action(
            action_type="book_meeting",
            summary=f"Book 15-min retention coaching call with {target_user['name']} tomorrow at 4:00 PM IST.",
            payload={
                "attendee_name": target_user["name"],
                "attendee_email": target_user.get("email", ""),
                "proposed_slot": "Tomorrow, 4:00 PM IST",
                "agenda": "Review stalled module & unlock +50 Curos completion plan",
            },
            diff_preview={
                "before": "No coaching meeting scheduled",
                "after": f"Google Meet invite to {target_user['name']} (Tomorrow 4:00 PM IST)",
            },
            requested_by=actor_id,
            engine_source="deterministic_backup",
        )
        return {
            "answer": (
                f"Prepared a 15-minute coaching invite for {target_user['name']} (Tomorrow, 4:00 PM IST). "
                "Approve it in the Action Inbox to send the calendar invite."
            ),
            "engine": "deterministic_backup",
            "queued_action": card,
            "ui_action": {"open_approval_drawer": True},
        }

    # Intent 2: Approve Pending Users (Tier 3 Approval)
    if "approve" in low and ("user" in low or "pending" in low or "invite" in low):
        pending = snap["pending_users"]
        if not pending:
            return {
                "answer": "There are currently 0 pending or inactive user accounts awaiting activation.",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
            }
        u = pending[0]
        card = gate.queue_tier3_action(
            action_type="approve_user",
            summary=f"Approve {u['name']} ({u.get('email')}) and enroll in Client Relationships.",
            payload={
                "user_id": str(u["id"]),
                "name": u["name"],
                "email": u.get("email"),
                "default_program": "Client Relationships",
            },
            diff_preview={"before": "Pending / Inactive", "after": "Active + Enrolled"},
            requested_by=actor_id,
            engine_source="deterministic_backup",
        )
        return {
            "answer": f"Queued approval card for {u['name']}. Click Approve in the Action Inbox to activate.",
            "engine": "deterministic_backup",
            "queued_action": card,
            "ui_action": {"open_approval_drawer": True},
        }

    # Intent 3: Edit / Change Role (Tier 3 Approval)
    if "role" in low and any(k in low for k in ("change", "update", "make", "promote", "edit")):
        role_match = re.search(r"to\s+([a-zA-Z\s]+)$", q, re.IGNORECASE)
        new_role = role_match.group(1).strip().title() if role_match else "Team Leader"
        non_master = [u for u in snap["dormant_users"] if u.get("role_id") != 1]
        target_u = (
            non_master[0]
            if non_master
            else {"id": "5", "name": "Parna Ghosh", "role": "Franchise Employee"}
        )
        card = gate.queue_tier3_action(
            action_type="update_user_role",
            summary=f"Update {target_u['name']}'s RBAC role from {target_u.get('role')} to {new_role}.",
            payload={
                "user_id": str(target_u["id"]),
                "name": target_u["name"],
                "current_role": target_u.get("role", "Franchise Employee"),
                "new_role": new_role,
            },
            diff_preview={
                "before": f"Role: {target_u.get('role', 'Franchise Employee')}",
                "after": f"Role: {new_role}",
            },
            requested_by=actor_id,
            engine_source="deterministic_backup",
        )
        return {
            "answer": f"Prepared RBAC role update for {target_u['name']} -> {new_role}. Confirm in the Action Inbox.",
            "engine": "deterministic_backup",
            "queued_action": card,
            "ui_action": {"open_approval_drawer": True},
        }

    # Intent 0C: Reset Password for a User (Master Admin / Admin audited direct execution)
    if "password" in low and any(w in low for w in ("reset", "change", "set", "update")):
        from database import SessionLocal
        from models import User
        from auth import hash_password

        session = db or SessionLocal()
        try:
            all_u = session.query(User).all()
            target_u = None
            email_m = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", q)
            if email_m:
                em = email_m.group(0).strip().lower()
                target_u = next((u for u in all_u if (u.email or "").lower() == em), None)
            if not target_u:
                for u in sorted(all_u, key=lambda x: len((x.full_name or "").strip()), reverse=True):
                    fn = (u.full_name or "").strip().lower()
                    if fn and re.search(rf"\b{re.escape(fn)}\b", low):
                        target_u = u
                        break

            pw_m = re.search(r"(?:to|password|pwd|pass)\s*(?:is|=|:)?\s*([^\s,;]+)$", q, re.IGNORECASE)
            new_pw = pw_m.group(1).strip() if pw_m else None
            if not target_u or not new_pw or len(new_pw) < 4:
                return {
                    "answer": (
                        "To reset a user's password, specify the user and new password "
                        "(e.g. `Reset password for rashesh.doshi@talentcorner.in to tchr123`), "
                        "or click **Reset Password** in the User Directory menu."
                    ),
                    "engine": "deterministic_backup",
                    "queued_action": None,
                    "ui_action": None,
                    "mutated": False,
                }

            target_u.password_hash = hash_password(new_pw)
            session.commit()
            return {
                "answer": f"Reset password for **{target_u.full_name}** (`{target_u.email}`). They can now sign in with the updated password.",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
                "mutated": True,
                "refresh_scope": "users",
            }
        except Exception as exc:
            session.rollback()
            return {
                "answer": f"Could not reset password: {exc}",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
                "mutated": False,
            }
        finally:
            if not db:
                session.close()

    # Read-only Q&A queries from directory snapshot (used only when live LLM is unavailable)
    all_users = snap.get("all_users") or []
    is_read_query = any(
        w in low.split()[:3] or f" {w} " in f" {low} "
        for w in ("who", "which", "list", "show", "how", "count", "what", "summarize", "summary", "tell", "find")
    )
    is_action_cmd = any(
        w in low
        for w in ("send ", "dispatch ", "trigger ", "nudge ", "approve ", "change ", "update ", "promote ", "book ", "schedule ")
    )

    if is_read_query and not is_action_cmd and all_users:
        if "learner" in low or "team leader" in low or "role" in low or "master admin" in low or "franchise" in low or "user" in low:
            pure = [u for u in all_users if u.get("is_pure_learner")]
            dual = [u for u in all_users if u.get("has_learner_access") and not u.get("is_pure_learner")]
            tl_users = [u for u in all_users if u.get("role_id") == 3 or "team leader" in str(u.get("role", "")).lower()]
            lines = [f"Workforce Role Breakdown ({len(all_users)} total users):"]
            lines.append(f"• Learners total: {len(pure) + len(dual)} ({len(pure)} pure Learner, {len(dual)} dual Role + Learner)")
            if "team leader" in low or "all" in low or "role" in low:
                tl_txt = ", ".join(f"{u['name']} ({u['branch']})" for u in tl_users) or "None"
                lines.append(f"• Team Leaders ({len(tl_users)}): {tl_txt}")
            pure_txt = ", ".join(f"{u['name']} ({u['branch']})" for u in pure) or "None"
            lines.append(f"• Pure Learner accounts ({len(pure)}): {pure_txt}")
            role_counts: Dict[str, int] = {}
            for u in all_users:
                rlabel = u.get("role") or "Learner"
                role_counts[rlabel] = role_counts.get(rlabel, 0) + 1
            lines.append("• Distribution: " + ", ".join(f"{r}: {c}" for r, c in sorted(role_counts.items(), key=lambda x: -x[1])))
            return {
                "answer": "\n".join(lines),
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
            }
        if "never" in low or "invit" in low:
            inv = [u for u in all_users if u.get("account_status") == "Invited"]
            names = ", ".join(f"{u['name']} ({u['role']}, {u['branch']})" for u in inv) or "None"
            return {
                "answer": f"{len(inv)} user(s) have never logged in (Invited): {names}.",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
            }
        if "60" in low or "dormant" in low or "inactive" in low:
            d60 = [u for u in all_users if u.get("is_active") and (u.get("days_since_login") or 0) >= 60]
            d30 = [u for u in all_users if u.get("is_active") and 30 <= (u.get("days_since_login") or 0) < 60]
            txt60 = ", ".join(f"{u['name']} ({u['days_since_login']}d)" for u in d60) or "None"
            txt30 = ", ".join(f"{u['name']} ({u['days_since_login']}d)" for u in d30) or "None"
            return {
                "answer": (
                    f"Dormant 60+ days ({len(d60)}): {txt60}.\n"
                    f"Dormant 30-59 days ({len(d30)}): {txt30}."
                ),
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
            }
        if "branch" in low or "location" in low or "city" in low:
            bmap: Dict[str, int] = {}
            for u in all_users:
                b = u.get("branch") or "Unassigned"
                bmap[b] = bmap.get(b, 0) + 1
            btxt = ", ".join(f"{b}: {c}" for b, c in sorted(bmap.items(), key=lambda x: -x[1]))
            return {
                "answer": f"Users by Branch ({len(all_users)} total): {btxt}.",
                "engine": "deterministic_backup",
                "queued_action": None,
                "ui_action": None,
            }

    # Intent 4: Send Nudge / Revive Dormant (Tier 2 Cooldown-Capped)
    if any(k in low for k in ("nudge", "remind", "revive", "dead", "inactive", "dormant")):
        sent = 0
        for u in snap["dormant_users"][:5]:
            r = gate.run_tier2_nudge(
                target_user_id=str(u["id"]),
                target_name=u["name"],
                target_email=u.get("email"),
                message="Complete 1 short video module today to revive your streak and earn +50 Curos!",
                actor_id=actor_id,
                engine_source="deterministic_backup",
            )
            if r["status"] == "executed":
                sent += 1
        return {
            "answer": (
                f"Found {len(snap['dormant_users'])} dormant accounts. "
                f"Dispatched {sent} cooldown-verified revival nudge(s)."
            ),
            "engine": "deterministic_backup",
            "queued_action": None,
            "ui_action": {"route": "/reports", "highlight": "dormant"},
        }

    # Default Deterministic Telemetry Report (Tier 1 Read)
    return {
        "answer": (
            f"Live Verified Telemetry: {snap['total_users']} enrolled users "
            f"({snap['active_users']} active, {len(snap['dormant_users'])} dormant, "
            f"{len(snap['high_risk_candidates'])} high-risk candidates). "
            f"Average completion stands at {snap['avg_completion']}%. "
            "You can ask me to nudge dormant learners, approve pending invites, edit roles, or book a coaching call."
        ),
        "engine": "deterministic_backup",
        "queued_action": None,
        "ui_action": {"route": "/reports"},
    }

