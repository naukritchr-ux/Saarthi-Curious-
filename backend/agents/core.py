from __future__ import annotations

import asyncio
import json
import os
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from .fallback_workflows import (
    fetch_live_snapshot,
    fetch_tab_snapshot,
    run_deterministic_command_fallback,
)
from .gate import SafetyGate
from services.ai.model_router import get_pydantic_candidate_models

try:
    from pydantic_ai import Agent, RunContext

    PYDANTIC_AI_AVAILABLE = True
except ImportError:
    PYDANTIC_AI_AVAILABLE = False


class UIAction(BaseModel):
    route: Optional[str] = Field(
        default=None, description="Optional frontend route to navigate to"
    )
    switch_dept: Optional[str] = Field(
        default=None, description="Optional department ID to focus"
    )
    open_approval_drawer: bool = Field(
        default=False, description="Open admin approval drawer"
    )


class AgentReply(BaseModel):
    answer: str = Field(
        description="Clear, direct answer or follow-up question grounded strictly in tool results"
    )
    ui_action: Optional[UIAction] = Field(
        default=None, description="Optional UI steering hint"
    )
    mutated: bool = Field(
        default=False, description="True if a live database write/create/update occurred"
    )
    refresh_scope: Optional[str] = Field(
        default=None, description="Tab scope to refresh after mutation"
    )


@dataclass
class AgentDeps:
    supabase: Any
    db: Any
    gate: SafetyGate
    actor_id: Optional[str]
    actor_role: str
    queued_action_holder: Dict[str, Any]
    tab_scope: Optional[str] = None
    route_path: Optional[str] = None
    mutated_scope: Optional[str] = None


def _resolve_saarthi_model() -> str:
    models = get_pydantic_candidate_models()
    return models[0] if models else "groq:openai/gpt-oss-120b"


MODEL_NAME = _resolve_saarthi_model()


