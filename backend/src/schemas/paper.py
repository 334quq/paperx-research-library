# backend/src/schemas/paper.py
from pydantic import BaseModel, Field


class PaperBase(BaseModel):
    doi: str | None = None
    title: str
    authors: list[str] = Field(default_factory=list)
    abstract: str | None = None
    publishedYear: int | None = None
    useAsCitation: int = 0
    topics: list[str] = Field(default_factory=list)


class PaperCreate(PaperBase):
    pass


class PaperUpdate(BaseModel):
    doi: str | None = None
    title: str | None = None
    authors: list[str] | None = None
    abstract: str | None = None
    publishedYear: int | None = None
    useAsCitation: int | None = None
    topics: list[str] | None = None


class PaperResponse(PaperBase):
    id: str
    originalFilename: str | None = None
    model_config = {"from_attributes": True}


class PaperListResponse(BaseModel):
    items: list[PaperResponse]
    total: int
    limit: int
    offset: int
