# SKIBASE

## Authentifizierung starten

Starte den Frontend- und API-Server gemeinsam:

```powershell
npm run server:start
```

Die App ist anschließend unter `http://localhost:3001` verfügbar. Die
Kontodaten werden AES-256-GCM-verschlüsselt in `server/data/users.enc.json`
gespeichert. Der lokale Schlüssel wird automatisch erstellt und ist durch
`.gitignore` geschützt.

Vor einem Release oder nach Änderungen an Tailwind-Klassen wird das lokale
Stylesheet mit `npm run build:css` neu erzeugt. So werden keine zur Laufzeit
ausführbaren CDN-Skripte benötigt.

Für Face ID beziehungsweise Passkeys muss `APP_ORIGIN` exakt zur aufgerufenen
Adresse passen. Google- und Apple-Anmeldungen benötigen OAuth-Zugangsdaten in
`server/.env`; eine ausgefüllte Vorlage mit den Callback-URLs steht in
`server/.env.example`.

Für eine öffentlich erreichbare Installation muss `APP_ORIGIN` auf die
HTTPS-Adresse gesetzt und TLS durch den Server oder einen vertrauenswürdigen
Reverse Proxy erzwungen werden. Nur über HTTPS erhalten Session-Cookies das
Attribut `Secure`.
