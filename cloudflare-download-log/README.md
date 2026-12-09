# Download acceptance log

Optional Cloudflare Worker + D1 backend for recording license acceptance and download-start events without storing names, email addresses, IP addresses, or user-agent strings in the application database.

## Deploy

1. Sign in to Cloudflare with Wrangler:

   ```bash
   npx wrangler login
   ```

2. Create the D1 database:

   ```bash
   npx wrangler d1 create ami-sheet-music-download-log
   ```

3. Copy `wrangler.toml.example` to `wrangler.toml` and replace the database ID with the value returned in step 2.
4. Create the database tables:

   ```bash
   npx wrangler d1 execute ami-sheet-music-download-log --remote --file=schema.sql
   ```

5. Deploy the Worker:

   ```bash
   npx wrangler deploy
   ```

6. Put the deployed `/events` URL in `assets/config.js`, test it, and then set `requireDownloadLog` to `true` if downloads should stop whenever the log cannot be saved.

View recent records with:

```bash
npx wrangler d1 execute ami-sheet-music-download-log --remote --command="SELECT event_type, piece, file_name, license_version, occurred_at, receipt_id FROM download_events ORDER BY occurred_at DESC LIMIT 100"
```

The public `GET /counts` endpoint returns the display baseline plus the aggregate `download_started` count for each PDF. The website loads it on page load, refreshes it once a minute, and updates the visible count after a successful download event. Individual event records are never exposed publicly. Baselines live in `download_count_baselines`, separately from genuine events, so the event log remains accurate and auditable.

## Important limitation

The PDFs are public files in the GitHub Pages repository. This logger records normal website-button activity, but a visitor who knows a direct PDF URL can bypass the dialog. Guaranteed gated downloads require moving the PDFs to private storage such as Cloudflare R2 and serving short-lived download URLs from the Worker.
