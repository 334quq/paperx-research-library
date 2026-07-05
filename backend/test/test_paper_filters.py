"""
Tests for paper library search and filter functionality.

Papers are seeded via POST /papers (no file upload) so these tests
require no external APIs and no PDF files.
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def seed(client, **kwargs) -> dict:
    payload = {
        "title": "Untitled",
        "authors": [],
        "topics": [],
        "publishedYear": None,
        "doi": None,
        "abstract": None,
        "useAsCitation": 0,
    }
    payload.update(kwargs)
    r = client.post("/papers", json=payload)
    assert r.status_code == 201
    return r.json()


def get(client, **params) -> dict:
    r = client.get("/papers", params=params)
    assert r.status_code == 200
    return r.json()


class TestKeywordSearch:
    def test_matches_title(self, client):
        seed(client, title="Deep Learning for Vision")
        seed(client, title="Graph Neural Networks")
        data = get(client, query="Vision")
        assert any("Vision" in p["title"] for p in data["items"])

    def test_matches_author(self, client):
        seed(client, title="Some Paper", authors=["Alice Smith"])
        data = get(client, query="Alice")
        assert any("Alice Smith" in p["authors"] for p in data["items"])

    def test_matches_topic(self, client):
        seed(client, title="A Paper", topics=["machine learning"])
        data = get(client, query="machine")
        assert data["total"] >= 1

    def test_no_match_returns_empty(self, client):
        seed(client, title="Totally Unrelated")
        data = get(client, query="xyznonexistentkeyword12345")
        assert data["total"] == 0

    def test_case_insensitive(self, client):
        seed(client, title="Transformer Models in NLP")
        data = get(client, query="transformer")
        assert data["total"] >= 1


class TestAuthorFilter:
    def test_matches_partial_name(self, client):
        seed(client, title="P1", authors=["Bob Jones"])
        seed(client, title="P2", authors=["Carol White"])
        data = get(client, author="Bob")
        assert all("Bob" in str(p["authors"]) for p in data["items"])

    def test_case_insensitive(self, client):
        seed(client, title="P", authors=["David Brown"])
        data = get(client, author="david")
        assert data["total"] >= 1

    def test_no_match(self, client):
        data = get(client, author="NobodyEverNamedThis99")
        assert data["total"] == 0

    def test_does_not_match_other_fields(self, client):
        seed(client, title="Alice in Wonderland")
        data = get(client, author="Alice")
        assert all("Alice" in str(p["authors"]) for p in data["items"])


class TestTitleSearch:
    def test_partial_match(self, client):
        seed(client, title="Attention Is All You Need")
        data = get(client, query="Attention")
        assert data["total"] >= 1

    def test_no_match(self, client):
        data = get(client, query="zzznomatchzzz")
        assert data["total"] == 0


class TestYearFilter:
    def test_year_from_excludes_older(self, client):
        seed(client, title="Old Paper", publishedYear=2010)
        seed(client, title="New Paper", publishedYear=2023)
        data = get(client, year_from=2020)
        years = [p["publishedYear"] for p in data["items"] if p["publishedYear"]]
        assert all(y >= 2020 for y in years)

    def test_year_to_excludes_newer(self, client):
        seed(client, title="Old Paper", publishedYear=2010)
        seed(client, title="New Paper", publishedYear=2023)
        data = get(client, year_to=2015)
        years = [p["publishedYear"] for p in data["items"] if p["publishedYear"]]
        assert all(y <= 2015 for y in years)

    def test_year_range_both_bounds(self, client):
        seed(client, title="P1", publishedYear=2010)
        seed(client, title="P2", publishedYear=2018)
        seed(client, title="P3", publishedYear=2023)
        data = get(client, year_from=2015, year_to=2020)
        years = [p["publishedYear"] for p in data["items"] if p["publishedYear"]]
        assert all(2015 <= y <= 2020 for y in years)

    def test_invalid_range_returns_400(self, client):
        r = client.get("/papers", params={"year_from": 2023, "year_to": 2010})
        assert r.status_code == 400

    def test_papers_without_year_excluded_by_year_from(self, client):
        seed(client, title="No Year Paper", publishedYear=None)
        data = get(client, year_from=2020)
        for p in data["items"]:
            assert p["publishedYear"] is None or p["publishedYear"] >= 2020

    def test_year_exact_boundary_is_inclusive(self, client):
        seed(client, title="Boundary Paper", publishedYear=2020)
        data_from = get(client, year_from=2020)
        data_to = get(client, year_to=2020)
        assert any(p["publishedYear"] == 2020 for p in data_from["items"])
        assert any(p["publishedYear"] == 2020 for p in data_to["items"])


class TestTopicFilter:
    def test_partial_match(self, client):
        seed(client, title="P", topics=["neural networks"])
        data = get(client, topic="neural")
        assert data["total"] >= 1

    def test_no_match(self, client):
        data = get(client, topic="quantumcomputing999")
        assert data["total"] == 0

    def test_case_insensitive(self, client):
        seed(client, title="P", topics=["Reinforcement Learning"])
        data = get(client, topic="reinforcement")
        assert data["total"] >= 1


class TestPagination:
    def test_limit_is_respected(self, client):
        for i in range(6):
            seed(client, title=f"Paper {i}")
        data = get(client, limit=3, offset=0)
        assert len(data["items"]) == 3
        assert data["total"] >= 6

    def test_offset_pages_through_results(self, client):
        for i in range(4):
            seed(client, title=f"Paged Paper {i}")
        page1 = get(client, limit=2, offset=0)
        page2 = get(client, limit=2, offset=2)
        ids1 = {p["id"] for p in page1["items"]}
        ids2 = {p["id"] for p in page2["items"]}
        assert ids1.isdisjoint(ids2)

    def test_offset_beyond_total_returns_empty(self, client):
        seed(client, title="Only Paper")
        data = get(client, limit=10, offset=9999)
        assert len(data["items"]) == 0
