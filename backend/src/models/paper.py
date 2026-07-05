# backend/src/models/paper.py
import json
import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Table, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..db import Base

paper_tags = Table(
    "paper_tags",
    Base.metadata,
    Column("paper_id", String(36), ForeignKey("papers.id"), primary_key=True),
    Column("tag_id", Integer, ForeignKey("tags.id"), primary_key=True),
)


class Paper(Base):
    __tablename__ = "papers"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    original_filename: Mapped[str | None] = mapped_column(String(512), nullable=True)
    normalized_filename: Mapped[str | None] = mapped_column(String(512), nullable=True)
    content_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    doi: Mapped[str | None] = mapped_column(String(128), nullable=True)
    title: Mapped[str] = mapped_column(String(512))
    abstract: Mapped[str | None] = mapped_column(Text, nullable=True)

    authors_json: Mapped[str] = mapped_column(Text, default="[]")
    published_year: Mapped[int | None] = mapped_column(nullable=True)
    use_as_citation: Mapped[int] = mapped_column(default=0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    tags = relationship("Tag", secondary=paper_tags, back_populates="papers")

    def get_authors(self) -> list[str]:
        try:
            return list(json.loads(self.authors_json))
        except Exception:
            return []

    def set_authors(self, authors: list[str]) -> None:
        self.authors_json = json.dumps(authors)
