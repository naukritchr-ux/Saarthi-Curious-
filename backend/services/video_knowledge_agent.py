from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path
from typing import List, Literal, Optional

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

try:
    from youtube_transcript_api import YouTubeTranscriptApi

    YT_TRANSCRIPT_AVAILABLE = True
except Exception:
    YouTubeTranscriptApi = None
    YT_TRANSCRIPT_AVAILABLE = False

from services.ai.model_router import get_groq_candidate_models


class AIProviderUnavailableError(RuntimeError):
    """Raised when no valid real LLM API key (Gemini or Groq) can run extraction."""


# ============================================================================
# 1. STRICT STRUCTURED KNOWLEDGE SCHEMA (WHAT AGENT 1 EXTRACTS & STORES)
# ============================================================================
class VideoChapter(BaseModel):
    timestamp: str = Field(description="Start time in MM:SS format")
    title: str
    summary: str


class ExtractedConcept(BaseModel):
    topic: str = Field(description="Clear, concise concept, rule, framework, or skill name (NOT a sentence fragment)")
    explanation: str = Field(description="Thoughtful synthesis of what the instructor teaches and why it matters")
    key_terms: List[str] = Field(default_factory=list)
    examples_used: List[str] = Field(
        default_factory=list,
        description="Real-world examples, stories, numbers, or analogies mentioned by the teacher",
    )
    timestamp_ref: str = Field(description="MM:SS where this concept is taught")
    difficulty_level: Literal["easy", "medium", "hard"] = "medium"


class VisualSlideNote(BaseModel):
    timestamp: str = Field(description="MM:SS when slide/text/diagram appears")
    on_screen_text: str = Field(
        description="Text, headings, formulas, tables, or frameworks shown visually"
    )
    visual_context: str = Field(description="What the slide/diagram illustrates")


class AssessmentSeed(BaseModel):
    topic: str = Field(description="Specific skill or principle to test")
    difficulty: Literal["easy", "medium", "hard"]
    learning_objective: str = Field(description="What decision or behavior the learner must prove they understand")
    fact_anchor: str = Field(description="Core principle from the video synthesized in clean prose (never raw caption fragments)")
    distractor_ideas: List[str] = Field(
        default_factory=list,
        description="Realistic workplace mistakes learners commonly make on this concept",
    )
    timestamp_ref: str


class VideoKnowledgeExtract(BaseModel):
    title: str = Field(description="Clean lesson title inferred from video")
    video_aim: str = Field(
        default="",
        description="Clear 2-3 sentence statement of the video's primary goal, audience, and intended behavioral shift",
    )
    key_learnings: List[str] = Field(
        default_factory=list,
        description="5-8 concrete, actionable learnings a viewer should master after watching this video",
    )
    summary: str = Field(
        description="Comprehensive 4-6 sentence executive synthesis of the lesson's message and flow"
    )
    teaching_style: str = Field(
        description="Brief note on tone/focus (e.g., practical sales coaching, emotional intelligence roleplay, SOP)"
    )
    transcript_timestamped: str = Field(
        description="Clean timestamped transcript of what the teacher says, formatted as [MM:SS] text"
    )
    chapters: List[VideoChapter] = Field(default_factory=list)
    concepts: List[ExtractedConcept] = Field(default_factory=list)
    visual_slide_notes: List[VisualSlideNote] = Field(default_factory=list)
    common_misconceptions: List[str] = Field(default_factory=list)
    assessment_seeds: List[AssessmentSeed] = Field(
        default_factory=list,
        description="15+ rich question blueprints evenly split across easy, medium, and hard difficulty",
    )
    source_engine: str = "gemini_video"


# ============================================================================
# 2. MODEL FAILOVER & HELPERS
# ============================================================================
YOUTUBE_ID_RE = re.compile(
    r"(?:youtube\.com/(?:watch\?v=|embed/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})"
)

GEMINI_VIDEO_MODELS = [
    m
    for m in [
        os.getenv("GEMINI_VIDEO_MODEL"),
        "gemini-4-hydrogen",
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
    ]
    if m
]


def is_youtube_url(url: Optional[str]) -> bool:
    return bool(url and YOUTUBE_ID_RE.search(url.strip()))


def extract_youtube_id(url: str) -> Optional[str]:
    match = YOUTUBE_ID_RE.search(url.strip())
    return match.group(1) if match else None


