# Java2Bedrock Converter

A small Express website that inspects Minecraft Java `.jar` / `.zip` archives and creates a Bedrock **resource-pack starter** (`.mcpack`). It is not a complete Java mod-to-Bedrock converter: Java code, gameplay logic, entities, blocks, recipes, GUIs, models, sounds, and animations are not automatically converted.

## Deploy on Render

- Runtime: Node.js 18 or newer
- Build command: `npm install`
- Start command: `npm start`
- Root directory: blank (the repository root)

After committing changes to GitHub, Render can deploy the latest commit automatically. You can also use **Manual Deploy → Deploy latest commit**.

## Files

- `server.js` — Express API, archive inspection, resource-pack generation
- `public/index.html` — page markup
- `public/style.css` — UI styling
- `public/app.js` — upload and conversion interface

## Limits and safety

- Upload limit: 100 MB
- Archive entry limit: 20,000 files
- Expanded archive size limit: 300 MB
- Candidate texture limit: 5,000 PNG files
- Uploaded JAR files are inspected as archives only. Their Java code is never executed.
- Files are held in memory for processing and are not permanently stored.

## Local run

```bash
npm install
npm start
```

Then open `http://localhost:3000`.


## Update an existing Render deployment

1. Replace the repository files with the files in this project ZIP, preserving the `public/` folder.
2. Commit the changes to the `main` branch.
3. In Render, choose **Manual Deploy → Deploy latest commit**.
4. Wait for the service status to show **Live**.
5. Open the website in a private/incognito tab or clear the browser cache.
6. Test `/api/health`; it should return `ok: true`.

The browser progress indicator is intentionally capped below 100% while the server is processing. It reaches 100% only after the server returns a valid `.mcpack`. If it stays near 88% and then times out, check the Render service Logs for the `Conversion started` and `Conversion complete` messages.
