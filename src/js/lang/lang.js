/*
MIT License

Copyright (c) 2027 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

export const LANGUAGE_STORAGE_KEY = "skibase_language";
export const DEFAULT_LANGUAGE = "de";
export const SUPPORTED_LANGUAGES = ["de", "en"];

export const translations = {
  de: {
    "binding.title": "Bindungseinstellung",
    "app.name": "SkiBase",
    "skiQr.title": "QR-Code erstellen",
    "skiQr.allTitle": "Ski-QR-Codes",
    "skiQr.allDescription": "Alle verfügbaren Ski-Codes auf einen Blick.",
    "skiQr.printAll": "Alle drucken / als PDF speichern",
    "skiQr.empty": "Es sind noch keine Ski verfügbar.",
    "skiQr.allError": "Die QR-Codes konnten nicht erstellt werden.",
    "skiQr.description": "Scanne den QR-Code, um die Ski-Details zu öffnen.",
    "skiQr.accessHint":
      "Der Code erteilt keine Freigabe. Der Ski muss mit derselben Kennung auf dem scannenden Gerät verfügbar sein. Eigene Ski benötigen auf anderen Geräten die Synchronisierung; ein Code für einen eigenen Ski öffnet nicht die Kopie eines Freigabe-Empfängers.",
    "skiQr.addressHint":
      "Der Code gilt für diese SkiBase-Adresse. Bei einer Änderung der Adresse muss er neu erstellt werden.",
    "skiQr.localHint":
      "Diese lokale Adresse ist auf anderen Geräten möglicherweise nicht erreichbar. Erstelle den Code über die öffentlich erreichbare SkiBase-Adresse.",
    "skiQr.download": "PNG herunterladen",
    "skiQr.print": "Drucken / als PDF speichern",
    "skiQr.unavailable": "Dieser Ski wurde nicht gefunden.",
    "skiQr.error": "Der QR-Code konnte nicht erstellt werden.",
    "share.title": "Geteilte Ski",
    "share.shareSki": "Ski teilen",
    "share.sharedBadge": "Geteilt",
    "share.outgoingBadge": "Freigegeben",
    "share.intro":
      "Die Empfänger benötigen zum Annehmen ein SkiBase-Konto und bestätigen ihre E-Mail-Adresse.",
    "share.email": "E-Mail-Adresse",
    "share.add": "Hinzufügen",
    "share.remove": "Entfernen",
    "share.permissions": "Berechtigung",
    "share.view": "Anschauen",
    "share.edit": "Bearbeiten",
    "share.editHint":
      "Bearbeiten umfasst den Ski, die Wachhistorie und freigegebene Logbucheinträge, aber nicht das Löschen des Skis.",
    "share.includeLogbook": "Zugehörige Logbucheinträge teilen",
    "share.send": "Einladungen senden",
    "share.skiUnavailable": "Dieser Ski kann nicht geteilt werden.",
    "share.invalidEmail":
      "Bitte eine gültige, noch nicht hinzugefügte E-Mail-Adresse eingeben.",
    "share.addRecipient": "Bitte mindestens eine E-Mail-Adresse hinzufügen.",
    "share.syncRequired":
      "Bitte melde dich an und aktiviere die Ski-Synchronisierung.",
    "share.logSyncRequired":
      "Bitte aktiviere auch die Logbuch-Synchronisierung.",
    "share.incoming": "Mit mir geteilt",
    "share.outgoing": "Von mir geteilt",
    "share.none": "Keine Einträge.",
    "share.pending": "Einladung offen",
    "share.accepted": "Angenommen",
    "share.accept": "Annehmen",
    "share.decline": "Ablehnen",
    "share.open": "Ski öffnen",
    "share.markUsedHint": "Den Wachsstatus geteilter Ski bitte separat ändern.",
    "share.logbookIncluded": "Mit Logbuch",
    "share.enterCode": "Gib den sechsstelligen Code aus deiner E-Mail ein.",
    "share.verify": "Bestätigen",
    "share.invitation": "Ski-Freigabe",
    "share.authProTitle": "Anmeldung & Pro erforderlich",
    "share.authRequired":
      "Bitte melde dich an, um Ski zu teilen. Diese Funktion ist nur mit SkiBase Pro verfügbar.",
    "share.proTitle": "SkiBase Pro erforderlich",
    "share.proRequired":
      "Das Teilen von Ski mit anderen Nutzerinnen und Nutzern ist nur mit SkiBase Pro verfügbar.",
    "share.proHint":
      "Mit SkiBase Pro kannst du Ski, Wachshistorie und Logbucheinträge teilen.",
    "share.sharedSkisAuthRequired":
      "Bitte melde dich an, um geteilte Ski zu sehen. Diese Funktion ist nur mit SkiBase Pro verfügbar.",
    "share.sharedSkisProRequired":
      "Geteilte Ski und Einladungen sind nur mit SkiBase Pro verfügbar.",

    "common.back": "Zurück",
    "common.cancel": "Abbrechen",
    "common.close": "Schließen",
    "common.delete": "Löschen",
    "common.done": "Fertig",
    "common.unknown": "Unbekannt",

    "category.skating": "Skating",
    "category.classic": "Klassisch",
    "category.doublePoling": "Double Poling",

    "nav.overview": "Ski-Übersicht",
    "nav.logbook": "Logbuch",
    "nav.waxStatus": "Wachs-Status",
    "nav.waxSuggestions": "Wachsvorschläge",
    "nav.settings": "Einstellungen",

    "menu.title": "Menü",
    "menu.wax-library": "Wachsbibliothek",
    "menu.generalSettings": "Allgemeine Einstellungen",

    "waxLibrary.header": "Wachsbibliothek",
    "waxLibrary.pageTitle": "SkiBase - Wachsbibliothek",
    "waxLibrary.infoButton": "Informationen zur Wachsbibliothek",
    "waxLibrary.infoTitle": "Welche Wachse besitzt du?",
    "waxLibrary.infoDescription":
      "Wähle nur die Wachse aus, die du tatsächlich verwendest. Die Wachsvorschläge berücksichtigen anschließend ausschließlich deine Auswahl.",
    "waxLibrary.infoTip":
      "Tipp: Öffne eine Serie und markiere einzelne Wachse. Über „Alle wählen“ kannst du eine komplette Serie hinzufügen. Die Auswahl wird automatisch gespeichert.",
    "waxLibrary.searchPlaceholder": "Wachs oder Marke suchen",
    "waxLibrary.filterCategoryLabel": "Wachsart filtern",
    "waxLibrary.filterBrandLabel": "Marke filtern",
    "waxLibrary.filterSeriesLabel": "Wachsserie filtern",
    "waxLibrary.filterAll": "Alle",
    "waxLibrary.glideWax": "Gleitwachs",
    "waxLibrary.gripWax": "Steigwachs",
    "waxLibrary.allSeries": "Alle Serien",
    "waxLibrary.selectedCount": "{selected} von {total} Wachsen ausgewählt",
    "waxLibrary.selectAll": "Alle auswählen",
    "waxLibrary.deselectAll": "Alle abwählen",
    "waxLibrary.seriesSelectedCount": "{selected} von {total} ausgewählt",
    "waxLibrary.selectSeries": "Serie auswählen",
    "waxLibrary.deselectSeries": "Serie abwählen",
    "waxLibrary.selectSeriesShort": "Alle wählen",
    "waxLibrary.deselectSeriesShort": "Abwählen",
    "waxLibrary.empty": "Keine Wachse gefunden.",
    "waxLibrary.save": "Speichern",
    "waxLibrary.reset": "Auswahl aufheben",

    "skiConfiguration.title": "Schliffe & Strukturen",
    "skiConfiguration.description":
      "Ergänze eigene Schliffe und Handstrukturen. Sie stehen anschließend in den passenden Auswahlfeldern zur Verfügung.",
    "skiConfiguration.grinds": "Eigene Schliffe",
    "skiConfiguration.grindsHint":
      "Für neue und bestehende Ski. Der Temperaturbereich ist optional und verbessert die Wachsempfehlung.",
    "skiConfiguration.minTemperature": "Min. °C",
    "skiConfiguration.maxTemperature": "Max. °C",
    "skiConfiguration.temperatureRangeLabel":
      "Temperaturbereich (°C, optional)",
    "skiConfiguration.firstTemperature": "Erste Temperatur in °C",
    "skiConfiguration.secondTemperature": "Zweite Temperatur in °C",
    "skiConfiguration.rangeTo": "bis",
    "skiConfiguration.temperatureRangePreview": "Bereich",
    "skiConfiguration.temperatureRangeHint":
      "Bereich mit den Reglern wählen; die Reihenfolge ist egal.",
    "skiConfiguration.temperatureRange": "{min} bis {max} °C",
    "skiConfiguration.temperatureRangeError":
      "Bitte beide Temperaturen gültig eingeben oder beide Felder leer lassen.",
    "skiConfiguration.handStructures": "Eigene Handstrukturen",
    "skiConfiguration.structures": "Eigene Strukturen",
    "skiConfiguration.handStructuresHint": "Für den Wachs-Eintrag",
    "skiConfiguration.grindPlaceholder": "z. B. V3 / Fein",
    "skiConfiguration.handStructurePlaceholder":
      "z. B. 1,0 mm Linear + V-Struktur",
    "skiConfiguration.customEntries": "Eigene Einträge",
    "skiConfiguration.empty": "Noch keine eigenen Einträge.",
    "skiConfiguration.add": "Hinzufügen",
    "skiConfiguration.save": "Speichern",
    "skiConfiguration.edit": "Eintrag bearbeiten",
    "skiConfiguration.delete": "Eintrag löschen",
    "skiConfiguration.saved": "Einträge gespeichert.",
    "skiConfiguration.deleted": "Eintrag gelöscht.",
    "skiConfiguration.duplicate": "Dieser Eintrag ist bereits vorhanden.",
    "skiConfiguration.loadError":
      "Die gespeicherten Einträge konnten nicht geladen werden.",
    "skiConfiguration.saveError":
      "Der Eintrag konnte nicht gespeichert werden.",
    "skiConfiguration.deleteError": "Der Eintrag konnte nicht gelöscht werden.",
    "skiConfiguration.deleteConfirm":
      "Möchtest du diesen eigenen Eintrag wirklich löschen?",

    "profile.pageTitle": "SkiBase - Profil",
    "profile.title": "Profil",
    "profile.account": "Dein Konto",
    "profile.subtitle": "Konto verwalten",
    "profile.editAvatar": "Profilbild bearbeiten",
    "profile.editAvatarShort": "Bearbeiten",
    "profile.chooseAvatar": "Bild auswählen",
    "profile.avatarHint": "JPG, PNG oder WebP bis 10 MB",
    "profile.saveAvatar": "Speichern",
    "profile.removeAvatar": "Entfernen",
    "profile.avatarSaved": "Profilbild gespeichert.",
    "profile.avatarRemoved": "Profilbild entfernt.",
    "profile.avatarTypeError": "Bitte wähle ein JPG-, PNG- oder WebP-Bild aus.",
    "profile.avatarSizeError": "Das Bild darf höchstens 10 MB groß sein.",
    "profile.avatarInvalid":
      "Das ausgewählte Bild konnte nicht gelesen werden.",
    "profile.details": "Persönliche Daten",
    "profile.firstName": "Vorname",
    "profile.firstNamePlaceholder": "Vorname",
    "profile.lastName": "Nachname",
    "profile.lastNamePlaceholder": "Nachname",
    "profile.email": "E-Mail",
    "profile.emailPlaceholder": "name@beispiel.de",
    "profile.password": "Passwort",
    "profile.passwordPlaceholder": "Neues Passwort",
    "profile.showPassword": "Passwort anzeigen",
    "profile.hidePassword": "Passwort ausblenden",
    "profile.passwordHint":
      "Leer lassen, um das bisherige Passwort beizubehalten.",
    "profile.save": "Änderungen speichern",
    "profile.saved": "Profildaten gespeichert.",
    "profile.saveError": "Die Profildaten konnten nicht gespeichert werden.",
    "profile.unsavedTitle": "Änderungen speichern?",
    "profile.unsavedMessage":
      "Du hast deine persönlichen Daten geändert, aber noch nicht gespeichert. Möchtest du die Änderungen jetzt speichern?",
    "profile.unsavedSave": "Speichern",
    "profile.unsavedDiscard": "Nicht speichern",
    "profile.unsavedCancel": "Abbrechen",
    "profile.subscription": "Abonnement",
    "profile.subscriptionStatus": "Free",
    "profile.subscriptionHint":
      "Dein aktueller Plan und die enthaltenen Limits.",
    "profile.subscriptionSoon": "Pro-Abonnement folgt",
    "profile.planTrial": "14 Tage kostenlos testen",
    "profile.planTrialHint": "Noch {days} Tage mit den Trial-Limits.",
    "profile.planFree": "SkiBase Free",
    "profile.planFreeHint":
      "Du kannst weiterhin alle vorhandenen Daten nutzen und bearbeiten.",
    "profile.planPro": "SkiBase Pro",
    "profile.planProHint": "Alle Funktionen und keine Nutzungslimits.",
    "profile.planLimitedUsage":
      "Bis zu 3 Ski · 3 Logbucheinträge pro Tag · 3 Wachseinträge pro Tag · 1 Wachsvorschlag",
    "profile.planProUsage":
      "Unbegrenzt Ski, Logbuch- und Wachseinträge sowie vollständige Wachsvorschläge.",
    "profile.chooseFree": "Weiter mit Free",
    "profile.chooseFreeConfirm":
      "Möchtest du den Test jetzt beenden und SkiBase Free nutzen? Du kannst deine vorhandenen Daten weiterhin verwenden.",
    "profile.planFreeSelected": "SkiBase Free ist jetzt aktiv.",
    "profile.giftCodeLabel": "Pro-Code einlösen",
    "profile.giftCodePlaceholder": "SKB-XXXX-XXXX-XXXX",
    "profile.redeemGiftCode": "Einlösen",
    "profile.giftCodeRequired": "Bitte gib einen Pro-Code ein.",
    "profile.giftCodeSuccess":
      "Der Pro-Code wurde eingelöst. SkiBase Pro ist dauerhaft aktiv.",
    "profile.subscribeMonthly": "Pro monatlich",
    "profile.subscribeYearly": "Pro jährlich",
    "profile.priceMonth": "{price} / Monat",
    "profile.priceYear": "{price} / Jahr",
    "profile.billingNote":
      "Sichere Zahlung über Stripe. Das Abo verlängert sich automatisch und ist jederzeit kündbar.",
    "profile.manageBilling": "Abo verwalten oder kündigen",
    "profile.billingRenews": "Verlängert sich am {date}.",
    "profile.billingEnds": "Läuft am {date} aus.",
    "profile.billingPastDue":
      "Die letzte Zahlung ist fehlgeschlagen. Bitte aktualisiere deine Zahlungsmethode über „Abo verwalten“.",
    "profile.billingSuccess": "Vielen Dank! SkiBase Pro ist jetzt aktiv.",
    "profile.billingPending":
      "Zahlung erhalten. Pro wird gleich freigeschaltet – bitte lade die Seite in einem Moment neu.",
    "profile.billingCancelled": "Der Bezahlvorgang wurde abgebrochen.",
    "profile.billingError": "Die Zahlung konnte nicht gestartet werden.",
    "subscription.limitSki":
      "Mit deinem Plan kannst du höchstens {limit} Ski anlegen.",
    "subscription.limitLog":
      "Dein tägliches Limit von {limit} Logbucheinträgen ist erreicht.",
    "subscription.limitWax":
      "Dein tägliches Limit von {limit} Wachseinträgen ist erreicht.",
    "subscription.limitHint":
      "Bestehende Einträge können weiterhin bearbeitet werden. Pro hebt diese Grenzen auf.",
    "subscription.limitEyebrow": "SkiBase",
    "subscription.limitTitleSki": "Deine Ski-Sammlung ist voll",
    "subscription.limitTitleLog": "Dein Logbuch-Limit ist erreicht",
    "subscription.openProfile": "Abonnement öffnen?",
    "subscription.blocked": "Hinzufügen blockiert.",
    "subscription.openProfileLink": "Abonnement ansehen",
    "subscription.suggestionLimited":
      "Free und Trial zeigen nur die beste Wachsempfehlung. Mit Pro siehst du Alternativen und eine detaillierte Auswahl.",
    "profile.accountActions": "Kontoaktionen",
    "profile.accountActionsHint":
      "Sichere Abmeldung oder dauerhafte Änderung deines Kontos.",
    "profile.resetAccount": "Konto zurücksetzen",
    "profile.resetConfirm":
      "Möchtest du Vorname und Nachname wirklich zurücksetzen?",
    "profile.resetComplete": "Kontodaten wurden zurückgesetzt.",
    "profile.resetError": "Die Kontodaten konnten nicht zurückgesetzt werden.",
    "profile.deleteAccount": "Account löschen",
    "profile.deleteConfirm":
      "Möchtest du dein Konto und alle gespeicherten Kontodaten wirklich löschen?",
    "profile.deleteComplete": "Das Konto wurde gelöscht.",
    "profile.deleteError": "Das Konto konnte nicht gelöscht werden.",

    "about.pageTitle": "SkiBase - Über & Rechtliches",
    "about.title": "Über & Rechtliches",
    "about.developers": "Entwickler",
    "about.privacy": "Datenschutzerklärung",
    "about.privacyText": `
      <p>Stand: 14. Dezember 2026</p>
      <h3>1. Verantwortliche Stelle</h3>
      <p>Verantwortlich für die Verarbeitung personenbezogener Daten ist der jeweilige Betreiber der SkiBase-Instanz. Bei der bereitgestellten Projektversion sind dies die Entwickler Julius Frohs und Lorenz Bader. Betreibst du eine eigene Instanz, bist du für deren technische Verarbeitung selbst verantwortlich.</p>
      <h3>2. Lokal im Browser gespeicherte Daten</h3>
      <p>Ski- und Logbuchdaten werden grundsätzlich im lokalen Speicher deines Browsers verarbeitet. Dazu können Skimodelle, Seriennummern, Athletennamen, Wachseinträge, Trainingsdaten, Orte, Bedingungen, Bewertungen und benutzerdefinierte Einstellungen gehören. Wenn du angemeldet bist, werden Ski- und Logbuchdaten standardmäßig mit deinem Konto synchronisiert und auf dem verschlüsselten Server gespeichert. Du kannst die Synchronisierung in den Einstellungen jederzeit deaktivieren; dabei werden die zugehörigen Serverdaten gelöscht, die lokalen Daten auf deinen Geräten bleiben erhalten.</p>
      <p>Außerdem speichert SkiBase deine Auswahl für Sprache, Darstellung, Layout, Farben, persönliche Wachsbestände und Ski-Konfigurationen lokal. Die Daten bleiben bis zur Löschung über die App, den Browser-Cache bzw. die Website-Daten des Browsers erhalten.</p>
      <h3>3. Optionales Benutzerkonto</h3>
      <p>Wenn du ein Konto erstellst oder dich anmeldest, werden E-Mail-Adresse, Vorname, Nachname und gegebenenfalls ein Profilbild gespeichert. Passwörter werden nur als gesalzener Hash gespeichert. Bei einer Passkey-Anmeldung werden die erforderlichen öffentlichen Anmeldedaten und bei der Anmeldung über Google die jeweilige Anbieterkennung gespeichert.</p>
      <p>Für den 14-tägigen Testzeitraum und den gewählten Tarif speichert SkiBase am Konto Plan, Trial-Startdatum und die Entscheidung für Free. Ohne Konto wird nur das lokale Trial-Startdatum im Browser gespeichert. Bei einem Pro-Abonnement speichert SkiBase zusätzlich Stripe-Kunden- und Abonnement-Kennung, Abostatus, Laufzeitende und Intervall. Die Zahlung wird über Stripe abgewickelt; Zahlungsdaten wie Kartennummern erhält SkiBase nicht.</p>
      <p>Wenn du einen Pro-Geschenkcode einlöst, speichern wir den Einlösungszeitpunkt und eine interne Kennung des verwendeten Codes am Konto. Der eingegebene Klartext-Code wird nicht gespeichert.</p>
      <p>Zur Anmeldung setzt SkiBase notwendige Session-Cookies. Sitzungen sind standardmäßig acht Stunden und mit „angemeldet bleiben“ bis zu 30 Tage gültig. OAuth-State-Cookies dienen für höchstens zehn Minuten dazu, die Anmeldung über Google abzusichern. Wenn du die E-Mail-Zwei-Faktor-Authentifizierung aktivierst, sendet SkiBase bei Anmeldungen einen einmaligen Code an deine Konto-E-Mail-Adresse. Dazu werden die E-Mail-Adresse und der Zeitpunkt der Code-Anforderung vom konfigurierten SMTP-Mailanbieter verarbeitet; der Code ist fünf Minuten gültig. Kontodaten können im Profil geändert und das Konto dort gelöscht werden.</p>
      <h3>4. Technische Daten und Sicherheit</h3>
      <p>Beim Aufruf der Anwendung verarbeitet der Server technisch erforderliche Verbindungsdaten, insbesondere IP-Adresse, Zeitpunkt, angeforderte Seite bzw. API-Pfad und HTTP-Methode. Diese Daten dienen dem sicheren Betrieb, der Fehleranalyse und dem Schutz vor missbräuchlichen Anmeldeversuchen. Kontodaten und Sitzungshashes werden in einer verschlüsselten Serverdatei gespeichert.</p>
      <h3>5. Standort, Wetter und externe Dienste</h3>
      <p>Die Standortfreigabe wird nur für die aktuelle Position auf der Seite „Wachsvorschläge“ angefordert. Ohne Zustimmung kannst du einen Ort manuell suchen. Koordinaten bzw. Suchbegriffe werden zur Bereitstellung der Funktion an Open-Meteo und an die OpenStreetMap-Dienste Nominatim und Kartenkacheln übermittelt. Der Anbieter verarbeitet dabei unter anderem deine IP-Adresse und erhält technische Verbindungsdaten.</p>
      <p>Schriften werden von Google Fonts geladen. Beim Aufruf kann Google dabei technische Daten wie deine IP-Adresse erhalten. Wenn du die Anmeldung über Google auswählst, tauscht SkiBase mit dem jeweiligen Anbieter nur die für diese Anmeldung erforderlichen Daten aus. Dabei gelten zusätzlich die Datenschutzbestimmungen dieser Anbieter. Beim Abschluss oder bei der Verwaltung eines Pro-Abonnements wirst du zu Stripe weitergeleitet, das als eigenständiger Zahlungsdienstleister Zahlungs- und Kontaktdaten verarbeitet.</p>
      <h3>6. Rechtsgrundlagen</h3>
      <p>Die Verarbeitung dient der Bereitstellung der Anwendung und vertraglich angefragter Funktionen (Art. 6 Abs. 1 lit. b DSGVO), dem berechtigten Interesse an einem sicheren und stabilen Betrieb (Art. 6 Abs. 1 lit. f DSGVO) oder erfolgt auf Grundlage deiner Einwilligung, etwa bei Standortzugriff und externen Anmeldeanbietern (Art. 6 Abs. 1 lit. a DSGVO).</p>
      <h3>7. Speicherung und Löschung</h3>
      <p>Lokale Browserdaten bleiben auf deinem Gerät, bis du sie entfernst. Kontodaten werden bis zur Löschung des Kontos gespeichert; abgelaufene Sitzungen werden bei ihrer Prüfung entfernt. Technische Protokolle werden nur so lange gespeichert, wie sie für Betriebssicherheit und Fehleranalyse erforderlich sind. Gesetzliche Aufbewahrungspflichten bleiben unberührt.</p>
      <h3>8. Deine Rechte und Kontakt</h3>
      <p>Du hast im gesetzlichen Rahmen das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Eine Einwilligung kannst du mit Wirkung für die Zukunft widerrufen. Wende dich dazu an den Betreiber der von dir verwendeten SkiBase-Instanz. Du kannst dich außerdem bei einer zuständigen Datenschutzaufsichtsbehörde beschweren.</p>
      <p>SkiBase verwendet weder Analyse- noch Werbe-Cookies. Diese Datenschutzerklärung wird bei Änderungen an Funktionen oder Datenverarbeitung angepasst.</p>
    `,
    "about.acknowledgements": "Danksagung",
    "about.acknowledgementsText":
      "Vielen Dank an alle, die uns Athleten unterstützen und die Entwicklung von SkiBase ermöglicht haben.",

    "settings.title": "Einstellungen",
    "settings.general": "Allgemein",
    "settings.language": "Sprache",
    "settings.languageDescription": "Wähle die Sprache der App aus.",
    "settings.german": "Deutsch",
    "settings.english": "Englisch",
    "settings.security": "Sicherheit",
    "settings.emailTwoFactor": "Zwei-Faktor-Authentifizierung per E-Mail",
    "settings.emailTwoFactorHint":
      "Bei jeder Anmeldung wird ein einmaliger Code an deine Konto-E-Mail-Adresse gesendet.",
    "settings.emailTwoFactorActive": "E-Mail-Code-Anmeldung ist aktiv.",
    "settings.emailTwoFactorInactive": "E-Mail-Code-Anmeldung ist deaktiviert.",
    "settings.emailTwoFactorUnavailable":
      "Der Mailversand ist auf diesem Server nicht eingerichtet.",
    "settings.enableEmailTwoFactor": "E-Mail-Code aktivieren",
    "settings.disableEmailTwoFactor": "E-Mail-Code deaktivieren",
    "settings.signIn": "Anmelden",
    "settings.signInForSecurity":
      "Bitte melde dich an, um Sicherheitseinstellungen zu ändern.",
    "settings.emailCodeSent":
      "Ein Bestätigungscode wurde an deine Konto-E-Mail-Adresse gesendet.",
    "settings.enterEmailCode": "E-Mail-Code eingeben",
    "settings.verifyEmailCode": "Code bestätigen",
    "settings.resendEmailCode": "Code erneut senden",
    "settings.securityError":
      "Die Sicherheitseinstellung konnte nicht geladen werden.",
    "settings.confirmPassword":
      "Bitte bestätige die Änderung mit deinem aktuellen Passwort.",
    "settings.passwordRequired": "Bitte gib dein aktuelles Passwort ein.",
    "settings.syncTitle": "Synchronisierung",
    "settings.syncHint":
      "Wähle aus, welche Daten automatisch mit deinem Konto und deinen anderen Geräten synchronisiert werden.",
    "settings.syncSkis": "Ski und Wachsdaten",
    "settings.syncLogbook": "Logbuchdaten",
    "settings.signInForSync":
      "Bitte melde dich an, um die Synchronisierung einzurichten.",
    "settings.syncActive":
      "Die ausgewählten Daten werden automatisch synchronisiert.",
    "settings.syncInactive":
      "Die Synchronisierung ist deaktiviert. Deine Daten bleiben auf diesem Gerät.",
    "settings.syncSaving": "Synchronisierungseinstellung wird gespeichert...",
    "settings.syncError":
      "Die Synchronisierung konnte nicht abgeschlossen werden.",
    "settings.syncAuthTitle": "Anmeldung erforderlich",
    "settings.syncAuthHint":
      "Melde dich mit deinem SkiBase-Konto an, um deine Daten geräteübergreifend zu synchronisieren.",

    "guiSettings.title": "Benutzeroberfläche",
    "guiSettings.appearance": "Darstellung",
    "guiSettings.mode": "Farbmodus",
    "guiSettings.description": "Wähle zwischen hellem und dunklem Design.",
    "guiSettings.light": "Hell",
    "guiSettings.dark": "Dunkel",
    "guiSettings.saveError": "Der Farbmodus konnte nicht gespeichert werden.",
    "guiSettings.layout": "Layout",
    "guiSettings.layoutMode": "Ansicht",
    "guiSettings.layoutDescription":
      "Wähle zwischen mobiler und breiter Desktop-Ansicht.",
    "guiSettings.layoutAuto": "Automatisch",
    "guiSettings.layoutAutoDescription":
      "Automatisch passt die Ansicht an das Gerät an. Der Schalter wählt sie manuell.",
    "guiSettings.mobile": "Mobil",
    "guiSettings.desktop": "Desktop",
    "guiSettings.layoutSaveError":
      "Das Layout konnte nicht gespeichert werden.",

    "overview.pageTitle": "SkiBase Ski-Übersicht",
    "overview.title": "Ski-Übersicht",
    "overview.addSkiTitle": "Neuen Ski hinzufügen",
    "overview.menuTitle": "Menü",
    "overview.infoTitle": "Informationen zur Ski-Übersicht",
    "overview.infoHeading": "Deine Ski auf einen Blick",
    "overview.infoText":
      "Hier siehst du alle deine Ski. Tippe auf einen Ski, um Details, Wachshistorie und Einstellungen zu öffnen. Mit „+“ legst du einen neuen Ski an.",
    "overview.infoTip":
      "Tipp: Über das Drei-Punkte-Menü kannst du Ski filtern oder in den Bearbeiten-Modus wechseln. Mit der Suche findest du Ski schnell nach Marke oder Modell.",
    "logbook.infoTitle": "Informationen zum Logbuch",
    "logbook.infoHeading": "Was steht im Logbuch?",
    "logbook.infoText":
      "Halte nach jedem Einsatz fest, welcher Ski und welches Wachs bei welchen Bedingungen gelaufen sind. Mit „+“ erstellst du einen neuen Eintrag, ein Tipp auf einen Eintrag zeigt die Details.",
    "logbook.infoTip":
      "Tipp: Über das Drei-Punkte-Menü kannst du Einträge nach Ski, Schnee, Ort oder Temperatur filtern und dein Logbuch als CSV oder JSON exportieren.",
    "overview.edit": "Bearbeiten",
    "overview.resetOrder": "Reihenfolge zurücksetzen",
    "overview.filter": "Filter",
    "overview.searchPlaceholder": "Ski suchen...",
    "search.didYouMean": "Meintest du …?",
    "search.categorySki": "Ski",
    "search.categoryBrand": "Marke",
    "search.categoryModel": "Modell",
    "search.categoryGrind": "Schliff",
    "search.categoryWax": "Wachs",
    "search.categoryAthlete": "Athlet",
    "search.categoryCategory": "Kategorie",
    "search.categoryLocation": "Ort",
    "search.categorySnow": "Schnee",
    "search.categoryConditions": "Bedingungen",
    "search.categorySession": "Einsatzart",
    "search.categoryTag": "Tag",
    "overview.emptyTitle": "Noch keine Ski vorhanden",
    "overview.addFirstSki": "Ersten Ski hinzufügen",
    "overview.welcomeTitle": "Willkommen bei SkiBase",
    "overview.welcomeHint":
      "Verwalte deine Ski, dokumentiere Einsätze und erhalte passende Wachsvorschläge.",
    "overview.setupStepSkiTitle": "Ski hinzufügen",
    "overview.setupStepSkiHint":
      "Starte mit Marke, Kategorie und Modell. Bei Unsicherheit zum Schliff wähle „UN1 (Universal)“.",
    "overview.setupStepWaxTitle": "Wachse auswählen",
    "overview.setupStepWaxHint":
      "Markiere in der Wachsbibliothek die Produkte, die du besitzt oder verwendest.",
    "overview.setupStepUseTitle": "Am Skitag loslegen",
    "overview.setupStepUseHint":
      "Nutze Wachsvorschläge, trage deinen Wachs-Status ein und dokumentiere den Einsatz im Logbuch.",
    "overview.localDataHint":
      "Du kannst ohne Konto starten. Deine Ski- und Nutzungsdaten werden lokal in diesem Browser gespeichert.",
    "overview.noResults": "Keine passenden Ski gefunden.",
    "overview.menuAndSettings": "Menü & Einstellungen",

    "filter.header": "Ski filtern",
    "filter.title": "Filter",
    "filter.all": "Alle",
    "filter.allStatuses": "Alle Status",
    "filter.allBrands": "Alle Marken",
    "filter.allNames": "Alle Namen",
    "filter.allGrinds": "Alle Schliffe",
    "filter.statusPrefix": "Status:",
    "filter.brandPrefix": "Skimarke:",
    "filter.categoryPrefix": "Kategorie:",
    "filter.namePrefix": "Name:",
    "filter.grindPrefix": "Schliff:",
    "filter.brandLabel": "Skimarke",
    "filter.categoryLabel": "Skating oder Klassisch",
    "filter.nameLabel": "Name",
    "filter.namePlaceholder": "Nach Name oder Modell filtern...",
    "filter.clearName": "Name löschen",
    "filter.grindLabel": "Schliff",
    "filter.reset": "Zurücksetzen",
    "filter.collapse": "Einklappen",
    "filter.showResults": "Ski anzeigen ({count})",
    "filter.matchCount": "{matched} von {total} Ski",
    "filter.chipBrand": "Marke: {value}",
    "filter.chipName": "Name: {value}",
    "filter.chipGrind": "Schliff: {value}",
    "filter.removeFilter": "Filter entfernen: {label}",

    "waxDetail.title": "Wachs-Status Details",

    "card.grindPrefix": "Schliff",
    "card.skiNumberPrefix": "Skinummer",
    "card.athleteName": "Athlet",
    "card.dragToMove": "Ziehen zum Verschieben",
    "card.viewDetails": "Details anzeigen",

    "detail.header": "Ski Details",
    "detail.currentWax": "Aktuelles Wachs",
    "detail.baseGrind": "Belagschliff",
    "detail.baseNumber": "Belag Nr.",
    "detail.construction": "Bauweise",
    "detail.skiPerformanceRating": "Laufstrecke & Bewertung",
    "detail.totalMileage": "Laufstrecke gesamt",
    "detail.glideRating": "Gleitbewertung",
    "detail.suitableConditions": "Geeignete Bedingungen",
    "detail.noSuitableConditions": "Keine Bedingungen oder Tendenz hinterlegt",
    "detail.rewax": "Neu wachsen",
    "detail.editSki": "Ski bearbeiten",
    "detail.waxUpdateFeature": "Wachs-Aktualisierung",
    "detail.deleteSki": "Diesen Ski löschen",
    "detail.confirmDelete":
      "Möchtest du diesen Ski wirklich aus deiner Liste löschen?",

    "newSki.pageTitle": "SkiBase - Ski hinzufügen",
    "newSki.notesLabel": "Bemerkungen",
    "newSki.notesPlaceholder": "Bemerkungen eingeben...",
    "newSki.athleteNameLabel": "Athletenname",
    "newSki.athleteNamePlaceholder": "Athletenname eingeben...",
    "newSki.title": "Neuen Ski hinzufügen",
    "newSki.editTitle": "Ski bearbeiten",
    "newSki.editPageTitle": "SkiBase - Ski bearbeiten",
    "newSki.saveChanges": "Änderungen speichern",
    "newSki.brandLabel": "Skimarke",
    "newSki.brandPlaceholder": "Marke wählen...",
    "newSki.brandOther": "Andere Marke...",
    "newSki.otherBrandFallback": "Sonstige",
    "newSki.customBrandLabel": "Eigene Marke angeben",
    "newSki.customBrandPlaceholder": "z. B. Germina, Karhu, OAC",
    "newSki.categoryLabel": "Kategorie",
    "newSki.categoryPlaceholder": "Kategorie wählen...",
    "newSki.modelLabel": "Modell/Skiname",
    "newSki.modelHintSelectBoth": "Zuerst Marke & Kategorie wählen",
    "newSki.modelHintSelectBrand": "Zuerst Marke wählen",
    "newSki.modelHintSelectCategory": "Zuerst Kategorie wählen",
    "newSki.modelHintCustom": "Individuelles Modell eingeben",
    "newSki.modelSelectBothFirst": "Zuerst Marke & Kategorie wählen...",
    "newSki.modelSelectBrandFirst": "Zuerst Marke wählen...",
    "newSki.modelSelectCategoryForBrand":
      "Zuerst Kategorie für {brand} wählen...",
    "newSki.modelsAvailable": "{count} {category}-Modelle verfügbar",
    "newSki.selectBrandCategoryModel": "{brand} {category}-Modell wählen...",
    "newSki.enterOtherModel": "Anderes Modell eingeben...",
    "newSki.modelsGroupDefault": "Modelle",
    "newSki.customModelLabel": "Eigenen Modellnamen eingeben",
    "newSki.customModelPlaceholder": "z. B. Speedmax Helium, RCS Skate...",
    "newSki.yearLabel": "Baujahr (optional)",
    "newSki.yearPlaceholder": "z. B. 2024",
    "newSki.lengthLabel": "Länge (cm) (optional)",
    "newSki.lengthPlaceholder": "z. B. 187",
    "newSki.stiffnessLabel": "Steifigkeit (optional)",
    "newSki.stiffnessPlaceholder": "z. B. medium",
    "newSki.tendencyLabel": "Tendenz (optional)",
    "newSki.tendencyPlaceholder": "z. B. kalt",
    "newSki.baseNumberLabel": "Belag Nr. (optional)",
    "newSki.baseNumberPlaceholder": "Belag Nr. eingeben",
    "newSki.constructionLabel": "Bauweise (optional)",
    "newSki.constructionPlaceholder": "Bauweise eingeben",
    "newSki.serialLabel": "Seriennummer bzw. Skinummer",
    "newSki.serialPlaceholder": "z. B. 192/21540381 (optional)",
    "newSki.grindLabel": "Schliff",
    "newSki.grindPlaceholder": "Schliff wählen...",
    "newSki.addGrind": "Hinzufügen",
    "newSki.addGrindOption": "Neuen Schliff hinzufügen...",
    "newSki.catalogLoadError":
      "Gespeicherte Skimarken und Modelle konnten nicht geladen werden.",
    "newSki.catalogSaveError":
      "Skimarke und Modell konnten nicht gespeichert werden. Bitte versuche es erneut.",
    "newSki.colorLabel": "Farbe",
    "newSki.saveSki": "Ski speichern",
    "newSki.alertSelectBrand": "Bitte wähle eine Skimarke aus.",
    "newSki.alertSelectCategory":
      "Bitte wähle eine Kategorie aus (Skating, Klassisch oder Double Poling).",
    "newSki.alertSelectModel":
      "Bitte wähle ein Modell aus oder gib ein Modell ein.",

    "grind.c1_1": "C1-1 (Cold / Pulver)",
    "grind.un1": "UN1 (Universal)",
    "grind.k2": "K2 (Nass / Klister)",
    "grind.am6": "AM6 (Allround Medium)",

    "modelGroup.Skating": "Skating",
    "modelGroup.Klassisch (Wachsski)": "Klassisch (Wachsski)",
    "modelGroup.Klassisch (Fellski)": "Klassisch (Fellski)",
    "modelGroup.Aktuelle Modelle": "Aktuelle Modelle",
    "modelGroup.Ältere Vorgängerbezeichnungen": "Ältere Vorgängerbezeichnungen",
    "modelGroup.Klassisch – Fellski (eSKIN)": "Klassisch – Fellski (eSKIN)",
    "modelGroup.Klassisch – Fellski (R-Skin)": "Klassisch – Fellski (R-Skin)",
    "modelGroup.Klassisch – Fellski (Skintec)": "Klassisch – Fellski (Skintec)",
    "modelGroup.Klassisch – Fellski (Skin)": "Klassisch – Fellski (Skin)",

    "color.default": "Standard",
    "color.blue": "Blau",
    "color.cyan": "Türkis",
    "color.green": "Grün",
    "color.yellow": "Gelb",
    "color.orange": "Orange",
    "color.red": "Rot",
    "color.purple": "Violett",
    "color.pink": "Pink",
    "color.customHex": "Eigene ({hex})",
    "color.ariaColor": "Farbe {color}",
    "color.remove": "Entfernen",
    "color.removeCustomTitle": "Eigene Farbe aus Auswahl löschen",
    "color.pickColorTitle": "Farbe auswählen",
    "color.add": "Hinzufügen",
    "color.addNewTitle": "Neue Farbe hinzufügen",
    "color.invalidHexAlert":
      "Bitte gib einen gültigen Hex-Farbcode ein (z. B. #14B8A6).",

    "tag.fineGrained": "Feinkörnig",
    "tag.oldSnow": "Altschnee",
    "tag.universal": "Universal",
    "tag.wetSnow": "Nasser Schnee",
    "tag.coarseGrained": "Grobkörnig",

    "logbook.title": "Logbuch",
    "logbook.skiHistory": "Logbucheinträge",
    "logbook.noSkiEntries":
      "Für diesen Ski gibt es noch keine Logbucheinträge.",
    "logbook.pageTitle": "SkiBase - Logbuch",
    "logbook.newPageTitle": "SkiBase - Neuer Logbuch-Eintrag",
    "logbook.detailPageTitle": "SkiBase - Einsatz-Details",
    "logbook.sessionTypeLabel": "Einsatzart",
    "logbook.savedNextNotice":
      "Eintrag gespeichert – bereit für den nächsten Ski.",
    "logbook.noSkisHint":
      "Bitte füge zuerst einen Ski hinzu, um einen Logbuch-Eintrag zu erstellen.",
    "logbook.addFirstEntry": "Ersten Eintrag erstellen",
    "logbook.formEyebrow": "Logbuch-Eintrag",
    "logbook.detailsEyebrow": "Einsatz-Details",
    "logbook.entryNotFound": "Eintrag nicht gefunden",
    "logbook.entryNotFoundHint":
      "Dieser Logbuch-Eintrag existiert nicht mehr oder es wurde kein Eintrag ausgewählt.",
    "logbook.backToLogbook": "Zurück zum Logbuch",
    "logbook.skiDetails": "Ski-Details",
    "logbook.sessionLogged": "Einsatz erfasst",
    "logbook.noLocation": "Ort nicht angegeben",
    "logbook.notesLabel": "Bemerkung",
    "logbook.newEntry": "Neuer Eintrag",
    "logbook.conditions": "Bedingungen",
    "logbook.performance": "Gefahrene Strecke",
    "logbook.delete": "Löschen",
    "logbook.deleteEntry": "Eintrag löschen",
    "logbook.confirmDelete": "Diesen Logbuch-Eintrag löschen?",
    "logbook.editEntry": "Eintrag bearbeiten",
    "logbook.export": "Logbuch exportieren",
    "logbook.exportMenu": "Export",
    "logbook.exportCsv": "CSV exportieren",
    "logbook.exportJson": "JSON sichern",
    "logbook.searchPlaceholder": "Ort, Ski, Wachs oder Bedingungen suchen...",
    "logbook.allTypes": "Alle Einsatzarten",
    "logbook.allSkis": "Alle Ski",
    "logbook.allCategories": "Alle Kategorien",
    "logbook.allSnow": "Alle Schneearten",
    "logbook.allAthletes": "Alle Athleten",
    "logbook.allLocations": "Alle Orte",
    "logbook.anyTemp": "Beliebig",
    "logbook.targetTemp": "Zieltemp. ±2 °C",
    "logbook.clearTemp": "Temperatur löschen",
    "logbook.newestFirst": "Neueste zuerst",
    "logbook.bestRating": "Beste Gleitbewertung",
    "logbook.filterTypePrefix": "Einsatzart:",
    "logbook.filterSkiPrefix": "Ski:",
    "logbook.filterSnowPrefix": "Schneeart:",
    "logbook.filterAthletePrefix": "Athlet:",
    "logbook.filterLocationPrefix": "Ort:",
    "logbook.filterTempPrefix": "Temperatur:",
    "logbook.filterSortPrefix": "Sortierung:",
    "logbook.matchCount": "{matched} von {total} Einträgen",
    "logbook.chipSki": "Ski: {value}",
    "logbook.chipSnow": "Schnee: {value}",
    "logbook.chipAthlete": "Athlet: {value}",
    "logbook.chipLocation": "Ort: {value}",
    "logbook.chipTemp": "Temp: {value} °C (±2)",
    "logbook.chipSort": "Sortierung: {value}",
    "logbook.date": "Datum",
    "logbook.time": "Uhrzeit (optional)",
    "logbook.timeDisplay": "Uhrzeit",
    "logbook.location": "Ort / Strecke",
    "logbook.locationPlaceholder": "z. B. Oberhof",
    "logbook.locationShowSuggestions":
      "Gespeicherte und gefundene Orte anzeigen",
    "logbook.locationNoSaved":
      "Keine gespeicherten Orte. Tippe einen Ort ein, um zu suchen.",
    "logbook.locationSearching": "Orte werden gesucht...",
    "logbook.locationNoSuggestions": "Kein passender Ort gefunden.",
    "logbook.locationSimilarSuggestions": "Meintest du vielleicht:",
    "logbook.locationSearchError": "Orte konnten nicht gesucht werden.",
    "logbook.ski": "Ski auswählen",
    "logbook.glideWax": "Gleitwachs",
    "logbook.glideWaxPlaceholder": "Wachsname oder Katalogwert",
    "logbook.glideWaxSelectPlaceholder": "Gleitwachs wählen...",
    "logbook.searchWax": "Wachs suchen",
    "logbook.lastWax": "Zuletzt eingetragen",
    "logbook.customGlideWaxOption": "Anderes Gleitwachs eingeben...",
    "logbook.customGlideWaxPlaceholder": "Eigenes Gleitwachs eingeben...",
    "logbook.gripWax": "Steigwachs (optional)",
    "logbook.gripWaxDisplay": "Steigwachs",
    "logbook.gripWaxSelectPlaceholder": "Kein Steigwachs / wählen...",
    "logbook.customGripWaxOption": "Anderes Steigwachs eingeben...",
    "logbook.customGripWaxPlaceholder": "Eigenes Steigwachs eingeben...",
    "logbook.snowType": "Schneeart",
    "logbook.snowPlaceholder": "Schneeart wählen...",
    "logbook.precipitation": "Niederschlag",
    "logbook.precipitationPlaceholder": "Niederschlag wählen...",
    "logbook.trackCondition": "Streckenzustand",
    "logbook.trackConditionPlaceholder": "Streckenzustand wählen...",
    "logbook.snowTemp": "Schneetemp. °C",
    "logbook.airTemp": "Lufttemp. °C",
    "logbook.weatherLoading": "Wetterdaten werden geladen...",
    "logbook.weatherLoaded":
      "Keine Schneetemperaturspanne verfügbar: Wetterdaten oder modellierte Schneedecke fehlen. Der vorgeschlagene Wert ist nur eine grobe Schätzung anhand der Lufttemperatur.",
    "logbook.weatherLoadedModel":
      "Wetterdaten geladen. Schätzwerte bei Bedarf anpassen.",
    "logbook.snowTemperatureEstimate":
      "Geschätzte Schneetemperatur: {min} bis {max} °C. Falls das Feld frei ist, wird die Mitte vorgeschlagen; gespeichert wird nur der Feldwert. Keine Messung oder statistisch abgesicherte Spanne; Schmelzwasser wird nicht berücksichtigt.",
    "logbook.weatherLocationNotFound": "Standort konnte nicht gefunden werden.",
    "logbook.weatherUnavailable":
      "Wetterdaten für diesen Standort oder Zeitpunkt sind nicht verfügbar.",
    "logbook.conditionNote": "Wetter / Bedingungen",
    "logbook.conditionAdditionsLabel": "Zusätze zu den Bedingungen (optional)",
    "logbook.conditionAdditionsDisplay": "Zusätze zu den Bedingungen",
    "logbook.conditionAdditionsPlaceholder":
      "Weitere Angaben (z. B. Wind, Schattenpassagen)...",
    "logbook.waxSection": "Wachs",
    "logbook.glideRating": "Gleiten",
    "logbook.gripRating": "Grip",
    "logbook.glideHintLow": "Stumpf",
    "logbook.glideHintMidLow": "Zäh",
    "logbook.glideHintMid": "Solide",
    "logbook.glideHintHigh": "Schnell",
    "logbook.glideHintTop": "Top-Ski",
    "logbook.gripHintLow": "Glatt",
    "logbook.gripHintMidLow": "Unsicher",
    "logbook.gripHintMid": "Solide",
    "logbook.gripHintHigh": "Sicher",
    "logbook.gripHintTop": "Top-Abstoß",
    "logbook.distance": "Gelaufene Distanz (km)",
    "logbook.notes": "Notiz zum Laufverhalten",
    "logbook.markUsed": "Wachs-Status auf „Gefahren“ setzen",
    "logbook.save": "Speichern",
    "logbook.saveNext": "Speichern & weiteren Ski testen",
    "logbook.precipGroupIntensity": "Niederschlagsintensität",
    "logbook.precipGroupSpecial": "Besondere Formen",
    "logbook.snowGroupFresh": "Neuschnee",
    "logbook.snowGroupFineGranular": "Fein & Körnig",
    "logbook.snowGroupTransformedGranular": "Umgewandelt & körnig",
    "logbook.snowGroupOldHardIcy": "Altschnee, Harsch & Eis",
    "logbook.snowGroupHardIcy": "Hart & eisig",
    "logbook.snowGroupWetRotten": "Wechsel-, Nass- & Faulschnee",
    "logbook.snowGroupSpecialMixed": "Spezial & wechselhaft",
    "logbook.trackGroupQuality": "Allgemeine Qualität",
    "logbook.trackGroupSurface": "Festigkeit & Struktur",
    "logbook.trackGroupImpaired": "Beeinträchtigt / Verschmutzt",
    "logbook.snowNew": "Neuschnee",
    "logbook.snowPolar": "Polar- / Kaltschnee",
    "logbook.snowFine": "Feinkörnig",
    "logbook.snowFineSnow": "Feiner Schnee",
    "logbook.snowGranular": "Körniger Schnee",
    "logbook.snowCoarse": "Grobkörnig",
    "logbook.snowMarble": "Marmorschnee",
    "logbook.snowOld": "Altschnee",
    "logbook.snowOldHard": "Alter und harter Schnee",
    "logbook.snowCrustFirn": "Harsch / Firn",
    "logbook.snowHoarfrost": "Rauhreif",
    "logbook.snowIcy": "Eisig",
    "logbook.snowArtificial": "Kunstschnee",
    "logbook.snowVariable": "Wechselschnee",
    "logbook.snowWet": "Nasser Schnee",
    "logbook.snowCoarseWet": "Grober und nasser Schnee",
    "logbook.snowTransitionalRotten": "Übergang zu faulem Schnee",
    "logbook.snowVeryRotten": "Sehr fauler Schnee",
    "logbook.precipNone": "Kein Niederschlag",
    "logbook.precipNoneToLight": "Kein bis geringer Niederschlag",
    "logbook.precipSlight": "Geringer Niederschlag",
    "logbook.precipLight": "Leichter Niederschlag",
    "logbook.precipModerate": "Mäßiger Niederschlag",
    "logbook.precipHeavy": "Starker Niederschlag",
    "logbook.precipRain": "Regen",
    "logbook.precipFog": "Nebel",
    "logbook.trackVeryGood": "Sehr gute Strecke",
    "logbook.trackGood": "Noch gute Strecke",
    "logbook.trackNormal": "Normale Strecke",
    "logbook.trackFirm": "Feste Strecke",
    "logbook.trackHard": "Harte Strecke",
    "logbook.trackHardIcy": "Hart oder vereiste Strecke",
    "logbook.trackSmoothLoose": "Glatte und lockere Strecke",
    "logbook.trackDrifted": "Teilweise verwehte Strecke",
    "logbook.trackDampWet": "Feucht bis nasse Strecke",
    "logbook.trackDirty": "Schmutzige Strecke",
    "logbook.trackVeryBadDirty": "Sehr schlechte und schmutzige Strecke",

    "logbook.noEntries": "Noch keine passenden Einträge",
    "logbook.emptyHint": "Lege deinen ersten Einsatz an.",
    "logbook.training": "Training",
    "logbook.race": "Wettkampf",
    "logbook.test": "Skitest",
    "logbook.deletedSki": "Ski gelöscht",
    "detail.logSession": "Einsatz loggen",
    "waxPage.pageTitle": "SkiBase - Wachs-Status",
    "waxPage.title": "Wachs-Status",
    "waxPage.subtitle": "Swix & Toko Wachskabine",
    "waxPage.searchPlaceholder": "Ski oder Wachs suchen...",
    "waxPage.emptySubtitle":
      "Füge zuerst einen Ski hinzu, um seinen Wachs-Status zu pflegen.",

    "waxSuggestions.pageTitle": "SkiBase - Wachsvorschläge",
    "waxSuggestions.title": "Wachsvorschläge",
    "waxSuggestions.mySkis": "Meine Ski",
    "waxSuggestions.allSkis": "Kein bestimmter Ski",
    "waxSuggestions.disclaimer":
      "Wetterdaten sind Schätzungen. Manuelle Schnee- und Streckenangaben haben Vorrang.",
    "waxSuggestions.locationTitle": "Standort auswählen",
    "waxSuggestions.confirmLocationSelection": "Auswahl übernehmen",
    "waxSuggestions.locationHint":
      "Suche einen Ort, nutze deinen Standort oder tippe einen Punkt auf der Karte an.",
    "waxSuggestions.weatherDate": "Datum",
    "waxSuggestions.weatherTimeInput": "Uhrzeit am Ort",
    "waxSuggestions.weatherSelectionHint":
      "Die Uhrzeit wird auf die nächste volle Stunde gerundet. Schneeart und Loipenzustand kannst du manuell ergänzen.",
    "waxSuggestions.forecastFor": "Vorhersage für {time} (Ortszeit)",
    "waxSuggestions.forecastDetails":
      "Luft {temperature} °C · Niederschlag {precipitation} mm · Neuschnee {snowfall} cm",
    "waxSuggestions.forecastUnavailable":
      "Für {time} ist keine stündliche Vorhersage verfügbar. Wähle einen Zeitpunkt innerhalb der Vorhersage.",
    "waxSuggestions.locationPlaceholder": "Ort suchen...",
    "waxSuggestions.search": "Suchen",
    "waxSuggestions.useLocation": "Meinen Standort verwenden",
    "waxSuggestions.latitude": "Breitengrad",
    "waxSuggestions.longitude": "Längengrad",
    "waxSuggestions.useCoordinates": "Koordinaten verwenden",
    "waxSuggestions.mapAttribution": "Kartendaten © OpenStreetMap-Mitwirkende.",
    "waxSuggestions.mapPrivacy":
      "Der zuletzt gewählte Standort wird auf diesem Gerät gespeichert. Die Ortssuche nutzt Open-Meteo; Kartenpunkte werden mit OpenStreetMap benannt. Koordinaten werden für die Wetterabfrage an Open-Meteo gesendet.",
    "waxSuggestions.locationIdle": "Noch kein Standort ausgewählt.",
    "waxSuggestions.nearbyTrails": "Loipen in der Nähe",
    "waxSuggestions.noTrailsYet": "Standort auswählen, um Loipen zu suchen.",
    "waxSuggestions.manualTrailName": "Loipe manuell benennen (optional)",
    "waxSuggestions.trailLabel": "Loipe",
    "waxSuggestions.weatherTitle": "Wetter am Standort",
    "waxSuggestions.weatherSource": "Open-Meteo Wetter & Rückblick",
    "waxSuggestions.weatherEmpty":
      "Wähle einen Standort, um Wetterdaten zu laden.",
    "waxSuggestions.conditionsTitle": "Bedingungen eingeben",
    "waxSuggestions.conditionsHint":
      "Eigene Messwerte und Beobachtungen haben Vorrang vor Wetter-Schätzungen.",
    "waxSuggestions.snowTemperature": "Schneetemperatur (°C)",
    "waxSuggestions.airTemperature": "Lufttemperatur (°C, manuelle Korrektur)",
    "waxSuggestions.forecastAirTemperature": "Lufttemperatur (Vorhersage)",
    "waxSuggestions.snowType": "Schneeart",
    "waxSuggestions.trackCondition": "Loipenzustand",
    "waxSuggestions.precipitation": "Niederschlag / Beobachtung",
    "waxSuggestions.notes": "Weitere Bedingungen",
    "waxSuggestions.notesPlaceholder":
      "z. B. sonnig, Schattenpassagen, frisch präpariert",
    "waxSuggestions.recommendationTitle": "Wachsvorschläge",
    "waxSuggestions.recommendationEmpty":
      "Temperatur und Bedingungen eingeben und anschließend passende Wachse anzeigen.",
    "waxSuggestions.recommendationHelp":
      "Die Vorschläge nutzen Temperatur, Wetterverlauf und die Bedingungen deines Standorts. Die geschätzte Schneetemperatur ist keine Messung.",
    "waxSuggestions.snowEstimateRange":
      "Geschätzte Schneetemperatur: {min} bis {max} °C. Grobe Orientierung für Sonne und Schatten aus 48 Stunden Wetterverlauf, keine Messung oder statistisch abgesicherte Spanne. Schmelzwasser wird nicht berücksichtigt; vor dem Wachsen möglichst messen.",
    "waxSuggestions.weatherEstimateFallback":
      "Für eine Schneetemperaturspanne fehlen ausreichende Wetterdaten oder eine modellierte Schneedecke. Die Empfehlung nutzt nur eine grobe Lufttemperatur-Schätzung; möglichst Schneetemperatur messen.",
    "waxSuggestions.manualAirFallback":
      "Grobschätzung anhand der manuell eingegebenen Lufttemperatur; die Schneetemperatur wurde nicht gemessen.",
    "waxSuggestions.noSnowTitle": "Kein Schnee laut Wetteranalyse",
    "waxSuggestions.noSnowBody":
      "In den letzten {days} Tagen lag an diesem Ort kein nennenswerter Schnee (Tiefsttemperatur {minTemp} °C). Für diese Bedingungen ist aktuell kein Naturschnee vorhanden.",
    "waxSuggestions.noSnowHint":
      "Wettermodelle erfassen Kunstschnee-Loipen oder schattige Höhenlagen nicht immer exakt. Du kannst die Empfehlung trotzdem anzeigen oder eigene Werte eingeben.",
    "waxSuggestions.showAnywayBtn":
      "Trotzdem Empfehlung anzeigen (z. B. Kunstschnee / Halle)",
    "waxSuggestions.uncertainSnowBanner":
      "Hinweis: Laut {days}-Tage-Wettermodell liegt aktuell kaum oder kein Naturschnee (max. {maxDepthCm} cm in den letzten Tagen). Die Empfehlung nutzt die Lufttemperatur (z. B. für Kunst- oder Restschnee).",
    "waxSuggestions.noSnowOverrideBanner":
      "Hinweis: Laut 10-Tage-Wetteranalyse liegt aktuell kein Naturschnee. Die gezeigte Empfehlung basiert auf der Lufttemperatur (z. B. für Kunstschnee).",
    "waxSuggestions.multiModelSummary":
      "Wettermodelle: {present}/{total} melden Schnee",
    "waxSuggestions.multiModelTempRange": "Luft {min} bis {max} °C",
    "waxSuggestions.dwdStationsSummary": "Wetterstationen: {stations}",
    "waxSuggestions.dwdSnowDepth": "gemessene Schneehöhe {cm} cm",
    "waxSuggestions.locationElevation": "Loipenhöhe (m, optional)",
    "waxSuggestions.elevationActive": "Berechnete Höhe: {elevation} m",
    "waxSuggestions.partialRange": "Deckt einen Teil der Schätzspanne ab",
    "waxSuggestions.rangeMidpoint": "Mitte der Schätzspanne",
    "waxSuggestions.airComparison": "Luft-basierter Vergleichswert",
    "waxSuggestions.recommendationInfo": "Informationen zur Empfehlung",
    "waxSuggestions.adjustConditions": "Bedingungen anpassen",
    "waxSuggestions.applyConditions": "Wachsvorschläge aktualisieren",
    "waxSuggestions.recommendedWax": "Empfohlenes Wachs",
    "waxSuggestions.recommendedSki": "Empfohlener Ski",
    "waxSuggestions.selectedSki": "Ausgewählter Ski",
    "waxSuggestions.skiReasonCold":
      "Schliff und Ski-Profil passen bei {temperature} zu kalten, feinkörnigen Bedingungen.",
    "waxSuggestions.skiReasonWet":
      "Schliff und Ski-Profil passen bei {temperature} zu nassen oder grobkörnigen Bedingungen.",
    "waxSuggestions.skiReasonUniversal":
      "Schliff und Ski-Profil passen bei {temperature} besonders gut zu wechselnden Bedingungen.",
    "waxSuggestions.alternativeWax": "Alternative",
    "waxSuggestions.alsoWorks": "Weitere passende Wachse",
    "waxSuggestions.temperatureRange": "Temperatur & Wachsbereich",
    "waxSuggestions.currentTemperature": "Aktuell",
    "waxSuggestions.snowRange": "Schneetemperatur",
    "waxSuggestions.ironTemperature": "Bügeleisen",
    "waxSuggestions.seriesChoice": "Verfügbare Serien",
    "waxSuggestions.raceSeriesHint":
      "PS ist die Trainingsserie. HS und TS sind leistungsstärkere Serien für Wettkämpfe.",
    "waxSuggestions.locationUnavailable": "Standort noch nicht verfügbar",
    "waxSuggestions.locationManualHint": "Standort über den Pin auswählen",
    "waxSuggestions.temperatureMatchingOnly":
      "Vorschläge stammen direkt aus den in „Wachs eintragen“ auswählbaren Katalogwachsen.",
    "waxSuggestions.waxKind": "Gesuchte Wachsart",
    "waxSuggestions.glideWax": "Gleitwachs",
    "waxSuggestions.gripWax": "Steigwachs / Klister",
    "waxSuggestions.waxDetails": "Wachsdetails",
    "waxSuggestions.waxType": "Wachsart",
    "waxSuggestions.recommend": "Wachsvorschläge anzeigen",
    "waxSuggestions.liquid": "Flüssigwachs",
    "waxSuggestions.klister": "Klister",
    "waxSuggestions.notProvided": "Keine Angabe",
    "waxSuggestions.loadingMap": "Karte wird geladen...",
    "waxSuggestions.mapReady":
      "Karte geladen. Punkt antippen, um den Standort festzulegen.",
    "waxSuggestions.mapTilesError":
      "Teile der Karte konnten nicht geladen werden. Prüfe die Internetverbindung.",
    "waxSuggestions.mapUnavailable": "Karte konnte nicht geladen werden.",
    "waxSuggestions.mapPoint": "Kartenpunkt",
    "waxSuggestions.noTrails": "Keine Loipen in der Nähe gefunden.",
    "waxSuggestions.trailMapped": "Loipenverlauf aus OpenStreetMap",
    "waxSuggestions.trailLength": "{length} km",
    "waxSuggestions.trailSections": "{count} Abschnitte",
    "waxSuggestions.trailDistance": "{distance} km entfernt",
    "waxSuggestions.unnamedTrail": "Unbenannte Loipe",
    "waxSuggestions.loadingWeather": "Wetterdaten werden geladen...",
    "waxSuggestions.weatherError": "Wetterdaten nicht verfügbar:",
    "waxSuggestions.invalidServiceResponse":
      "Der Kartendienst hat eine unerwartete Antwort geliefert.",
    "waxSuggestions.serviceTimeout": "Zeitüberschreitung beim Kartendienst.",
    "waxSuggestions.notAvailable": "k. A.",
    "waxSuggestions.feelsLike": "Gefühlt",
    "waxSuggestions.snowfall": "Schneefall",
    "waxSuggestions.snowDepth": "Modell-Schneehöhe",
    "waxSuggestions.recentTemperature": "Ø Lufttemperatur ({days} Tage)",
    "waxSuggestions.recentSnowfall": "Neuschnee ({days} Tage)",
    "waxSuggestions.recentTrend": "Trend letzte {days} Tage: {change}",
    "waxSuggestions.weatherFor": "Wetterpunkt: {location}",
    "waxSuggestions.weatherTime": "Datenzeit: {time}",
    "waxSuggestions.basisManualSnow":
      "Vorschlag nach manuell angegebener Schneetemperatur: {temperature} °C.",
    "waxSuggestions.basisAirEstimate":
      "Grobschätzung nach Lufttemperatur {temperature} °C. Es wurde keine Schneetemperatur erfunden.",
    "waxSuggestions.basisManualAirEstimate":
      "Grobschätzung nach manuell eingegebener Lufttemperatur: {temperature} °C. Eine Schneetemperatur wurde nicht gemessen.",
    "waxSuggestions.basisForecastAirEstimate":
      "Grobschätzung nach vorhergesagter Lufttemperatur: {temperature} °C. Eine Schneetemperatur wurde nicht gemessen.",
    "waxSuggestions.basisWeatherTrend":
      "Die letzten {days} Tage wurden mit 25 % in die Temperatur-Schätzung einbezogen; daraus ergibt sich ein trendkorrigierter Abgleich von {temperature} °C.",
    "waxSuggestions.basisInvalidSnow":
      "Die eingegebene Schneetemperatur ist ungültig. Bitte korrigieren; sie hat Vorrang vor Lufttemperaturen.",
    "waxSuggestions.basisInvalidAir":
      "Die eingegebene Lufttemperatur ist ungültig. Bitte korrigieren oder für die Vorhersage leeren.",
    "waxSuggestions.airEstimateUncertainty":
      "Unsichere Empfehlung: Luft- und Schneetemperatur können deutlich voneinander abweichen. Vor dem Wachsen möglichst die Schneetemperatur messen; die Vorschläge sind nur eine grobe Orientierung.",
    "waxSuggestions.airEstimateNearestUncertainty":
      "Unsichere Empfehlung: Kein vorhandenes Wachs deckt die geschätzte Temperatur exakt ab. Gezeigt werden deshalb die nächsten Temperaturbereiche; vor dem Wachsen möglichst die Schneetemperatur messen.",
    "waxSuggestions.basisSki": "Ski",
    "waxSuggestions.basisMissing":
      "Für einen Temperaturabgleich bitte Schneetemperatur oder Lufttemperatur eingeben.",
    "waxSuggestions.conditionContext": "Bedingungen",
    "waxSuggestions.noMatchingWax":
      "Kein ausgewähltes {kind} in deiner Wachsbibliothek deckt {temperature} °C ab.",
    "waxSuggestions.noMatchingWaxRange":
      "Kein ausgewähltes {kind} in deiner Wachsbibliothek passt zur Schätzspanne von {min} bis {max} °C.",
    "waxSuggestions.noMatchingTitle": "Passendes Wachs fehlt noch",
    "waxSuggestions.noMatchingHint":
      "Ergänze die Wachse, die du besitzt oder verwendest. Prüfe alternativ, ob Ort und Bedingungen korrekt eingestellt sind.",
    "waxSuggestions.openWaxLibrary": "Meine Wachse auswählen",
    "waxSuggestions.reviewConditions": "Bedingungen erneut prüfen",
    "waxSuggestions.bestMatch": "Passend",
    "waxSuggestions.nearestRange": "Nächster Bereich",
    "waxSuggestions.searchingTrails": "Suche Loipen bei {location}...",
    "waxSuggestions.loadingTrails": "Loipen werden gesucht...",
    "waxSuggestions.trailsFound": "{count} Loipen bei {location} gefunden.",
    "waxSuggestions.trailsNotFound": "Keine Loipen bei {location} gefunden.",
    "waxSuggestions.trailSearchError":
      "Loipensuche vorübergehend nicht verfügbar. Bitte später erneut versuchen.",
    "waxSuggestions.trailDataTime": "Kartendaten: {time}",
    "waxSuggestions.noPlaces": "Kein passender Ort gefunden.",
    "waxSuggestions.placeSearchError": "Ortssuche fehlgeschlagen:",
    "waxSuggestions.enterLocation": "Bitte einen Ort eingeben.",
    "waxSuggestions.searchingPlaces": "Orte werden gesucht...",
    "waxSuggestions.choosePlace": "Wähle einen Ort aus den Treffern.",
    "waxSuggestions.geolocationUnavailable":
      "Standortbestimmung wird von diesem Browser nicht unterstützt.",
    "waxSuggestions.loading": "Wachsvorschläge laden...",
    "waxSuggestions.locating": "Standort wird ermittelt...",
    "waxSuggestions.locationSelected": "Standort ausgewählt: {location}",
    "waxSuggestions.locationDenied":
      "Standort nicht verfügbar. Prüfe die Freigabe und sichere HTTPS-Verbindung oder suche einen Ort bzw. wähle einen Kartenpunkt.",
    "waxSuggestions.locationTimeout":
      "Standort konnte nicht rechtzeitig ermittelt werden.",
    "waxSuggestions.locationError": "Standort konnte nicht ermittelt werden.",
    "waxSuggestions.invalidCoordinates":
      "Bitte gültige Breiten- und Längengrade eingeben.",
    "waxSuggestions.manualPoint": "Manuell eingegebener Punkt",
    "waxSuggestions.myLocation": "Mein Standort",

    "waxFilter.all": "Alle",

    "waxStats.ready": "Frisch bereit",
    "waxStats.inWax": "Im Wachs",
    "waxStats.open": "Offen / Alt",

    "waxState.fresh": "Einsatzbereit",
    "waxState.freshDesc":
      "Gewachst, abgezogen & ausgebürstet – sofort einsatzbereit.",
    "waxState.waxed": "Eingewachst",
    "waxState.waxedDesc":
      "Wachs ist aufgebügelt (Lagerschutz) – vor dem Einsatz noch abziehen & bürsten.",
    "waxState.scraped": "Nur abgezogen",
    "waxState.scrapedDesc":
      "Wachs ist abgezogen – vor dem Laufen noch ausbürsten.",
    "waxState.used": "Gefahren",
    "waxState.usedDesc": "Ski wurde seit dem letzten Wachsen gelaufen.",
    "waxState.dry": "Ungewachst",
    "waxState.dryDesc":
      "Belag ist trocken oder gereinigt – neues Wachs empfohlen.",
    "waxState.none": "Kein Eintrag",
    "waxState.noneDesc":
      "Für diesen Ski wurde noch kein Wachs-Eintrag hinterlegt.",
    "waxState.noWaxApplied": "Kein Wachs (trocken / gereinigt)",
    "waxState.noWaxRecorded": "Noch kein Wachs eingetragen",

    "wax.gripShort": "Steig",

    "waxTime.justNow": "gerade eben",
    "waxTime.minutesAgo": "vor {count} Min.",
    "waxTime.oneHourAgo": "vor 1 Std.",
    "waxTime.hoursAgo": "vor {count} Std.",
    "waxTime.oneDayAgo": "vor 1 Tag",
    "waxTime.daysAgo": "vor {count} Tagen",
    "waxTime.monthsAgo": "vor {months} Mon. ({days} Tg.)",
    "waxTime.yearsAgo": "vor {years} J. ({days} Tg.)",
    "waxTime.never": "Noch kein Eintrag",

    "waxDetail.pageTitle": "SkiBase - Wachs-Status Details",
    "waxDetail.header": "Wachs-Status Details",
    "waxDetail.notFound": "Kein Ski ausgewählt.",
    "waxDetail.skiDetails": "Ski-Details",
    "waxDetail.currentState": "Aktueller Wachs-Status",
    "waxDetail.appliedWax": "Wachs",
    "waxDetail.appliedGripWax": "Steigzone",
    "waxDetail.handStructure": "Handstruktur",
    "waxDetail.baseCleaning": "Base-Cleaning",
    "waxDetail.lastUpdated": "Letzter Eintrag",
    "waxDetail.noteLabel": "Notiz",
    "waxDetail.quickStatusLabel": "Schnell-Status ändern",
    "waxDetail.historyTitle": "Wachs-Verlauf",
    "waxDetail.entriesCount": "{count} Einträge",
    "waxDetail.emptyHistory": "Noch keine Wachs-Einträge vorhanden.",
    "waxDetail.editEntry": "Bearbeiten",
    "waxDetail.confirmDeleteEntry": "Diesen Wachs-Eintrag löschen?",
    "waxDetail.waxSkiBtn": "Wachsen / Wachs wählen",

    "waxQuick.markScraped": "Nur abgezogen",
    "waxQuick.scrapeAndBrush": "Abziehen & Bürsten",
    "waxQuick.brushFinish": "Ausbürsten → Frisch gemacht",
    "waxQuick.markUsed": "Als gefahren markieren",

    "waxPicker.pageTitle": "SkiBase - Neuer Wachs-Eintrag",
    "waxPicker.header": "Neuer Wachs-Eintrag",
    "waxPicker.selectedSkiLabel": "Ausgewählter Ski",
    "waxPicker.stateLabel": "Neuer Wachs-Status",
    "waxPicker.selectWaxLabel": "Gleitwachs wählen",
    "waxPicker.selectGripWaxLabel": "Steigwachs wählen (optional)",
    "waxPicker.brandAll": "Alle",
    "waxPicker.searchPlaceholder": "z. B. PS6, HS8, Marathon, Liquid, Red...",
    "waxPicker.gripSearchPlaceholder":
      "z. B. V40, VP45, VG30, KX35, Klister...",
    "waxPicker.allSeries": "Alle Serien",
    "waxPicker.waxCount": "{count} Wachse",
    "waxPicker.noWaxesFound": "Kein passendes Wachs gefunden.",
    "waxPicker.selectedCount": "{count} ausgewählt",
    "waxPicker.clearSelection": "Auswahl leeren",
    "waxPicker.removeWax": "{name} entfernen",
    "waxPicker.noGlideSelected": "Kein Gleitwachs ausgewählt",
    "waxPicker.noGripSelected": "Kein Steigwachs ausgewählt",
    "waxPicker.multiSelectHint": "Ein oder mehrere Wachse aus der Liste wählen",
    "waxPicker.classicGripLabel": "Steigzone (Klassisch – optional)",
    "waxPicker.gripKeepCurrent": "Steigwachs unverändert lassen",
    "waxPicker.gripNone": "Kein Steigwachs / Nur Gleitwachs",
    "waxPicker.gripClear": "Steigzone gereinigt (entfernen)",
    "waxPicker.prepSectionLabel": "Belagpflege & Struktur (optional)",
    "waxPicker.baseCleaningLabel": "Base-Cleaning (optional)",
    "waxPicker.baseCleaningPlaceholder": "Kein Base-Cleaning",
    "waxPicker.baseCleaningCustomOption": "Andere Reinigung eingeben...",
    "waxPicker.baseCleaningCustomLabel": "Eigenes Base-Cleaning angeben",
    "waxPicker.baseCleaningCustomPlaceholder": "z. B. Swix I84 + Fibretex...",
    "waxPicker.handStructureLabel": "Handstruktur (optional)",
    "waxPicker.handStructurePlaceholder": "Keine Handstruktur",
    "waxPicker.handStructureCustomOption": "Eigene Handstruktur eingeben...",
    "waxPicker.handStructureCustomLabel": "Eigene Handstruktur angeben",
    "waxPicker.handStructureCustomPlaceholder":
      "z. B. 1,0 mm Linear + 0,5 mm V...",
    "waxPicker.clearField": "Zurücksetzen",
    "waxPrep.handStructureGroupLinear": "Linear / Gerade",
    "waxPrep.handStructureGroupV": "V-Struktur / Fischgrät",
    "waxPrep.handStructureGroupSpecial": "Kreuz- & Schraubenstruktur",
    "waxPrep.hsLinear05": "Linear 0,5 mm (Fein / Kalt)",
    "waxPrep.hsLinear075": "Linear 0,75 mm (Mittel-Fein)",
    "waxPrep.hsLinear10": "Linear 1,0 mm (Mittel / Universal)",
    "waxPrep.hsLinear15": "Linear 1,5 mm (Grob / Feucht)",
    "waxPrep.hsLinear20": "Linear 2,0 mm (Sehr grob / Nass)",
    "waxPrep.hsV05": "V-Struktur 0,5 mm (Fein)",
    "waxPrep.hsV10": "V-Struktur 1,0 mm (Mittel)",
    "waxPrep.hsV15": "V-Struktur 1,5 mm (Grob / Nass)",
    "waxPrep.hsCross10": "Kreuz- / Gebrochenes V (1,0 mm)",
    "waxPrep.hsScrewFine": "Schraubenstruktur fein",
    "waxPrep.hsScrewCoarse": "Schraubenstruktur grob",
    "waxPrep.bcFlourCleaner": "Flourreiniger",
    "waxPrep.bcDone": "Base-Cleaning durchgeführt",
    "waxPrep.bcGlideCleaner": "Flüssigreiniger / Glide Wax Cleaner",
    "waxPrep.bcHotScrape": "Heißreinigung (Hot Scrape)",
    "waxPrep.bcBasePrep": "Base-Prep Wachs (BP77 / BP88 / BP99)",
    "waxPrep.bcKickCleaner": "Steigzonen- / Klisterreiniger",
    "waxPrep.bcBrushClean": "Ausgebürstet (Stahl / Kupfer / Bronze)",
    "waxPicker.dateLabel": "Datum & Uhrzeit",
    "waxPicker.nowBtn": "Jetzt setzen",
    "waxPicker.noteLabel": "Notiz (optional)",
    "waxPicker.notePlaceholder": "z. B. 2x eingebügelt, Rille frei...",
    "waxPicker.saveBtn": "Eintrag speichern",

    "notice.upcomingFeature":
      "{feature} ist in der nächsten Version verfügbar!",
  },

  en: {
    "binding.title": "Binding setting",
    "app.name": "SkiBase",
    "skiQr.title": "Create QR code",
    "skiQr.allTitle": "Ski QR codes",
    "skiQr.allDescription": "All available ski codes at a glance.",
    "skiQr.printAll": "Print all / save as PDF",
    "skiQr.empty": "There are no skis available yet.",
    "skiQr.allError": "The QR codes could not be created.",
    "skiQr.description": "Scan the QR code to open the ski details.",
    "skiQr.accessHint":
      "The code does not grant access. The ski must be available with the same ID on the scanning device. Your own skis require synchronization on other devices; a code for your own ski does not open a recipient's shared copy.",
    "skiQr.addressHint":
      "The code works for this SkiBase address. If the address changes, create a new code.",
    "skiQr.localHint":
      "This local address may not be reachable from other devices. Create the code using the publicly accessible SkiBase address.",
    "skiQr.download": "Download PNG",
    "skiQr.print": "Print / save as PDF",
    "skiQr.unavailable": "This ski could not be found.",
    "skiQr.error": "The QR code could not be created.",
    "share.title": "Shared skis",
    "share.shareSki": "Share ski",
    "share.sharedBadge": "Shared",
    "share.outgoingBadge": "Shared by me",
    "share.intro":
      "Recipients need a SkiBase account and must verify their email to accept.",
    "share.email": "Email address",
    "share.add": "Add",
    "share.remove": "Remove",
    "share.permissions": "Permission",
    "share.view": "View",
    "share.edit": "Edit",
    "share.editHint":
      "Editing includes the ski, its wax history and shared logbook entries, but not deleting the ski.",
    "share.includeLogbook": "Share associated logbook entries",
    "share.send": "Send invitations",
    "share.skiUnavailable": "This ski cannot be shared.",
    "share.invalidEmail":
      "Enter a valid email address that has not already been added.",
    "share.addRecipient": "Add at least one email address.",
    "share.syncRequired": "Please sign in and enable ski synchronization.",
    "share.logSyncRequired": "Please also enable logbook synchronization.",
    "share.incoming": "Shared with me",
    "share.outgoing": "Shared by me",
    "share.none": "No entries.",
    "share.pending": "Invitation pending",
    "share.accepted": "Accepted",
    "share.accept": "Accept",
    "share.decline": "Decline",
    "share.open": "Open ski",
    "share.markUsedHint": "Please update a shared ski's wax status separately.",
    "share.logbookIncluded": "Includes logbook",
    "share.enterCode": "Enter the six-digit code sent to your email.",
    "share.verify": "Confirm",
    "share.invitation": "Ski invitation",
    "share.authProTitle": "Sign-in & Pro required",
    "share.authRequired":
      "Please sign in to share skis. This feature is only available with SkiBase Pro.",
    "share.proTitle": "SkiBase Pro required",
    "share.proRequired":
      "Sharing skis with other users is only available with SkiBase Pro.",
    "share.proHint":
      "With SkiBase Pro you can share skis, wax history, and logbook entries.",
    "share.sharedSkisAuthRequired":
      "Please sign in to view shared skis. This feature is only available with SkiBase Pro.",
    "share.sharedSkisProRequired":
      "Shared skis and invitations are only available with SkiBase Pro.",

    "common.back": "Back",
    "common.cancel": "Cancel",
    "common.close": "Close",
    "common.delete": "Delete",
    "common.done": "Done",
    "common.unknown": "Unknown",

    "category.skating": "Skating",
    "category.classic": "Classic",
    "category.doublePoling": "Double Poling",

    "nav.overview": "Ski Overview",
    "nav.logbook": "Logbook",
    "nav.waxStatus": "Wax Status",
    "nav.waxSuggestions": "Wax Suggestions",
    "nav.settings": "Settings",

    "menu.title": "Menu",
    "menu.wax-library": "Wax Library",
    "menu.generalSettings": "General settings",

    "waxLibrary.header": "Wax Library",
    "waxLibrary.pageTitle": "SkiBase - Wax Library",
    "waxLibrary.infoButton": "Wax library information",
    "waxLibrary.infoTitle": "Which waxes do you own?",
    "waxLibrary.infoDescription":
      "Select only the waxes you actually use. Wax suggestions will then exclusively consider your selection.",
    "waxLibrary.infoTip":
      'Tip: Open a series and select individual waxes. Use "Select all" to add an entire series. Your selection is saved automatically.',
    "waxLibrary.searchPlaceholder": "Search wax or brand",
    "waxLibrary.filterCategoryLabel": "Filter by wax type",
    "waxLibrary.filterBrandLabel": "Filter by brand",
    "waxLibrary.filterSeriesLabel": "Filter by wax series",
    "waxLibrary.filterAll": "All",
    "waxLibrary.glideWax": "Glide wax",
    "waxLibrary.gripWax": "Grip wax",
    "waxLibrary.allSeries": "All series",
    "waxLibrary.selectedCount": "{selected} of {total} waxes selected",
    "waxLibrary.selectAll": "Select all",
    "waxLibrary.deselectAll": "Deselect all",
    "waxLibrary.seriesSelectedCount": "{selected} of {total} selected",
    "waxLibrary.selectSeries": "Select series",
    "waxLibrary.deselectSeries": "Deselect series",
    "waxLibrary.selectSeriesShort": "Select all",
    "waxLibrary.deselectSeriesShort": "Deselect",
    "waxLibrary.empty": "No waxes found.",
    "waxLibrary.save": "Save",
    "waxLibrary.reset": "Clear selection",

    "skiConfiguration.title": "Grinds & Structures",
    "skiConfiguration.description":
      "Add your own grinds and hand structures. They will then be available in the corresponding selection fields.",
    "skiConfiguration.grinds": "Custom grinds",
    "skiConfiguration.grindsHint":
      "For new and existing skis. The optional temperature range improves wax recommendations.",
    "skiConfiguration.minTemperature": "Min. °C",
    "skiConfiguration.maxTemperature": "Max. °C",
    "skiConfiguration.temperatureRangeLabel":
      "Temperature range (°C, optional)",
    "skiConfiguration.firstTemperature": "First temperature in °C",
    "skiConfiguration.secondTemperature": "Second temperature in °C",
    "skiConfiguration.rangeTo": "to",
    "skiConfiguration.temperatureRangePreview": "Range",
    "skiConfiguration.temperatureRangeHint":
      "Select the range with the sliders; the order does not matter.",
    "skiConfiguration.temperatureRange": "{min} to {max} °C",
    "skiConfiguration.temperatureRangeError":
      "Enter both valid temperatures or leave both fields blank.",
    "skiConfiguration.handStructures": "Custom hand structures",
    "skiConfiguration.structures": "Custom structures",
    "skiConfiguration.handStructuresHint": "For wax entries",
    "skiConfiguration.grindPlaceholder": "e.g. V3 / Fine",
    "skiConfiguration.handStructurePlaceholder":
      "e.g. 1.0 mm Linear + V structure",
    "skiConfiguration.customEntries": "Custom entries",
    "skiConfiguration.empty": "No custom entries yet.",
    "skiConfiguration.add": "Add",
    "skiConfiguration.save": "Save",
    "skiConfiguration.edit": "Edit entry",
    "skiConfiguration.delete": "Delete entry",
    "skiConfiguration.saved": "Entries saved.",
    "skiConfiguration.deleted": "Entry deleted.",
    "skiConfiguration.duplicate": "This entry already exists.",
    "skiConfiguration.loadError": "The saved entries could not be loaded.",
    "skiConfiguration.saveError": "The entry could not be saved.",
    "skiConfiguration.deleteError": "The entry could not be deleted.",
    "skiConfiguration.deleteConfirm":
      "Do you really want to delete this custom entry?",

    "profile.pageTitle": "SkiBase - Profile",
    "profile.title": "Profile",
    "profile.account": "Your account",
    "profile.subtitle": "Manage profile",
    "profile.editAvatar": "Edit profile picture",
    "profile.editAvatarShort": "Edit",
    "profile.chooseAvatar": "Choose image",
    "profile.avatarHint": "JPG, PNG or WebP up to 10 MB",
    "profile.saveAvatar": "Save",
    "profile.removeAvatar": "Remove",
    "profile.avatarSaved": "Profile picture saved.",
    "profile.avatarRemoved": "Profile picture removed.",
    "profile.avatarTypeError": "Please choose a JPG, PNG or WebP image.",
    "profile.avatarSizeError": "The image may not be larger than 10 MB.",
    "profile.avatarInvalid": "The selected image could not be read.",
    "profile.details": "Personal details",
    "profile.firstName": "First name",
    "profile.firstNamePlaceholder": "First name",
    "profile.lastName": "Last name",
    "profile.lastNamePlaceholder": "Last name",
    "profile.email": "Email",
    "profile.emailPlaceholder": "name@example.com",
    "profile.password": "Password",
    "profile.passwordPlaceholder": "New password",
    "profile.showPassword": "Show password",
    "profile.hidePassword": "Hide password",
    "profile.passwordHint": "Leave this blank to keep the current password.",
    "profile.save": "Save changes",
    "profile.saved": "Profile details saved.",
    "profile.saveError": "The profile details could not be saved.",
    "profile.unsavedTitle": "Save changes?",
    "profile.unsavedMessage":
      "You have modified your personal details without saving. Do you want to save your changes now?",
    "profile.unsavedSave": "Save",
    "profile.unsavedDiscard": "Don't save",
    "profile.unsavedCancel": "Cancel",
    "profile.subscription": "Subscription",
    "profile.subscriptionStatus": "Free",
    "profile.subscriptionHint": "Your current plan and included limits.",
    "profile.subscriptionSoon": "Pro subscription coming soon",
    "profile.planTrial": "14-day free trial",
    "profile.planTrialHint": "{days} days remaining with trial limits.",
    "profile.planFree": "SkiBase Free",
    "profile.planFreeHint":
      "You can continue using and editing all existing data.",
    "profile.planPro": "SkiBase Pro",
    "profile.planProHint": "All features and no usage limits.",
    "profile.planLimitedUsage":
      "Up to 3 skis · 3 log entries per day · 3 wax entries per day · 1 wax recommendation",
    "profile.planProUsage":
      "Unlimited skis, log and wax entries, plus complete wax recommendations.",
    "profile.chooseFree": "Continue with Free",
    "profile.chooseFreeConfirm":
      "End the trial now and use SkiBase Free? You can still use your existing data.",
    "profile.planFreeSelected": "SkiBase Free is now active.",
    "profile.giftCodeLabel": "Redeem Pro code",
    "profile.giftCodePlaceholder": "SKB-XXXX-XXXX-XXXX",
    "profile.redeemGiftCode": "Redeem",
    "profile.giftCodeRequired": "Please enter a Pro code.",
    "profile.giftCodeSuccess":
      "The Pro code was redeemed. SkiBase Pro is permanently active.",
    "profile.subscribeMonthly": "Pro monthly",
    "profile.subscribeYearly": "Pro yearly",
    "profile.priceMonth": "{price} / month",
    "profile.priceYear": "{price} / year",
    "profile.billingNote":
      "Secure payment via Stripe. The subscription renews automatically and can be cancelled at any time.",
    "profile.manageBilling": "Manage or cancel subscription",
    "profile.billingRenews": "Renews on {date}.",
    "profile.billingEnds": "Ends on {date}.",
    "profile.billingPastDue":
      "The last payment failed. Please update your payment method under “Manage subscription”.",
    "profile.billingSuccess": "Thank you! SkiBase Pro is now active.",
    "profile.billingPending":
      "Payment received. Pro will be activated shortly – please reload the page in a moment.",
    "profile.billingCancelled": "The checkout was cancelled.",
    "profile.billingError": "The payment could not be started.",
    "subscription.limitSki": "Your plan allows up to {limit} skis.",
    "subscription.limitLog":
      "Your daily limit of {limit} log entries has been reached.",
    "subscription.limitWax":
      "Your daily limit of {limit} wax entries has been reached.",
    "subscription.limitHint":
      "Existing entries can still be edited. Pro removes these limits.",
    "subscription.limitEyebrow": "SkiBase",
    "subscription.limitTitleSki": "Your ski collection is full",
    "subscription.limitTitleLog": "You’ve reached your logbook limit",
    "subscription.openProfile": "Open subscription settings?",
    "subscription.blocked": "Adding is blocked.",
    "subscription.openProfileLink": "View subscription",
    "subscription.suggestionLimited":
      "Free and Trial show only the best wax recommendation. Pro adds alternatives and a detailed selection.",
    "profile.accountActions": "Account actions",
    "profile.accountActionsHint":
      "Sign out securely or permanently change your account.",
    "profile.resetAccount": "Reset account",
    "profile.resetConfirm":
      "Are you sure you want to reset your first and last name?",
    "profile.resetComplete": "Account details were reset.",
    "profile.resetError": "The account details could not be reset.",
    "profile.deleteAccount": "Delete account",
    "profile.deleteConfirm":
      "Are you sure you want to permanently delete your account and account data?",
    "profile.deleteComplete": "The account was deleted.",
    "profile.deleteError": "The account could not be deleted.",

    "about.pageTitle": "SkiBase - About & Legal",
    "about.title": "About & Legal",
    "about.developers": "Developers",
    "about.privacy": "Privacy Policy",
    "about.privacyText": `
      <p>Last updated: December 14, 2026</p>
      <h3>1. Controller</h3>
      <p>The operator of the SkiBase instance you use is responsible for processing personal data. For the supplied project version, these are the developers Julius Frohs and Lorenz Bader. If you operate your own instance, you are responsible for its technical data processing.</p>
      <h3>2. Data stored locally in your browser</h3>
      <p>Ski and logbook data is generally processed in your browser's local storage. This may include ski models, serial numbers, athlete names, waxing records, training data, locations, conditions, ratings, and custom settings. When you are signed in, ski and logbook data is synchronized with your account by default and stored on the encrypted server. You can turn synchronization off in settings at any time; this deletes the related server data while local data on your devices remains intact.</p>
      <p>SkiBase also stores your language, appearance, layout, colors, owned waxes, and ski configuration locally. The data remains until you delete it through the app, browser cache, or the browser's site-data settings.</p>
      <h3>3. Optional user account</h3>
      <p>If you create an account or sign in, your email address, first name, last name, and any profile picture are stored. Passwords are stored only as salted hashes. For passkey sign-in, the required public authentication data is stored; for Google sign-in, the relevant provider identifier is stored.</p>
      <p>For the 14-day trial and selected plan, SkiBase stores the plan, trial start date, and Free selection with the account. Without an account, only the local trial start date is stored in the browser. For a Pro subscription, SkiBase also stores the Stripe customer and subscription IDs, subscription status, billing interval, and period end. Payments are processed by Stripe; SkiBase does not receive payment data such as card numbers.</p>
      <p>When you redeem a Pro gift code, SkiBase stores the redemption time and an internal identifier for the used code with the account. The entered plain-text code is not stored.</p>
      <p>SkiBase uses necessary session cookies for sign-in. Sessions normally last eight hours and up to 30 days when “stay signed in” is selected. OAuth state cookies protect Google sign-in and remain for no more than ten minutes. If you enable email two-factor authentication, SkiBase sends a one-time code to your account email address when you sign in. The configured SMTP email provider processes the address and time of the code request; the code expires after five minutes. Account data can be changed and the account can be deleted in the profile.</p>
      <h3>4. Technical data and security</h3>
      <p>When the application is accessed, the server processes technically required connection data, in particular IP address, time, requested page or API path, and HTTP method. This data is used for secure operation, troubleshooting, and protection against abusive sign-in attempts. Account data and session hashes are stored in an encrypted server file.</p>
      <h3>5. Location, weather, and external services</h3>
      <p>Location permission is requested only for the current position on the “Wax Suggestions” page. Without permission, you can search for a location manually. Coordinates or search terms are sent to Open-Meteo and to the OpenStreetMap services Nominatim and map tiles to provide this feature. Those providers process, among other data, your IP address and technical connection data.</p>
      <p>Fonts are loaded from Google Fonts. When a page is opened, Google may receive technical data such as your IP address. If you choose Google sign-in, SkiBase exchanges only the data required for that sign-in with the selected provider. The providers' privacy policies also apply. When you subscribe to or manage Pro, you are redirected to Stripe, which processes payment and contact data as an independent payment provider.</p>
      <h3>6. Legal basis</h3>
      <p>Processing is carried out to provide the application and requested functions (Art. 6(1)(b) GDPR), on the basis of legitimate interests in secure and stable operation (Art. 6(1)(f) GDPR), or on the basis of your consent, for example for location access and external sign-in providers (Art. 6(1)(a) GDPR).</p>
      <h3>7. Storage and deletion</h3>
      <p>Local browser data remains on your device until you remove it. Account data is retained until the account is deleted; expired sessions are removed when checked. Technical logs are retained only as long as required for operational security and troubleshooting. Statutory retention obligations remain unaffected.</p>
      <h3>8. Your rights and contact</h3>
      <p>Subject to applicable law, you have rights to access, rectification, erasure, restriction of processing, data portability, and objection. You may withdraw consent with effect for the future. Contact the operator of the SkiBase instance you use to exercise these rights. You may also complain to a competent data protection authority.</p>
      <p>SkiBase does not use analytics or advertising cookies. This privacy policy will be updated when functions or data processing change.</p>
    `,
    "about.acknowledgements": "Acknowledgements",
    "about.acknowledgementsText":
      "Thank you to all who support us athletes and have made the development of SkiBase possible.",

    "settings.title": "Settings",
    "settings.general": "General",
    "settings.language": "Language",
    "settings.languageDescription": "Choose the app language.",
    "settings.german": "German",
    "settings.english": "English",
    "settings.security": "Security",
    "settings.emailTwoFactor": "Email two-factor authentication",
    "settings.emailTwoFactorHint":
      "A one-time code will be sent to your account email address at each sign-in.",
    "settings.emailTwoFactorActive": "Email-code sign-in is enabled.",
    "settings.emailTwoFactorInactive": "Email-code sign-in is disabled.",
    "settings.emailTwoFactorUnavailable":
      "Email delivery is not configured on this server.",
    "settings.enableEmailTwoFactor": "Enable email codes",
    "settings.disableEmailTwoFactor": "Disable email codes",
    "settings.signIn": "Sign in",
    "settings.signInForSecurity": "Sign in to change security settings.",
    "settings.emailCodeSent":
      "A confirmation code was sent to your account email address.",
    "settings.enterEmailCode": "Enter email code",
    "settings.verifyEmailCode": "Verify code",
    "settings.resendEmailCode": "Resend code",
    "settings.securityError": "Could not load the security setting.",
    "settings.confirmPassword":
      "Confirm this change with your current password.",
    "settings.passwordRequired": "Please enter your current password.",
    "settings.syncTitle": "Synchronization",
    "settings.syncHint":
      "Choose which data is automatically synchronized with your account and other devices.",
    "settings.syncSkis": "Skis and waxing data",
    "settings.syncLogbook": "Logbook data",
    "settings.signInForSync": "Sign in to set up synchronization.",
    "settings.syncActive": "The selected data is synchronized automatically.",
    "settings.syncInactive":
      "Synchronization is off. Your data stays on this device.",
    "settings.syncSaving": "Saving synchronization settings...",
    "settings.syncError": "Synchronization could not be completed.",
    "settings.syncAuthTitle": "Sign-in required",
    "settings.syncAuthHint":
      "Sign in with your SkiBase account to synchronize your data across devices.",

    "guiSettings.title": "Appearance",
    "guiSettings.appearance": "Appearance",
    "guiSettings.mode": "Color mode",
    "guiSettings.description": "Choose between light and dark themes.",
    "guiSettings.light": "Light",
    "guiSettings.dark": "Dark",
    "guiSettings.saveError": "The color mode could not be saved.",
    "guiSettings.layout": "Layout",
    "guiSettings.layoutMode": "View",
    "guiSettings.layoutDescription":
      "Choose between the mobile and wide desktop layout.",
    "guiSettings.layoutAuto": "Automatic",
    "guiSettings.layoutAutoDescription":
      "Automatic adapts the view to the device. Use the switch to choose manually.",
    "guiSettings.mobile": "Mobile",
    "guiSettings.desktop": "Desktop",
    "guiSettings.layoutSaveError": "The layout could not be saved.",

    "overview.pageTitle": "SkiBase Ski-Management",
    "overview.title": "Ski Overview",
    "overview.addSkiTitle": "Add new ski",
    "overview.menuTitle": "Menu",
    "overview.infoTitle": "About the ski overview",
    "overview.infoHeading": "All your skis at a glance",
    "overview.infoText":
      "This is where you see all your skis. Tap a ski to open its details, wax history and settings. Use “+” to add a new ski.",
    "overview.infoTip":
      "Tip: Use the three-dot menu to filter skis or switch to edit mode. The search helps you find skis by brand or model.",
    "logbook.infoTitle": "About the logbook",
    "logbook.infoHeading": "What goes into the logbook?",
    "logbook.infoText":
      "After each session, record which ski and wax you used in which conditions. Use “+” to create a new entry; tap an entry to see its details.",
    "logbook.infoTip":
      "Tip: Use the three-dot menu to filter entries by ski, snow, location or temperature and to export your logbook as CSV or JSON.",
    "overview.edit": "Edit",
    "overview.resetOrder": "Reset order",
    "overview.filter": "Filter",
    "overview.searchPlaceholder": "Search skis...",
    "search.didYouMean": "Did you mean…?",
    "search.categorySki": "Ski",
    "search.categoryBrand": "Brand",
    "search.categoryModel": "Model",
    "search.categoryGrind": "Grind",
    "search.categoryWax": "Wax",
    "search.categoryAthlete": "Athlete",
    "search.categoryCategory": "Category",
    "search.categoryLocation": "Location",
    "search.categorySnow": "Snow",
    "search.categoryConditions": "Conditions",
    "search.categorySession": "Session",
    "search.categoryTag": "Tag",
    "overview.emptyTitle": "No skis added yet",
    "overview.addFirstSki": "Add First Ski",
    "overview.welcomeTitle": "Welcome to SkiBase",
    "overview.welcomeHint":
      "Manage your skis, record sessions, and get suitable wax suggestions.",
    "overview.setupStepSkiTitle": "Add a ski",
    "overview.setupStepSkiHint":
      "Start with brand, category, and model. If unsure about the grind, choose “UN1 (Universal)”.",
    "overview.setupStepWaxTitle": "Select your waxes",
    "overview.setupStepWaxHint":
      "Mark the products you own or use in the wax library.",
    "overview.setupStepUseTitle": "Get ready for ski day",
    "overview.setupStepUseHint":
      "Get wax suggestions, update the wax status, and record the session in your logbook.",
    "overview.localDataHint":
      "You can start without an account. Your ski and usage data is stored locally in this browser.",
    "overview.noResults": "No matching skis found.",
    "overview.menuAndSettings": "Menu & Settings",

    "filter.header": "Filter Skis",
    "filter.title": "Filter",
    "filter.all": "All",
    "filter.allStatuses": "All Statuses",
    "filter.allBrands": "All Brands",
    "filter.allNames": "All Names",
    "filter.allGrinds": "All Grinds",
    "filter.statusPrefix": "Status:",
    "filter.brandPrefix": "Ski Brand:",
    "filter.categoryPrefix": "Category:",
    "filter.namePrefix": "Name:",
    "filter.grindPrefix": "Grind:",
    "filter.brandLabel": "Ski Brand",
    "filter.categoryLabel": "Skating or Classic",
    "filter.nameLabel": "Name",
    "filter.namePlaceholder": "Filter by name or model...",
    "filter.clearName": "Clear name",
    "filter.grindLabel": "Grind",
    "filter.reset": "Reset",
    "filter.collapse": "Collapse",
    "filter.showResults": "Show Skis ({count})",
    "filter.matchCount": "{matched} of {total} skis",
    "filter.chipBrand": "Brand: {value}",
    "filter.chipName": "Name: {value}",
    "filter.chipGrind": "Grind: {value}",
    "filter.removeFilter": "Remove filter: {label}",

    "waxDetail.title": "Wax Status Details",

    "card.grindPrefix": "Grind",
    "card.skiNumberPrefix": "Ski number",
    "card.athleteName": "Athlete",
    "card.dragToMove": "Drag to reorder",
    "card.viewDetails": "View details",

    "detail.header": "Ski Details",
    "detail.currentWax": "Current Wax",
    "detail.baseGrind": "Base Grind",
    "detail.baseNumber": "Base number",
    "detail.construction": "Construction",
    "detail.skiPerformanceRating": "Ski Performance & Mileage",
    "detail.totalMileage": "Total Mileage",
    "detail.glideRating": "Glide Rating",
    "detail.suitableConditions": "Suitable Conditions",
    "detail.noSuitableConditions": "No conditions or tendency recorded",
    "detail.rewax": "Re-wax",
    "detail.editSki": "Edit ski",
    "detail.waxUpdateFeature": "Wax Update",
    "detail.deleteSki": "Delete this ski",
    "detail.confirmDelete":
      "Do you really want to delete this ski from your list?",

    "newSki.pageTitle": "SkiBase - Add Ski",
    "newSki.notesLabel": "Notes",
    "newSki.notesPlaceholder": "Enter notes...",
    "newSki.athleteNameLabel": "Athlete Name",
    "newSki.athleteNamePlaceholder": "Enter athlete name...",
    "newSki.title": "Add New Ski",
    "newSki.editTitle": "Edit Ski",
    "newSki.editPageTitle": "SkiBase - Edit Ski",
    "newSki.saveChanges": "Save Changes",
    "newSki.brandLabel": "Ski Brand",
    "newSki.brandPlaceholder": "Select brand...",
    "newSki.brandOther": "Other brand...",
    "newSki.otherBrandFallback": "Other",
    "newSki.customBrandLabel": "Enter custom brand",
    "newSki.customBrandPlaceholder": "e.g. Germina, Karhu, OAC",
    "newSki.categoryLabel": "Category",
    "newSki.categoryPlaceholder": "Select category...",
    "newSki.modelLabel": "Model / Ski Name",
    "newSki.modelHintSelectBoth": "Select brand & category first",
    "newSki.modelHintSelectBrand": "Select brand first",
    "newSki.modelHintSelectCategory": "Select category first",
    "newSki.modelHintCustom": "Enter custom model",
    "newSki.modelSelectBothFirst": "Select brand & category first...",
    "newSki.modelSelectBrandFirst": "Select brand first...",
    "newSki.modelSelectCategoryForBrand":
      "Select category for {brand} first...",
    "newSki.modelsAvailable": "{count} {category} models available",
    "newSki.selectBrandCategoryModel": "Select {brand} {category} model...",
    "newSki.enterOtherModel": "Enter another model...",
    "newSki.modelsGroupDefault": "Models",
    "newSki.customModelLabel": "Enter custom model name",
    "newSki.customModelPlaceholder": "e.g. Speedmax Helium, RCS Skate...",
    "newSki.yearLabel": "Production year",
    "newSki.yearPlaceholder": "e.g. 2024",
    "newSki.lengthLabel": "Length (cm) (optional)",
    "newSki.lengthPlaceholder": "e.g. 187",
    "newSki.stiffnessLabel": "Stiffness (optional)",
    "newSki.stiffnessPlaceholder": "e.g. medium",
    "newSki.tendencyLabel": "Tendency (optional)",
    "newSki.tendencyPlaceholder": "e.g. cold",
    "newSki.baseNumberLabel": "Base number (optional)",
    "newSki.baseNumberPlaceholder": "Enter base number",
    "newSki.constructionLabel": "Construction (optional)",
    "newSki.constructionPlaceholder": "Enter construction",
    "newSki.serialLabel": "Serial / Ski Number",
    "newSki.serialPlaceholder": "e.g. 192/21540381 (optional)",
    "newSki.grindLabel": "Grind",
    "newSki.grindPlaceholder": "Select grind...",
    "newSki.addGrind": "Add grind",
    "newSki.addGrindOption": "Add new grind...",
    "newSki.catalogLoadError":
      "Saved ski brands and models could not be loaded.",
    "newSki.catalogSaveError":
      "The ski brand and model could not be saved. Please try again.",
    "newSki.colorLabel": "Color",
    "newSki.saveSki": "Save Ski",
    "newSki.alertSelectBrand": "Please select a ski brand.",
    "newSki.alertSelectCategory":
      "Please select a category (Skating, Classic, or Double Poling).",
    "newSki.alertSelectModel": "Please select or enter a model.",

    "grind.c1_1": "C1-1 (Cold / Powder)",
    "grind.un1": "UN1 (Universal)",
    "grind.k2": "K2 (Wet / Klister)",
    "grind.am6": "AM6 (Allround Medium)",

    "modelGroup.Skating": "Skating",
    "modelGroup.Klassisch (Wachsski)": "Classic (Waxable)",
    "modelGroup.Klassisch (Fellski)": "Classic (Skin)",
    "modelGroup.Aktuelle Modelle": "Current Models",
    "modelGroup.Ältere Vorgängerbezeichnungen": "Previous Models",
    "modelGroup.Klassisch – Fellski (eSKIN)": "Classic – Skin (eSKIN)",
    "modelGroup.Klassisch – Fellski (R-Skin)": "Classic – Skin (R-Skin)",
    "modelGroup.Klassisch – Fellski (Skintec)": "Classic – Skin (Skintec)",
    "modelGroup.Klassisch – Fellski (Skin)": "Classic – Skin (Skin)",

    "color.default": "Default",
    "color.blue": "Blue",
    "color.cyan": "Cyan",
    "color.green": "Green",
    "color.yellow": "Yellow",
    "color.orange": "Orange",
    "color.red": "Red",
    "color.purple": "Purple",
    "color.pink": "Pink",
    "color.customHex": "Custom ({hex})",
    "color.ariaColor": "Color {color}",
    "color.remove": "Remove",
    "color.removeCustomTitle": "Remove custom color from selection",
    "color.pickColorTitle": "Select color",
    "color.add": "Add",
    "color.addNewTitle": "Add new color",
    "color.invalidHexAlert":
      "Please enter a valid hex color code (e.g. #14B8A6).",

    "tag.fineGrained": "Fine-grained",
    "tag.oldSnow": "Old Snow",
    "tag.universal": "Universal",
    "tag.wetSnow": "Wet Snow",
    "tag.coarseGrained": "Coarse-grained",

    "logbook.title": "Logbook",
    "logbook.skiHistory": "Logbook entries",
    "logbook.noSkiEntries": "There are no logbook entries for this ski yet.",
    "logbook.pageTitle": "SkiBase - Logbook",
    "logbook.newPageTitle": "SkiBase - New Logbook Entry",
    "logbook.detailPageTitle": "SkiBase - Session Details",
    "logbook.sessionTypeLabel": "Session Type",
    "logbook.savedNextNotice": "Entry saved – ready for the next ski.",
    "logbook.noSkisHint": "Please add a ski first to create a logbook entry.",
    "logbook.addFirstEntry": "Create First Entry",
    "logbook.formEyebrow": "Logbook Entry",
    "logbook.detailsEyebrow": "Session Details",
    "logbook.entryNotFound": "Entry not found",
    "logbook.entryNotFoundHint":
      "This logbook entry no longer exists or no entry was selected.",
    "logbook.backToLogbook": "Back to Logbook",
    "logbook.skiDetails": "Ski Details",
    "logbook.sessionLogged": "Session logged",
    "logbook.noLocation": "No location provided",
    "logbook.notesLabel": "Notes",
    "logbook.newEntry": "New Entry",
    "logbook.conditions": "Conditions",
    "logbook.performance": "Distance traveled",
    "logbook.delete": "Delete",
    "logbook.deleteEntry": "Delete entry",
    "logbook.confirmDelete": "Delete this logbook entry?",
    "logbook.editEntry": "Edit Entry",
    "logbook.export": "Export Logbook",
    "logbook.exportMenu": "Export",
    "logbook.exportCsv": "Export CSV",
    "logbook.exportJson": "Save JSON backup",
    "logbook.searchPlaceholder": "Search location, ski, wax, or conditions...",
    "logbook.allTypes": "All session types",
    "logbook.allSkis": "All skis",
    "logbook.allCategories": "All categories",
    "logbook.allSnow": "All snow types",
    "logbook.allAthletes": "All athletes",
    "logbook.allLocations": "All locations",
    "logbook.anyTemp": "Any",
    "logbook.targetTemp": "Target temp. ±2 °C",
    "logbook.clearTemp": "Clear temperature",
    "logbook.newestFirst": "Newest first",
    "logbook.bestRating": "Best glide rating",
    "logbook.filterTypePrefix": "Session:",
    "logbook.filterSkiPrefix": "Ski:",
    "logbook.filterSnowPrefix": "Snow:",
    "logbook.filterAthletePrefix": "Athlete:",
    "logbook.filterLocationPrefix": "Location:",
    "logbook.filterTempPrefix": "Temp:",
    "logbook.filterSortPrefix": "Sort:",
    "logbook.matchCount": "{matched} of {total} entries",
    "logbook.chipSki": "Ski: {value}",
    "logbook.chipSnow": "Snow: {value}",
    "logbook.chipAthlete": "Athlete: {value}",
    "logbook.chipLocation": "Location: {value}",
    "logbook.chipTemp": "Temp: {value} °C (±2)",
    "logbook.chipSort": "Sort: {value}",
    "logbook.date": "Date",
    "logbook.time": "Time (optional)",
    "logbook.timeDisplay": "Time",
    "logbook.location": "Location / trail",
    "logbook.locationPlaceholder": "e.g. Oberhof",
    "logbook.locationShowSuggestions": "Show saved and recently found places",
    "logbook.locationNoSaved": "No saved places. Type a location to search.",
    "logbook.locationSearching": "Searching for places...",
    "logbook.locationNoSuggestions": "No matching places found.",
    "logbook.locationSimilarSuggestions": "Did you mean:",
    "logbook.locationSearchError": "Places could not be searched.",
    "logbook.ski": "Select ski",
    "logbook.glideWax": "Glide wax",
    "logbook.glideWaxPlaceholder": "Wax name or catalog option",
    "logbook.glideWaxSelectPlaceholder": "Select glide wax...",
    "logbook.searchWax": "Search wax",
    "logbook.lastWax": "Last entered",
    "logbook.customGlideWaxOption": "Enter another glide wax...",
    "logbook.customGlideWaxPlaceholder": "Enter custom glide wax...",
    "logbook.gripWax": "Grip wax (optional)",
    "logbook.gripWaxDisplay": "Grip wax",
    "logbook.gripWaxSelectPlaceholder": "No grip wax / select...",
    "logbook.customGripWaxOption": "Enter another grip wax...",
    "logbook.customGripWaxPlaceholder": "Enter custom grip wax...",
    "logbook.snowType": "Snow type",
    "logbook.snowPlaceholder": "Select snow type...",
    "logbook.precipitation": "Precipitation",
    "logbook.precipitationPlaceholder": "Select precipitation...",
    "logbook.trackCondition": "Track condition",
    "logbook.trackConditionPlaceholder": "Select track condition...",
    "logbook.snowTemp": "Snow temp. °C",
    "logbook.airTemp": "Air temp. °C",
    "logbook.weatherLoading": "Loading weather data...",
    "logbook.weatherLoaded":
      "No snow temperature range available: weather data or modelled snow cover is missing. The suggested value is only a rough air-temperature estimate.",
    "logbook.weatherLoadedModel":
      "Weather data loaded. Adjust estimates as needed.",
    "logbook.snowTemperatureEstimate":
      "Estimated snow temperature: {min} to {max} °C. If the field is empty, the midpoint is suggested; only the field value is saved. This is not a measurement or statistically validated interval; meltwater is not modelled.",
    "logbook.weatherLocationNotFound": "Location could not be found.",
    "logbook.weatherUnavailable":
      "Weather data is unavailable for this location or time.",
    "logbook.conditionNote": "Weather / conditions",
    "logbook.conditionAdditionsLabel": "Additional condition notes (optional)",
    "logbook.conditionAdditionsDisplay": "Additional condition notes",
    "logbook.conditionAdditionsPlaceholder":
      "Additional details (e.g. wind, shaded sections)...",
    "logbook.waxSection": "Wax",
    "logbook.glideRating": "Glide",
    "logbook.gripRating": "Grip",
    "logbook.glideHintLow": "Slow / dull",
    "logbook.glideHintMidLow": "Sluggish",
    "logbook.glideHintMid": "Solid",
    "logbook.glideHintHigh": "Fast",
    "logbook.glideHintTop": "Top ski",
    "logbook.gripHintLow": "No grip",
    "logbook.gripHintMidLow": "Slippery",
    "logbook.gripHintMid": "Solid",
    "logbook.gripHintHigh": "Secure",
    "logbook.gripHintTop": "Top kick",
    "logbook.distance": "Distance covered (km)",
    "logbook.notes": "Notes about ski performance",
    "logbook.markUsed": "Set ski wax status to “Used”",
    "logbook.save": "Save",
    "logbook.saveNext": "Save & test another ski",
    "logbook.precipGroupIntensity": "Precipitation intensity",
    "logbook.precipGroupSpecial": "Special forms",
    "logbook.snowGroupFresh": "Fresh snow",
    "logbook.snowGroupFineGranular": "Fine & Granular",
    "logbook.snowGroupTransformedGranular": "Transformed & granular",
    "logbook.snowGroupOldHardIcy": "Old, Crust & Icy",
    "logbook.snowGroupHardIcy": "Hard & icy",
    "logbook.snowGroupWetRotten": "Variable, Wet & Slush",
    "logbook.snowGroupSpecialMixed": "Special & variable",
    "logbook.trackGroupQuality": "Overall quality",
    "logbook.trackGroupSurface": "Firmness & structure",
    "logbook.trackGroupImpaired": "Impaired / dirty",
    "logbook.snowNew": "Fresh snow",
    "logbook.snowPolar": "Polar / cold snow",
    "logbook.snowFine": "Fine-grained",
    "logbook.snowFineSnow": "Fine snow",
    "logbook.snowGranular": "Granular snow",
    "logbook.snowCoarse": "Coarse-grained",
    "logbook.snowMarble": "Marble snow",
    "logbook.snowOld": "Old snow",
    "logbook.snowOldHard": "Old and hard snow",
    "logbook.snowCrustFirn": "Crust / firn",
    "logbook.snowHoarfrost": "Hoarfrost / rime",
    "logbook.snowIcy": "Icy",
    "logbook.snowArtificial": "Artificial snow",
    "logbook.snowVariable": "Variable / changing snow",
    "logbook.snowWet": "Wet snow",
    "logbook.snowCoarseWet": "Coarse and wet snow",
    "logbook.snowTransitionalRotten": "Transition to slushy / rotten snow",
    "logbook.snowVeryRotten": "Very slushy / rotten snow",
    "logbook.precipNone": "No precipitation",
    "logbook.precipNoneToLight": "No to light precipitation",
    "logbook.precipSlight": "Slight precipitation",
    "logbook.precipLight": "Light precipitation",
    "logbook.precipModerate": "Moderate precipitation",
    "logbook.precipHeavy": "Heavy precipitation",
    "logbook.precipRain": "Rain",
    "logbook.precipFog": "Fog",
    "logbook.trackVeryGood": "Very good track",
    "logbook.trackGood": "Good track",
    "logbook.trackNormal": "Normal track",
    "logbook.trackFirm": "Firm track",
    "logbook.trackHard": "Hard track",
    "logbook.trackHardIcy": "Hard or icy track",
    "logbook.trackSmoothLoose": "Smooth and loose track",
    "logbook.trackDrifted": "Partly wind-blown track",
    "logbook.trackDampWet": "Damp to wet track",
    "logbook.trackDirty": "Dirty track",
    "logbook.trackVeryBadDirty": "Very poor and dirty track",

    "logbook.noEntries": "No matching entries yet",
    "logbook.emptyHint": "Add your first session.",
    "logbook.training": "Training",
    "logbook.race": "Race",
    "logbook.test": "Ski test",
    "logbook.deletedSki": "Deleted ski",
    "detail.logSession": "Log session",
    "waxPage.pageTitle": "SkiBase - Wax Status",
    "waxPage.title": "Wax Status",
    "waxPage.subtitle": "Swix & Toko Wax Room",
    "waxPage.searchPlaceholder": "Search skis or wax...",
    "waxPage.emptySubtitle": "Add a ski first to track its wax status.",

    "waxSuggestions.pageTitle": "SkiBase - Wax Suggestions",
    "waxSuggestions.title": "Wax Suggestions",
    "waxSuggestions.mySkis": "My skis",
    "waxSuggestions.allSkis": "No specific ski",
    "waxSuggestions.disclaimer":
      "Weather data is estimated. Manually entered snow and trail conditions take priority.",
    "waxSuggestions.locationTitle": "Choose location",
    "waxSuggestions.confirmLocationSelection": "Apply selection",
    "waxSuggestions.locationHint":
      "Search for a place, use your location, or tap a point on the map.",
    "waxSuggestions.weatherDate": "Date",
    "waxSuggestions.weatherTimeInput": "Local time",
    "waxSuggestions.weatherSelectionHint":
      "The time is rounded to the nearest hour. Snow type and trail condition can be added manually.",
    "waxSuggestions.forecastFor": "Forecast for {time} (local time)",
    "waxSuggestions.forecastDetails":
      "Air {temperature} °C · Precipitation {precipitation} mm · New snow {snowfall} cm",
    "waxSuggestions.forecastUnavailable":
      "No hourly forecast is available for {time}. Choose a time within the forecast period.",
    "waxSuggestions.locationPlaceholder": "Search place...",
    "waxSuggestions.search": "Search",
    "waxSuggestions.useLocation": "Use my location",
    "waxSuggestions.latitude": "Latitude",
    "waxSuggestions.longitude": "Longitude",
    "waxSuggestions.useCoordinates": "Use coordinates",
    "waxSuggestions.mapAttribution": "Map data © OpenStreetMap contributors.",
    "waxSuggestions.mapPrivacy":
      "The last selected location is saved on this device. Place search uses Open-Meteo; map points are named with OpenStreetMap. Coordinates are sent to Open-Meteo for weather.",
    "waxSuggestions.locationIdle": "No location selected yet.",
    "waxSuggestions.nearbyTrails": "Nearby trails",
    "waxSuggestions.noTrailsYet": "Select a location to search for trails.",
    "waxSuggestions.manualTrailName": "Enter trail name manually (optional)",
    "waxSuggestions.trailLabel": "Trail",
    "waxSuggestions.weatherTitle": "Weather at location",
    "waxSuggestions.weatherSource": "Open-Meteo weather & history",
    "waxSuggestions.weatherEmpty": "Select a location to load weather data.",
    "waxSuggestions.conditionsTitle": "Enter conditions",
    "waxSuggestions.conditionsHint":
      "Your own measurements and observations override weather estimates.",
    "waxSuggestions.snowTemperature": "Snow temperature (°C)",
    "waxSuggestions.airTemperature": "Air temperature (°C, manual override)",
    "waxSuggestions.forecastAirTemperature": "Air temperature (forecast)",
    "waxSuggestions.snowType": "Snow type",
    "waxSuggestions.trackCondition": "Trail condition",
    "waxSuggestions.precipitation": "Precipitation / observation",
    "waxSuggestions.notes": "Additional conditions",
    "waxSuggestions.notesPlaceholder":
      "e.g. sunny, shaded sections, freshly groomed",
    "waxSuggestions.recommendationTitle": "Wax suggestions",
    "waxSuggestions.recommendationEmpty":
      "Enter a temperature and conditions, then show matching waxes.",
    "waxSuggestions.recommendationHelp":
      "Suggestions use temperature, weather history, and local conditions. Estimated snow temperature is not a measurement.",
    "waxSuggestions.snowEstimateRange":
      "Estimated snow temperature: {min} to {max} °C. A rough guide for sun and shade based on 48 hours of weather, not a measurement or statistically validated interval. Meltwater is not modelled; measure before waxing if possible.",
    "waxSuggestions.weatherEstimateFallback":
      "Insufficient weather history or no modelled snow cover for a snow temperature range. This suggestion uses a rough air-temperature estimate; measure snow temperature if possible.",
    "waxSuggestions.manualAirFallback":
      "Rough estimate based on manually entered air temperature; snow temperature was not measured.",
    "waxSuggestions.noSnowTitle": "No snow detected in weather history",
    "waxSuggestions.noSnowBody":
      "No significant snow cover was modelled at this location over the last {days} days (lowest temperature {minTemp} °C).",
    "waxSuggestions.noSnowHint":
      "Weather models do not always reflect artificial snow trails or shaded high-altitude loops. You can still view suggestions or enter your own measurements.",
    "waxSuggestions.showAnywayBtn":
      "Show suggestions anyway (e.g. artificial snow / indoor)",
    "waxSuggestions.uncertainSnowBanner":
      "Note: The {days}-day weather model shows little or no natural snow right now (max {maxDepthCm} cm recently). Suggestions use air temperature (e.g. for artificial or remnant snow).",
    "waxSuggestions.noSnowOverrideBanner":
      "Note: The 10-day weather analysis indicates no natural snow. Suggestions shown are based on air temperature (e.g. for artificial snow).",
    "waxSuggestions.multiModelSummary":
      "Weather models: {present}/{total} report snow",
    "waxSuggestions.multiModelTempRange": "Air {min} to {max} °C",
    "waxSuggestions.dwdStationsSummary": "Weather stations: {stations}",
    "waxSuggestions.dwdSnowDepth": "measured snow depth {cm} cm",
    "waxSuggestions.locationElevation": "Trail elevation (m, optional)",
    "waxSuggestions.elevationActive": "Model elevation: {elevation} m",
    "waxSuggestions.partialRange": "Covers part of the estimated range",
    "waxSuggestions.rangeMidpoint": "Estimated range midpoint",
    "waxSuggestions.airComparison": "Air-based comparison",
    "waxSuggestions.recommendationInfo": "Information about the recommendation",
    "waxSuggestions.adjustConditions": "Adjust conditions",
    "waxSuggestions.applyConditions": "Update wax suggestions",
    "waxSuggestions.recommendedWax": "Recommended Wax",
    "waxSuggestions.recommendedSki": "Recommended ski",
    "waxSuggestions.selectedSki": "Selected ski",
    "waxSuggestions.skiReasonCold":
      "The grind and ski profile suit cold, fine-grained conditions at {temperature}.",
    "waxSuggestions.skiReasonWet":
      "The grind and ski profile suit wet or coarse-grained conditions at {temperature}.",
    "waxSuggestions.skiReasonUniversal":
      "The grind and ski profile suit changing conditions at {temperature}.",
    "waxSuggestions.alternativeWax": "Alternative",
    "waxSuggestions.alsoWorks": "Other matching waxes",
    "waxSuggestions.temperatureRange": "Temperature & wax range",
    "waxSuggestions.currentTemperature": "Current",
    "waxSuggestions.snowRange": "Snow temperature",
    "waxSuggestions.ironTemperature": "Iron temperature",
    "waxSuggestions.seriesChoice": "Available series",
    "waxSuggestions.raceSeriesHint":
      "PS is the training series. HS and TS are higher-performance series for racing.",
    "waxSuggestions.locationUnavailable": "Location not available yet",
    "waxSuggestions.locationManualHint": "Choose a location using the pin",
    "waxSuggestions.temperatureMatchingOnly":
      "Suggestions use the same catalog waxes available in “Add wax”.",
    "waxSuggestions.waxKind": "Wax type",
    "waxSuggestions.glideWax": "Glide wax",
    "waxSuggestions.gripWax": "Grip wax / klister",
    "waxSuggestions.waxDetails": "Wax details",
    "waxSuggestions.waxType": "Wax type",
    "waxSuggestions.recommend": "Show wax suggestions",
    "waxSuggestions.liquid": "Liquid wax",
    "waxSuggestions.klister": "Klister",
    "waxSuggestions.notProvided": "Not specified",
    "waxSuggestions.loadingMap": "Loading map...",
    "waxSuggestions.mapReady": "Map loaded. Tap a point to set the location.",
    "waxSuggestions.mapTilesError":
      "Some map tiles could not be loaded. Check your internet connection.",
    "waxSuggestions.mapUnavailable": "The map could not be loaded.",
    "waxSuggestions.mapPoint": "Map point",
    "waxSuggestions.noTrails": "No nearby trails found.",
    "waxSuggestions.trailMapped": "Trail geometry from OpenStreetMap",
    "waxSuggestions.trailLength": "{length} km",
    "waxSuggestions.trailSections": "{count} sections",
    "waxSuggestions.trailDistance": "{distance} km away",
    "waxSuggestions.unnamedTrail": "Unnamed trail",
    "waxSuggestions.loadingWeather": "Loading weather data...",
    "waxSuggestions.weatherError": "Weather data unavailable:",
    "waxSuggestions.invalidServiceResponse":
      "The map service returned an unexpected response.",
    "waxSuggestions.serviceTimeout": "The map service timed out.",
    "waxSuggestions.notAvailable": "N/A",
    "waxSuggestions.feelsLike": "Feels like",
    "waxSuggestions.snowfall": "Snowfall",
    "waxSuggestions.snowDepth": "Modelled snow depth",
    "waxSuggestions.recentTemperature": "Avg air temperature ({days} days)",
    "waxSuggestions.recentSnowfall": "Fresh snow ({days} days)",
    "waxSuggestions.recentTrend": "Last {days} days trend: {change}",
    "waxSuggestions.weatherFor": "Weather point: {location}",
    "waxSuggestions.weatherTime": "Data time: {time}",
    "waxSuggestions.basisManualSnow":
      "Suggestion uses manually entered snow temperature: {temperature} °C.",
    "waxSuggestions.basisAirEstimate":
      "Rough estimate based on air temperature {temperature} °C. No snow temperature was invented.",
    "waxSuggestions.basisManualAirEstimate":
      "Rough estimate based on manually entered air temperature: {temperature} °C. Snow temperature was not measured.",
    "waxSuggestions.basisForecastAirEstimate":
      "Rough estimate based on forecast air temperature: {temperature} °C. Snow temperature was not measured.",
    "waxSuggestions.basisWeatherTrend":
      "The last {days} days were weighted at 25% in the temperature estimate, resulting in a trend-adjusted comparison of {temperature} °C.",
    "waxSuggestions.basisInvalidSnow":
      "The entered snow temperature is invalid. Correct it; it takes priority over air temperatures.",
    "waxSuggestions.basisInvalidAir":
      "The entered air temperature is invalid. Correct it or clear it to use the forecast.",
    "waxSuggestions.airEstimateUncertainty":
      "Uncertain recommendation: air and snow temperatures can differ substantially. Measure snow temperature before waxing if possible; these suggestions are only a rough guide.",
    "waxSuggestions.airEstimateNearestUncertainty":
      "Uncertain recommendation: none of your waxes covers the estimated temperature exactly. The closest temperature ranges are shown; measure snow temperature before waxing if possible.",
    "waxSuggestions.basisSki": "Ski",
    "waxSuggestions.basisMissing":
      "Enter snow or air temperature to compare temperature ranges.",
    "waxSuggestions.conditionContext": "Conditions",
    "waxSuggestions.noMatchingWax":
      "No selected {kind} in your wax library covers {temperature} °C.",
    "waxSuggestions.noMatchingWaxRange":
      "No selected {kind} in your wax library matches the estimated range of {min} to {max} °C.",
    "waxSuggestions.noMatchingTitle": "A matching wax is still missing",
    "waxSuggestions.noMatchingHint":
      "Add the waxes you own or use. Alternatively, check whether the location and conditions are correct.",
    "waxSuggestions.openWaxLibrary": "Select my waxes",
    "waxSuggestions.reviewConditions": "Review conditions",
    "waxSuggestions.bestMatch": "Best match",
    "waxSuggestions.nearestRange": "Nearest range",
    "waxSuggestions.searchingTrails": "Searching for trails near {location}...",
    "waxSuggestions.loadingTrails": "Searching for trails...",
    "waxSuggestions.trailsFound": "Found {count} trails near {location}.",
    "waxSuggestions.trailsNotFound": "No trails found near {location}.",
    "waxSuggestions.trailSearchError":
      "Trail search is temporarily unavailable. Please try again later.",
    "waxSuggestions.trailDataTime": "Map data: {time}",
    "waxSuggestions.noPlaces": "No matching places found.",
    "waxSuggestions.placeSearchError": "Place search failed:",
    "waxSuggestions.enterLocation": "Enter a place to search.",
    "waxSuggestions.searchingPlaces": "Searching for places...",
    "waxSuggestions.choosePlace": "Choose a place from the results.",
    "waxSuggestions.geolocationUnavailable":
      "Geolocation is not supported by this browser.",
    "waxSuggestions.loading": "Loading wax suggestions...",
    "waxSuggestions.locating": "Finding your location...",
    "waxSuggestions.locationSelected": "Location selected: {location}",
    "waxSuggestions.locationDenied":
      "Location unavailable. Check permission and secure HTTPS, or search for a place or select a point on the map.",
    "waxSuggestions.locationTimeout": "Could not determine location in time.",
    "waxSuggestions.locationError": "Could not determine location.",
    "waxSuggestions.invalidCoordinates":
      "Enter valid latitude and longitude coordinates.",
    "waxSuggestions.manualPoint": "Manually entered point",
    "waxSuggestions.myLocation": "My location",

    "waxFilter.all": "All",

    "waxStats.ready": "Ready",
    "waxStats.inWax": "In Wax",
    "waxStats.open": "Needs Wax",

    "waxState.fresh": "Ready to Ski",
    "waxState.freshDesc": "Waxed, scraped & brushed – ready to ski.",
    "waxState.waxed": "Waxed",
    "waxState.waxedDesc":
      "Hot wax applied for storage – scrape & brush before skiing.",
    "waxState.scraped": "Scraped Only",
    "waxState.scrapedDesc": "Scraped – brush out base structure before skiing.",
    "waxState.used": "Used",
    "waxState.usedDesc": "Ski has been used since last waxing.",
    "waxState.dry": "Unwaxed",
    "waxState.dryDesc": "Base is dry or cleaned – waxing recommended.",
    "waxState.none": "No Entry",
    "waxState.noneDesc": "No wax status has been recorded for this ski yet.",
    "waxState.noWaxApplied": "No wax (dry / cleaned)",
    "waxState.noWaxRecorded": "No wax recorded yet",

    "wax.gripShort": "Grip",

    "waxTime.justNow": "just now",
    "waxTime.minutesAgo": "{count} min ago",
    "waxTime.oneHourAgo": "1 hr ago",
    "waxTime.hoursAgo": "{count} hrs ago",
    "waxTime.oneDayAgo": "1 day ago",
    "waxTime.daysAgo": "{count} days ago",
    "waxTime.monthsAgo": "{months} mo ({days} d) ago",
    "waxTime.yearsAgo": "{years} yr ({days} d) ago",
    "waxTime.never": "No entry yet",

    "waxDetail.pageTitle": "SkiBase - Wax Status Details",
    "waxDetail.header": "Wax Status Details",
    "waxDetail.notFound": "No ski selected.",
    "waxDetail.skiDetails": "Ski Details",
    "waxDetail.currentState": "Current Wax-Status",
    "waxDetail.appliedWax": "Wax",
    "waxDetail.appliedGripWax": "Kick Zone",
    "waxDetail.handStructure": "Hand Structure",
    "waxDetail.baseCleaning": "Base Cleaning",
    "waxDetail.lastUpdated": "Last Entry",
    "waxDetail.noteLabel": "Note",
    "waxDetail.quickStatusLabel": "Quick Status Change",
    "waxDetail.historyTitle": "Wax History",
    "waxDetail.entriesCount": "{count} entries",
    "waxDetail.emptyHistory": "No wax entries recorded yet.",
    "waxDetail.editEntry": "Edit",
    "waxDetail.confirmDeleteEntry": "Delete this wax entry?",
    "waxDetail.waxSkiBtn": "Wax Ski / Choose Wax",

    "waxQuick.markScraped": "Mark Scraped",
    "waxQuick.scrapeAndBrush": "Scrape & Brush",
    "waxQuick.brushFinish": "Brush → Freshly Prepped",
    "waxQuick.markUsed": "Mark as Used",

    "waxPicker.pageTitle": "SkiBase - New Wax Entry",
    "waxPicker.header": "New Wax Entry",
    "waxPicker.selectedSkiLabel": "Selected Ski",
    "waxPicker.stateLabel": "New Wax Status",
    "waxPicker.selectWaxLabel": "Select Glide Wax",
    "waxPicker.selectGripWaxLabel": "Select Grip Wax (optional)",
    "waxPicker.brandAll": "All",
    "waxPicker.searchPlaceholder": "e.g. PS6, HS8, Marathon, Liquid, Red...",
    "waxPicker.gripSearchPlaceholder": "e.g. V40, VP45, VG30, KX35, Klister...",
    "waxPicker.allSeries": "All Series",
    "waxPicker.waxCount": "{count} waxes",
    "waxPicker.noWaxesFound": "No matching wax found.",
    "waxPicker.selectedCount": "{count} selected",
    "waxPicker.clearSelection": "Clear selection",
    "waxPicker.removeWax": "Remove {name}",
    "waxPicker.noGlideSelected": "No glide wax selected",
    "waxPicker.noGripSelected": "No grip wax selected",
    "waxPicker.multiSelectHint": "Select one or more waxes from the list",
    "waxPicker.classicGripLabel": "Kick Zone (Classic – optional)",
    "waxPicker.gripKeepCurrent": "Keep current grip wax",
    "waxPicker.gripNone": "No grip wax / Glide only",
    "waxPicker.gripClear": "Kick zone cleaned (clear)",
    "waxPicker.prepSectionLabel": "Base Care & Structure (optional)",
    "waxPicker.baseCleaningLabel": "Base Cleaning (optional)",
    "waxPicker.baseCleaningPlaceholder": "No base cleaning",
    "waxPicker.baseCleaningCustomOption": "Enter other cleaning method...",
    "waxPicker.baseCleaningCustomLabel": "Specify custom base cleaning",
    "waxPicker.baseCleaningCustomPlaceholder": "e.g. Swix I84 + Fibretex...",
    "waxPicker.handStructureLabel": "Hand Structure (optional)",
    "waxPicker.handStructurePlaceholder": "No hand structure",
    "waxPicker.handStructureCustomOption": "Enter custom hand structure...",
    "waxPicker.handStructureCustomLabel": "Specify custom hand structure",
    "waxPicker.handStructureCustomPlaceholder":
      "e.g. 1.0 mm Linear + 0.5 mm V...",
    "waxPicker.clearField": "Clear",
    "waxPrep.handStructureGroupLinear": "Linear / Straight",
    "waxPrep.handStructureGroupV": "V-Structure / Chevron",
    "waxPrep.handStructureGroupSpecial": "Cross & Screw Structure",
    "waxPrep.hsLinear05": "Linear 0.5 mm (Fine / Cold)",
    "waxPrep.hsLinear075": "Linear 0.75 mm (Medium-Fine)",
    "waxPrep.hsLinear10": "Linear 1.0 mm (Medium / Universal)",
    "waxPrep.hsLinear15": "Linear 1.5 mm (Coarse / Damp)",
    "waxPrep.hsLinear20": "Linear 2.0 mm (Very Coarse / Wet)",
    "waxPrep.hsV05": "V-Structure 0.5 mm (Fine)",
    "waxPrep.hsV10": "V-Structure 1.0 mm (Medium)",
    "waxPrep.hsV15": "V-Structure 1.5 mm (Coarse / Wet)",
    "waxPrep.hsCross10": "Cross / Broken V (1.0 mm)",
    "waxPrep.hsScrewFine": "Fine Screw Structure",
    "waxPrep.hsScrewCoarse": "Coarse Screw Structure",
    "waxPrep.bcFlourCleaner": "Flour Cleaner",
    "waxPrep.bcDone": "Base cleaning performed",
    "waxPrep.bcGlideCleaner": "Liquid Cleaner / Glide Wax Cleaner",
    "waxPrep.bcHotScrape": "Hot Scrape Cleaning",
    "waxPrep.bcBasePrep": "Base Prep Wax (BP77 / BP88 / BP99)",
    "waxPrep.bcKickCleaner": "Kick Zone / Klister Cleaner",
    "waxPrep.bcBrushClean": "Brushed Out (Steel / Copper / Bronze)",
    "waxPicker.dateLabel": "Date & Time",
    "waxPicker.nowBtn": "Set to now",
    "waxPicker.noteLabel": "Note (optional)",
    "waxPicker.notePlaceholder": "e.g. ironed twice, groove scraped...",
    "waxPicker.saveBtn": "Save Entry",

    "notice.upcomingFeature":
      "{feature} will be available in the next version!",
  },
};

/**
 * Normalizes a language code and falls back to DEFAULT_LANGUAGE ('de') if unsupported.
 * @param {string|null|undefined} lang
 * @returns {'de'|'en'}
 */