def canonical_youtube_url(url: str) -> str:
    vid = extract_youtube_id(url)
    if not vid:
        raise ValueError("Invalid YouTube URL.")
    return f"https://www.youtube.com/watch?v={vid}"


def _build_extraction_prompt(lesson_title: str = "", video_context_text: str = "") -> str:
    title_hint = f"Lesson context title: '{lesson_title}'.\n" if lesson_title else ""
    notes_hint = (
        f"Course notes / lesson overview:\n{video_context_text.strip()[:3000]}\n\n"
        if video_context_text and video_context_text.strip()
        else ""
    )
    return (
        f"You are Agent 1 (Deep Video Understanding Architect) for an enterprise LMS.\n{title_hint}{notes_hint}"
        "THINK deeply about what the instructor is actually trying to teach — NOT just literal words.\n"
        "Listen carefully to EVERY spoken idea AND inspect EVERY on-screen slide, diagram, formula, "
        "or caption shown visually:\n"
        "1. video_aim: Articulate the true aim/purpose of the video and what real-world behavior change it targets.\n"
        "2. key_learnings: Extract 6-8 sharp, actionable takeaways in clean professional English.\n"
        "3. concepts: Synthesize every core concept, framework, step, and teacher story/example with CLEAN titles "
        "(NEVER copy broken auto-caption fragments!).\n"
        "4. visual_slide_notes: Capture on-screen slide text, charts, or visual frameworks.\n"
        "5. common_misconceptions: Note real mistakes or traps the instructor warns against.\n"
        "6. assessment_seeds: Generate at least 15 rich, thoughtful assessment blueprints evenly distributed across:\n"
        "   - easy (5 seeds): foundational principles & core understanding\n"
        "   - medium (5 seeds): practical workplace application & judgment\n"
        "   - hard (5 seeds): nuanced scenarios, objections, edge cases & trade-offs\n"
        "   Each seed must pin to an MM:SS timestamp and describe realistic workplace distractors.\n"
        "Return strictly valid JSON matching the schema."
    )


def _run_gemini_with_failover(contents: list) -> VideoKnowledgeExtract:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    api_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    if not api_key:
        raise AIProviderUnavailableError("GEMINI_API_KEY is not configured in backend/.env.")
    if not GEMINI_AVAILABLE:
        raise AIProviderUnavailableError("google-genai SDK is not installed.")

    client = genai.Client(api_key=api_key)
    last_err = None

    for model_name in dict.fromkeys(GEMINI_VIDEO_MODELS):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=VideoKnowledgeExtract,
                    temperature=0.25,
                ),
            )
            parsed = VideoKnowledgeExtract.model_validate_json(response.text)
            parsed.source_engine = f"gemini:{model_name}"
            return parsed
        except Exception as exc:
            last_err = exc
            low = str(exc).lower()
            if "api_key_invalid" in low or "api key not valid" in low or "401" in low:
                raise AIProviderUnavailableError(
                    "GEMINI_API_KEY is invalid or rejected by Google AI Studio."
                ) from exc
            continue

    raise RuntimeError(f"All Gemini video models failed: {last_err}")


def _fetch_youtube_transcript_timestamped(youtube_url: str) -> str:
    """Fetch timestamped transcript from YouTube captions and merge broken 2-second splits."""
    if not YT_TRANSCRIPT_AVAILABLE:
        return ""
    video_id = extract_youtube_id(youtube_url)
    if not video_id:
        return ""

    raw_items = None
    try:
        ytt = YouTubeTranscriptApi()
        if hasattr(ytt, "fetch"):
            raw_items = list(ytt.fetch(video_id))
    except Exception:
        raw_items = None

    if raw_items is None:
        try:
            if hasattr(YouTubeTranscriptApi, "get_transcript"):
                raw_items = YouTubeTranscriptApi.get_transcript(video_id)
        except Exception:
            raw_items = None

    if not raw_items:
        return ""

    merged_lines: List[str] = []
    buf_ts = "00:00"
    buf_words: List[str] = []

    for seg in raw_items:
        start = float(seg.get("start", 0) if isinstance(seg, dict) else getattr(seg, "start", 0) or 0)
        txt = str(seg.get("text", "") if isinstance(seg, dict) else getattr(seg, "text", "") or "").strip()
        if not txt:
            continue
        if not buf_words:
            m, s = divmod(int(start), 60)
            buf_ts = f"{m:02d}:{s:02d}"
        buf_words.extend(txt.split())
        if len(buf_words) >= 35 or (len(buf_words) >= 18 and txt.endswith((".", "!", "?"))):
            merged_lines.append(f"[{buf_ts}] {' '.join(buf_words)}")
            buf_words = []

    if buf_words:
        merged_lines.append(f"[{buf_ts}] {' '.join(buf_words)}")

    return "\n".join(merged_lines)


