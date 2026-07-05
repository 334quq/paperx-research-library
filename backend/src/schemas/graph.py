from pydantic import BaseModel


class PaperDataNode(BaseModel):
    title: str
    author: str
    year: int
    citations: int
    topics: list[str]


class GraphNode(BaseModel):
    id: str
    layer: int
    data: PaperDataNode


class GraphLink(BaseModel):
    source: str
    target: str


class GraphResponse(BaseModel):
    nodes: list[GraphNode]
    links: list[GraphLink]
