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

import { t } from "../lang/lang.js";

export const PRECIPITATION_GROUPS = [
  {
    groupKey: "logbook.precipGroupIntensity", // Intensität
    items: [
      { value: "Kein Niederschlag", i18nKey: "logbook.precipNone" },
      {
        value: "Kein bis geringer Niederschlag",
        i18nKey: "logbook.precipNoneToLight",
      },
      { value: "Geringer Niederschlag", i18nKey: "logbook.precipSlight" },
      { value: "Leichter Niederschlag", i18nKey: "logbook.precipLight" },
      { value: "Mäßiger Niederschlag", i18nKey: "logbook.precipModerate" },
      { value: "Starker Niederschlag", i18nKey: "logbook.precipHeavy" },
    ],
  },
  {
    groupKey: "logbook.precipGroupSpecial", // Besondere Formen
    items: [
      { value: "Regen", i18nKey: "logbook.precipRain" },
      { value: "Nebel", i18nKey: "logbook.precipFog" },
    ],
  },
];

export const PRECIPITATION_TYPES = PRECIPITATION_GROUPS.flatMap(
  (group) => group.items,
);

export const SNOW_TYPE_GROUPS = [
  {
    groupKey: "logbook.snowGroupNewPowder", // Neu- & Pulverschnee
    items: [
      { value: "Neuschnee", i18nKey: "logbook.snowNew" },
      { value: "Polar- / Kaltschnee", i18nKey: "logbook.snowPolar" },
      { value: "Kalter Pulver", i18nKey: "logbook.snowPowder" },
      { value: "Pulverschnee", i18nKey: "logbook.snowPowderStd" },
      {
        value: "Feinkörniger Pulverschnee",
        i18nKey: "logbook.snowFinePowder",
      },
    ],
  },
  {
    groupKey: "logbook.snowGroupTransformedGranular", // Umgewandelt & körnig
    items: [
      { value: "Feinkörnig", i18nKey: "logbook.snowFine" },
      { value: "Feiner Schnee", i18nKey: "logbook.snowFineSnow" },
      { value: "Körniger Schnee", i18nKey: "logbook.snowGranular" },
      { value: "Grobkörnig", i18nKey: "logbook.snowCoarse" },
    ],
  },
  {
    groupKey: "logbook.snowGroupHardIcy", // Hart & eisig
    items: [
      { value: "Altschnee", i18nKey: "logbook.snowOld" },
      { value: "Alter und harter Schnee", i18nKey: "logbook.snowOldHard" },
      { value: "Harsch / Firn", i18nKey: "logbook.snowCrustFirn" },
      { value: "Marmorschnee", i18nKey: "logbook.snowMarble" },
      { value: "Eisig", i18nKey: "logbook.snowIcy" },
    ],
  },
  {
    groupKey: "logbook.snowGroupWetRotten", // Nass & faul
    items: [
      {
        value: "Grober nasser Pulverschnee",
        i18nKey: "logbook.snowCoarseWetPowder",
      },
      { value: "Nasser Schnee", i18nKey: "logbook.snowWet" },
      { value: "Grober und nasser Schnee", i18nKey: "logbook.snowCoarseWet" },
      {
        value: "Übergang zu faulem Schnee",
        i18nKey: "logbook.snowTransitionalRotten",
      },
      { value: "Sehr fauler Schnee", i18nKey: "logbook.snowVeryRotten" },
    ],
  },
  {
    groupKey: "logbook.snowGroupSpecialMixed", // Spezial & wechselhaft
    items: [
      { value: "Wechselschnee", i18nKey: "logbook.snowVariable" },
      { value: "Kunstschnee", i18nKey: "logbook.snowArtificial" },
      { value: "Rauhreif", i18nKey: "logbook.snowHoarfrost" },
    ],
  },
];

export const SNOW_TYPES = SNOW_TYPE_GROUPS.flatMap((group) => group.items);

export const TRACK_CONDITION_TYPES = [
  {
    groupKey: "logbook.trackGroupQuality", // Allgemeine Qualität
    items: [
      { value: "Sehr gute Strecke", i18nKey: "logbook.trackVeryGood" },
      { value: "Noch gute Strecke", i18nKey: "logbook.trackGood" },
      { value: "Normale Strecke", i18nKey: "logbook.trackNormal" },
    ],
  },
  {
    groupKey: "logbook.trackGroupSurface", // Festigkeit & Struktur
    items: [
      {
        value: "Glatte und lockere Strecke",
        i18nKey: "logbook.trackSmoothLoose",
      },
      { value: "Feste Strecke", i18nKey: "logbook.trackFirm" },
      { value: "Harte Strecke", i18nKey: "logbook.trackHard" },
      { value: "Hart oder vereiste Strecke", i18nKey: "logbook.trackHardIcy" },
    ],
  },
  {
    groupKey: "logbook.trackGroupImpaired", // Beeinträchtigt / Verschmutzt
    items: [
      { value: "Teilweise verwehte Strecke", i18nKey: "logbook.trackDrifted" },
      { value: "Feucht bis nasse Strecke", i18nKey: "logbook.trackDampWet" },
      { value: "Schmutzige Strecke", i18nKey: "logbook.trackDirty" },
      {
        value: "Sehr schlechte und schmutzige Strecke",
        i18nKey: "logbook.trackVeryBadDirty",
      },
    ],
  },
];

const SNOW_KEY_MAP = Object.fromEntries(
  SNOW_TYPES.map((item) => [item.value, item.i18nKey]),
);
const PRECIPITATION_KEY_MAP = Object.fromEntries(
  PRECIPITATION_TYPES.map((item) => [item.value, item.i18nKey]),
);
const TRACK_KEY_MAP = Object.fromEntries(
  TRACK_CONDITION_TYPES.flatMap((group) => group.items).map((item) => [
    item.value,
    item.i18nKey,
  ]),
);

export function translateSnowType(value) {
  if (!value) return "";
  return SNOW_KEY_MAP[value] ? t(SNOW_KEY_MAP[value]) : String(value);
}

export function translatePrecipitation(value) {
  if (!value) return "";
  return PRECIPITATION_KEY_MAP[value]
    ? t(PRECIPITATION_KEY_MAP[value])
    : String(value);
}

export function translateTrackCondition(value) {
  if (!value) return "";
  return TRACK_KEY_MAP[value] ? t(TRACK_KEY_MAP[value]) : String(value);
}
