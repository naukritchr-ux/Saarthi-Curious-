import os
import json
import smtplib
from email.message import EmailMessage
from datetime import datetime
from typing import List, Optional, Dict, Any

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models import UserNotification, User
from schemas import (
    UserNotificationResponse,
    NotificationCountResponse,
)
from auth import get_current_user
from routes.notification_helpers import (
    resolve_user_notification_context,
    render_notification_placeholders,
)
from services.ai.model_router import async_httpx_groq_with_failover

load_dotenv()

router = APIRouter(tags=["Notifications"])

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")

# Hardcoded default sender and 16-character Google App Password
DEFAULT_GMAIL_SENDER = "anujjadhv3558@gmail.com"
DEFAULT_GMAIL_APP_PASSWORD = "dpuhvnwmbzgjegmy"


def _get_active_smtp_config():
    """Reload environment and return sanitized SMTP credentials with hardcoded default fallback."""
    load_dotenv(override=True)
    sender_email = (
        os.getenv("GMAIL_SENDER_EMAIL")
        or os.getenv("GMAIL_USER")
        or os.getenv("SMTP_USERNAME")
        or os.getenv("SMTP_USER")
        or DEFAULT_GMAIL_SENDER
    ).strip()
    app_password = (
        os.getenv("GMAIL_APP_PASSWORD")
        or os.getenv("SMTP_PASSWORD")
        or os.getenv("MAIL_PASSWORD")
        or DEFAULT_GMAIL_APP_PASSWORD
    ).replace(" ", "").strip()
    host = os.getenv("SMTP_HOST") or "smtp.gmail.com"
    try:
        port = int(os.getenv("SMTP_PORT") or "587")
    except ValueError:
        port = 587
    return sender_email, app_password, host, port


# ============================================================================
# PYDANTIC SCHEMAS
# ============================================================================
class GroqSuggestRequest(BaseModel):
    mode: str = "universal"  # 'universal' | 'one_to_one'
    model_instructions: str = ""
    learner: Optional[Dict[str, Any]] = None
    telemetry: Optional[Dict[str, Any]] = None


class SendMailRequest(BaseModel):
    subject: str
    message: str
    recipient_emails: List[str]
    recipient_name: Optional[str] = "Learner"


class SmtpConfigRequest(BaseModel):
    sender_email: str
    app_password: str
    smtp_host: Optional[str] = "smtp.gmail.com"
    smtp_port: Optional[int] = 587


# Alias for backward compatibility
SendGmailRequest = SendMailRequest


