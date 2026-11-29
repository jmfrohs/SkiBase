/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44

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

export const LANGUAGE_STORAGE_KEY = 'skibase_language';
export const DEFAULT_LANGUAGE = 'de';
export const SUPPORTED_LANGUAGES = ['de', 'en'];

export const translations = {
  de: {
    'app.name': 'SkiBase',

    'common.back': 'Zurück',
    'common.cancel': 'Abbrechen',
    'common.close': 'Schließen',
    'common.done': 'Fertig',
    'common.unknown': 'Unbekannt',

    'category.skating': 'Skating',
    'category.classic': 'Klassisch',
    'category.doublePoling': 'Double Poling',

    'nav.overview': 'Ski-Übersicht',
    'nav.logbook': 'Logbuch',
    'nav.waxStatus': 'Wachs-Status',
    'nav.settings': 'Einstellungen',

    'overview.pageTitle': 'SkiBase',
    'overview.title': 'Ski-Übersicht',
    'overview.addSkiTitle': 'Neuen Ski hinzufügen',
    'overview.menuTitle': 'Menü',
    'overview.edit': 'Bearbeiten',
    'overview.filter': 'Filter',
    'overview.searchPlaceholder': 'Ski suchen...',
    'overview.emptyTitle': 'Noch keine Ski vorhanden',
    'overview.addFirstSki': 'Ersten Ski hinzufügen',
    'overview.noResults': 'Keine passenden Ski gefunden.',
    'overview.menuAndSettings': 'Menü & Einstellungen',

    'filter.header': 'Ski filtern',
    'filter.title': 'Filter',
    'filter.all': 'Alle',
    'filter.allStatuses': 'Alle Status',
    'filter.allBrands': 'Alle Marken',
    'filter.allNames': 'Alle Namen',
    'filter.allGrinds': 'Alle Schliffe',
    'filter.statusPrefix': 'Status:',
    'filter.brandPrefix': 'Skimarke:',
    'filter.categoryPrefix': 'Kategorie:',
    'filter.namePrefix': 'Name:',
    'filter.grindPrefix': 'Schliff:',
    'filter.brandLabel': 'Skimarke',
    'filter.categoryLabel': 'Skating oder Klassisch',
    'filter.nameLabel': 'Name',
    'filter.namePlaceholder': 'Nach Name oder Modell filtern...',
    'filter.clearName': 'Name löschen',
    'filter.grindLabel': 'Schliff',
    'filter.reset': 'Zurücksetzen',
    'filter.collapse': 'Einklappen',
    'filter.showResults': 'Ski anzeigen ({count})',
    'filter.matchCount': '{matched} von {total} Ski',
    'filter.chipBrand': 'Marke: {value}',
    'filter.chipName': 'Name: {value}',
    'filter.chipGrind': 'Schliff: {value}',
    'filter.removeFilter': 'Filter entfernen: {label}',

    'waxDetail.title': 'Wachs-Status Details',

    'card.grindPrefix': 'Schliff',
    'card.skiNumberPrefix': 'Skinummer',
    'card.athleteName': 'Athlet',
    'card.dragToMove': 'Ziehen zum Verschieben',

    'detail.header': 'Ski Details',
    'detail.currentWax': 'Aktuelles Wachs',
    'detail.baseGrind': 'Belagschliff',
    'detail.totalMileage': 'Laufleistung gesamt',
    'detail.glideRating': 'Gleitbewertung',
    'detail.suitableConditions': 'Geeignete Bedingungen',
    'detail.rewax': 'Neu wachsen',
    'detail.waxUpdateFeature': 'Wachs-Aktualisierung',
    'detail.deleteSki': 'Diesen Ski löschen',
    'detail.confirmDelete':
      'Möchtest du diesen Ski wirklich aus deiner Liste löschen?',

    'newSki.pageTitle': 'SkiBase - Ski hinzufügen',
    'newSki.notesLabel': 'Bemerkungen',
    'newSki.notesPlaceholder': 'Bemerkungen eingeben...',
    'newSki.athleteNameLabel': 'Athletenname',
    'newSki.athleteNamePlaceholder': 'Athletenname eingeben...',
    'newSki.title': 'Neuen Ski hinzufügen',
    'newSki.brandLabel': 'Skimarke',
    'newSki.brandPlaceholder': 'Marke wählen...',
    'newSki.brandOther': 'Andere Marke...',
    'newSki.otherBrandFallback': 'Sonstige',
    'newSki.customBrandLabel': 'Eigene Marke angeben',
    'newSki.customBrandPlaceholder': 'z. B. Germina, Karhu, OAC',
    'newSki.categoryLabel': 'Kategorie',
    'newSki.categoryPlaceholder': 'Kategorie wählen...',
    'newSki.modelLabel': 'Modell/Skiname',
    'newSki.modelHintSelectBoth': 'Zuerst Marke & Kategorie wählen',
    'newSki.modelHintSelectBrand': 'Zuerst Marke wählen',
    'newSki.modelHintSelectCategory': 'Zuerst Kategorie wählen',
    'newSki.modelHintCustom': 'Individuelles Modell eingeben',
    'newSki.modelSelectBothFirst': 'Zuerst Marke & Kategorie wählen...',
    'newSki.modelSelectBrandFirst': 'Zuerst Marke wählen...',
    'newSki.modelSelectCategoryForBrand':
      'Zuerst Kategorie für {brand} wählen...',
    'newSki.modelsAvailable': '{count} {category}-Modelle verfügbar',
    'newSki.selectBrandCategoryModel': '{brand} {category}-Modell wählen...',
    'newSki.enterOtherModel': 'Anderes Modell eingeben...',
    'newSki.modelsGroupDefault': 'Modelle',
    'newSki.customModelLabel': 'Eigenen Modellnamen eingeben',
    'newSki.customModelPlaceholder': 'z. B. Speedmax Helium, RCS Skate...',
    'newSki.serialLabel': 'Seriennummer bzw. Skinummer',
    'newSki.serialPlaceholder': 'z. B. 192/21540381 (optional)',
    'newSki.grindLabel': 'Schliff',
    'newSki.grindPlaceholder': 'Schliff wählen...',
    'newSki.colorLabel': 'Farbe',
    'newSki.saveSki': 'Ski speichern',
    'newSki.alertSelectBrand': 'Bitte wähle eine Skimarke aus.',
    'newSki.alertSelectCategory':
      'Bitte wähle eine Kategorie aus (Skating, Klassisch oder Double Poling).',
    'newSki.alertSelectModel':
      'Bitte wähle ein Modell aus oder gib ein Modell ein.',

    'grind.c1_1': 'C1-1 (Cold / Pulver)',
    'grind.un1': 'UN1 (Universal)',
    'grind.k2': 'K2 (Nass / Klister)',
    'grind.am6': 'AM6 (Allround Medium)',

    'modelGroup.Skating': 'Skating',
    'modelGroup.Klassisch (Wachsski)': 'Klassisch (Wachsski)',
    'modelGroup.Klassisch (Fellski)': 'Klassisch (Fellski)',
    'modelGroup.Aktuelle Modelle': 'Aktuelle Modelle',
    'modelGroup.Ältere Vorgängerbezeichnungen': 'Ältere Vorgängerbezeichnungen',
    'modelGroup.Klassisch – Fellski (eSKIN)': 'Klassisch – Fellski (eSKIN)',
    'modelGroup.Klassisch – Fellski (R-Skin)': 'Klassisch – Fellski (R-Skin)',
    'modelGroup.Klassisch – Fellski (Skintec)': 'Klassisch – Fellski (Skintec)',
    'modelGroup.Klassisch – Fellski (Skin)': 'Klassisch – Fellski (Skin)',

    'color.default': 'Standard',
    'color.blue': 'Blau',
    'color.cyan': 'Türkis',
    'color.green': 'Grün',
    'color.yellow': 'Gelb',
    'color.orange': 'Orange',
    'color.red': 'Rot',
    'color.purple': 'Violett',
    'color.pink': 'Pink',
    'color.customHex': 'Eigene ({hex})',
    'color.ariaColor': 'Farbe {color}',
    'color.remove': 'Entfernen',
    'color.removeCustomTitle': 'Eigene Farbe aus Auswahl löschen',
    'color.pickColorTitle': 'Farbe auswählen',
    'color.add': 'Hinzufügen',
    'color.addNewTitle': 'Neue Farbe hinzufügen',
    'color.invalidHexAlert':
      'Bitte gib einen gültigen Hex-Farbcode ein (z. B. #14B8A6).',

    'tag.coldPowder': 'Kalter Pulver',
    'tag.fineGrained': 'Feinkörnig',
    'tag.oldSnow': 'Altschnee',
    'tag.universal': 'Universal',
    'tag.wetSnow': 'Nasser Schnee',
    'tag.coarseGrained': 'Grobkörnig',

    'logbook.title': 'Logbuch',
    'logbook.pageTitle': 'SkiBase - Logbuch',
    'logbook.formEyebrow': 'Logbuch-Eintrag',
    'logbook.detailsEyebrow': 'Einsatz-Details',
    'logbook.skiDetails': 'Ski-Details',
    'logbook.sessionLogged': 'Einsatz erfasst',
    'logbook.noLocation': 'Ort nicht angegeben',
    'logbook.notesLabel': 'Bemerkung',
    'logbook.newEntry': 'Neuer Eintrag',
    'logbook.conditions': 'Bedingungen',
    'logbook.performance': 'Laufleistung',
    'logbook.delete': 'Löschen',
    'logbook.confirmDelete': 'Diesen Logbuch-Eintrag löschen?',
    'logbook.editEntry': 'Eintrag bearbeiten',
    'logbook.export': 'Logbuch exportieren',
    'logbook.exportCsv': 'CSV exportieren',
    'logbook.exportJson': 'JSON sichern',
    'logbook.searchPlaceholder': 'Ort, Ski, Wachs oder Bedingungen suchen...',
    'logbook.allTypes': 'Alle Einsatzarten',
    'logbook.allSkis': 'Alle Ski',
    'logbook.allCategories': 'Alle Kategorien',
    'logbook.allSnow': 'Alle Schneearten',
    'logbook.allAthletes': 'Alle Athleten',
    'logbook.allLocations': 'Alle Orte',
    'logbook.targetTemp': 'Zieltemp. ±2 °C',
    'logbook.newestFirst': 'Neueste zuerst',
    'logbook.bestRating': 'Beste Gleitbewertung',
    'logbook.date': 'Datum',
    'logbook.time': 'Uhrzeit (optional)',
    'logbook.location': 'Ort / Strecke',
    'logbook.locationPlaceholder': 'z. B. Oberhof',
    'logbook.ski': 'Ski auswählen',
    'logbook.glideWax': 'Gleitwachs',
    'logbook.glideWaxPlaceholder': 'Wachsname oder Katalogwert',
    'logbook.gripWax': 'Steigwachs (optional)',
    'logbook.snowType': 'Schneeart',
    'logbook.snowTemp': 'Schneetemp. °C',
    'logbook.airTemp': 'Lufttemp. °C',
    'logbook.conditionNote': 'Wetter / Bedingungen',
    'logbook.glideRating': 'Gleiten',
    'logbook.gripRating': 'Grip',
    'logbook.distance': 'Distanz (km)',
    'logbook.notes': 'Notiz zum Laufverhalten',
    'logbook.markUsed': 'Wachs-Status auf „Gefahren“ setzen',
    'logbook.save': 'Speichern',
    'logbook.saveNext': 'Speichern & weiteren Ski testen',
    'logbook.snowPowder': 'Kalter Pulver',
    'logbook.snowFine': 'Feinkörnig',
    'logbook.snowOld': 'Altschnee',
    'logbook.snowWet': 'Nasser Schnee',
    'logbook.snowCoarse': 'Grobkörnig',
    'logbook.snowArtificial': 'Kunstschnee',
    'logbook.snowIcy': 'Eisig',

    'logbook.noEntries': 'Noch keine passenden Einträge',
    'logbook.emptyHint': 'Lege deinen ersten Einsatz an.',
    'logbook.training': 'Training',
    'logbook.race': 'Wettkampf',
    'logbook.test': 'Skitest',
    'logbook.deletedSki': 'Ski gelöscht',
    'detail.logSession': 'Einsatz loggen',
    'waxPage.pageTitle': 'SkiBase - Wachs-Status',
    'waxPage.title': 'Wachs-Status',
    'waxPage.subtitle': 'Swix & Toko Wachskabine',
    'waxPage.searchPlaceholder': 'Ski oder Wachs suchen...',
    'waxPage.emptySubtitle':
      'Füge zuerst einen Ski hinzu, um seinen Wachs-Status zu pflegen.',

    'waxFilter.all': 'Alle',

    'waxStats.ready': 'Frisch bereit',
    'waxStats.inWax': 'Im Wachs',
    'waxStats.open': 'Offen / Alt',

    'waxState.fresh': 'Frisch gemacht',
    'waxState.freshDesc':
      'Gewachst, abgezogen & ausgebürstet – sofort einsatzbereit.',
    'waxState.waxed': 'Eingewachst',
    'waxState.waxedDesc':
      'Wachs ist aufgebügelt (Lagerschutz) – vor dem Einsatz noch abziehen & bürsten.',
    'waxState.scraped': 'Abgezogen',
    'waxState.scrapedDesc':
      'Wachs ist abgezogen – vor dem Laufen noch ausbürsten.',
    'waxState.used': 'Gefahren',
    'waxState.usedDesc': 'Ski wurde seit dem letzten Wachsen gelaufen.',
    'waxState.dry': 'Ungewachst',
    'waxState.dryDesc':
      'Belag ist trocken oder gereinigt – neues Wachs empfohlen.',
    'waxState.none': 'Kein Eintrag',
    'waxState.noneDesc':
      'Für diesen Ski wurde noch kein Wachs-Eintrag hinterlegt.',
    'waxState.noWaxApplied': 'Kein Wachs (trocken / gereinigt)',
    'waxState.noWaxRecorded': 'Noch kein Wachs eingetragen',

    'wax.gripShort': 'Steig',

    'waxTime.justNow': 'gerade eben',
    'waxTime.minutesAgo': 'vor {count} Min.',
    'waxTime.oneHourAgo': 'vor 1 Std.',
    'waxTime.hoursAgo': 'vor {count} Std.',
    'waxTime.oneDayAgo': 'vor 1 Tag',
    'waxTime.daysAgo': 'vor {count} Tagen',
    'waxTime.monthsAgo': 'vor {months} Mon. ({days} Tg.)',
    'waxTime.yearsAgo': 'vor {years} J. ({days} Tg.)',
    'waxTime.never': 'Noch kein Eintrag',

    'waxDetail.pageTitle': 'SkiBase - Wachs-Status Details',
    'waxDetail.header': 'Wachs-Status Details',
    'waxDetail.notFound': 'Kein Ski ausgewählt.',
    'waxDetail.skiDetails': 'Ski-Details',
    'waxDetail.currentState': 'Aktueller Status',
    'waxDetail.appliedWax': 'Wachs',
    'waxDetail.appliedGripWax': 'Steigzone',
    'waxDetail.lastUpdated': 'Letzter Eintrag',
    'waxDetail.noteLabel': 'Notiz',
    'waxDetail.quickStatusLabel': 'Schnell-Status ändern',
    'waxDetail.historyTitle': 'Wachs-Verlauf',
    'waxDetail.entriesCount': '{count} Einträge',
    'waxDetail.emptyHistory': 'Noch keine Wachs-Einträge vorhanden.',
    'waxDetail.waxSkiBtn': 'Wachsen / Wachs wählen',

    'waxQuick.markScraped': 'Nur abgezogen',
    'waxQuick.scrapeAndBrush': 'Abziehen & Bürsten',
    'waxQuick.brushFinish': 'Ausbürsten → Frisch gemacht',
    'waxQuick.markUsed': 'Als gefahren markieren',

    'waxPicker.header': 'Neuer Wachs-Eintrag',
    'waxPicker.stateLabel': '1. Neuer Wachs-Status',
    'waxPicker.selectWaxLabel': '2. Wachs wählen (Swix & Toko)',
    'waxPicker.brandAll': 'Alle',
    'waxPicker.searchPlaceholder': 'z. B. PS6, HS8, Marathon, Red, V40...',
    'waxPicker.allSeries': 'Alle Serien',
    'waxPicker.waxCount': '{count} Wachse',
    'waxPicker.noWaxesFound': 'Kein passendes Wachs gefunden.',
    'waxPicker.classicGripLabel': 'Steigzone (Klassisch – optional)',
    'waxPicker.gripKeepCurrent': 'Steigwachs unverändert lassen',
    'waxPicker.gripNone': 'Kein Steigwachs / Nur Gleitwachs',
    'waxPicker.gripClear': 'Steigzone gereinigt (entfernen)',
    'waxPicker.dateLabel': '3. Datum & Uhrzeit',
    'waxPicker.nowBtn': 'Jetzt setzen',
    'waxPicker.noteLabel': 'Notiz (optional)',
    'waxPicker.notePlaceholder': 'z. B. 2x eingebügelt, Rille frei...',
    'waxPicker.saveBtn': 'Eintrag speichern',

    'notice.upcomingFeature': '{feature} ist in der nächsten Version verfügbar!',
  },

  en: {
    'app.name': 'SkiBase',

    'common.back': 'Back',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.done': 'Done',
    'common.unknown': 'Unknown',

    'category.skating': 'Skating',
    'category.classic': 'Classic',
    'category.doublePoling': 'Double Poling',

    'nav.overview': 'Ski Overview',
    'nav.logbook': 'Logbook',
    'nav.waxStatus': 'Wax Status',
    'nav.settings': 'Settings',

    'overview.pageTitle': 'SkiBase',
    'overview.title': 'Ski Overview',
    'overview.addSkiTitle': 'Add new ski',
    'overview.menuTitle': 'Menu',
    'overview.edit': 'Edit',
    'overview.filter': 'Filter',
    'overview.searchPlaceholder': 'Search skis...',
    'overview.emptyTitle': 'No skis added yet',
    'overview.addFirstSki': 'Add First Ski',
    'overview.noResults': 'No matching skis found.',
    'overview.menuAndSettings': 'Menu & Settings',

    'filter.header': 'Filter Skis',
    'filter.title': 'Filter',
    'filter.all': 'All',
    'filter.allStatuses': 'All Statuses',
    'filter.allBrands': 'All Brands',
    'filter.allNames': 'All Names',
    'filter.allGrinds': 'All Grinds',
    'filter.statusPrefix': 'Status:',
    'filter.brandPrefix': 'Ski Brand:',
    'filter.categoryPrefix': 'Category:',
    'filter.namePrefix': 'Name:',
    'filter.grindPrefix': 'Grind:',
    'filter.brandLabel': 'Ski Brand',
    'filter.categoryLabel': 'Skating or Classic',
    'filter.nameLabel': 'Name',
    'filter.namePlaceholder': 'Filter by name or model...',
    'filter.clearName': 'Clear name',
    'filter.grindLabel': 'Grind',
    'filter.reset': 'Reset',
    'filter.collapse': 'Collapse',
    'filter.showResults': 'Show Skis ({count})',
    'filter.matchCount': '{matched} of {total} skis',
    'filter.chipBrand': 'Brand: {value}',
    'filter.chipName': 'Name: {value}',
    'filter.chipGrind': 'Grind: {value}',
    'filter.removeFilter': 'Remove filter: {label}',

    'waxDetail.title': 'Wax Status Details',

    'card.grindPrefix': 'Grind',
    'card.skiNumberPrefix': 'Ski number',
    'card.athleteName': 'Athlete',
    'card.dragToMove': 'Drag to reorder',

    'detail.header': 'Ski Details',
    'detail.currentWax': 'Current Wax',
    'detail.baseGrind': 'Base Grind',
    'detail.totalMileage': 'Total Mileage',
    'detail.glideRating': 'Glide Rating',
    'detail.suitableConditions': 'Suitable Conditions',
    'detail.rewax': 'Re-wax',
    'detail.waxUpdateFeature': 'Wax Update',
    'detail.deleteSki': 'Delete this ski',
    'detail.confirmDelete':
      'Do you really want to delete this ski from your list?',

    'newSki.pageTitle': 'SkiBase - Add Ski',
    'newSki.notesLabel': 'Notes',
    'newSki.notesPlaceholder': 'Enter notes...',
    'newSki.athleteNameLabel': 'Athlete Name',
    'newSki.athleteNamePlaceholder': 'Enter athlete name...',
    'newSki.title': 'Add New Ski',
    'newSki.brandLabel': 'Ski Brand',
    'newSki.brandPlaceholder': 'Select brand...',
    'newSki.brandOther': 'Other brand...',
    'newSki.otherBrandFallback': 'Other',
    'newSki.customBrandLabel': 'Enter custom brand',
    'newSki.customBrandPlaceholder': 'e.g. Germina, Karhu, OAC',
    'newSki.categoryLabel': 'Category',
    'newSki.categoryPlaceholder': 'Select category...',
    'newSki.modelLabel': 'Model / Ski Name',
    'newSki.modelHintSelectBoth': 'Select brand & category first',
    'newSki.modelHintSelectBrand': 'Select brand first',
    'newSki.modelHintSelectCategory': 'Select category first',
    'newSki.modelHintCustom': 'Enter custom model',
    'newSki.modelSelectBothFirst': 'Select brand & category first...',
    'newSki.modelSelectBrandFirst': 'Select brand first...',
    'newSki.modelSelectCategoryForBrand': 'Select category for {brand} first...',
    'newSki.modelsAvailable': '{count} {category} models available',
    'newSki.selectBrandCategoryModel': 'Select {brand} {category} model...',
    'newSki.enterOtherModel': 'Enter another model...',
    'newSki.modelsGroupDefault': 'Models',
    'newSki.customModelLabel': 'Enter custom model name',
    'newSki.customModelPlaceholder': 'e.g. Speedmax Helium, RCS Skate...',
    'newSki.serialLabel': 'Serial / Ski Number',
    'newSki.serialPlaceholder': 'e.g. 192/21540381 (optional)',
    'newSki.grindLabel': 'Grind',
    'newSki.grindPlaceholder': 'Select grind...',
    'newSki.colorLabel': 'Color',
    'newSki.saveSki': 'Save Ski',
    'newSki.alertSelectBrand': 'Please select a ski brand.',
    'newSki.alertSelectCategory':
      'Please select a category (Skating, Classic, or Double Poling).',
    'newSki.alertSelectModel': 'Please select or enter a model.',

    'grind.c1_1': 'C1-1 (Cold / Powder)',
    'grind.un1': 'UN1 (Universal)',
    'grind.k2': 'K2 (Wet / Klister)',
    'grind.am6': 'AM6 (Allround Medium)',

    'modelGroup.Skating': 'Skating',
    'modelGroup.Klassisch (Wachsski)': 'Classic (Waxable)',
    'modelGroup.Klassisch (Fellski)': 'Classic (Skin)',
    'modelGroup.Aktuelle Modelle': 'Current Models',
    'modelGroup.Ältere Vorgängerbezeichnungen': 'Previous Models',
    'modelGroup.Klassisch – Fellski (eSKIN)': 'Classic – Skin (eSKIN)',
    'modelGroup.Klassisch – Fellski (R-Skin)': 'Classic – Skin (R-Skin)',
    'modelGroup.Klassisch – Fellski (Skintec)': 'Classic – Skin (Skintec)',
    'modelGroup.Klassisch – Fellski (Skin)': 'Classic – Skin (Skin)',

    'color.default': 'Default',
    'color.blue': 'Blue',
    'color.cyan': 'Cyan',
    'color.green': 'Green',
    'color.yellow': 'Yellow',
    'color.orange': 'Orange',
    'color.red': 'Red',
    'color.purple': 'Purple',
    'color.pink': 'Pink',
    'color.customHex': 'Custom ({hex})',
    'color.ariaColor': 'Color {color}',
    'color.remove': 'Remove',
    'color.removeCustomTitle': 'Remove custom color from selection',
    'color.pickColorTitle': 'Select color',
    'color.add': 'Add',
    'color.addNewTitle': 'Add new color',
    'color.invalidHexAlert':
      'Please enter a valid hex color code (e.g. #14B8A6).',

    'tag.coldPowder': 'Cold Powder',
    'tag.fineGrained': 'Fine-grained',
    'tag.oldSnow': 'Old Snow',
    'tag.universal': 'Universal',
    'tag.wetSnow': 'Wet Snow',
    'tag.coarseGrained': 'Coarse-grained',

    'logbook.title': 'Logbook',
    'logbook.pageTitle': 'SkiBase - Logbook',
    'logbook.formEyebrow': 'Logbook Entry',
    'logbook.detailsEyebrow': 'Session Details',
    'logbook.skiDetails': 'Ski Details',
    'logbook.sessionLogged': 'Session logged',
    'logbook.noLocation': 'No location provided',
    'logbook.notesLabel': 'Notes',
    'logbook.newEntry': 'New Entry',
    'logbook.conditions': 'Conditions',
    'logbook.performance': 'Performance',
    'logbook.delete': 'Delete',
    'logbook.confirmDelete': 'Delete this logbook entry?',
    'logbook.editEntry': 'Edit Entry',
    'logbook.export': 'Export Logbook',
    'logbook.exportCsv': 'Export CSV',
    'logbook.exportJson': 'Save JSON backup',
    'logbook.searchPlaceholder': 'Search location, ski, wax, or conditions...',
    'logbook.allTypes': 'All session types',
    'logbook.allSkis': 'All skis',
    'logbook.allCategories': 'All categories',
    'logbook.allSnow': 'All snow types',
    'logbook.allAthletes': 'All athletes',
    'logbook.allLocations': 'All locations',
    'logbook.targetTemp': 'Target temp. ±2 °C',
    'logbook.newestFirst': 'Newest first',
    'logbook.bestRating': 'Best glide rating',
    'logbook.date': 'Date',
    'logbook.time': 'Time (optional)',
    'logbook.location': 'Location / trail',
    'logbook.locationPlaceholder': 'e.g. Oberhof',
    'logbook.ski': 'Select ski',
    'logbook.glideWax': 'Glide wax',
    'logbook.glideWaxPlaceholder': 'Wax name or catalog option',
    'logbook.gripWax': 'Grip wax (optional)',
    'logbook.snowType': 'Snow type',
    'logbook.snowTemp': 'Snow temp. °C',
    'logbook.airTemp': 'Air temp. °C',
    'logbook.conditionNote': 'Weather / conditions',
    'logbook.glideRating': 'Glide',
    'logbook.gripRating': 'Grip',
    'logbook.distance': 'Distance (km)',
    'logbook.notes': 'Notes about ski performance',
    'logbook.markUsed': 'Set ski wax status to “Used”',
    'logbook.save': 'Save',
    'logbook.saveNext': 'Save & test another ski',
    'logbook.snowPowder': 'Cold powder',
    'logbook.snowFine': 'Fine-grained',
    'logbook.snowOld': 'Old snow',
    'logbook.snowWet': 'Wet snow',
    'logbook.snowCoarse': 'Coarse-grained',
    'logbook.snowArtificial': 'Artificial snow',
    'logbook.snowIcy': 'Icy',

    'logbook.noEntries': 'No matching entries yet',
    'logbook.emptyHint': 'Add your first session.',
    'logbook.training': 'Training',
    'logbook.race': 'Race',
    'logbook.test': 'Ski test',
    'logbook.deletedSki': 'Deleted ski',
    'detail.logSession': 'Log session',
    'waxPage.pageTitle': 'SkiBase - Wax Status',
    'waxPage.title': 'Wax Status',
    'waxPage.subtitle': 'Swix & Toko Wax Room',
    'waxPage.searchPlaceholder': 'Search skis or wax...',
    'waxPage.emptySubtitle': 'Add a ski first to track its wax status.',

    'waxFilter.all': 'All',

    'waxStats.ready': 'Ready',
    'waxStats.inWax': 'In Wax',
    'waxStats.open': 'Needs Wax',

    'waxState.fresh': 'Freshly Prepped',
    'waxState.freshDesc': 'Waxed, scraped & brushed – ready to ski.',
    'waxState.waxed': 'Waxed (Unscraped)',
    'waxState.waxedDesc':
      'Hot wax applied for storage – scrape & brush before skiing.',
    'waxState.scraped': 'Scraped',
    'waxState.scrapedDesc':
      'Scraped – brush out base structure before skiing.',
    'waxState.used': 'Used',
    'waxState.usedDesc': 'Ski has been used since last waxing.',
    'waxState.dry': 'Unwaxed',
    'waxState.dryDesc': 'Base is dry or cleaned – waxing recommended.',
    'waxState.none': 'No Entry',
    'waxState.noneDesc': 'No wax status has been recorded for this ski yet.',
    'waxState.noWaxApplied': 'No wax (dry / cleaned)',
    'waxState.noWaxRecorded': 'No wax recorded yet',

    'wax.gripShort': 'Grip',

    'waxTime.justNow': 'just now',
    'waxTime.minutesAgo': '{count} min ago',
    'waxTime.oneHourAgo': '1 hr ago',
    'waxTime.hoursAgo': '{count} hrs ago',
    'waxTime.oneDayAgo': '1 day ago',
    'waxTime.daysAgo': '{count} days ago',
    'waxTime.monthsAgo': '{months} mo ({days} d) ago',
    'waxTime.yearsAgo': '{years} yr ({days} d) ago',
    'waxTime.never': 'No entry yet',

    'waxDetail.pageTitle': 'SkiBase - Wax Status Details',
    'waxDetail.header': 'Wax Status Details',
    'waxDetail.notFound': 'No ski selected.',
    'waxDetail.skiDetails': 'Ski Details',
    'waxDetail.currentState': 'Current Status',
    'waxDetail.appliedWax': 'Wax',
    'waxDetail.appliedGripWax': 'Kick Zone',
    'waxDetail.lastUpdated': 'Last Entry',
    'waxDetail.noteLabel': 'Note',
    'waxDetail.quickStatusLabel': 'Quick Status Change',
    'waxDetail.historyTitle': 'Wax History',
    'waxDetail.entriesCount': '{count} entries',
    'waxDetail.emptyHistory': 'No wax entries recorded yet.',
    'waxDetail.waxSkiBtn': 'Wax Ski / Choose Wax',

    'waxQuick.markScraped': 'Mark Scraped',
    'waxQuick.scrapeAndBrush': 'Scrape & Brush',
    'waxQuick.brushFinish': 'Brush → Freshly Prepped',
    'waxQuick.markUsed': 'Mark as Used',

    'waxPicker.header': 'New Wax Entry',
    'waxPicker.stateLabel': '1. New Wax Status',
    'waxPicker.selectWaxLabel': '2. Select Wax (Swix & Toko)',
    'waxPicker.brandAll': 'All',
    'waxPicker.searchPlaceholder': 'e.g. PS6, HS8, Marathon, Red, V40...',
    'waxPicker.allSeries': 'All Series',
    'waxPicker.waxCount': '{count} waxes',
    'waxPicker.noWaxesFound': 'No matching wax found.',
    'waxPicker.classicGripLabel': 'Kick Zone (Classic – optional)',
    'waxPicker.gripKeepCurrent': 'Keep current grip wax',
    'waxPicker.gripNone': 'No grip wax / Glide only',
    'waxPicker.gripClear': 'Kick zone cleaned (clear)',
    'waxPicker.dateLabel': '3. Date & Time',
    'waxPicker.nowBtn': 'Set to now',
    'waxPicker.noteLabel': 'Note (optional)',
    'waxPicker.notePlaceholder': 'e.g. ironed twice, groove scraped...',
    'waxPicker.saveBtn': 'Save Entry',

    'notice.upcomingFeature': '{feature} will be available in the next version!',
  },
};

