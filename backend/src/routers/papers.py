# backend/src/routers/papers.py
from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .. import config
from ..db import get_db
from ..models.paper import Paper
from ..models.tag import Tag
from ..schemas.paper import PaperCreate, PaperListResponse, PaperResponse, PaperUpdate
from ..services.crossref import query_crossref
from ..services.extraction import extract_pdf
from ..services.gemini import enrich_with_gemini

router = APIRouter(prefix="/papers", tags=["papers"])

DB = Annotated[Session, Depends(get_db)]

# IMPORTANT: In this FastAPI version, Query defaults must NOT be set inside Annotated.
Limit = Annotated[int, Query(ge=1, le=100)]
Offset = Annotated[int, Query(ge=0)]
OptStr = Annotated[str | None, Query()]
OptInt = Annotated[int | None, Query()]  # ✅ added for year range
Keywords = Annotated[list[str] | None, Query()]


def to_response(p: Paper) -> PaperResponse:
    return PaperResponse(
        id=p.id,
        doi=p.doi,
        title=p.title,
        authors=p.get_authors(),
        abstract=p.abstract,
        publishedYear=p.published_year,
        useAsCitation=p.use_as_citation,
        topics=[t.name for t in p.tags],
        originalFilename=p.original_filename,
    )


def ensure_tags(db: Session, names: list[str]) -> list[Tag]:
    tags: list[Tag] = []
    for name in [n.strip() for n in names if n.strip()]:
        existing = db.scalar(select(Tag).where(Tag.name == name))
        if existing is None:
            existing = Tag(name=name)
            db.add(existing)
            db.flush()
        tags.append(existing)
    return tags


def normalize_filename(name: str) -> str:
    return name.strip().lower()


def duplicate_detail(file_name: str, reason: str) -> dict[str, str]:
    return {
        "code": "duplicate_upload",
        "reason": reason,
        "fileName": file_name,
        "message": f"{file_name} was skipped because it is a duplicate upload.",
    }


@router.post("", status_code=201, response_model=PaperResponse)
def create_paper(payload: PaperCreate, db: DB) -> PaperResponse:
    paper = Paper(
        doi=payload.doi,
        title=payload.title,
        abstract=payload.abstract,
        published_year=payload.publishedYear,
        use_as_citation=payload.useAsCitation,
        original_filename=None,
    )
    paper.set_authors(payload.authors)
    paper.tags = ensure_tags(db, payload.topics)

    db.add(paper)
    db.commit()
    db.refresh(paper)
    return to_response(paper)


@router.get("", response_model=PaperListResponse)
def list_papers(
    db: DB,
    limit: Limit = 20,
    offset: Offset = 0,
    query: OptStr = None,
    author: OptStr = None,
    topic: OptStr = None,
    keywords: Keywords = None,
    year_from: OptInt = None,  # ✅ added
    year_to: OptInt = None,  # ✅ added
) -> PaperListResponse:
    # ✅ validate year range
    if year_from is not None and year_to is not None and year_from > year_to:
        raise HTTPException(status_code=400, detail="year_from must be <= year_to")

    stmt = select(Paper).distinct()

    # ✅ year range filter
    if year_from is not None:
        stmt = stmt.where(Paper.published_year >= year_from)
    if year_to is not None:
        stmt = stmt.where(Paper.published_year <= year_to)

    # Keywords AND: must contain all tags
    if keywords:
        for kw in keywords:
            stmt = stmt.where(Paper.tags.any(Tag.name == kw))

    # topic: fuzzy match tag name
    if topic:
        stmt = stmt.where(Paper.tags.any(Tag.name.ilike(f"%{topic}%")))

    # author: MVP fuzzy match within authors_json
    if author:
        stmt = stmt.where(Paper.authors_json.ilike(f"%{author}%"))

    # query: OR across title/authors/topic
    if query:
        stmt = stmt.where(
            or_(
                Paper.title.ilike(f"%{query}%"),
                Paper.authors_json.ilike(f"%{query}%"),
                Paper.tags.any(Tag.name.ilike(f"%{query}%")),
            )
        )

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(
        stmt.order_by(Paper.created_at.desc()).limit(limit).offset(offset)
    ).all()

    return PaperListResponse(
        items=[to_response(p) for p in items],
        total=total,
        limit=limit,
        offset=offset,
    )


