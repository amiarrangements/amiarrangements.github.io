# Ami Arrangements

Static website for the Ami Arrangements piano sheet music library.

Public audience figures displayed in the hero are rounded snapshots of YouTube and Bilibili totals. Update the values and date in `index.html` when refreshing them.

## Add a piece

To add a new piece, copy an existing object in `data/scores.json`, change its title and metadata, add its thumbnail to `assets/images/`, and put its PDF in `scores/`.

Every download button opens the click-through Sheet Music License in `license.html`. Optional Cloudflare Worker + D1 logging infrastructure is in `cloudflare-download-log/`; server-side logging remains disabled until its deployed `/events` URL is added to `assets/config.js`.

Each score card can show its near-real-time download total from the Worker's public aggregate `/counts` endpoint. The displayed total combines an optional per-file baseline with successful `download_started` events, refreshes once a minute, and does not expose individual download records. Baselines are stored separately from the genuine event log.

## Preview locally

From this directory, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Publish

Create a public GitHub repository named `amiarrangements.github.io`, push the `main` branch, and select **Deploy from a branch → main / root** under **Settings → Pages** if Pages is not enabled automatically.

## Privacy

This repository intentionally contains no personal email address, analytics identifier, or link to the owner's separate identity. Before uploading PDFs, inspect their document metadata for author or creator names.

Website source code may be reused with attribution. Sheet music and third-party compositions are not covered by a software license and remain subject to their respective rights.