/**
 * Normalizes a language code and falls back to DEFAULT_LANGUAGE ('de') if unsupported.
 * @param {string|null|undefined} lang
 * @returns {'de'|'en'}
 */
export function normalizeLanguage(lang) {
  if (!lang || typeof lang !== 'string') return DEFAULT_LANGUAGE;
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
  if (!key) return '';
  const lang = langOverride ? normalizeLanguage(langOverride) : getLanguage();
  const dict = translations[lang] || translations[DEFAULT_LANGUAGE];
  const fallbackDict = translations[DEFAULT_LANGUAGE];

  let template =
    dict[key] !== undefined
      ? dict[key]
      : fallbackDict[key] !== undefined
        ? fallbackDict[key]
        : key;

  if (params && typeof params === 'object') {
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

  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = lang;
  }

  if (!root || typeof root.querySelectorAll !== 'function') return;

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const rawSpec = el.getAttribute('data-i18n');
    if (!rawSpec) return;

    const parts = rawSpec
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);

    parts.forEach((part) => {
      const attrMatch = part.match(/^\[([a-zA-Z0-9_-]+)\](.+)$/);
      if (attrMatch) {
        const [, attrName, key] = attrMatch;
        const val = t(key.trim(), {}, lang);
        if (attrName === 'html') {
          el.innerHTML = val;
        } else if (attrName === 'text') {
          el.textContent = val;
        } else {
          el.setAttribute(attrName, val);
        }
      } else {
        el.textContent = t(part, {}, lang);
      }
    });
  });

  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key, {}, lang));
  });

  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key, {}, lang));
  });

  root.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria-label');
    if (key) el.setAttribute('aria-label', t(key, {}, lang));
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
    console.error('Failed to save language preference:', err);
  }

  applyTranslations();

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('skibase:languagechange', {
        detail: { lang: normalized },
      })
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

  if (!isInitialized && typeof window !== 'undefined') {
    isInitialized = true;
    window.i18n = {
      getLanguage,
      setLanguage,
      t,
      applyTranslations,
      SUPPORTED_LANGUAGES,
      DEFAULT_LANGUAGE,
    };

    window.addEventListener('storage', (event) => {
      if (event.key === LANGUAGE_STORAGE_KEY) {
        applyTranslations();
        window.dispatchEvent(
          new CustomEvent('skibase:languagechange', {
            detail: { lang: getLanguage() },
          })
        );
      }
    });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
  } else {
    initI18n();
  }
}