def _structure_transcript_with_groq(
    transcript: str,
    lesson_title: str,
    engine_prefix: str,
    video_context_text: str = "",
) -> VideoKnowledgeExtract:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if not groq_key:
        raise AIProviderUnavailableError("GROQ_API_KEY is not configured in backend/.env.")

    groq_client = Groq(api_key=groq_key)
    schema_json = json.dumps(VideoKnowledgeExtract.model_json_schema())
    sys_msg = (
        "You are Agent 1 (Deep Video Understanding Architect) for an enterprise LMS. "
        "THINK deeply about the video's true aim, learning goals, and instructor lessons — "
        "do NOT just copy raw transcript lines into topics! "
        "Produce clean, thoughtful concepts, key_learnings, video_aim, common_misconceptions, "
        "and at least 15 rich assessment_seeds evenly split across easy (5), medium (5), and hard (5). "
        "Every topic title must be concise and meaningful in polished professional English. "
        "Output ONLY valid JSON matching the exact schema."
    )
    ctx_block = (
        f"\n\nModule Video Aim & Overview Notes:\n{video_context_text[:6000]}"
        if video_context_text and video_context_text.strip()
        else ""
    )
    user_msg = (
        f"Lesson Title: {lesson_title or 'Training Video'}\n"
        f"JSON Schema:\n{schema_json}\n\n"
        f"Merged Timestamped Video Transcript:\n{transcript[:22000]}{ctx_block}"
    )

    last_err = None
    for model_name in get_groq_candidate_models():
        try:
            completion = groq_client.chat.completions.create(
                model=model_name,
                temperature=0.25,
                max_tokens=4500,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": sys_msg},
                    {"role": "user", "content": user_msg},
                ],
            )
            raw_text = completion.choices[0].message.content
            parsed = VideoKnowledgeExtract.model_validate_json(raw_text)
            if not parsed.transcript_timestamped:
                parsed.transcript_timestamped = transcript
            parsed.source_engine = f"{engine_prefix}+{model_name}"
            return parsed
        except Exception as exc:
            last_err = exc
            low = str(exc).lower()
            if "401" in low or "invalid_api_key" in low or "invalid api key" in low:
                raise AIProviderUnavailableError(
                    "GROQ_API_KEY returned 401 Invalid API Key."
                ) from exc
            continue

    raise AIProviderUnavailableError(f"All Groq models failed for video understanding: {last_err}")


# ============================================================================
# 3. PRIMARY EXTRACTORS (STRICT REAL AI — NO SILENT HARDCODED FALLBACKS)
# ============================================================================
def extract_from_video_url(
    video_url: str,
    mime_type: str = "video/mp4",
    lesson_title: str = "",
    video_context_text: str = "",
) -> VideoKnowledgeExtract:
    """
    Strictly uses REAL AI (no fake deterministic templates masquerading as AI):
      1. Gemini Video API (listens to audio + reads visual slides/diagrams)
      2. For YouTube: Merged YouTube Transcript + Groq LLM deep reasoning
      3. For direct MP4 URLs: Groq Whisper (whisper-large-v3-turbo) + Groq LLM deep reasoning
    If no valid AI API key is available, raises AIProviderUnavailableError with clear instructions.
    """
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    prompt = _build_extraction_prompt(lesson_title, video_context_text)
    errors: List[str] = []

    gemini_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    if gemini_key and GEMINI_AVAILABLE:
        try:
            if is_youtube_url(video_url):
                yt_url = canonical_youtube_url(video_url)
                contents = [
                    types.Part(file_data=types.FileData(file_uri=yt_url)),
                    types.Part(text=prompt),
                ]
            else:
                contents = [
                    types.Part.from_uri(file_uri=video_url, mime_type=mime_type),
                    prompt,
                ]
            return _run_gemini_with_failover(contents)
        except Exception as exc:
            errors.append(f"Gemini: {exc}")
    else:
        errors.append("GEMINI_API_KEY is not set")

    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if groq_key:
        try:
            if is_youtube_url(video_url):
                yt_transcript = _fetch_youtube_transcript_timestamped(video_url)
                if not yt_transcript and not (video_context_text and video_context_text.strip()):
                    raise RuntimeError("No captions/transcript available on this YouTube video.")
                return _structure_transcript_with_groq(
                    transcript=yt_transcript,
                    lesson_title=lesson_title,
                    engine_prefix="youtube_transcript",
                    video_context_text=video_context_text,
                )
            return _fallback_extract_with_groq_whisper(
                media_path_or_url=video_url,
                is_url=True,
                lesson_title=lesson_title,
                video_context_text=video_context_text,
            )
        except Exception as exc:
            errors.append(f"Groq: {exc}")
    else:
        errors.append("GROQ_API_KEY is not set")

    raise AIProviderUnavailableError(
        "No active AI API key is available to analyze this video ("
        + " | ".join(errors)
        + "). Add a valid GEMINI_API_KEY (recommended for full video + slide understanding) "
        "and/or update GROQ_API_KEY in backend/.env and Render environment variables."
    )


