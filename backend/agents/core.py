from __future__ import annotations

import asyncio
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional

from dotenv import load_dotenv
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from .fallback_workflows import (
    fetch_live_snapshot,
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
        description="Clear, concise executive answer grounded strictly in tool results"
    )
    ui_action: Optional[UIAction] = Field(
        default=None, description="Optional UI steering hint"
    )


@dataclass
class AgentDeps:
    supabase: Any
    db: Any
    gate: SafetyGate
    actor_id: Optional[str]
    actor_role: str
    queued_action_holder: Dict[str, Any]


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
            "You are Saarthi Curious AI Operations Co-Pilot for an enterprise LMS. "
            "RULES: "
            "1) NEVER invent numbers—always call get_live_metrics first for stats. "
            "2) Use send_revival_nudge (Tier 2) for learner reminders. "
            "3) For user approvals, role changes, or booking meetings, ALWAYS call the corresponding "
            "Tier-3 queue tool so an admin can approve it in the Action Inbox. "
            "Keep answers crisp, grounded, and executive."
        ),
    )

    @agent.tool
    def get_live_metrics(ctx: RunContext[AgentDeps]) -> Dict[str, Any]:
        """Fetch live verified KPI counts, dormant users, pending invites, and high-risk candidates."""
        return fetch_live_snapshot(supabase=ctx.deps.supabase, db=ctx.deps.db)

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
    force_backup: bool = False,
) -> Dict[str, Any]:
    """
    Primary AI execution with guaranteed deterministic failover.
    If PydanticAI / Groq fails, times out (>12s), or lacks credentials,
    seamlessly falls back to `run_deterministic_command_fallback`.
    """
    gate = SafetyGate(supabase=supabase, db=db)

    from .fallback_workflows import detect_tab_scope_redirect

    scoped_redirect = detect_tab_scope_redirect(prompt=prompt, tab_scope=tab_scope)
    if scoped_redirect is not None:
        return scoped_redirect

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
            )
            ag = _AGENT_INSTANCE if (idx == 0 and cand_model == MODEL_NAME) else _build_pydantic_agent(cand_model)
            if ag is None:
                continue
            try:
                result = await asyncio.wait_for(
                    ag.run(prompt, deps=deps),
                    timeout=20.0,
                )
                out: AgentReply = result.output
                return {
                    "answer": out.answer,
                    "engine": "saarthi_ai",
                    "queued_action": holder.get("action"),
                    "ui_action": out.ui_action.model_dump() if out.ui_action else None,
                }
            except Exception:
                continue

    return run_deterministic_command_fallback(
        prompt=prompt,
        gate=gate,
        supabase=supabase,
        db=db,
        actor_id=actor_id,
        tab_scope=tab_scope,
    )

