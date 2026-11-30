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
