# Smart Waste Management — CSV → Predictions pipeline

This project contains a small CSV-based pipeline to generate `data/predictions.json` (aggregated area predictions) and a Leaflet frontend in `predictions.html` that automatically polls for updates.

Quick start

1. Ensure Node.js is installed (v14+ recommended).

2. One-time precompute (reads the default CSV):
```bash
npm run precompute
```

3. Precompute from a directory of CSV files (merge all `.csv` in `data/csvs/`):
```bash
npm run precompute:dir
```

4. Start the watcher (recomputes when the CSV or CSV directory changes):
```bash
npm run watch
# or for a folder of CSVs
npm run watch:dir
```

5. Serve the site (static):
```bash
npm run serve
```

Open `http://localhost:8080/predictions.html` (or the port printed by the server).

Files of interest

- `hotspot_reports_based.csv` — source CSV (default).
- `data/area_centroids.json` — optional area→lat/lon lookup used to place markers on the map.
- `data/predictions.json` — generated output consumed by `predictions.js`.
- `scripts/precompute.js` — CSV → aggregated JSON logic; supports `--csv` or `--dir` and `--window` (days).
- `scripts/watcher.js` — watches a file or directory and runs precompute on changes.

Notes

- If your CSV rows do not include lat/lon, add area centroids to `data/area_centroids.json` so markers appear on the map.
- The frontend polls `data/predictions.json` every 10s by default and updates map layers when the file changes.
- For immediate push updates instead of polling, I can add a small Express server with SSE/socket.io.
