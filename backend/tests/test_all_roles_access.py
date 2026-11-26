"""
Multi-Role RBAC & Functional Verification Suite (Roles 1..7: Admin, Staff & Users).

Run:
    backend\\venv\\Scripts\\python.exe backend/tests/test_all_roles_access.py
"""
from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient

import main
from auth import create_access_token
from database import SessionLocal
from models import User


def run_suite() -> None:
    db = SessionLocal()
    try:
        users_by_role = {}
        for rid in (1, 2, 3, 4, 5, 6, 7):
            u = db.query(User).filter(User.role_id == rid, User.is_active == True).first()  # noqa: E712
            if not u:
                u = db.query(User).filter(User.role_id == rid).first()
            assert u is not None, f"Missing seed/DB user for role_id={rid}"
            users_by_role[rid] = (u.user_id, u.full_name, u.Team_Leader_id, u.reporting_manager)
    finally:
        db.close()

    with TestClient(main.app) as client:
        for rid, (uid, name, _tl_id, _rm) in users_by_role.items():
            hdr = {"Authorization": f"Bearer {create_access_token({'user_id': uid})}"}

            # 1. Shared user endpoints (must work for EVERY active role 1..7)
            assert client.get("/notifications", headers=hdr).status_code == 200, f"Notifications 404/err for role {rid}"
            assert client.get(f"/streaks/user/{uid}", headers=hdr).status_code == 200, f"Streak failed for role {rid}"
            assert client.get("/streaks/current", headers=hdr).status_code == 200, f"Current streak failed for role {rid}"
            assert client.get(f"/certificates/user/{uid}", headers=hdr).status_code == 200, f"Certificates failed for role {rid}"
            assert client.get(f"/rewards?user_id={uid}", headers=hdr).status_code == 200, f"Rewards failed for role {rid}"
            assert client.get("/analytics/leaderboards", headers=hdr).status_code == 200, f"Leaderboards failed for role {rid}"
            assert client.get("/reports", headers=hdr).status_code == 200, f"Reports list failed for role {rid}"
            assert client.get("/reports/history", headers=hdr).status_code == 200, f"Report history failed for role {rid}"
            assert client.get(f"/reports/learner/{uid}", headers=hdr).status_code == 200, f"Self learner report failed for role {rid}"
            assert client.get("/programs", headers=hdr).status_code == 200, f"Programs failed for role {rid}"
            assert client.get("/users", headers=hdr).status_code == 200, f"Users list failed for role {rid}"

            # 2. Role-specific dashboards
            if rid in (1, 2):
                r_adm = client.get(f"/dashboard/admin/{uid}?role_id={rid}", headers=hdr)
                assert r_adm.status_code == 200, f"Admin dashboard failed for role {rid}: {r_adm.text}"
            else:
                r_lrn = client.get(f"/dashboard/learner/{uid}?role_id={rid}", headers=hdr)
                assert r_lrn.status_code == 200, f"Learner dashboard failed for role {rid}: {r_lrn.text}"
                r_adm_deny = client.get(f"/dashboard/admin/{uid}?role_id=1", headers=hdr)
                assert r_adm_deny.status_code == 403, f"Non-admin role {rid} bypassed admin dashboard!"

            if rid in (3, 6):
                r_tl = client.get(f"/dashboard/team-leader/{uid}?role_id={rid}", headers=hdr)
                assert r_tl.status_code == 200, f"Team leader dashboard failed for role {rid}: {r_tl.text}"

            if rid == 4:
                r_fp = client.get(f"/dashboard/franchisee/{uid}?role_id={rid}", headers=hdr)
                assert r_fp.status_code == 200, f"Franchisee dashboard failed for role {rid}: {r_fp.text}"

            # 3. Admin-only mutations must reject non-admins (Roles 3, 4, 5, 6, 7)
            if rid not in (1, 2):
                assert client.get("/streaks/admin", headers=hdr).status_code == 403
                assert client.get("/api/agent/tab-sync/reports", headers=hdr).status_code == 403
                assert client.get("/notification-scripts", headers=hdr).status_code == 403
                assert client.post("/curo/adjust", json={"user_id": uid, "delta": 100}, headers=hdr).status_code == 403
                assert client.put("/roles/1/permissions", json={"permission": "dashboard", "value": True}, headers=hdr).status_code == 403

                # Cross-user learner dashboard/report access for Employee (5) & Head Office Staff (7)
                if rid in (5, 7):
                    other_uid = users_by_role[3][0]
                    assert client.get(f"/dashboard/learner/{other_uid}?role_id={rid}", headers=hdr).status_code == 403
                    assert client.get(f"/reports/learner/{other_uid}", headers=hdr).status_code == 403

        print(f"PASS: All 7 roles verified ({len(users_by_role)} role cohorts checked).")


if __name__ == "__main__":
    run_suite()

