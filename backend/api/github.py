"""Read public repository structure; these checks do not assess code correctness."""

import re
from pathlib import PurePosixPath
from urllib.parse import quote

import httpx
from fastapi import HTTPException


def review_repository(repo: dict, paths: set[str]) -> dict:
    lower = {path.lower() for path in paths}
    checks = {
        "README": any(path.split("/")[0].startswith("readme") for path in lower),
        "Tests": any(path.startswith(("tests/", "test/", "__tests__/")) or "/tests/" in path or re.search(r"(?:^|/|\.)(?:test_[^/]+|[^/]+\.(?:test|spec))\.", path) for path in lower),
        "CI": any(path.startswith(".github/workflows/") for path in lower),
        "License": any(path.split("/")[0].startswith(("license", "licence")) for path in lower) or bool(repo.get("license")),
        "Description": bool(repo.get("description")),
    }
    source_files = sum(PurePosixPath(path).suffix in {".py", ".js", ".jsx", ".ts", ".tsx", ".java", ".cpp", ".c", ".cs", ".go", ".rs", ".rb", ".php", ".swift", ".kt"} and not any(part in {"node_modules", "vendor", "dist", "build"} for part in path.split("/")) for path in lower)
    return {
        "name": repo["name"], "url": repo["html_url"], "language": repo.get("language"),
        "checks": checks,
        "sourceFiles": source_files,
        "description": repo.get("description") or "No project description provided.",
        "suggestions": [f"Add {name.lower()}" for name, present in checks.items() if not present],
    }


def summarize_repositories(reviews: list[dict]) -> dict:
    projects = [repo for repo in reviews if repo["sourceFiles"] > 0]
    score = round(sum(2 + 2 * repo["checks"]["README"] + 3 * repo["checks"]["Tests"] + 2 * repo["checks"]["CI"] + repo["checks"]["Description"] for repo in projects) / len(projects), 1) if projects else None
    return {"projectCount": len(projects), "codingProficiency": score, "languages": sorted({repo["language"] for repo in projects if repo["language"]})}


async def scan_github(username: str) -> dict:
    if not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?", username):
        raise HTTPException(status_code=400, detail="Enter a valid GitHub username")
    try:
        async with httpx.AsyncClient(timeout=10, headers={"Accept": "application/vnd.github+json", "User-Agent": "PlacementPulse"}) as client:
            response = await client.get(f"https://api.github.com/users/{username}/repos", params={"sort": "pushed", "per_page": 20})
            response.raise_for_status()
            repos = [repo for repo in response.json() if not repo.get("fork") and not repo.get("archived")][:5]
            reviews = []
            for repo in repos:
                branch = quote(repo["default_branch"], safe="")
                tree = await client.get(f"https://api.github.com/repos/{username}/{quote(repo['name'], safe='')}/git/trees/{branch}", params={"recursive": 1})
                tree.raise_for_status()
                payload = tree.json()
                if payload.get("truncated"):
                    raise ValueError("Repository tree was truncated")
                reviews.append(review_repository(repo, {item["path"] for item in payload["tree"]}))
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="GitHub public repositories could not be analyzed") from exc
    return {"username": username, "repositories": reviews, "summary": summarize_repositories(reviews), "scope": "Sample: up to five original, active repositories from the 20 most recently pushed public repositories. Projects contain recognized source files. Proficiency is a repository evidence estimate, not a coding assessment.", "scoreMethod": "Per project: source files 2, README 2, tests 3, CI 2, description 1. Average out of 10; presence does not verify quality."}
