# backend/src/services/gemini.py
import json
import logging
import re
from dataclasses import dataclass, field

from .. import config

log = logging.getLogger(__name__)

_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.MULTILINE)
_SENTENCE_END_RE = re.compile(r"(?<=[.!?])\s+")


@dataclass
class GeminiResult:
    title: str | None = None
    authors: list[str] = field(default_factory=list)
    year: int | None = None
    topics: list[str] = field(default_factory=list)
    abstract: str | None = None


def enrich_with_gemini(text: str, crossref_found: bool) -> GeminiResult:
    """Call Gemini to generate topics + abstract, and optionally extract metadata.

    If crossref_found is True, only topics and abstract are requested.
    If crossref_found is False, title/authors/year are also requested as fallback.

    Returns GeminiResult with empty defaults on any failure.
    """
    if not config.GEMINI_API_KEY:
        log.warning("GEMINI_API_KEY not set; skipping Gemini enrichment")
        return GeminiResult()

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=config.GEMINI_API_KEY)

        prompt = _prompt_topics_abstract(text) if crossref_found else _prompt_full(text)

        response = client.models.generate_content(
            model=config.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                http_options=types.HttpOptions(timeout=config.GEMINI_TIMEOUT * 1000),
            ),
        )

        return _parse(response.text, crossref_found)

    except Exception as exc:
        log.warning("Gemini enrichment failed: %s", exc)
        return GeminiResult()


# --- Prompts ---


def _prompt_topics_abstract(text: str) -> str:
    return f"""You are a research paper analysis assistant.
Given the following academic paper text, return a JSON object with exactly these two keys:
- "topics": an array of 3 to 8 concise research topic tags (title-case, 2-5 words each, English only)
- "abstract": exactly one sentence summarising the paper's main contribution (English, no citations)

Return only valid JSON. No markdown, no explanation.

Paper text:
{text[:5000]}"""


def _prompt_full(text: str) -> str:
    return f"""You are a research paper analysis assistant.
Given the following academic paper text, return a JSON object with exactly these keys:
- "title": the paper's title as a string, or null if not found
- "authors": array of author names in "FirstName LastName" format, or null if not found
- "publishedYear": publication year as an integer (1900-2030 range), or null if not found
- "topics": array of 3 to 8 concise research topic tags (title-case, 2-5 words each, English only)
- "abstract": exactly one sentence summarising the paper's main contribution (English, no citations)

Return only valid JSON. No markdown, no explanation.

Paper text:
{text[:5000]}"""


# --- Response parsing ---


def _parse(raw: str, crossref_found: bool) -> GeminiResult:
    try:
        cleaned = _FENCE_RE.sub("", raw).strip()
        data = json.loads(cleaned)
    except Exception:
        log.warning("Failed to parse Gemini JSON response: %.200s", raw)
        return GeminiResult()

    topics = _normalise_topics(data.get("topics") or [])
    abstract = _first_sentence(data.get("abstract"))

    if crossref_found:
        return GeminiResult(topics=topics, abstract=abstract)

    title = _str_or_none(data.get("title"))
    authors = [
        a for a in (data.get("authors") or []) if isinstance(a, str) and a.strip()
    ]
    year = _int_year(data.get("publishedYear"))

    return GeminiResult(
        title=title,
        authors=authors,
        year=year,
        topics=topics,
        abstract=abstract,
    )


def _normalise_topics(raw: list) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for item in raw:
        if not isinstance(item, str):
            continue
        normalised = item.strip().title()
        if normalised and normalised.lower() not in seen:
            seen.add(normalised.lower())
            result.append(normalised)
        if len(result) >= 8:
            break
    return result


def _first_sentence(text: object) -> str | None:
    if not isinstance(text, str) or not text.strip():
        return None
    parts = _SENTENCE_END_RE.split(text.strip(), maxsplit=1)
    sentence = parts[0].strip()
    if not sentence.endswith((".", "!", "?")):
        sentence += "."
    return sentence


def _str_or_none(value: object) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    return value.strip()


def _int_year(value: object) -> int | None:
    try:
        year = int(value)  # type: ignore[arg-type]
        return year if 1900 <= year <= 2030 else None
    except (TypeError, ValueError):
        return None
