# SkiBase 1.0 Release Checklist

## Produktionsserver

- Linux-User und Verzeichnis: `/opt/SkiBase`
- Node.js Startbefehl: `node server/index.js`
- Reverse Proxy: Caddy auf Port 80/443
- Backend-Port: `127.0.0.1:3003`
- Öffentliche Adresse: `https://skibase-app.duckdns.org`
- Systemd-Datei: `deploy/skibase.service`

## Pflichtkonfiguration

`server/.env` muss mindestens enthalten:

- `APP_ORIGIN=https://skibase-app.duckdns.org`
- `WEBAUTHN_RP_ID=skibase-app.duckdns.org`
- `AUTH_ENCRYPTION_KEY=<32 zufällige Bytes als Base64>`
- `GIFT_CODE_ADMIN_SECRET=<mindestens 32 zufällige Zeichen>`
- vollständige SMTP-Werte

Google-OAuth wird erst mit der offiziellen Redirect URI aktiviert:

- `https://skibase-app.duckdns.org/api/auth/google/callback`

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

## PM2 und Caddy

Im Projektverzeichnis starten, stoppen oder neu starten:

```bash
npm run server:pm2:start
npm run server:pm2:stop
npm run server:pm2:restart
pm2 save
```

`pm2 save` speichert die Prozessliste für den bereits eingerichteten PM2-Systemstart. `deploy/Caddyfile` leitet die Domain an Port 3003 weiter.

## Systemd (Alternative)

```bash
sudo cp deploy/skibase.service /etc/systemd/system/skibase.service
sudo systemctl daemon-reload
sudo systemctl enable --now skibase
sudo systemctl status skibase
```

Caddy kann mit `deploy/Caddyfile` konfiguriert werden. Danach DNS und TLS über Caddy prüfen.

## Stripe (Pro-Abonnement)

1. Im Stripe-Dashboard ein Produkt „SkiBase Pro“ mit wiederkehrenden Preisen (monatlich und/oder jährlich) anlegen und die Price-IDs (`price_…`) kopieren.
2. Unter Entwickler → API-Schlüssel den geheimen Schlüssel (`sk_live_…`, zum Testen `sk_test_…`) kopieren.
3. Unter Entwickler → Webhooks einen Endpunkt `https://skibase-app.duckdns.org/api/stripe/webhook` mit den Events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` und `customer.subscription.deleted` anlegen und das Signing-Secret (`whsec_…`) kopieren.
4. Unter Einstellungen → Billing → Kundenportal das Portal aktivieren (Kündigung, Zahlungsmethode, Rechnungen).
5. In `server/.env` `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY` und/oder `STRIPE_PRICE_YEARLY` eintragen und mit `npm run server:pm2:restart` neu starten.

Lokal lässt sich der Ablauf mit der Stripe CLI testen: `stripe listen --forward-to localhost:3003/api/stripe/webhook`.

Vor dem Livebetrieb sind AGB, Widerrufsbelehrung und Impressum erforderlich; Stripe zeigt Links dazu im Checkout an, wenn sie im Dashboard hinterlegt sind.

## Pro-Codes verwalten

`npm run gift-code:list` zeigt die Codes und ihre IDs. Mit
`npm run gift-code:remove -- <id>` wird der Code entfernt und eine durch ihn
erteilte Pro-Freischaltung widerrufen; ein aktives Stripe-Abo bleibt bestehen.
Der Befehl funktioniert auch für bereits gelöschte Codes, solange ihre ID noch
bei einem damit freigeschalteten Konto hinterlegt ist. Danach das Profil neu laden.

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
8. Google-Anmeldung sowie Kontoverknüpfung.
9. Profil ändern, Avatar ändern/löschen und Konto löschen.
10. Free-/Trial-/Pro-Limits prüfen.
11. Gutscheincodes einlösen.
12. Restart des Servers ohne Verlust von Benutzerkonten.
