# backend/src/services/crossref.py
import logging
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field

from habanero import Crossref
from rapidfuzz import fuzz

from .. import config

log = logging.getLogger(__name__)


@dataclass
class CrossrefResult:
    matched: bool
    title: str | None = None
    authors: list[str] = field(default_factory=list)
    year: int | None = None
    doi: str | None = None
    confidence: float = 0.0


def query_crossref(
    pdf_title: str | None,
    pdf_author: str | None,
    pdf_doi: str | None,
) -> CrossrefResult:
    """Query Crossref for paper metadata.

    Tries a direct DOI lookup first, then falls back to a title+author search.
    Returns CrossrefResult(matched=False) on any failure or low-confidence match.
    """
    cr = Crossref(mailto=config.CROSSREF_MAILTO, timeout=config.CROSSREF_TIMEOUT)

    try:
        # --- Direct DOI lookup (confidence = 1.0) ---
        if pdf_doi:
            try:
                resp = cr.works(ids=pdf_doi)
                item = resp["message"]
                return CrossrefResult(
                    matched=True,
                    title=_extract_title(item),
                    authors=_extract_authors(item),
                    year=_extract_year(item),
                    doi=_extract_doi(item),
                    confidence=1.0,
                )
            except Exception:
                pass  # DOI lookup failed; fall through to title search

        # --- Title-based search ---
        if not pdf_title:
            return CrossrefResult(matched=False)

        query_kwargs: dict = {"query_title": pdf_title, "limit": 5}
        if pdf_author:
            query_kwargs["query_author"] = pdf_author

        resp = cr.works(**query_kwargs)
        items = resp["message"].get("items", [])

        if not items:
            return CrossrefResult(matched=False)

        best = items[0]
        conf = _score(best, pdf_title, pdf_author)

        log.debug(
            "Crossref top match: title=%r confidence=%.2f",
            (best.get("title") or [""])[0],
            conf,
        )

        if conf < config.CROSSREF_CONFIDENCE_THRESHOLD:
            return CrossrefResult(matched=False)

        return CrossrefResult(
            matched=True,
            title=_extract_title(best),
            authors=_extract_authors(best),
            year=_extract_year(best),
            doi=_extract_doi(best),
            confidence=conf,
        )

    except Exception as exc:
        log.warning("Crossref query failed: %s", exc)
        return CrossrefResult(matched=False)


def _score(item: dict, pdf_title: str, pdf_author: str | None) -> float:
    cr_title = (item.get("title") or [""])[0]
    title_ratio = fuzz.token_sort_ratio(pdf_title.lower(), cr_title.lower()) / 100.0

    if pdf_author:
        cr_families = [(a.get("family") or "").lower() for a in item.get("author", [])]
        last_token = pdf_author.split()[-1].lower()
        author_hit = any(last_token in f for f in cr_families)
        return title_ratio * 0.70 + (0.30 if author_hit else 0.0)

    return title_ratio


def _extract_title(item: dict) -> str | None:
    titles = item.get("title") or []
    return titles[0].strip() if titles and titles[0].strip() else None


def _extract_authors(item: dict) -> list[str]:
    result = []
    for a in item.get("author", []):
        given = (a.get("given") or "").strip()
        family = (a.get("family") or "").strip()
        name = f"{given} {family}".strip()
        if name:
            result.append(name)
    return result[:20]


def _extract_year(item: dict) -> int | None:
    try:
        return item["published"]["date-parts"][0][0]
    except (KeyError, IndexError, TypeError):
        return None


def _extract_doi(item: dict) -> str | None:
    doi = item.get("DOI") or item.get("doi")
    return str(doi).strip().lower() if doi else None


@dataclass
class PaperReference:
    doi: str | None
    title: str | None
    author: str | None
    year: str | None


@dataclass
class PaperReferenceResult:
    items: list[PaperReference]
    count: int


def get_paper_references(doi: str) -> PaperReferenceResult:
    """Fetch the reference list of a paper by its DOI from Crossref.

    Returns a list of PaperReference objects.
    Returns an empty list if the DOI lookup fails or no references are available.
    """
    cr = Crossref(mailto=config.CROSSREF_MAILTO, timeout=config.CROSSREF_TIMEOUT)
    try:
        resp = cr.works(ids=doi)
        item = resp["message"]
        raw_refs = item.get("reference", [])

        def _build_ref(ref: dict) -> PaperReference:
            ref_doi = _extract_doi(ref)
            title = ref.get("article-title") or ref.get("volume-title")
            author = ref.get("author")
            year = ref.get("year")

            if ref_doi and (not title or not author or not year):
                try:
                    full = cr.works(ids=ref_doi)["message"]
                    title = title or _extract_title(full)
                    author = author or ((_extract_authors(full) or [""])[0])
                    year = year or str(_extract_year(full) or "")
                except Exception:
                    pass

            return PaperReference(doi=ref_doi, title=title, author=author, year=year)

        with ThreadPoolExecutor(max_workers=8) as pool:
            result = list(pool.map(_build_ref, raw_refs))
        return PaperReferenceResult(items=result, count=len(result))
    except Exception as exc:
        log.warning("Crossref reference fetch failed for DOI %s: %s", doi, exc)
        return PaperReferenceResult(items=[], count=0)