export function normalizeLanguage(lang) {
  if (!lang || typeof lang !== "string") return DEFAULT_LANGUAGE;
  const code = lang.trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(code) ? code : DEFAULT_LANGUAGE;
}

/**
 * Returns the currently active language code from localStorage (defaults to 'de').
 * @returns {'de'|'en'}
 */
export function getLanguage() {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return normalizeLanguage(stored);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/**
 * Translates a key into the active language with optional placeholder interpolation.
 * Falls back to German ('de'), then to the key itself.
 * @param {string} key
 * @param {Record<string, string|number>} [params]
 * @param {string} [langOverride]
 * @returns {string}
 */
export function t(key, params = {}, langOverride) {
  if (!key) return "";
  const lang = langOverride ? normalizeLanguage(langOverride) : getLanguage();
  const dict = translations[lang] || translations[DEFAULT_LANGUAGE];
  const fallbackDict = translations[DEFAULT_LANGUAGE];

  let template =
    dict[key] !== undefined
      ? dict[key]
      : fallbackDict[key] !== undefined
        ? fallbackDict[key]
        : key;

  if (params && typeof params === "object") {
    Object.entries(params).forEach(([paramKey, paramValue]) => {
      template = template.replaceAll(`{${paramKey}}`, String(paramValue));
    });
  }

  return template;
}

/**
 * Applies translations to all elements with `data-i18n*` attributes within `root`.
 * Supported attributes:
 * - `data-i18n`: sets `textContent` (also supports `[attr]key` syntax separated by `;`)
 * - `data-i18n-placeholder`: sets `placeholder` attribute
 * - `data-i18n-title`: sets `title` attribute
 * - `data-i18n-aria-label`: sets `aria-label` attribute
 * @param {Document|HTMLElement} [root=document]
 */
export function applyTranslations(root = document) {
  const lang = getLanguage();

  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = lang;
  }

  if (!root || typeof root.querySelectorAll !== "function") return;

  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const rawSpec = el.getAttribute("data-i18n");
    if (!rawSpec) return;

    const parts = rawSpec
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);

    parts.forEach((part) => {
      const attrMatch = part.match(/^\[([a-zA-Z0-9_-]+)\](.+)$/);
      if (attrMatch) {
        const [, attrName, key] = attrMatch;
        const val = t(key.trim(), {}, lang);
        if (attrName === "html") {
          el.innerHTML = val;
        } else if (attrName === "text") {
          el.textContent = val;
        } else {
          el.setAttribute(attrName, val);
        }
      } else {
        el.textContent = t(part, {}, lang);
      }
    });
  });

  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key, {}, lang));
  });

  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    if (key) el.setAttribute("title", t(key, {}, lang));
  });

  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    const key = el.getAttribute("data-i18n-aria-label");
    if (key) el.setAttribute("aria-label", t(key, {}, lang));
  });
}

/**
 * Sets and persists the active language, updates the DOM, and notifies listeners.
 * @param {'de'|'en'} lang
 * @returns {'de'|'en'} The normalized active language
 */
export function setLanguage(lang) {
  const normalized = normalizeLanguage(lang);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  } catch (err) {
    console.error("Failed to save language preference:", err);
  }

  applyTranslations();

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("skibase:languagechange", {
        detail: { lang: normalized },
      }),
    );
  }

  return normalized;
}

let isInitialized = false;

/**
 * Initializes i18n for the current document and exposes `window.i18n` helper.
 */
export function initI18n() {
  applyTranslations();

  if (!isInitialized && typeof window !== "undefined") {
    isInitialized = true;
    window.i18n = {
      getLanguage,
      setLanguage,
      t,
      applyTranslations,
      SUPPORTED_LANGUAGES,
      DEFAULT_LANGUAGE,
    };

    window.addEventListener("storage", (event) => {
      if (event.key === LANGUAGE_STORAGE_KEY) {
        applyTranslations();
        window.dispatchEvent(
          new CustomEvent("skibase:languagechange", {
            detail: { lang: getLanguage() },
          }),
        );
      }
    });
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initI18n);
  } else {
    initI18n();
  }
}
