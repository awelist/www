# Awesome Lists Sync Bundle

This bundle contains the manual sync setup for keeping `data/lists.json` in sync with `https://github.com/awelist`.

## Contents

- `scripts/sync_lists.py` — Python 3.13 script that fetches all public, non-archived repositories from the `awelist` GitHub org, merges any missing ones into `data/lists.json` under `"category": "Uncategorized"`, preserves your curated metadata, and recalculates category counts.
- `README.md` — These instructions.

## Usage

1. Copy `scripts/sync_lists.py` into your Jekyll repository.
2. Run locally from the root of your repository (requires Python 3.x; no third-party packages needed):

   ```bash
   python scripts/sync_lists.py
   ```

   *(Optional)* Set `GITHUB_TOKEN` in your environment if you hit GitHub API rate limits:

   ```bash
   export GITHUB_TOKEN="your_token_here"
   python scripts/sync_lists.py
   ```

3. Review the new `"category": "Uncategorized"` entries in `data/lists.json`, assign them to the appropriate categories, re-run `python scripts/sync_lists.py` if you want counts refreshed, and commit your changes.

## Notes

- `normalize_url()` strips trailing `/tree/main` and `/tree/master` suffixes so existing entries pointing to a branch aren't duplicated.
- Add any meta or non-list repositories to `SKIP_REPOS` in `scripts/sync_lists.py`.