# Keep skeleton compatibility: /papers/search
@router.get("/search", response_model=PaperListResponse)
def search_papers(
    db: DB,
    limit: Limit = 20,
    offset: Offset = 0,
    topic: OptStr = None,
    title: OptStr = None,
    year_from: OptInt = None,  # ✅ added pass-through
    year_to: OptInt = None,  # ✅ added pass-through
) -> PaperListResponse:
    return list_papers(
        db=db,
        limit=limit,
        offset=offset,
        query=title,
        topic=topic,
        year_from=year_from,
        year_to=year_to,
    )


@router.get("/{paper_id}", response_model=PaperResponse)
def get_paper(paper_id: str, db: DB) -> PaperResponse:
    paper = db.scalar(select(Paper).where(Paper.id == paper_id))
    if paper is None:
        raise HTTPException(status_code=404, detail="Paper not found")
    return to_response(paper)


@router.patch("/{paper_id}", response_model=PaperResponse)
def update_paper(paper_id: str, payload: PaperUpdate, db: DB) -> PaperResponse:
    paper = db.scalar(select(Paper).where(Paper.id == paper_id))
    if paper is None:
        raise HTTPException(status_code=404, detail="Paper not found")

    if payload.doi is not None:
        paper.doi = payload.doi
    if payload.title is not None:
        paper.title = payload.title
    if payload.abstract is not None:
        paper.abstract = payload.abstract
    if payload.publishedYear is not None:
        paper.published_year = payload.publishedYear
    if payload.useAsCitation is not None:
        paper.use_as_citation = payload.useAsCitation
    if payload.authors is not None:
        paper.set_authors(payload.authors)
    if payload.topics is not None:
        paper.tags = ensure_tags(db, payload.topics)
    # original_filename is immutable after creation; not patchable

    db.commit()
    db.refresh(paper)
    return to_response(paper)


@router.delete("/{paper_id}", status_code=204)
def delete_paper(paper_id: str, db: DB) -> None:
    paper = db.scalar(select(Paper).where(Paper.id == paper_id))
    if paper is None:
        raise HTTPException(status_code=404, detail="Paper not found")
    db.delete(paper)
    db.commit()


@router.post("/upload", status_code=201, response_model=list[PaperResponse])
def upload_paper(file: UploadFile, db: DB) -> list[PaperResponse]:
    raw_bytes = file.file.read()

    if len(raw_bytes) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds maximum allowed size")

    original_filename = file.filename or "Untitled"
    normalized_filename = normalize_filename(original_filename)
    content_hash = hashlib.sha256(raw_bytes).hexdigest()
    suffix = Path(original_filename).suffix.lower()

    if suffix != ".pdf":
        raise HTTPException(
            status_code=415,
            detail="Only PDF files are supported",
        )

    existing_name = db.scalar(
        select(Paper).where(Paper.normalized_filename == normalized_filename)
    )
    if existing_name is not None:
        raise HTTPException(
            status_code=409,
            detail=duplicate_detail(original_filename, "duplicate_filename"),
        )

    existing_hash = db.scalar(select(Paper).where(Paper.content_hash == content_hash))
    if existing_hash is not None:
        raise HTTPException(
            status_code=409,
            detail=duplicate_detail(original_filename, "duplicate_content"),
        )

    title = Path(original_filename).stem
    authors: list[str] = []
    published_year: int | None = None
    doi: str | None = None
    abstract: str | None = None
    topics: list[str] = []

    if suffix == ".pdf":
        try:
            extracted = extract_pdf(raw_bytes)
        except ValueError as exc:
            if str(exc) == "not_pdf":
                raise HTTPException(
                    status_code=415, detail="Uploaded file is not a valid PDF"
                ) from exc
            if str(exc) == "encrypted_pdf":
                raise HTTPException(
                    status_code=422,
                    detail="PDF is password-protected and cannot be processed",
                ) from exc
            raise

        crossref = query_crossref(
            pdf_title=extracted.pdf_title,
            pdf_author=extracted.pdf_author,
            pdf_doi=extracted.pdf_doi,
        )
        gemini = enrich_with_gemini(
            text=extracted.text, crossref_found=crossref.matched
        )

        title = crossref.title or gemini.title or Path(original_filename).stem
        authors = crossref.authors or gemini.authors
        published_year = crossref.year or gemini.year
        doi = crossref.doi or extracted.pdf_doi
        abstract = gemini.abstract
        topics = gemini.topics

    paper = Paper(
        original_filename=original_filename,
        normalized_filename=normalized_filename,
        content_hash=content_hash,
        title=title,
        doi=doi,
        abstract=abstract,
        published_year=published_year,
        use_as_citation=0,
    )
    paper.set_authors(authors)
    paper.tags = ensure_tags(db, topics)

    db.add(paper)
    db.commit()
    db.refresh(paper)
    return [to_response(paper)]
