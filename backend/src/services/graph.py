from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ..db import get_db
from ..models.paper import Paper
from ..models.tag import Tag
from ..schemas.graph import GraphLink, GraphNode, GraphResponse, PaperDataNode
from ..services.crossref import PaperReference, get_paper_references


def _is_complete_l1(ref: PaperReference) -> bool:
    return bool(ref.doi)


def _is_complete_l2(ref: PaperReference) -> bool:
    return bool(ref.title)


def _make_node(id: str, title: str, author: str, year: int, layer: int) -> GraphNode:
    return GraphNode(
        id=id,
        layer=layer,
        data=PaperDataNode(
            title=title, author=author, year=year, citations=0, topics=[]
        ),
    )


def build_reference_graph(doi: str) -> GraphResponse:
    with next(get_db()) as db:
        paper = db.scalar(select(Paper).where(Paper.doi == doi))
    root_title = paper.title if paper else doi
    root_author = paper.get_authors()[0] if paper and paper.get_authors() else ""
    root_year = paper.published_year or 0 if paper else 0

    nodes: list[GraphNode] = [
        _make_node(
            id=doi, title=root_title, author=root_author, year=root_year, layer=0
        )
    ]
    links: list[GraphLink] = []

    # Layer 1 — references of root paper (max 8)
    layer1_refs = [r for r in get_paper_references(doi).items if _is_complete_l1(r)][:8]
    layer1_dois: list[str] = []
    for i, ref in enumerate(layer1_refs):
        node_id = ref.doi or f"ref-{i}"
        title = ref.title or "Unknown Paper"
        if len(title) > 100:
            title = title[:97] + "..."
        nodes.append(
            _make_node(
                id=node_id,
                title=title,
                author=ref.author or "",
                year=int(ref.year or 0),
                layer=1,
            )
        )
        links.append(GraphLink(source=doi, target=node_id))
        if ref.doi:
            layer1_dois.append(ref.doi)

    # Layer 2 — references of each layer 1 node (max 3 per layer 1 node)
    seen_ids = {n.id for n in nodes}
    for parent_doi in layer1_dois:
        count = 0
        for j, ref in enumerate(
            r for r in get_paper_references(parent_doi).items if _is_complete_l2(r)
        ):
            if count >= 3:
                break
            node_id = ref.doi or f"ref-l2-{j}"
            if node_id in seen_ids:
                continue
            title = ref.title or "Unknown Paper"
            if len(title) > 100:
                title = title[:97] + "..."
            nodes.append(
                _make_node(
                    id=node_id,
                    title=title,
                    author=ref.author or "",
                    year=int(ref.year or 0),
                    layer=2,
                )
            )
            links.append(GraphLink(source=parent_doi, target=node_id))
            seen_ids.add(node_id)
            count += 1

    return GraphResponse(nodes=nodes, links=links)


def build_topic_graph(doi: str) -> GraphResponse:
    with next(get_db()) as db:
        paper = db.scalar(
            select(Paper).where(Paper.doi == doi).options(selectinload(Paper.tags))
        )

    if not paper:
        return GraphResponse(nodes=[], links=[])

    root_author = paper.get_authors()[0] if paper.get_authors() else ""
    nodes: list[GraphNode] = [
        _make_node(
            id=doi,
            title=paper.title,
            author=root_author,
            year=paper.published_year or 0,
            layer=0,
        )
    ]
    links: list[GraphLink] = []

    tag_ids = [tag.id for tag in paper.tags]
    if not tag_ids:
        return GraphResponse(nodes=nodes, links=[])

    with next(get_db()) as db:
        similar_papers = db.scalars(
            select(Paper)
            .where(Paper.id != paper.id)
            .where(Paper.tags.any(Tag.id.in_(tag_ids)))
            .options(selectinload(Paper.tags))
            .limit(10)
        ).all()

    for p in similar_papers:
        node_id = p.doi or p.id
        shared_topics = [t.name for t in p.tags if t.id in tag_ids]
        author = p.get_authors()[0] if p.get_authors() else ""
        nodes.append(
            GraphNode(
                id=node_id,
                layer=1,
                data=PaperDataNode(
                    title=p.title,
                    author=author,
                    year=p.published_year or 0,
                    citations=0,
                    topics=shared_topics,
                ),
            )
        )
        links.append(GraphLink(source=doi, target=node_id))

    return GraphResponse(nodes=nodes, links=links)
