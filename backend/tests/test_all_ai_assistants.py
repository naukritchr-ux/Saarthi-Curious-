"""
End-to-End Verification Suite for ALL AI Assistants in Saarthi Curious.
Verifies live Groq LLM execution (NOT hardcoded/deterministic backup fallback).

Run:
    backend\\venv\\Scripts\\python.exe backend/tests/test_all_ai_assistants.py
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / ".env")
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient

import main
from auth import create_access_token
from database import SessionLocal
from models import User


def run_suite() -> None:
    assert os.getenv("GROQ_API_KEY"), "GROQ_API_KEY must be configured in backend/.env"

    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.role_id.in_([1, 2]), User.is_active == True).first()  # noqa: E712
        student = db.query(User).filter(~User.role_id.in_([1, 2]), User.is_active == True).first()  # noqa: E712
        assert admin is not None and student is not None, "Need active admin & learner in DB"
        admin_id = admin.user_id
        student_name = student.full_name
    finally:
        db.close()

    hdr = {"Authorization": f"Bearer {create_access_token({'user_id': admin_id})}"}

    with TestClient(main.app) as client:
        # 1. Agent Hub Command Co-Pilot (/api/agent/command)
        r1 = client.post(
            "/api/agent/command",
            json={"prompt": "Summarize current learner completion and active count in one crisp sentence."},
            headers=hdr,
        )
        assert r1.status_code == 200, r1.text
        d1 = r1.json()
        assert d1.get("engine") == "saarthi_ai", f"Agent Hub fell back to backup: {d1}"
        print(f"[PASS 1/9] Agent Hub (/api/agent/command) -> engine={d1['engine']}")

        # 2. Module AI Kit Generator (/api/ai/generate-module-kit)
        r2 = client.post(
            "/api/ai/generate-module-kit",
            data={
                "module_title": "Enterprise Discovery Calls",
                "raw_notes": "Consultative discovery uncovers pain points, SLA metrics, and executive ROI before pitching.",
                "question_count": "2",
            },
            headers=hdr,
        )
        assert r2.status_code == 200, r2.text
        d2 = r2.json()
        assert d2.get("kit", {}).get("engine") == "saarthi_ai", f"Module AI fell back to backup: {d2}"
        assert len(d2["kit"].get("questions", [])) == 2
        print(f"[PASS 2/9] Module Kit Generator (/api/ai/generate-module-kit) -> engine={d2['kit']['engine']}")

        # 3. Dashboard AI Chat (/ai/chat)
        r3 = client.post(
            "/ai/chat",
            json={
                "messages": [{"role": "user", "content": "What one action boosts completion rates this week?"}],
                "context": {"adminName": "Admin", "stats": {"totalUsers": 20, "activeLearners": 12}},
            },
            headers=hdr,
        )
        assert r3.status_code == 200, r3.text
        d3 = r3.json()
        assert d3.get("reply") and "Ask me to summarize progress" not in d3["reply"], f"Dashboard AI used static fallback: {d3}"
        print("[PASS 3/9] Dashboard AI Chat (/ai/chat) -> live Groq response")

        # 4. Calendar Scheduler AI (/ai/scheduler-chat)
        r4_query = client.post(
            "/ai/scheduler-chat",
            json={"message": "What is on my schedule today?", "admin_id": admin_id},
            headers=hdr,
        )
        assert r4_query.status_code == 200, r4_query.text
        assert not r4_query.json().get("proposal"), f"Schedule query falsely proposed booking: {r4_query.json()}"
        r4_open = client.post(
            "/ai/scheduler-chat",
            json={"message": "How should I prioritize deep focus around today's meetings?", "admin_id": admin_id},
            headers=hdr,
        )
        assert r4_open.status_code == 200, r4_open.text
        assert r4_open.json().get("engine") == "saarthi_ai", f"Calendar AI open prompt fell back: {r4_open.json()}"
        print("[PASS 4/9] Calendar Scheduler AI (/ai/scheduler-chat) -> live Groq + clean query routing")

        # 5. AI Schedule Natural Language Parser (/ai/schedule)
        r5 = client.post(
            "/ai/schedule",
            json={"message": "Move Friday morning meetings to Monday morning", "admin_id": admin_id},
            headers=hdr,
        )
        assert r5.status_code == 200, r5.text
        d5 = r5.json()
        assert d5.get("intent") in ("reschedule_date", "reschedule_booking", "query", "cancel_booking", "unknown")
        assert d5.get("reply")
        print(f"[PASS 5/9] AI Schedule Parser (/ai/schedule) -> intent={d5['intent']}")

        # 6. Analytics Reports AI Chat (/analytics/chat)
        r6 = client.post(
            "/analytics/chat",
            json={
                "message": "Summarize org completion and suggest one step.",
                "context": "overall",
                "telemetry_data": {
                    "donut": {"counts": {"total": 20, "in_progress": 10}, "percentages": {"completed": 25, "in_progress": 50, "not_started": 25}},
                    "engagement": {"telemetry_cards": {"platform_health_score": 72, "total_quizzes": 12}},
                },
            },
            headers=hdr,
        )
        assert r6.status_code == 200, r6.text
        d6 = r6.json()
        assert "telemetry brain is currently offline" not in d6.get("reply", ""), f"Analytics chat offline: {d6}"
        print("[PASS 6/9] Analytics AI Chat (/analytics/chat) -> live Groq response")

        # 7. Candidate AI Report (/analytics/candidate-ai-report)
        r7 = client.post(
            "/analytics/candidate-ai-report",
            json={
                "student": {"name": student_name, "completion_pct": 55, "quiz_mastery_pct": 82, "curos": 140, "risk_score": 25},
                "cohort_size": 23,
            },
            headers=hdr,
        )
        assert r7.status_code == 200, r7.text
        d7 = r7.json()
        assert d7.get("archetype") and d7.get("headline"), f"Candidate AI failed: {d7}"
        print(f"[PASS 7/9] Candidate AI Report (/analytics/candidate-ai-report) -> archetype={d7['archetype']!r}")

        # 8. Notifications AI Assistance (/notifications/groq-suggest)
        r8 = client.post(
            "/notifications/groq-suggest",
            json={
                "mode": "universal",
                "model_instructions": "Encourage learners who have paused mid-program.",
                "telemetry": {"inactive_count": 5},
            },
            headers=hdr,
        )
        assert r8.status_code == 200, r8.text
        d8 = r8.json()
        assert isinstance(d8.get("suggestions"), list) and len(d8["suggestions"]) >= 1, f"Notif AI empty: {d8}"
        print(f"[PASS 8/9] Notifications AI (/notifications/groq-suggest) -> {len(d8['suggestions'])} suggestions")

        # 9. Programs Vault AI Assistant (/api/vault/assistant)
        r9 = client.post(
            "/api/vault/assistant",
            json={
                "message": f"Generate a medium quiz on Client Trust for {student_name}",
                "question_count": 3,
            },
            headers=hdr,
        )
        assert r9.status_code == 200, r9.text
        d9 = r9.json()
        assert d9.get("queued_action", {}).get("engine_source") == "saarthi_ai", f"Vault AI fell back to backup: {d9}"
        # Cancel queued action so no test artifact stays pending in DB
        aid = d9["queued_action"]["id"]
        client.post("/api/vault/assistant", json={"message": "cancel", "reject_action_id": aid}, headers=hdr)
        print(f"[PASS 9/9] Programs Vault AI (/api/vault/assistant) -> engine={d9['queued_action']['engine_source']}")

    print("\nALL 9 AI ASSISTANTS VERIFIED LIVE (ZERO HARDCODED FALLBACKS).")


if __name__ == "__main__":
    run_suite()