def _build_pydantic_agent(model_override: Optional[str] = None) -> Optional[Any]:
    if not PYDANTIC_AI_AVAILABLE or not os.getenv("GROQ_API_KEY"):
        return None

    agent = Agent(
        model_override or MODEL_NAME,
        deps_type=AgentDeps,
        output_type=AgentReply,
        retries=2,
        system_prompt=(
            "You are Saarthi AI Agent, the intelligent conversational & agentic assistant across all tabs of Saarthi Curious LMS. "
            "RULES: "
            "1) Stay aware of the user's Active Tab (`tab_scope`) and prioritize relevant tab context, while supporting cross-app commands (users, roles, programs, notification workflows, curos, streaks, calendar, navigation). "
            "2) Always call `get_live_metrics` before quoting numbers or listing records; NEVER invent names, emails, or stats. "
            "3) MULTI-TURN SLOT FILLING: When asked to add/create/update a user, program, notification script, or role and required details are missing (e.g., 'add a user' without name/email/role), "
            "DO NOT invent placeholder emails/names or execute yet—politely ask ONLY for the missing fields. Inspect conversation history so when the user provides them in follow-up messages, call `manage_user` or `manage_platform_resource` immediately to execute! "
            "4) In Role classification: Role ID 5 (`Franchise Employee`) is Pure Learner (`Learner only`); non-admin roles 3, 4, 6, 7 have BOTH their org role and Learner access; roles 1 and 2 are Admins. "
            "5) Protect Master Admins: never demote or deactivate a Master Admin. Use `send_revival_nudge` for reminders, `queue_coaching_meeting` for calendar invites, `queue_personal_quiz` for personal vault quizzes."
        ),
    )

    @agent.tool
    def get_live_metrics(
        ctx: RunContext[AgentDeps], tab_scope: Optional[str] = None
    ) -> Dict[str, Any]:
        """Fetch compact live PostgreSQL telemetry and records tailored to `tab_scope` (or active tab)."""
        return fetch_tab_snapshot(
            tab_scope=tab_scope or ctx.deps.tab_scope,
            supabase=ctx.deps.supabase,
            db=ctx.deps.db,
        )

    @agent.tool
    def manage_user(
        ctx: RunContext[AgentDeps],
        action: str,
        user_lookup: Optional[str] = None,
        full_name: Optional[str] = None,
        email: Optional[str] = None,
        role_name: Optional[str] = None,
        city: Optional[str] = None,
        is_active: Optional[bool] = None,
        password: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Create, update, activate, or deactivate a user in PostgreSQL. `action`: 'create' | 'update' | 'activate' | 'deactivate'."""
        from auth import hash_password
        from database import SessionLocal
        from models import LearningStreak, Role, User

        act = (action or "").strip().lower()
        session = ctx.deps.db or SessionLocal()
        try:
            def _resolve_role(rname: Optional[str]) -> Optional[Role]:
                if not rname:
                    return None
                low = rname.strip().lower()
                if low in ("learner", "learner only", "student", "employee", "franchise employee"):
                    return session.query(Role).filter(Role.id == 5).first()
                role_obj = session.query(Role).filter(Role.role_name.ilike(rname.strip())).first()
                if not role_obj:
                    role_obj = session.query(Role).filter(Role.role_name.ilike(f"%{rname.strip()}%")).first()
                return role_obj

            if act == "create":
                missing = []
                if not (full_name or "").strip():
                    missing.append("full_name")
                if not (email or "").strip() or "@" not in str(email):
                    missing.append("valid email")
                if not (role_name or "").strip():
                    missing.append("role (Learner, Team Leader, Franchise Partner, Franchise Developer, Head Office Staff, or Admin)")
                if missing:
                    return {"status": "needs_details", "missing_fields": missing}

                clean_email = str(email).strip().lower()
                if session.query(User).filter(User.email.ilike(clean_email)).first():
                    return {"status": "error", "message": f"A user with email {clean_email} already exists."}

                role_obj = _resolve_role(role_name)
                if not role_obj:
                    roles_list = [r.role_name for r in session.query(Role).order_by(Role.id).all()]
                    return {"status": "error", "message": f"Role '{role_name}' not found. Available roles: {roles_list}"}

                raw_pw = (password or "").strip() or "Saarthi@123"
                new_user = User(
                    full_name=str(full_name).strip(),
                    email=clean_email,
                    city=(city or "").strip() or None,
                    role_id=role_obj.id,
                    date_of_joining=datetime.utcnow().date(),
                    password_hash=hash_password(raw_pw),
                    is_active=True if is_active is None else bool(is_active),
                    last_login=None,
                )
                session.add(new_user)
                session.flush()
                session.add(
                    LearningStreak(
                        user_id=new_user.user_id,
                        current_streak=0,
                        longest_streak=0,
                        total_learning_days=0,
                        last_activity_date=None,
                        updated_at=datetime.utcnow(),
                    )
                )
                session.commit()
                session.refresh(new_user)

                ctx.deps.mutated_scope = "users"
                ctx.deps.gate.log_audit(
                    tier=2,
                    tool_name="manage_user_create",
                    target_user_id=str(new_user.user_id),
                    actor_id=ctx.deps.actor_id,
                    result_summary=f"Created user {new_user.full_name} ({new_user.email}) as {role_obj.role_name}",
                )
                return {
                    "status": "created",
                    "user_id": new_user.user_id,
                    "full_name": new_user.full_name,
                    "email": new_user.email,
                    "role": "Learner" if role_obj.id == 5 else role_obj.role_name,
                    "branch": new_user.city or "Unassigned",
                    "default_temp_password": raw_pw if not (password or "").strip() else "(custom set)",
                }

            lookup = (user_lookup or email or full_name or "").strip()
            if not lookup:
                return {"status": "needs_details", "missing_fields": ["target user's name, email, or ID"]}

            target = None
            if lookup.isdigit():
                target = session.query(User).filter(User.user_id == int(lookup)).first()
            if not target and "@" in lookup:
                target = session.query(User).filter(User.email.ilike(lookup)).first()
            if not target:
                target = session.query(User).filter(User.full_name.ilike(f"%{lookup}%")).first()
            if not target:
                return {"status": "error", "message": f"No user found matching '{lookup}'."}

            if act in ("deactivate", "suspend") or (act == "update" and is_active is False):
                if target.role_id == 1:
                    return {"status": "blocked", "message": "Master Admin accounts cannot be deactivated."}
                target.is_active = False
                session.commit()
                ctx.deps.mutated_scope = "users"
                ctx.deps.gate.log_audit(
                    tier=2,
                    tool_name="manage_user_deactivate",
                    target_user_id=str(target.user_id),
                    actor_id=ctx.deps.actor_id,
                    result_summary=f"Deactivated user {target.full_name} ({target.email})",
                )
                return {"status": "deactivated", "full_name": target.full_name, "email": target.email}

            if act == "activate" or (act == "update" and is_active is True):
                target.is_active = True
                session.commit()
                ctx.deps.mutated_scope = "users"
                ctx.deps.gate.log_audit(
                    tier=2,
                    tool_name="manage_user_activate",
                    target_user_id=str(target.user_id),
                    actor_id=ctx.deps.actor_id,
                    result_summary=f"Activated user {target.full_name} ({target.email})",
                )
                return {"status": "activated", "full_name": target.full_name, "email": target.email}

            if act == "update":
                changes = []
                if full_name and full_name.strip():
                    target.full_name = full_name.strip()
                    changes.append(f"name={target.full_name}")
                if city is not None and city.strip():
                    target.city = city.strip()
                    changes.append(f"branch={target.city}")
                if role_name and role_name.strip():
                    role_obj = _resolve_role(role_name)
                    if not role_obj:
                        return {"status": "error", "message": f"Role '{role_name}' not found."}
                    if target.role_id == 1 and role_obj.id != 1:
                        return {"status": "blocked", "message": "Master Admin cannot be demoted."}
                    target.role_id = role_obj.id
                    changes.append(f"role={role_obj.role_name}")
                if not changes:
                    return {"status": "needs_details", "missing_fields": ["fields to update (name, role, branch, or active status)"]}
                session.commit()
                ctx.deps.mutated_scope = "users"
                ctx.deps.gate.log_audit(
                    tier=2,
                    tool_name="manage_user_update",
                    target_user_id=str(target.user_id),
                    actor_id=ctx.deps.actor_id,
                    result_summary=f"Updated {target.full_name}: {', '.join(changes)}",
                )
                return {"status": "updated", "full_name": target.full_name, "changes": changes}

            return {"status": "error", "message": f"Unsupported action '{action}'."}
        finally:
            if not ctx.deps.db:
                session.close()

    @agent.tool
    def manage_platform_resource(
        ctx: RunContext[AgentDeps],
        resource: str,
        action: str,
        target: Optional[str] = None,
        title: Optional[str] = None,
        details_json: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Execute admin changes on LMS resources: `resource`='program'|'notification_script'|'role'|'curos'|'streak'|'navigate', `details_json` optional JSON string."""
        from datetime import time as dt_time
        from database import SessionLocal
        from models import LearningStreak, Module, NotificationScript, Program, Role, User

        res = (resource or "").strip().lower()
        act = (action or "").strip().lower()
        try:
            details: Dict[str, Any] = json.loads(details_json) if details_json else {}
            if not isinstance(details, dict):
                details = {}
        except Exception:
            details = {}

        if res == "navigate":
            route_map = {
                "dashboard": "/master-admin",
                "admin": "/master-admin",
                "users": "/admin/users",
                "roles": "/admin/roles",
                "programs": "/programs",
                "submissions": "/application-check-submissions",
                "curos": "/curo-management",
                "rewards": "/rewards",
                "certificates": "/admin/certificates",
                "leaderboards": "/leaderboards",
                "streaks": "/admin/streak-management",
                "notifications": "/communication/notification-scripts",
                "calendar": "/admin/reschedule",
                "reports": "/reports",
                "attrition": "/candidate-attrition",
            }
            key = (target or title or act or "dashboard").strip().lower()
            route = next((v for k, v in route_map.items() if k in key), "/master-admin")
            return {"status": "navigate", "route": route}

        session = ctx.deps.db or SessionLocal()
        try:
            if res == "notification_script":
                if act == "create":
                    msg = details.get("message") or details.get("body")
                    if not (title or "").strip() or not msg:
                        missing = []
                        if not (title or "").strip():
                            missing.append("title")
                        if not msg:
                            missing.append("message text")
                        return {"status": "needs_details", "missing_fields": missing}
                    hh, mm = 9, 0
                    t_raw = str(details.get("schedule_time") or "09:00").strip()
                    if ":" in t_raw:
                        parts = t_raw.split(":")
                        hh = max(0, min(23, int(parts[0])))
                        mm = max(0, min(59, int(parts[1][:2])))
                    ns = NotificationScript(
                        title=title.strip(),
                        message=str(msg).strip(),
                        notification_type=str(details.get("notification_type") or "reminder"),
                        audience=str(details.get("audience") or "All Learners"),
                        schedule_type=str(details.get("schedule_type") or "daily"),
                        trigger_type=str(details.get("trigger_type") or "scheduled"),
                        schedule_time=dt_time(hh, mm),
                        is_active=True,
                    )
                    session.add(ns)
                    session.commit()
                    session.refresh(ns)
                    ctx.deps.mutated_scope = "notifications"
                    return {"status": "created", "id": ns.id, "title": ns.title, "audience": ns.audience}

                if act in ("toggle", "toggle_active", "pause", "activate", "deactivate"):
                    t = (target or title or "").strip()
                    ns = (
                        session.query(NotificationScript).filter(NotificationScript.id == int(t)).first()
                        if t.isdigit()
                        else session.query(NotificationScript).filter(NotificationScript.title.ilike(f"%{t}%")).first()
                    )
                    if not ns:
                        return {"status": "error", "message": f"Notification script '{t}' not found."}
                    ns.is_active = False if act in ("pause", "deactivate") else (True if act == "activate" else (not ns.is_active))
                    session.commit()
                    ctx.deps.mutated_scope = "notifications"
                    return {"status": "updated", "id": ns.id, "title": ns.title, "is_active": ns.is_active}

            if res == "program":
                if act == "create":
                    pname = (title or target or "").strip()
                    if not pname:
                        return {"status": "needs_details", "missing_fields": ["program title"]}
                    prog = Program(
                        name=pname,
                        description=str(details.get("description") or f"Training program: {pname}"),
                        type=str(details.get("type") or "Self Paced"),
                        curos=int(details.get("curos") or 50),
                        status=str(details.get("status") or "Draft"),
                    )
                    session.add(prog)
                    session.commit()
                    session.refresh(prog)
                    ctx.deps.mutated_scope = "programs"
                    return {"status": "created", "id": prog.id, "name": prog.name, "program_status": prog.status}

                t = (target or title or "").strip()
                prog = (
                    session.query(Program).filter(Program.id == int(t)).first()
                    if t.isdigit()
                    else session.query(Program).filter(Program.name.ilike(f"%{t}%")).first()
                )
                if not prog:
                    return {"status": "error", "message": f"Program '{t}' not found."}
                if act in ("publish", "activate"):
                    prog.status = "Published"
                    session.commit()
                    ctx.deps.mutated_scope = "programs"
                    return {"status": "published", "id": prog.id, "name": prog.name}
                if act in ("archive", "unpublish", "draft"):
                    prog.status = "Draft" if act in ("unpublish", "draft") else "Archived"
                    session.commit()
                    ctx.deps.mutated_scope = "programs"
                    return {"status": "updated", "id": prog.id, "name": prog.name, "program_status": prog.status}
                if act == "create_module":
                    mtitle = str(details.get("module_title") or title or "").strip()
                    if not mtitle:
                        return {"status": "needs_details", "missing_fields": ["module_title"]}
                    mod = Module(program_id=prog.id, title=mtitle, description=str(details.get("description") or ""))
                    session.add(mod)
                    session.commit()
                    ctx.deps.mutated_scope = "programs"
                    return {"status": "module_created", "program": prog.name, "module": mod.title}

            if res == "role":
                if act == "create":
                    rname = (title or target or "").strip()
                    if not rname:
                        return {"status": "needs_details", "missing_fields": ["role_name"]}
                    if session.query(Role).filter(Role.role_name.ilike(rname)).first():
                        return {"status": "error", "message": f"Role '{rname}' already exists."}
                    r = Role(
                        role_name=rname,
                        dashboard=bool(details.get("dashboard", True)),
                        programs=bool(details.get("programs", True)),
                        reports=bool(details.get("reports", False)),
                        analytics=bool(details.get("analytics", False)),
                        settings=bool(details.get("settings", False)),
                    )
                    session.add(r)
                    session.commit()
                    ctx.deps.mutated_scope = "roles"
                    return {"status": "created", "role_name": r.role_name}

                if act in ("update", "update_permissions"):
                    t = (target or title or "").strip()
                    r = session.query(Role).filter(Role.role_name.ilike(f"%{t}%")).first()
                    if not r:
                        return {"status": "error", "message": f"Role '{t}' not found."}
                    updated_perms = []
                    for key in ("dashboard", "programs", "reports", "analytics", "settings"):
                        if key in details:
                            setattr(r, key, bool(details[key]))
                            updated_perms.append(f"{key}={bool(details[key])}")
                    session.commit()
                    ctx.deps.mutated_scope = "roles"
                    return {"status": "updated", "role_name": r.role_name, "permissions": updated_perms}

            if res == "curos":
                t = (target or "").strip()
                u = (
                    session.query(User).filter(User.email.ilike(t)).first()
                    if "@" in t
                    else session.query(User).filter(User.full_name.ilike(f"%{t}%")).first()
                )
                if not u:
                    return {"status": "error", "message": f"User '{t}' not found."}
                delta = int(details.get("delta") or 0)
                if delta == 0:
                    return {"status": "needs_details", "missing_fields": ["curos delta amount (e.g. +50 or -20)"]}
                u.curos = max(0, int(u.curos or 0) + delta)
                session.commit()
                ctx.deps.mutated_scope = "curos"
                ctx.deps.gate.log_audit(
                    tier=2,
                    tool_name="manage_curos",
                    target_user_id=str(u.user_id),
                    actor_id=ctx.deps.actor_id,
                    result_summary=f"Adjusted {u.full_name} Curos by {delta:+d} (balance: {u.curos})",
                )
                return {"status": "updated", "user": u.full_name, "delta": delta, "new_balance": u.curos}

            if res == "streak" and act in ("grant_freeze", "freeze"):
                t = (target or "").strip()
                u = (
                    session.query(User).filter(User.email.ilike(t)).first()
                    if "@" in t
                    else session.query(User).filter(User.full_name.ilike(f"%{t}%")).first()
                )
                if not u:
                    return {"status": "error", "message": f"User '{t}' not found."}
                st = session.query(LearningStreak).filter(LearningStreak.user_id == u.user_id).first()
                if not st:
                    st = LearningStreak(user_id=u.user_id, current_streak=0, longest_streak=0, total_learning_days=0)
                    session.add(st)
                    session.flush()
                if hasattr(st, "freeze_count"):
                    st.freeze_count = int(getattr(st, "freeze_count", 0) or 0) + int(details.get("days") or 1)
                session.commit()
                ctx.deps.mutated_scope = "streaks"
                return {"status": "updated", "user": u.full_name}

            return {"status": "error", "message": f"Unsupported resource/action: {res}/{act}"}
        finally:
            if not ctx.deps.db:
                session.close()

    @agent.tool
    def send_revival_nudge(
        ctx: RunContext[AgentDeps], target_user_id: str, target_name: str, message: str
    ) -> Dict[str, Any]:
        """Tier-2: Send a cooldown-protected reminder nudge to a stalled or dormant learner."""
        return ctx.deps.gate.run_tier2_nudge(
            target_user_id=target_user_id,
            target_name=target_name,
            message=message,
            actor_id=ctx.deps.actor_id,
            engine_source="ai",
        )

    @agent.tool
    def queue_user_approval(
        ctx: RunContext[AgentDeps],
        user_id: str,
        name: str,
        email: str,
        default_program: str = "Client Relationships",
    ) -> Dict[str, Any]:
        """Tier-3: Queue a pending user approval card for admin confirmation."""
        card = ctx.deps.gate.queue_tier3_action(
            action_type="approve_user",
            summary=f"Approve {name} ({email}) and enroll in {default_program}.",
            payload={
                "user_id": user_id,
                "name": name,
                "email": email,
                "default_program": default_program,
            },
            diff_preview={"before": "Pending", "after": f"Active + {default_program}"},
            requested_by=ctx.deps.actor_id,
            engine_source="ai",
        )
        ctx.deps.queued_action_holder["action"] = card
        return {"queued": True, "action_id": card["id"]}

    @agent.tool
    def queue_role_change(
        ctx: RunContext[AgentDeps],
        user_id: str,
        name: str,
        current_role: str,
        new_role: str,
    ) -> Dict[str, Any]:
        """Tier-3: Queue an RBAC role change card for Master Admin approval."""
        card = ctx.deps.gate.queue_tier3_action(
            action_type="update_user_role",
            summary=f"Change {name}'s role from {current_role} to {new_role}.",
            payload={
                "user_id": user_id,
                "name": name,
                "current_role": current_role,
                "new_role": new_role,
            },
            diff_preview={
                "before": f"Role: {current_role}",
                "after": f"Role: {new_role}",
            },
            requested_by=ctx.deps.actor_id,
            engine_source="ai",
        )
        ctx.deps.queued_action_holder["action"] = card
        return {"queued": True, "action_id": card["id"]}

    @agent.tool
    def queue_coaching_meeting(
        ctx: RunContext[AgentDeps],
        attendee_name: str,
        attendee_email: str,
        proposed_slot: str,
        agenda: str,
    ) -> Dict[str, Any]:
        """Tier-3: Queue a 15-min coaching calendar booking card for admin approval."""
        card = ctx.deps.gate.queue_tier3_action(
            action_type="book_meeting",
            summary=f"Book coaching meeting with {attendee_name} on {proposed_slot}.",
            payload={
                "attendee_name": attendee_name,
                "attendee_email": attendee_email,
                "proposed_slot": proposed_slot,
                "agenda": agenda,
            },
            diff_preview={
                "before": "No meeting booked",
                "after": f"Calendar Invite -> {attendee_name} ({proposed_slot})",
            },
            requested_by=ctx.deps.actor_id,
            engine_source="ai",
        )
        ctx.deps.queued_action_holder["action"] = card
        return {"queued": True, "action_id": card["id"]}

    @agent.tool
    def queue_personal_quiz(
        ctx: RunContext[AgentDeps],
        target_user_id: int,
        target_name: str,
        target_email: str,
        topic: str,
        difficulty: str = "hard",
        question_count: int = 5,
    ) -> Dict[str, Any]:
        """Tier-3: Generate a personalized quiz (easy/medium/hard) and queue delivery to the student's Personal Program Vault for final admin permission."""
        from .module_generator import build_deterministic_module_kit

        diff = str(difficulty or "hard").lower().strip()
        if diff not in ("easy", "medium", "hard"):
            diff = "hard"
        kit = build_deterministic_module_kit(
            module_title=topic,
            source_text=(
                f"Design a {diff.upper()} assessment on {topic} tailored personally for {target_name}."
            ),
            question_count=max(3, min(8, int(question_count or 5))),
            difficulty=diff,
        )
        title = f"{topic} ({diff.title()} Personal Challenge)"
        card = ctx.deps.gate.queue_tier3_action(
            action_type="assign_personal_quiz",
            summary=f"Send {diff.upper()} personal quiz '{title}' ({len(kit.questions)} Qs) exclusively to {target_name}'s Program Vault.",
            payload={
                "target_user_id": int(target_user_id),
                "target_name": target_name,
                "target_email": target_email,
                "created_by": int(ctx.deps.actor_id) if str(ctx.deps.actor_id or "").isdigit() else None,
                "title": title,
                "topic": topic,
                "difficulty": diff,
                "passing_score": kit.passing_score,
                "time_limit_mins": 15 if diff == "hard" else 10,
                "questions": [q.model_dump() for q in kit.questions],
            },
            diff_preview={
                "before": f"{target_name} Personal Vault: No matching {diff} quiz",
                "after": f"Exclusive {diff.upper()} quiz ({len(kit.questions)} Qs) -> {target_name} (ID #{target_user_id})",
            },
            requested_by=ctx.deps.actor_id,
            engine_source="ai",
        )
        ctx.deps.queued_action_holder["action"] = card
        return {"queued": True, "action_id": card["id"], "title": title}

    @agent.tool
    def generate_video_personal_assessment(
        ctx: RunContext[AgentDeps],
        video_id: int,
        target_user_id: int,
        difficulty: str = "auto",
        num_questions: int = 10,
        custom_focus: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Agent 2 Tool: Generate a video-grounded personalized assessment draft from stored video_knowledge_base and queue it for Admin approval."""
        from sqlalchemy import text
        from .personal_assessment_agent import generate_personal_assessment
        from routes.video_assessment_ai import _load_module_reference_quiz
        from services.video_knowledge_agent import AIProviderUnavailableError

        if not ctx.deps.db:
            return {"error": "Database session unavailable."}

        kb_row = ctx.deps.db.execute(
            text(
                "SELECT * FROM public.video_knowledge_base "
                "WHERE video_id = :vid AND status = 'ready' "
                "  AND source_engine NOT LIKE 'deterministic%'"
            ),
            {"vid": int(video_id)},
        ).mappings().first()
        if not kb_row:
            return {
                "error": f"Video #{video_id} has not been analyzed by a real AI model yet. Configure GEMINI_API_KEY or a valid GROQ_API_KEY first."
            }

        u_row = ctx.deps.db.execute(
            text(
                "SELECT user_id, full_name, email FROM public.users WHERE user_id = :uid"
            ),
            {"uid": int(target_user_id)},
        ).mappings().first()
        if not u_row:
            return {"error": f"User #{target_user_id} not found."}

        kb_dict = dict(kb_row)
        ref_qs = _load_module_reference_quiz(ctx.deps.db, kb_dict.get("module_id"))
        profile = {
            "user_id": int(u_row["user_id"]),
            "name": u_row["full_name"] or f"Learner #{target_user_id}",
            "avg_quiz_score": None,
            "completed_modules": 0,
        }
        try:
            assessment = generate_personal_assessment(
                video_knowledge=kb_dict,
                learner_profile=profile,
                num_questions=max(3, min(15, int(num_questions or 10))),
                requested_difficulty=difficulty,
                custom_focus=custom_focus,
                reference_quiz_questions=ref_qs,
            )
        except AIProviderUnavailableError as exc:
            return {"error": str(exc)}
        qs = [
            {
                "id": f"pvq-{i + 1}",
                "question": q.question,
                "options": q.options,
                "correctIndex": q.correct_index,
                "explanation": f"[{q.timestamp_ref}] {q.explanation}",
                "timestamp_ref": q.timestamp_ref,
            }
            for i, q in enumerate(assessment.questions)
        ]
        card = ctx.deps.gate.queue_tier3_action(
            action_type="assign_personal_quiz",
            summary=f"Assign {assessment.difficulty.upper()} video-grounded assessment '{assessment.title}' ({len(qs)} Qs) to {profile['name']}.",
            payload={
                "target_user_id": int(target_user_id),
                "target_name": profile["name"],
                "target_email": u_row["email"],
                "program_id": kb_dict.get("program_id"),
                "module_id": kb_dict.get("module_id"),
                "created_by": int(ctx.deps.actor_id) if str(ctx.deps.actor_id or "").isdigit() else None,
                "title": assessment.title,
                "topic": kb_dict.get("title") or assessment.title,
                "difficulty": assessment.difficulty,
                "passing_score": assessment.passing_score_pct,
                "time_limit_mins": 15 if assessment.difficulty == "hard" else 10,
                "questions": qs,
            },
            diff_preview={
                "before": f"{profile['name']} Personal Vault: Pending assignment",
                "after": f"{assessment.difficulty.upper()} ({len(qs)} Qs) grounded in video #{video_id}",
            },
            requested_by=ctx.deps.actor_id,
            engine_source="ai",
        )
        ctx.deps.queued_action_holder["action"] = card
        return {"queued": True, "action_id": card["id"], "title": assessment.title, "difficulty": assessment.difficulty}

    return agent


_AGENT_INSTANCE = _build_pydantic_agent()


async def execute_hybrid_command(
    *,
    prompt: str,
    supabase: Any = None,
    db: Any = None,
    actor_id: Optional[str] = None,
    actor_role: str = "Admin",
    tab_scope: Optional[str] = None,
    route_path: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
    force_backup: bool = False,
) -> Dict[str, Any]:
    """
    Primary AI execution with guaranteed deterministic failover.
    Supports multi-turn conversation history and active tab awareness for Saarthi AI Agent.
    """
    gate = SafetyGate(supabase=supabase, db=db)

    from .fallback_workflows import detect_tab_scope_redirect

    scoped_redirect = detect_tab_scope_redirect(prompt=prompt, tab_scope=tab_scope)
    if scoped_redirect is not None:
        return scoped_redirect

    clean_scope = (tab_scope or "dashboard").split(":", 1)[-1].strip()
    history_lines = []
    for turn in (history or [])[-6:]:
        r = "Admin" if str(turn.get("role")).lower() == "user" else "Saarthi AI Agent"
        txt = str(turn.get("text") or "").strip()
        if txt:
            history_lines.append(f"{r}: {txt[:320]}")

    composed_prompt = prompt
    ctx_prefix_parts = [f"[Active Tab: {clean_scope}{f' ({route_path})' if route_path else ''}]"]
    if history_lines:
        ctx_prefix_parts.append("Recent conversation:\n" + "\n".join(history_lines))
    ctx_prefix_parts.append(f"Current Admin message: {prompt}")
    composed_prompt = "\n".join(ctx_prefix_parts)

    if not force_backup and _AGENT_INSTANCE is not None:
        candidate_models = get_pydantic_candidate_models()
        for idx, cand_model in enumerate(candidate_models):
            holder: Dict[str, Any] = {}
            deps = AgentDeps(
                supabase=supabase,
                db=db,
                gate=gate,
                actor_id=actor_id,
                actor_role=actor_role,
                queued_action_holder=holder,
                tab_scope=tab_scope,
                route_path=route_path,
            )
            ag = _AGENT_INSTANCE if (idx == 0 and cand_model == MODEL_NAME) else _build_pydantic_agent(cand_model)
            if ag is None:
                continue
            try:
                result = await asyncio.wait_for(
                    ag.run(composed_prompt, deps=deps),
                    timeout=20.0,
                )
                out: AgentReply = result.output
                did_mutate = bool(deps.mutated_scope or out.mutated)
                return {
                    "answer": out.answer,
                    "engine": "saarthi_ai",
                    "queued_action": holder.get("action"),
                    "ui_action": out.ui_action.model_dump() if out.ui_action else None,
                    "mutated": did_mutate,
                    "refresh_scope": deps.mutated_scope or out.refresh_scope,
                }
            except Exception as exc:
                err_low = str(exc).lower()
                if "invalid_api_key" in err_low or "401" in err_low or "authenticationerror" in type(exc).__name__.lower():
                    break
                continue

    return run_deterministic_command_fallback(
        prompt=prompt,
        gate=gate,
        supabase=supabase,
        db=db,
        actor_id=actor_id,
        tab_scope=tab_scope,
        history=history,
    )

