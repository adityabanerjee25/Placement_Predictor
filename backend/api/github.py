"""Read public repository structure; these checks do not assess code correctness."""

import re
from urllib.parse import quote

import httpx
from fastapi import HTTPException


def review_repository(repo: dict, paths: set[str]) -> dict:
    lower = {path.lower() for path in paths}
    checks = {
        "README": any(path.split("/")[0].startswith("readme") for path in lower),
        "Tests": any(path.startswith(("tests/", "test/", "__tests__/")) or "/tests/" in path for path in lower),
        "CI": any(path.startswith(".github/workflows/") for path in lower),
        "License": any(path.split("/")[0].startswith(("license", "licence")) for path in lower) or bool(repo.get("license")),
        "Description": bool(repo.get("description")),
    }
    return {
        "name": repo["name"], "url": repo["html_url"], "language": repo.get("language"),
        "checks": checks,
        "suggestions": [f"Add {name.lower()}" for name, present in checks.items() if not present],
    }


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
    return {"username": username, "repositories": reviews, "scope": "Up to five recently updated public, non-fork repositories. Structure checks only; no code correctness or security review."}
