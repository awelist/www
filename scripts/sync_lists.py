import json
import os
import urllib.request
from pathlib import Path

ORG = "awelist"
DATA_PATH = Path("data/lists.json")
SKIP_REPOS = {".github", "awelist.github.io"}
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN")


def fetch_org_repos(org: str) -> list[dict]:
    repos = []
    page = 1
    while True:
        url = f"https://api.github.com/orgs/{org}/repos?per_page=100&page={page}&type=public"
        req = urllib.request.Request(
            url,
            headers={
                "Accept": "application/vnd.github+json",
                "User-Agent": "awelist-sync-script",
                **({"Authorization": f"Bearer {GITHUB_TOKEN}"} if GITHUB_TOKEN else {}),
            },
        )
        with urllib.request.urlopen(req) as resp:
            batch = json.loads(resp.read().decode("utf-8"))
        if not batch:
            break
        repos.extend(batch)
        page += 1
    return repos


def normalize_url(url: str) -> str:
    url = url.rstrip("/")
    for suffix in ("/tree/main", "/tree/master"):
        if url.endswith(suffix):
            url = url[: -len(suffix)]
    return url.lower()


def format_title(repo_name: str) -> str:
    parts = repo_name.replace("_", "-").split("-")
    return " ".join(p.capitalize() for p in parts)


def main() -> None:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Could not find {DATA_PATH}")

    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    existing_lists = data.get("lists", [])
    existing_urls = {normalize_url(item["url"]) for item in existing_lists}

    repos = fetch_org_repos(ORG)
    added = 0

    for repo in repos:
        name = repo["name"]
        if repo.get("archived") or name in SKIP_REPOS:
            continue

        html_url = repo["html_url"].rstrip("/")
        if normalize_url(html_url) in existing_urls:
            continue

        description = (
            repo.get("description")
            or f"Curated list of {format_title(name)} resources."
        ).strip()
        topics = repo.get("topics") or []

        existing_lists.append(
            {
                "title": format_title(name),
                "url": html_url,
                "description": description,
                "category": "Uncategorized",
                "icon": "format_list_bulleted",
                "featured": False,
                "aliases": [name, *topics],
                "signals": ["Curated", "Linked repo"],
            }
        )
        existing_urls.add(normalize_url(html_url))
        added += 1

    # Sort alphabetically by title
    existing_lists.sort(key=lambda x: x["title"].lower())
    data["lists"] = existing_lists

    # Recalculate category counts
    counts: dict[str, int] = {}
    for item in existing_lists:
        cat = item.get("category", "Uncategorized")
        counts[cat] = counts.get(cat, 0) + 1

    cat_map = {c["name"]: c for c in data.get("categories", [])}
    for cat_name, count in sorted(counts.items()):
        if cat_name in cat_map:
            cat_map[cat_name]["count"] = count
        else:
            cat_map[cat_name] = {"name": cat_name, "count": count, "icon": "category"}

    data["categories"] = sorted(
        (c for c in cat_map.values() if c["count"] > 0),
        key=lambda c: c["name"].lower(),
    )

    DATA_PATH.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"Done. Added {added} missing repositories. Total lists: {len(existing_lists)}.")


if __name__ == "__main__":
    main()
