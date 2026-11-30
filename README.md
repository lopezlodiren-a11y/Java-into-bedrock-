# Java2Bedrock Converter

A small full-stack website for Android-friendly editing in SPCK Editor. It analyzes Java mod `.jar` / `.zip` archives and generates a Bedrock **resource-pack starter** (`.mcpack`) with:
- A Bedrock `manifest.json`
- PNG textures copied from `assets/minecraft/textures/` into a Bedrock-style `textures/` folder
- A conversion report describing what still needs manual work

## Important limitation

This is **not** an automatic Java-mod-to-Bedrock converter. Java and Bedrock use different modding APIs and runtime systems. Java gameplay code, custom blocks/items, entities, recipes, GUIs, models, and many animations need to be recreated for Bedrock. The generated pack is a starting point only.

## Project structure

```text
Java2Bedrock-Converter/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── package.json
├── server.js
└── README.md
```

## Run the server

You need Node.js 18 or newer. SPCK Editor is used to edit the files; it does not itself host or run this Node.js backend.

On a computer or a Node.js hosting provider:

1. Upload/extract this project.
2. Open a terminal in the project folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

For a phone-only workflow, you can edit the project in SPCK, then deploy the complete folder to a Node.js hosting service that supports Express. Set its start command to `npm start`. Do not put secret keys in frontend JavaScript.

## API

- `GET /api/health` — server health check.
- `POST /api/convert` — multipart form upload with field name `modFile`; accepts `.jar` or `.zip`, maximum 100 MB; returns an `.mcpack` file.

## Safety and privacy

- The server treats uploaded archives as data and never executes Java code.
- This demo uses in-memory uploads and does not intentionally save uploaded archives to disk.
- Add authentication, rate limits, request limits, malware scanning, and a privacy policy before making a public service.
- Only upload mods you are allowed to use. Respect the mod author's license and do not redistribute copyrighted assets without permission.

## Next development steps

For deeper conversion, implement individual compatibility adapters for specific mods and recreate their behavior using Bedrock Add-on JSON, resource/behavior packs, and Script API where supported. Each mod needs its own compatibility review and testing.
