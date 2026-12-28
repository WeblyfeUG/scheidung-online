# Klickbarer Dummy (`/dummy/`)

Kopie von Website, Kanzlei-HQ und Mandantenbereich, die ohne Server läuft:
`dummy/demo-api.js` fängt alle `/api/*`-Aufrufe ab und beantwortet sie mit dem
**echten API-Code** (`dummy/demo-backend.js`, gebündelt aus `api/`) auf Beispieldaten.
Änderungen bleiben nur im jeweiligen Browser (localStorage), nichts wird verschickt.

- Einstieg: `/dummy/` · HQ-Anmeldung `kanzlei` / `Demo-2026`
- Menü „Dummy“ unten links: Bereiche, Mandanten-Links, Postausgang, Zurücksetzen
- KI-Einordnung im Dummy: einfache Regeln statt API-Aufruf

## Neu bauen (nach Änderungen an `api/`)

```bash
cd tools/dummy && npm install && npm run build      # → dummy/demo-backend.js
```

Beispieldaten (`dummy/demo-seed.json`) neu erzeugen: `tools/devserver.js` mit
`HQ_USERS=kanzlei:Demo-2026`, `MAIL_PROVIDER=log`, `LINK_BASE_URL=https://demo.local`
starten, dann `seed.js` (Umgebung `PORT`, `MAILS`, `STORE`, `LINKS`) und
`node mkseed.js <Ordner> ../../dummy/demo-seed.json`.

Seiten aus dem Hauptverzeichnis werden mit diesen Anpassungen kopiert:
`index.html` → `start.html`, `<script src="demo-api.js">` als erstes Element im `<head>`,
`noindex`, Mandanten-Links als `mandant.html#m/TOKEN` statt `/m/TOKEN`.
