from __future__ import annotations

import json
import random
import re
from typing import Any, Dict, List, Literal, Optional, Tuple

from pydantic import BaseModel, Field

_OPT_PREFIX_RE = re.compile(r"^[A-Da-d][\.\)\:]\s*")
_BAD_TAIL_RE = re.compile(
    r"\b(the|a|an|of|to|in|on|for|and|or|but|with|as|at|by|from|is|are|was|were|be|that|which|this|these|those)$",
    re.IGNORECASE,
)


class FallbackQuizQuestion(BaseModel):
    question: str
    question_type: Literal["recall", "application", "scenario"] = "application"
    options: List[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: str
    concept_tested: str
    timestamp_ref: str = "00:00"


class FallbackGeneratedQuiz(BaseModel):
    title: str
    difficulty: Literal["easy", "medium", "hard"]
    personalization_reason: str
    focus_topics: List[str] = Field(default_factory=list)
    passing_score_pct: int = Field(ge=50, le=100)
    time_limit_mins: int = Field(ge=5, le=60)
    questions: List[FallbackQuizQuestion] = Field(min_length=1)
    generator_engine: str


def _clean_text(raw: Any, max_len: int = 175) -> str:
    txt = _OPT_PREFIX_RE.sub("", str(raw or "").strip())
    txt = re.sub(r"\s+", " ", txt).strip(" -•\t\r\n")
    if not txt:
        return ""
    if txt[0].islower():
        txt = txt[0].upper() + txt[1:]
    if len(txt) > max_len:
        cut = txt[: max_len - 1].rsplit(" ", 1)[0].rstrip(".,;:")
        txt = f"{cut}…"
    if not txt.endswith((".", "!", "?", "…")):
        txt += "."
    return txt


def _clean_topic(raw: Any) -> str:
    t = re.sub(r"\s+", " ", str(raw or "").strip()).strip(" .,:;-•")
    if not t:
        return ""
    if _BAD_TAIL_RE.search(t):
        parts = t.split()
        while parts and _BAD_TAIL_RE.match(parts[-1]):
            parts.pop()
        t = " ".join(parts)
    if len(t.split()) < 2:
        return ""
    return t[:75]


def _extract_knowledge_pool(
    video_knowledge: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """Build a clean, deduplicated pool of teachable points from video_knowledge_base."""
    raw_json = video_knowledge.get("raw_knowledge_json") or {}
    if isinstance(raw_json, str):
        try:
            raw_json = json.loads(raw_json)
        except Exception:
            raw_json = {}

    pool: List[Dict[str, Any]] = []
    seen = set()

    def _add(
        topic: str,
        fact: str,
        ts: str = "00:00",
        diff: str = "medium",
        distractors: Optional[List[str]] = None,
        is_misconception: bool = False,
    ) -> None:
        clean_f = _clean_text(fact, max_len=168)
        if len(clean_f) < 28:
            return
        sig = clean_f.lower()[:55]
        if sig in seen:
            return
        seen.add(sig)
        clean_t = _clean_topic(topic) or "Key Lesson Principle"
        d_norm = str(diff or "medium").lower().strip()
        if d_norm not in ("easy", "medium", "hard"):
            d_norm = "medium"
        pool.append(
            {
                "topic": clean_t,
                "fact": clean_f,
                "ts": str(ts or "00:00").strip() or "00:00",
                "difficulty": d_norm,
                "distractors": [
                    _clean_text(d, 155) for d in (distractors or []) if _clean_text(d, 155)
                ],
                "is_misconception": is_misconception,
            }
        )

    # 1. Assessment seeds (richest source)
    for s in video_knowledge.get("assessment_seeds") or []:
        if not isinstance(s, dict):
            continue
        _add(
            topic=s.get("topic", ""),
            fact=s.get("fact_anchor") or s.get("learning_objective") or "",
            ts=s.get("timestamp_ref") or "00:00",
            diff=s.get("difficulty") or "medium",
            distractors=s.get("distractor_ideas") or [],
        )

    # 2. Structured concepts
    for c in video_knowledge.get("concepts") or []:
        if not isinstance(c, dict):
            continue
        _add(
            topic=c.get("topic", ""),
            fact=c.get("explanation") or "",
            ts=c.get("timestamp_ref") or "00:00",
            diff=c.get("difficulty_level") or "medium",
        )

    # 3. Key learnings from raw_knowledge_json
    for idx, kl in enumerate(raw_json.get("key_learnings") or []):
        if isinstance(kl, str) and len(kl.strip()) >= 28:
            _add(
                topic=f"Lesson Principle {idx + 1}" if ":" not in kl[:60] else kl.split(":", 1)[0],
                fact=kl,
                ts="00:00",
                diff="easy" if idx < 3 else "medium",
            )

    # 4. Misconceptions (great for Medium & Hard!)
    for m in video_knowledge.get("common_misconceptions") or []:
        if isinstance(m, str) and len(m.strip()) >= 28:
            _add(
                topic="Common Pitfall to Avoid",
                fact=m,
                ts="00:00",
                diff="hard",
                is_misconception=True,
            )

    # 5. Visual slide notes
    for sl in video_knowledge.get("visual_slide_notes") or []:
        if not isinstance(sl, dict):
            continue
        _add(
            topic=sl.get("on_screen_text") or "Slide Takeaway",
            fact=sl.get("visual_context") or sl.get("on_screen_text") or "",
            ts=sl.get("timestamp") or "00:00",
            diff="medium",
        )

    # 6. Summary fallback anchor
    summary = str(video_knowledge.get("summary") or "").strip()
    if summary:
        for sent in re.split(r"(?<=[.!?])\s+", summary):
            _add(
                topic="Core Lesson Aim",
                fact=sent,
                ts="00:00",
                diff="easy",
            )

    return pool


_QUESTION_TEMPLATES: Dict[str, List[str]] = {
    "easy": [
        "According to the lesson, what is the core idea behind {topic}?",
        "Which statement accurately summarizes what the instructor teaches about {topic}?",
        "Why is {topic} emphasized as a foundational practice in this video?",
        "What is the best first takeaway to remember about {topic}?",
        "When starting out with this module's approach, what does {topic} mean in practice?",
    ],
    "medium": [
        "How should you apply {topic} effectively during a real workplace interaction?",
        "A colleague wants to improve results using {topic}. Which action fits the video's guidance best?",
        "Which practical habit best puts {topic} into action without losing rapport?",
        "When translating this lesson into day-to-day execution, which choice correctly applies {topic}?",
        "Which approach ensures {topic} delivers consistent value rather than feeling transactional?",
    ],
    "hard": [
        "A stakeholder becomes unresponsive after repeated follow-ups. Applying {topic}, which response best rebuilds trust?",
        "Under tight deadlines and competing priorities, how should you exercise judgment on {topic}?",
        "When routine outreach stops working and frustration rises, which decision reflects mastery of {topic}?",
        "A senior client challenges your recommendation. Which nuanced action aligns best with {topic} from the video?",
        "Which response balances empathy, credibility, and momentum when handling a tough case involving {topic}?",
    ],
}

_MISCONCEPTION_TEMPLATES: Dict[str, List[str]] = {
    "easy": [
        "Which common mistake does the lesson warn learners to avoid?",
    ],
    "medium": [
        "Which approach does the video specifically advise against in workplace practice?",
    ],
    "hard": [
        "In a sensitive client situation, which subtle misconception warned about in the video undermines trust?",
    ],
}

_DISTRACTOR_BANK: Dict[str, List[str]] = {
    "easy": [
        "Keep all messages strictly transactional and skip personal context.",
        "Wait until the client reaches out first before offering any update.",
        "Send the exact same generic template to every stakeholder without tailoring.",
        "Focus only on closing quickly rather than building mutual understanding.",
        "Delay follow-up communication until a problem is explicitly escalated.",
        "Share raw status logs without explaining why they matter to the recipient.",
    ],
    "medium": [
        "Rely solely on automated reminders instead of thoughtful, value-led follow-ups.",
        "Push for an immediate decision before confirming alignment with stakeholder goals.",
        "Maintain minimal contact between milestones to avoid appearing overly involved.",
        "Address surface requests immediately without clarifying underlying expectations.",
        "Keep communication rigidly formal even when the relationship calls for warmth.",
        "Skip acknowledging small wins and move straight to the next pending task.",
    ],
    "hard": [
        "Escalate directly to senior management before diagnosing the root hesitation privately.",
        "Defend internal process timelines rigidly instead of adapting tone to stakeholder urgency.",
        "Pause outreach indefinitely after silence to prevent risking any perceived pushiness.",
        "Make unverified short-term promises to ease tension without confirming feasibility.",
        "Overload the stakeholder with lengthy reports rather than one sharp, contextual insight.",
        "Treat prior trust as permanent and revert to transactional updates after the first win.",
    ],
}


def generate_fallback_quiz(
    video_knowledge: Dict[str, Any],
    learner_profile: Optional[Dict[str, Any]] = None,
    difficulty: str = "medium",
    num_questions: int = 10,
    avoid_questions: Optional[List[str]] = None,
) -> FallbackGeneratedQuiz:
    """
    Structured, domain-aware Fallback Quiz Generator (Easy / Medium / Hard).
    Used strictly as an honest resilience fallback when live LLM providers are unavailable
    or when an admin explicitly requests fallback mode.
    """
    diff = str(difficulty or "medium").lower().strip()
    if diff not in ("easy", "medium", "hard"):
        diff = "medium"

    target_n = max(3, min(15, int(num_questions or 10)))
    profile = learner_profile or {}
    learner_name = profile.get("name") or "Learner"
    learner_id = str(profile.get("user_id") or learner_name)
    rng = random.Random(f"fb:{learner_id}:{diff}:{video_knowledge.get('id', 0)}:{target_n}")

    pool = _extract_knowledge_pool(video_knowledge)
    if not pool:
        title_hint = str(video_knowledge.get("title") or "Module Lesson")
        pool = [
            {
                "topic": "Core Lesson Objective",
                "fact": _clean_text(f"Apply the primary workflow and principles taught in {title_hint} consistently."),
                "ts": "00:00",
                "difficulty": diff,
                "distractors": [],
                "is_misconception": False,
            }
        ]

    # Prefer items matching requested difficulty first
    matched = [p for p in pool if p["difficulty"] == diff]
    others = [p for p in pool if p["difficulty"] != diff]
    rng.shuffle(matched)
    rng.shuffle(others)
    ordered = matched + others

    avoid_set = {q.strip().lower() for q in (avoid_questions or []) if q}
    templates = _QUESTION_TEMPLATES[diff]
    mis_templates = _MISCONCEPTION_TEMPLATES[diff]
    bank = _DISTRACTOR_BANK[diff]

    meta_by_diff: Dict[str, Tuple[int, int, str]] = {
        "easy": (60, 10, "recall"),
        "medium": (70, 12, "application"),
        "hard": (75, 15, "scenario"),
    }
    pass_pct, time_mins, q_type_default = meta_by_diff[diff]

    questions: List[FallbackQuizQuestion] = []
    # Rotate template start index per learner + difficulty so phrasing differs across learners
    t_offset = rng.randint(0, len(templates) - 1)

    for pass_round in range(3):
        for idx, item in enumerate(ordered):
            if len(questions) >= target_n:
                break
            tmpl_list = mis_templates if item["is_misconception"] else templates
            tmpl = tmpl_list[(idx + t_offset + pass_round) % len(tmpl_list)]
            q_text = tmpl.format(topic=item["topic"])
            if q_text.lower() in avoid_set:
                continue
            avoid_set.add(q_text.lower())

            correct_opt = item["fact"]
            distractors: List[str] = []
            for d in item["distractors"]:
                if d.lower() != correct_opt.lower() and d not in distractors:
                    distractors.append(d)
            extra = [d for d in bank if d.lower() != correct_opt.lower() and d not in distractors]
            rng.shuffle(extra)
            for d in extra:
                if len(distractors) >= 3:
                    break
                distractors.append(d)
            while len(distractors) < 3:
                distractors.append(_clean_text(f"Ignore {item['topic']} and follow an ad-hoc approach #{len(distractors) + 1}."))

            options = [correct_opt, distractors[0], distractors[1], distractors[2]]
            order = [0, 1, 2, 3]
            rng.shuffle(order)
            shuffled_opts = [options[i] for i in order]
            c_idx = order.index(0)

            explanation = (
                f"At {item['ts']}, the lesson emphasizes: {item['fact']} "
                "The alternative choices reflect passive, defensive, or overly transactional habits."
            )
            questions.append(
                FallbackQuizQuestion(
                    question=q_text,
                    question_type=q_type_default,  # type: ignore[arg-type]
                    options=shuffled_opts,
                    correct_index=c_idx,
                    explanation=explanation,
                    concept_tested=item["topic"],
                    timestamp_ref=item["ts"],
                )
            )
        if len(questions) >= target_n:
            break

    lesson_title = video_knowledge.get("title") or "Module Lesson"
    return FallbackGeneratedQuiz(
        title=f"{lesson_title} — {diff.title()} Fallback Assessment",
        difficulty=diff,  # type: ignore[arg-type]
        personalization_reason=(
            f"Generated via the smart {diff.title()}-tier fallback quiz builder for {learner_name} "
            f"(grounded in stored lesson knowledge with balanced answer shuffling)."
        ),
        focus_topics=list(dict.fromkeys(q.concept_tested for q in questions[:5])),
        passing_score_pct=pass_pct,
        time_limit_mins=time_mins,
        questions=questions[:target_n],
        generator_engine=f"smart_fallback:{diff}",
    )