# ============================================================================
# IN-APP NOTIFICATIONS (For Header NotificationBell.jsx)
# ============================================================================
@router.get("")
@router.get("/")
@router.get("/notifications")
@router.get("/notifications/")
def get_notifications(
    current_user: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all notifications of logged-in user."""
    user = db.query(User).filter(
        (User.user_id == current_user) | (User.email == str(current_user))
    ).first()

    if not user:
        return []

    notifications = (
        db.query(UserNotification)
        .filter(UserNotification.user_id == user.user_id)
        .order_by(UserNotification.sent_at.desc())
        .limit(50)
        .all()
    )

    base_ctx = resolve_user_notification_context(user, db)
    program_ids = {n.program_id for n in notifications if n.program_id}
    programs_map = {}
    if program_ids:
        from models import Program
        for p in db.query(Program).filter(Program.id.in_(program_ids)).all():
            programs_map[p.id] = p.name

    rendered = []
    for notif in notifications:
        ctx = base_ctx
        if notif.program_id and notif.program_id in programs_map:
            ctx = {
                **base_ctx,
                "program": programs_map[notif.program_id],
                "program_name": programs_map[notif.program_id],
                "programname": programs_map[notif.program_id],
            }
        rendered.append(
            {
                "id": notif.id,
                "user_id": notif.user_id,
                "script_id": notif.script_id,
                "program_id": notif.program_id,
                "retention_quiz_id": notif.retention_quiz_id,
                "application_check_id": notif.application_check_id,
                "title": render_notification_placeholders(notif.title, ctx),
                "message": render_notification_placeholders(notif.message, ctx),
                "notification_type": notif.notification_type,
                "is_read": bool(notif.is_read),
                "sent_at": notif.sent_at,
                "role_id": user.role_id,
            }
        )

    return rendered


@router.get(
    "/unread-count",
    response_model=NotificationCountResponse
)
@router.get(
    "/notifications/unread-count",
    response_model=NotificationCountResponse
)
def unread_count(
    current_user: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get count of unread notifications for the user."""
    user = db.query(User).filter(
        (User.user_id == current_user) | (User.email == str(current_user))
    ).first()

    if not user:
        return NotificationCountResponse(unread_count=0)

    count = (
        db.query(UserNotification)
        .filter(
            UserNotification.user_id == user.user_id,
            UserNotification.is_read == False
        )
        .count()
    )
    return NotificationCountResponse(unread_count=count)


@router.put("/{notification_id}/read")
@router.put("/notifications/{notification_id}/read")
def mark_as_read(
    notification_id: int,
    current_user: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark a notification as read."""
    user = db.query(User).filter(
        (User.user_id == current_user) | (User.email == str(current_user))
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    notification = (
        db.query(UserNotification)
        .filter(
            UserNotification.id == notification_id,
            UserNotification.user_id == user.user_id
        )
        .first()
    )

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}


@router.put("/mark-all-read")
@router.put("/notifications/mark-all-read")
def mark_all_read(
    current_user: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark all notifications as read for current user."""
    user = db.query(User).filter(
        (User.user_id == current_user) | (User.email == str(current_user))
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.query(UserNotification).filter(
        UserNotification.user_id == user.user_id,
        UserNotification.is_read == False
    ).update({"is_read": True})

    db.commit()
    return {"message": "All notifications marked as read"}


@router.delete("/{notification_id}")
@router.delete("/notifications/{notification_id}")
def delete_notification(
    notification_id: int,
    current_user: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a notification."""
    user = db.query(User).filter(
        (User.user_id == current_user) | (User.email == str(current_user))
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    notification = (
        db.query(UserNotification)
        .filter(
            UserNotification.id == notification_id,
            UserNotification.user_id == user.user_id
        )
        .first()
    )

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    db.delete(notification)
    db.commit()
    return {"message": "Notification deleted successfully"}


# ============================================================================
# 1. AI ASSISTANCE SUGGESTIONS VIA GROQ
# ============================================================================
@router.post("/notifications/groq-suggest")
@router.post("/groq-suggest")
async def generate_ai_assistance_suggestions(payload: GroqSuggestRequest):
    """
    Analyzes live learner or cohort telemetry and returns 2 concise Morning & Evening
    nudge suggestions for the AI Assistance panel.
    """
    api_key = os.getenv("GROQ_API_KEY", "").strip() or GROQ_API_KEY
    model = os.getenv("GROQ_MODEL", "").strip() or GROQ_MODEL
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="GROQ_API_KEY not configured; using frontend fallback.",
        )

    system_prompt = (
        "You are Saarthi Curious AI Assistance. "
        f"Admin Instruction: {payload.model_instructions}\n"
        "IMPORTANT: Never output literal placeholder brackets like {{name}}, {{streak}}, or {{program}}. "
        "Use the actual learner/program names from context, or clean natural copy.\n"
        'Return ONLY a valid JSON object matching this exact schema: '
        '{"suggestions": ['
        '{"id": "1", "slot": "morning", "title": "...", "message": "..."}, '
        '{"id": "2", "slot": "evening", "title": "...", "message": "..."}'
        "]}"
    )

    user_context = (
        f"Mode: {payload.mode}\n"
        f"Selected Learner: {json.dumps(payload.learner)}\n"
        f"Cohort Telemetry: {json.dumps(payload.telemetry)}\n"
        "Respond with valid JSON containing the 'suggestions' array."
    )

    try:
        data = await async_httpx_groq_with_failover(
            api_key=api_key,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_context},
            ],
            temperature=0.5,
            max_tokens=600,
            response_format={"type": "json_object"},
            preferred_model=model,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Groq AI error: {exc}")

    content = data["choices"][0]["message"]["content"] or ""
    import re as _re
    clean = _re.sub(r"<think>.*?</think>", "", content, flags=_re.DOTALL).strip()
    if clean.startswith("```json"):
        clean = clean[7:]
    elif clean.startswith("```"):
        clean = clean[3:]
    if clean.endswith("```"):
        clean = clean[:-3]
    clean = clean.strip()
    match = _re.search(r"\{.*\}", clean, _re.DOTALL)
    if match:
        clean = match.group(0)
    parsed = json.loads(clean)
    suggestions = parsed.get("suggestions", [])
    learner_obj = payload.learner or {}
    telem_obj = payload.telemetry or {}
    fallback_name = (learner_obj.get("name") or "Learner").strip()
    ctx = {
        "name": fallback_name,
        "full_name": fallback_name,
        "first_name": fallback_name.split()[0] if fallback_name else "Learner",
        "streak": str(learner_obj.get("streak_days") or 0),
        "streak_days": str(learner_obj.get("streak_days") or 0),
        "program": learner_obj.get("program_name") or telem_obj.get("topProgram") or "your active program",
        "program_name": learner_obj.get("program_name") or telem_obj.get("topProgram") or "your active program",
        "curos": str(learner_obj.get("curos") or 0),
    }
    for s in suggestions:
        if isinstance(s, dict):
            s["title"] = render_notification_placeholders(s.get("title"), ctx)
            s["message"] = render_notification_placeholders(s.get("message"), ctx)
    return {"suggestions": suggestions}


# ============================================================================
# 2. SMTP GMAIL DISPATCHER & IN-APP NOTIFICATION RECORDER
# ============================================================================
@router.get("/notifications/smtp-status")
@router.get("/smtp-status")
def get_smtp_status():
    """Returns the current SMTP setup status (masked for security)."""
    sender, password, host, port = _get_active_smtp_config()
    is_configured = bool(sender and password)
    masked_pass = (
        f"{password[:2]}••••••••{password[-2:]}"
        if len(password) >= 4
        else ("••••••••" if password else "")
    )
    return {
        "configured": is_configured,
        "sender_email": sender or DEFAULT_GMAIL_SENDER,
        "has_password": bool(password),
        "masked_password": masked_pass,
        "host": host,
        "port": port,
    }


@router.post("/notifications/configure-smtp")
@router.post("/configure-smtp")
def configure_smtp(payload: SmtpConfigRequest):
    """
    Verifies and persists Gmail SMTP credentials directly to backend/.env.
    Performs a live test login against smtp.gmail.com:587 before saving.
    """
    clean_sender = payload.sender_email.strip()
    clean_pass = payload.app_password.replace(" ", "").strip()
    host = payload.smtp_host or "smtp.gmail.com"
    port = payload.smtp_port or 587

    if not clean_sender or "@" not in clean_sender:
        raise HTTPException(
            status_code=400,
            detail="A valid sender email address is required (e.g. anujjadhv3551@gmail.com).",
        )
    if not clean_pass:
        raise HTTPException(
            status_code=400,
            detail="Google App Password cannot be empty.",
        )

    # 1. Live authentication verification test
    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=12) as test_server:
                test_server.login(clean_sender, clean_pass)
        else:
            with smtplib.SMTP(host, port, timeout=12) as test_server:
                test_server.starttls()
                test_server.login(clean_sender, clean_pass)
    except smtplib.SMTPAuthenticationError as auth_err:
        raise HTTPException(
            status_code=400,
            detail=f"Google rejected login: Username and password not accepted. Make sure you enable 2-Step Verification and use a 16-character App Password (https://myaccount.google.com/apppasswords). Details: {auth_err}",
        )
    except Exception as ex:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to connect to SMTP server {host}:{port}: {ex}",
        )

    # 2. Update current process environment
    os.environ["GMAIL_SENDER_EMAIL"] = clean_sender
    os.environ["GMAIL_USER"] = clean_sender
    os.environ["GMAIL_FROM_EMAIL"] = clean_sender
    os.environ["GMAIL_APP_PASSWORD"] = clean_pass
    os.environ["SMTP_HOST"] = host
    os.environ["SMTP_PORT"] = str(port)

    # 3. Persist to backend/.env file
    env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
    try:
        if os.path.exists(env_path):
            with open(env_path, "r", encoding="utf-8") as f:
                content = f.read()

            import re
            def _upsert(key: str, val: str, text: str) -> str:
                if re.search(rf"^{key}=.*$", text, flags=re.MULTILINE):
                    return re.sub(rf"^{key}=.*$", f"{key}={val}", text, flags=re.MULTILINE)
                return text + f"\n{key}={val}"

            content = _upsert("GMAIL_SENDER_EMAIL", clean_sender, content)
            content = _upsert("GMAIL_USER", clean_sender, content)
            content = _upsert("GMAIL_FROM_EMAIL", clean_sender, content)
            content = _upsert("GMAIL_APP_PASSWORD", clean_pass, content)
            content = _upsert("SMTP_HOST", host, content)
            content = _upsert("SMTP_PORT", str(port), content)

            with open(env_path, "w", encoding="utf-8") as f:
                f.write(content)
    except Exception as file_ex:
        print(f"Warning: could not write to .env file: {file_ex}")

    return {
        "status": "success",
        "message": f"Verified! Logged into {host} as {clean_sender}.",
        "sender_email": clean_sender,
    }


@router.post("/notifications/send-mail")
@router.post("/send-mail")
@router.post("/notifications/send-gmail")
@router.post("/send-gmail")
def send_notification_mail(payload: SendMailRequest, db: Session = Depends(get_db)):
    """
    Sends real HTML emails via Gmail SMTP (smtp.gmail.com:587) when 'Send Mail' is clicked.
    Also creates in-app UserNotification rows for matched users in Supabase.
    """
    sender_email, app_password, host, port = _get_active_smtp_config()

    # In-app notification creation + personalized message cache per recipient
    in_app_count = 0
    recipient_content: Dict[str, tuple[str, str]] = {}
    if db:
        for email_addr in payload.recipient_emails:
            if not email_addr or "@" not in email_addr:
                continue
            clean_email = email_addr.strip().lower()
            u = db.query(User).filter(func.lower(User.email) == clean_email).first()
            if u:
                ctx = resolve_user_notification_context(u, db)
                rendered_subject = render_notification_placeholders(payload.subject, ctx)
                rendered_message = render_notification_placeholders(payload.message, ctx)
                recipient_content[clean_email] = (rendered_subject, rendered_message)
                try:
                    notif = UserNotification(
                        user_id=u.user_id,
                        title=rendered_subject,
                        message=rendered_message,
                        is_read=False,
                        sent_at=datetime.utcnow()
                    )
                    db.add(notif)
                    in_app_count += 1
                except Exception as ex:
                    print(f"Error recording UserNotification for {u.user_id}: {ex}")
            else:
                fallback_ctx = {
                    "name": payload.recipient_name or "Learner",
                    "first_name": (payload.recipient_name or "Learner").split()[0],
                    "streak": "0",
                    "program": "your active program",
                }
                recipient_content[clean_email] = (
                    render_notification_placeholders(payload.subject, fallback_ctx),
                    render_notification_placeholders(payload.message, fallback_ctx),
                )

        try:
            db.commit()
        except Exception:
            db.rollback()

    effective_sender = sender_email or DEFAULT_GMAIL_SENDER
    effective_password = app_password or DEFAULT_GMAIL_APP_PASSWORD

    if not effective_password:
        raise HTTPException(
            status_code=400,
            detail="Gmail App Password is not configured in backend/.env.",
        )

    sent_recipients = []

    try:
        if port == 465:
            server = smtplib.SMTP_SSL(host, port, timeout=20)
        else:
            server = smtplib.SMTP(host, port, timeout=20)
            server.starttls()

        with server:
            server.login(effective_sender, effective_password)

            for email_addr in payload.recipient_emails:
                if not email_addr or "@" not in email_addr:
                    continue

                clean_email = email_addr.strip().lower()
                subj_out, msg_out = recipient_content.get(
                    clean_email, (payload.subject, payload.message)
                )

                msg = EmailMessage()
                msg["Subject"] = subj_out
                msg["From"] = f"Saarthi Curious <{effective_sender}>"
                msg["To"] = email_addr
                msg.set_content(msg_out)
                msg.add_alternative(
                    f"""
                    <div style="font-family:sans-serif; background:#F8F4EA; padding:26px; border-radius:16px; color:#1C1917; border:1px solid #E5DEC9;">
                      <div style="font-size:11px; font-weight:800; letter-spacing:0.15em; color:#0284C7; text-transform:uppercase;">
                        Saarthi Curious • Learning Nudge
                      </div>
                      <h2 style="margin:10px 0 12px 0; color:#1C1917;">{subj_out}</h2>
                      <p style="font-size:14px; line-height:1.6; color:#3F3A32; background:#FFFDF9; padding:16px; border-radius:12px; border:1px solid #E5DEC9;">
                        {msg_out}
                      </p>
                      <a href="http://localhost:5173" style="display:inline-block; margin-top:14px; padding:10px 20px; background:#0284C7; color:#FFFFFF; text-decoration:none; font-weight:800; font-size:12px; border-radius:10px;">
                        Continue Learning →
                      </a>
                    </div>
                    """,
                    subtype="html",
                )
                server.send_message(msg)
                sent_recipients.append(email_addr)

    except smtplib.SMTPAuthenticationError as auth_err:
        raise HTTPException(
            status_code=401,
            detail=f"Google rejected Gmail login. Please verify your 16-character App Password at https://myaccount.google.com/apppasswords ({auth_err})",
        )
    except Exception as ex:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to dispatch email via SMTP ({host}:{port}): {ex}",
        )

    return {
        "status": "sent",
        "sent_count": len(sent_recipients),
        "recipients": sent_recipients,
        "in_app_count": in_app_count,
    }
