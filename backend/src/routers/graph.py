from fastapi import APIRouter

from ..schemas.graph import GraphResponse
from ..services.graph import build_reference_graph, build_topic_graph

router = APIRouter(prefix="/graph", tags=["graph"])


@router.get("/ref/{doi:path}", response_model=GraphResponse)
def get_reference_graph(doi: str) -> GraphResponse:
    return build_reference_graph(doi)


@router.get("/topics/{doi:path}", response_model=GraphResponse)
def get_topics_graph(doi: str) -> GraphResponse:
    return build_topic_graph(doi)
