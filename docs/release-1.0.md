# SkiBase 1.0 Release Checklist

## Produktionsserver

- Linux-User und Verzeichnis: `/opt/SkiBase`
- Node.js Startbefehl: `node server/index.js`
- Reverse Proxy: Caddy auf Port 80/443
- Backend-Port: `127.0.0.1:3001`
- Systemd-Datei: `deploy/skibase.service`

## Pflichtkonfiguration

`server/.env` muss mindestens enthalten:

- `APP_ORIGIN=https://skibase-app.com`
- `WEBAUTHN_RP_ID=skibase-app.com`
- `AUTH_ENCRYPTION_KEY=<32 zufällige Bytes als Base64>`
- `GIFT_CODE_ADMIN_SECRET=<mindestens 32 zufällige Zeichen>`
- vollständige SMTP-Werte

Google- und Apple-OAuth werden erst mit den jeweiligen offiziellen Redirect URIs aktiviert:

- `https://skibase-app.com/api/auth/google/callback`
- `https://skibase-app.com/api/auth/apple/callback`

Vor dem Start ausführen:

```bash
npm ci
npm run build:css
npm test
npm run production:check
```

Domain und TLS prüfen:

```bash
npm run production:verify-domain
npm run smoke:local
```

## Systemd und Caddy

```bash
sudo cp deploy/skibase.service /etc/systemd/system/skibase.service
sudo systemctl daemon-reload
sudo systemctl enable --now skibase
sudo systemctl status skibase
```

Caddy kann mit `deploy/Caddyfile` konfiguriert werden. Danach DNS und TLS über Caddy prüfen.

## Backup und Wiederherstellung

```bash
npm run auth:backup
```

Das Backup enthält `server/.env` und `server/data/` zusammen in einer komprimierten Datei plus SHA-256-Prüfsumme. Es muss verschlüsselt und außerhalb des Servers aufbewahrt werden.

Wiederherstellung:

```bash
npm run auth:restore -- backups/skibase-auth-<zeitstempel>.tar.gz
npm run auth:restart
```

## Smoke-Test

In Desktop- und Mobile-Browsern je mindestens prüfen:

1. Seitenaufruf über HTTPS und automatischer Redirect von HTTP.
2. Registrierung mit gültigen und ungültigen Eingaben.
3. Passwortanmeldung mit korrekt/inkorrekt.
4. Abmeldung und erneute Anmeldung.
5. 2FA aktivieren, Code öffnen, bestätigen und deaktivieren.
6. 2FA-Anmeldung mit gültigem Code, falschem Code und Sperre.
7. Passkey registrieren, anmelden und nach Neustart weiterhin verwenden.
8. Google- und Apple-Anmeldung sowie Kontoverknüpfung.
9. Profil ändern, Avatar ändern/löschen und Konto löschen.
10. Free-/Trial-/Pro-Limits prüfen.
11. Gutscheincodes einlösen.
12. Restart des Servers ohne Verlust von Benutzerkonten.
