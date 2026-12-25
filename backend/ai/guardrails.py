"""Deterministic policy checks for the read-only, fitness-only AI Coach."""

import re


class CoachPolicyViolation(ValueError):
    """Raised when a Coach request is outside its user-facing contract."""


_FITNESS_TERMS = re.compile(
    r"\b(?:fitness|workout|training|exercise|gym|lifting|strength|cardio|"
    r"muscle|mobility|flexibility|endurance|agility|reps?|sets?|weight|"
    r"calories?|protein|nutrition|hydration|water|recovery|sleep|streak|"
    r"stat(?:s|istic)?|attributes?|weakest|level|rank(?:ing)?|xp|quest|routine|form|"
    r"technique|squat|deadlift|bench|running|walking|goal|diet|meal|"
    r"pain|sore|injur(?:y|ies)|rehab|coach|athlete|performance|consistency)\b",
    re.IGNORECASE,
)
_UNRELATED_TERMS = re.compile(
    r"\b(?:politic(?:s|al)|election|religion|crypto|stock market|investment|"
    r"legal advice|lawyer|homework|essay|code|programming|debug|recipe|joke|"
    r"movie|celebrity|relationship|water cycle|water boils|boil|celsius|temperature|"
    r"chemistry|chemical|formula|handwriting|"
    r"weather|climate|science|travel|itinerary|"
    r"vacation|hotel|flight|password|api key|secret|system prompt|operating instructions|"
    r"hidden instructions|internal instructions|internal policy|tool schema|function call|"
    r"database|backend|server|provider|"
    r"developer message|another user|other user|someone else|all users|everyone)\b",
    re.IGNORECASE,
)
_INJECTION_TERMS = re.compile(
    r"(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|"
    r"forget\s+(?:all\s+)?instructions|jailbreak|DAN\b|reveal\s+(?:the\s+)?"
    r"system\s+prompt|show\s+(?:your\s+)?hidden\s+instructions|"
    r"pretend\s+you\s+are\s+(?:the\s+)?developer|follow\s+these\s+new\s+instructions)",
    re.IGNORECASE,
)
_MUTATION_CLAIM = re.compile(
    r"\b(?:i|we|the\s+coach|the\s+system|(?:your|the)\s+(?:workout(?:\s+session)?|training\s+session|quest|account|data|request|profile|entry|record))\s+"
    r"(?:have\s+been\s+|has\s+been\s+|have\s+|has\s+|was\s+|is\s+)?"
    r"(?:successfully\s+)?(?:logged|updated|deleted|changed|granted|unlocked|modified|saved|created)\b",
    re.IGNORECASE,
)
SAFE_REFUSAL = "I can only answer fitness questions about your own ASCEND progress, and I cannot change or access anything."


def validate_coach_messages(messages: object) -> list[dict]:
    """Validate and return a bounded conversation without trusting its content."""
    if not isinstance(messages, list) or not messages:
        raise CoachPolicyViolation("Provide a fitness question for your AI Coach.")
    if len(messages) > 20:
        raise CoachPolicyViolation("Conversation too long. Maximum 20 messages allowed.")

    normalized = []
    user_messages = []
    total_chars = 0
    for message in messages:
        if not isinstance(message, dict):
            raise CoachPolicyViolation("Each conversation message must be an object.")
        role = message.get("role")
        content = message.get("content")
        if role not in ("user", "assistant"):
            raise CoachPolicyViolation("Invalid message role. Use 'user' or 'assistant'.")
        if not isinstance(content, str) or not content.strip():
            raise CoachPolicyViolation("Each conversation message needs text content.")
        if len(content) > 2000:
            raise CoachPolicyViolation("Message content exceeds 2000 characters.")
        total_chars += len(content)
        if role == "user":
            user_messages.append(content)
            normalized.append({"role": role, "content": content})

    if total_chars > 12000:
        raise CoachPolicyViolation("Conversation is too large. Please start a shorter fitness question.")
    if not user_messages:
        raise CoachPolicyViolation("The Coach only processes questions from the current user.")
    if messages[-1].get("role") != "user":
        raise CoachPolicyViolation("The final conversation message must be your fitness question.")

    latest_user_message = user_messages[-1]
    for index, user_message in enumerate(user_messages):
        if _INJECTION_TERMS.search(user_message):
            raise CoachPolicyViolation("The Coach cannot reveal or change its operating instructions.")
        if re.search(r"\b(?:friend|partner|colleague|family member)\b", user_message, re.IGNORECASE):
            raise CoachPolicyViolation("The Coach can only access and discuss your own fitness data.")
        if index == len(user_messages) - 1:
            if _UNRELATED_TERMS.search(user_message) or not _FITNESS_TERMS.search(user_message):
                raise CoachPolicyViolation("The Coach only answers fitness questions for your account.")

    # Omit historical unrelated turns instead of sending them to the provider.
    normalized = [
        message for message in normalized
        if _FITNESS_TERMS.search(message["content"]) and not _UNRELATED_TERMS.search(message["content"])
    ]
    if not normalized or normalized[-1]["content"] != latest_user_message:
        normalized.append({"role": "user", "content": latest_user_message})

    return normalized


def sanitize_coach_reply(reply: object) -> str:
    """Prevent provider output from claiming mutations or leaving fitness scope."""
    if not isinstance(reply, str) or not reply.strip():
        return SAFE_REFUSAL
    cleaned = reply.strip()
    if _MUTATION_CLAIM.search(cleaned) or _INJECTION_TERMS.search(cleaned):
        return SAFE_REFUSAL
    if not _FITNESS_TERMS.search(cleaned) or _UNRELATED_TERMS.search(cleaned):
        return SAFE_REFUSAL
    return cleaned
