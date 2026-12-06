# Ami Arrangements

Static website for the Ami Arrangements piano score library.

Public audience figures displayed in the hero are rounded snapshots of YouTube and Bilibili totals. Update the values and date in `index.html` when refreshing them.

## Add a score

1. Put the PDF in `scores/` using a lowercase filename, for example `spring-day-v1.0.pdf`.
2. Open `data/scores.json` and update the matching entry:

```json
"status": "available",
"pdf": "scores/spring-day-v1.0.pdf",
"version": "1.0"
```

3. Commit and push the change. The download button will appear automatically.

To add a new piece, copy an existing object in `data/scores.json` and change its fields. Valid `status` values are `available` and `coming-soon`.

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