def extract_from_local_file(
    file_path: str,
    lesson_title: str = "",
) -> VideoKnowledgeExtract:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    api_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    errors: List[str] = []

    if api_key and GEMINI_AVAILABLE:
        client = genai.Client(api_key=api_key)
        uploaded = None
        try:
            uploaded = client.files.upload(file=file_path)
            waited = 0
            while uploaded.state.name == "PROCESSING" and waited < 180:
                time.sleep(3)
                waited += 3
                uploaded = client.files.get(name=uploaded.name)
            if uploaded.state.name != "ACTIVE":
                raise RuntimeError(f"Gemini file state={uploaded.state.name}")
            return _run_gemini_with_failover(
                [uploaded, _build_extraction_prompt(lesson_title)]
            )
        except Exception as exc:
            errors.append(f"Gemini: {exc}")
        finally:
            if uploaded is not None:
                try:
                    client.files.delete(name=uploaded.name)
                except Exception:
                    pass
    else:
        errors.append("GEMINI_API_KEY is not set")

    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if groq_key:
        try:
            return _fallback_extract_with_groq_whisper(
                media_path_or_url=file_path,
                is_url=False,
                lesson_title=lesson_title,
            )
        except Exception as exc:
            errors.append(f"Groq: {exc}")
    else:
        errors.append("GROQ_API_KEY is not set")

    raise AIProviderUnavailableError(
        "No active AI API key is available to analyze the uploaded video ("
        + " | ".join(errors)
        + "). Add a valid GEMINI_API_KEY and/or update GROQ_API_KEY in backend/.env."
    )


def _fallback_extract_with_groq_whisper(
    media_path_or_url: str,
    is_url: bool = False,
    lesson_title: str = "",
    video_context_text: str = "",
) -> VideoKnowledgeExtract:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if not groq_key:
        raise AIProviderUnavailableError("GROQ_API_KEY is not configured.")

    groq_client = Groq(api_key=groq_key)
    try:
        if is_url:
            tx = groq_client.audio.transcriptions.create(
                url=media_path_or_url,
                model="whisper-large-v3-turbo",
                response_format="verbose_json",
                timestamp_granularities=["segment"],
            )
        else:
            with open(media_path_or_url, "rb") as f:
                tx = groq_client.audio.transcriptions.create(
                    file=(os.path.basename(media_path_or_url), f.read()),
                    model="whisper-large-v3-turbo",
                    response_format="verbose_json",
                    timestamp_granularities=["segment"],
                )
    except Exception as exc:
        low = str(exc).lower()
        if "401" in low or "invalid_api_key" in low or "invalid api key" in low:
            raise AIProviderUnavailableError("GROQ_API_KEY returned 401 Invalid API Key.") from exc
        raise

    lines = []
    for seg in getattr(tx, "segments", []) or []:
        start = seg["start"] if isinstance(seg, dict) else seg.start
        text_val = seg["text"] if isinstance(seg, dict) else seg.text
        mins, secs = divmod(int(start), 60)
        lines.append(f"[{mins:02d}:{secs:02d}] {text_val.strip()}")

    transcript = "\n".join(lines) if lines else getattr(tx, "text", "")
    return _structure_transcript_with_groq(
        transcript=transcript,
        lesson_title=lesson_title,
        engine_prefix="groq_whisper",
        video_context_text=video_context_text,
    )
