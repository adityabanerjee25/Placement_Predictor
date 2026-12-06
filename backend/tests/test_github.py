import asyncio
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from backend.api.github import review_repository, scan_github, summarize_repositories


def test_review_reports_project_evidence_and_gaps():
    repo = {"name": "sample", "html_url": "https://github.com/ana/sample", "description": "Example", "language": "Python", "license": None}
    review = review_repository(repo, {"README.md", "src/app.py", "tests/test_app.py", ".github/workflows/ci.yml"})
    assert review["checks"] == {"README": True, "Tests": True, "CI": True, "License": False, "Description": True}
    assert review["suggestions"] == ["Add license"]


def test_scan_only_public_original_repos():
    class Response:
        def __init__(self, data):
            self.data = data

        def raise_for_status(self):
            pass

        def json(self):
            return self.data

    class Client:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, params):
            if url.endswith("/repos"):
                return Response([
                    {"name": "fork", "fork": True},
                    {"name": "app", "html_url": "https://github.com/ana/app", "default_branch": "main", "fork": False, "archived": False},
                ])
            assert url == "https://api.github.com/repos/ana/app/git/trees/main"
            return Response({"tree": [{"path": "README.md"}]})

    with patch("backend.api.github.httpx.AsyncClient", return_value=Client()):
        result = asyncio.run(scan_github("ana"))
    assert [repo["name"] for repo in result["repositories"]] == ["app"]
    with pytest.raises(HTTPException) as error:
        asyncio.run(scan_github("../private"))
    assert error.value.status_code == 400


def test_summary_counts_code_projects_and_scores_evidence():
    repo = {"name": "app", "html_url": "https://github.com/ana/app", "description": "App", "language": "Python"}
    complete = review_repository(repo, {"src/app.py", "README.md", "app.test.js", ".github/workflows/ci.yml"})
    assert complete["checks"]["Tests"]
    assert summarize_repositories([complete]) == {"projectCount": 1, "codingProficiency": 10.0, "languages": ["Python"]}
    empty = review_repository(repo, {"README.md", "node_modules/lib/index.js"})
    assert summarize_repositories([empty])["codingProficiency"] is None
    assert summarize_repositories([])["projectCount"] == 0
