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

import { initI18n, t } from "./lang/lang.js";
import {
  PRECIPITATION_TYPES,
  SNOW_TYPE_GROUPS,
  TRACK_CONDITION_TYPES,
  translatePrecipitation,
  translateSnowType,
  translateTrackCondition,
} from "./data/conditions-catalog.js";
import {
  applyWeatherTrendToAirEstimate,
  applyWaxConditionsToTemperature,
  calculateRecentWeatherTrend,
  getWaxRecommendationSets,
  groupEquivalentWaxRecommendations,
  parseWaxTemperatureRange,
} from "./data/wax-recommendations.js";
import { estimateSnowTemperatureRange } from "./data/snow-temperature.js";
import { getStoredSkis } from "./data/ski-storage.js";
import { getSkiRecommendations } from "./data/ski-recommendations.js";
import { searchPlaces } from "./data/place-search.js";
import { escapeHtml } from "./utils/dom.js";
import { getCachedSubscription, getSubscription } from "./data/subscription.js";

const DEFAULT_MAP_CENTER = [50.5, 10.5];
const LOCATION_STORAGE_KEY = "skibase_wax_suggestions_location";
const RAIN_WEATHER_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);

let map;
let markerLayer;
let selectedLocation = null;
let locationRequestId = 0;
let placeSearchTimer = 0;
let placeSearchRequestId = 0;
let weatherData = null;
let weatherRequestId = 0;
let weatherSelectionTouched = false;
let automaticLocationRequested = false;
let locationLoadingStartedAt = performance.now();
let minimumLoaderTimer = 0;
const MINIMUM_LOCATION_LOADER_MS = 1200;

const $ = (id) => document.getElementById(id);
const displayedWaxGroups = new Map();
let waxDetailsTrigger = null;

function getStoredLocation() {
  try {
    const stored = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (stored === null) return null;
    const location = JSON.parse(stored);
    if (
      location &&
      typeof location.label === "string" &&
      location.label.trim() &&
      Number.isFinite(location.latitude) &&
      location.latitude >= -90 &&
      location.latitude <= 90 &&
      Number.isFinite(location.longitude) &&
      location.longitude >= -180 &&
      location.longitude <= 180
    ) {
      return location;
    }
    console.warn("Gespeicherter Standort ist ungültig.");
  } catch (error) {
    console.error("Standort konnte nicht gelesen werden:", error);
  }
  return null;
}

function saveLocation(location) {
  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
  } catch (error) {
    console.error("Standort konnte nicht gespeichert werden:", error);
  }
}

function showLocationLoading() {
  window.clearTimeout(minimumLoaderTimer);
  locationLoadingStartedAt = performance.now();
  const loader = $("locationLoader");
  loader?.classList.remove("is-finished");
  loader?.removeAttribute("aria-hidden");
}

function finishInitialLocationLoading() {
  const loader = $("locationLoader");
  if (!loader || loader.classList.contains("is-finished")) return;

  const remainingTime = Math.max(
    0,
    MINIMUM_LOCATION_LOADER_MS - (performance.now() - locationLoadingStartedAt),
  );
  window.clearTimeout(minimumLoaderTimer);
  minimumLoaderTimer = window.setTimeout(() => {
    loader.classList.add("is-finished");
    loader.setAttribute("aria-hidden", "true");
  }, remainingTime);
}

function fetchJson(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  return fetch(url, { ...options, signal: controller.signal })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error(t("waxSuggestions.invalidServiceResponse"));
      }
      return response.json();
    })
    .catch((error) => {
      if (controller.signal.aborted) {
        throw new Error(t("waxSuggestions.serviceTimeout"));
      }
      throw error;
    })
    .finally(() => window.clearTimeout(timeout));
}

function setSelectOptions(select, items, translate) {
  if (!select) return;
  const previousValue = select.value;
  const isGrouped = items.some((item) => Array.isArray(item.items));
  const catalogHtml = isGrouped
    ? items
        .map(
          (group) =>
            `<option disabled data-condition-heading class="bg-card-dark font-semibold">── ${escapeHtml(t(group.groupKey))} ──</option>` +
            group.items
              .map(
                (item) =>
                  `<option value="${escapeHtml(item.value)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(translate(item.value))}</option>`,
              )
              .join(""),
        )
        .join("")
    : items
        .map(
          (item) =>
            `<option value="${escapeHtml(item.value)}" class="bg-card-dark text-off-white">${escapeHtml(translate(item.value))}</option>`,
        )
        .join("");
  select.innerHTML =
    `<option value="" class="bg-card-dark text-off-white">${escapeHtml(t("waxSuggestions.notProvided"))}</option>` +
    catalogHtml;
  if ([...select.options].some((option) => option.value === previousValue)) {
    select.value = previousValue;
  }
}

function setSnowTypeOptions(select) {
  if (!select) return;
  const previousValue = select.value;
  select.innerHTML =
    `<option value="" class="bg-card-dark text-off-white">${escapeHtml(t("waxSuggestions.notProvided"))}</option>` +
    SNOW_TYPE_GROUPS.map(
      (group) =>
        `<optgroup label="── ${escapeHtml(t(group.groupKey))} ──" class="bg-card-dark font-semibold text-light-blue-info">` +
        group.items
          .map(
            (item) =>
              `<option value="${escapeHtml(item.value)}" class="bg-card-dark text-off-white font-normal">${escapeHtml(translateSnowType(item.value))}</option>`,
          )
          .join("") +
        "</optgroup>",
    ).join("");
  if ([...select.options].some((option) => option.value === previousValue)) {
    select.value = previousValue;
  }
}

function skiName(ski) {
  return ski.model || ski.name || "Ski";
}

function formatSkiOptionLabel(ski) {
  const parts = [skiName(ski)];
  const serial = ski.serial || ski.number || "";
  if (serial) parts.push(serial);
  parts.push(ski.grind || "—");
  if (ski.athleteName) parts.push(ski.athleteName);
  return parts.join(" · ");
}

function refreshSkiOptions() {
  const select = $("skiSelect");
  if (!select) return;

  const previousValue = select.value;
  const skis = getStoredSkis();
  select.innerHTML = [
    `<option value="" class="bg-card-dark">${escapeHtml(t("waxSuggestions.allSkis"))}</option>`,
    ...skis.map(
      (ski) =>
        `<option value="${escapeHtml(ski.id)}" class="bg-card-dark">${escapeHtml(formatSkiOptionLabel(ski))}</option>`,
    ),
  ].join("");

  if (
    previousValue &&
    [...select.options].some((option) => option.value === previousValue)
  ) {
    select.value = previousValue;
  }
}

function getSelectedSki() {
  const selectedId = $("skiSelect")?.value;
  if (!selectedId) return null;
  return (
    getStoredSkis().find((ski) => String(ski.id) === String(selectedId)) || null
  );
}

function skiIsClassic(ski) {
  return ski?.type === "classic" || ski?.category === "classic";
}

function initializeMap() {
  const mapElement = $("locationMap");
  const mapStatus = $("mapStatus");
  if (!mapElement) return;

  if (!window.L) {
    mapElement.removeAttribute("aria-busy");
    if (mapElement) {
      mapElement.textContent = t("waxSuggestions.mapUnavailable");
    }
    if (mapStatus) mapStatus.textContent = t("waxSuggestions.mapUnavailable");
    return;
  }

  try {
    mapElement.textContent = "";
    map = window.L.map(mapElement, { scrollWheelZoom: false }).setView(
      DEFAULT_MAP_CENTER,
      6,
    );
    const tiles = window.L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    );
    tiles
      .on("loading", () => {
        mapElement.setAttribute("aria-busy", "true");
        if (mapStatus) mapStatus.textContent = t("waxSuggestions.loadingMap");
      })
      .on("load", () => {
        mapElement.removeAttribute("aria-busy");
        if (mapStatus) mapStatus.textContent = t("waxSuggestions.mapReady");
      })
      .on("tileerror", () => {
        mapElement.removeAttribute("aria-busy");
        if (mapStatus)
          mapStatus.textContent = t("waxSuggestions.mapTilesError");
      })
      .addTo(map);
    markerLayer = window.L.featureGroup().addTo(map);
    map.on("click", ({ latlng }) => {
      chooseLocation(
        {
          latitude: latlng.lat,
          longitude: latlng.lng,
          label: t("waxSuggestions.mapPoint"),
        },
        true,
      );
    });
  } catch (error) {
    map = null;
    mapElement.removeAttribute("aria-busy");
    mapElement.textContent = t("waxSuggestions.mapUnavailable");
    if (mapStatus) mapStatus.textContent = t("waxSuggestions.mapUnavailable");
    console.error("Karte konnte nicht initialisiert werden:", error);
  }
}

function renderLocationMarker(location) {
  if (!map || !markerLayer) return;
  markerLayer.clearLayers();
  window.L.marker([location.latitude, location.longitude])
    .bindPopup(escapeHtml(location.label))
    .addTo(markerLayer);
  map.setView([location.latitude, location.longitude], 11);
}

function roundWeatherTime(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)) {
    return "";
  }
  const date = new Date(`${value}Z`);
  if (!Number.isFinite(date.getTime())) return "";
  date.setUTCMinutes(date.getUTCMinutes() >= 30 ? 60 : 0, 0, 0);
  return date.toISOString().slice(0, 16);
}

function getSelectedWeatherTime() {
  const date = $("weatherDate")?.value;
  const time = $("weatherTime")?.value;
  return date && time ? roundWeatherTime(`${date}T${time}`) : "";
}

function setSelectedWeatherTime(value) {
  const [date, time] = roundWeatherTime(String(value || "")).split("T");
  if (date && $("weatherDate")) $("weatherDate").value = date;
  if (time && $("weatherTime")) $("weatherTime").value = time;
}

function updateLocationConfirmationButton() {
  const hasSelectedTime = Boolean(getSelectedWeatherTime());
  const hasInput =
    Boolean(selectedLocation) || (weatherSelectionTouched && hasSelectedTime);
  $("applyLocationSelectionBtn")?.classList.toggle("hidden", !hasInput);
}

function getSelectedHourlyWeather(selectedTime) {
  const hourly = weatherData?.hourly;
  const currentTime = weatherData?.current?.time;
  const currentHour = currentTime ? `${currentTime.slice(0, 13)}:00` : "";
  if (!selectedTime || (currentHour && selectedTime < currentHour)) return null;
  const index = hourly?.time?.indexOf(selectedTime) ?? -1;
  if (index < 0) return null;

  return Object.fromEntries(
    Object.entries(hourly)
      .filter(([, values]) => Array.isArray(values))
      .map(([key, values]) => [key, values[index]]),
  );
}

function getForecastPrecipitation(hourlyWeather) {
  if (!hourlyWeather) return "";

  const precipitation = Number(hourlyWeather.precipitation);
  const snowfall = Number(hourlyWeather.snowfall);
  const weatherCode = Number(hourlyWeather.weather_code);
  if (!Number.isFinite(precipitation)) return "";
  if (precipitation <= 0) return "Kein Niederschlag";

  if (
    RAIN_WEATHER_CODES.has(weatherCode) &&
    !(Number.isFinite(snowfall) && snowfall > 0)
  ) {
    return "Regen";
  }
  if (precipitation > 3) return "Starker Niederschlag";
  if (precipitation > 1) return "Mäßiger Niederschlag";
  if (precipitation > 0.1) return "Leichter Niederschlag";
  return "Geringer Niederschlag";
}

function renderForecastContext(selectedTime, hourlyWeather) {
  if (!selectedTime) return "";
  if (!hourlyWeather) {
    return `<p class="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-xs text-amber-100/75">${escapeHtml(t("waxSuggestions.forecastUnavailable", { time: selectedTime.replace("T", " ") }))}</p>`;
  }

  return `
    <div class="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-xs text-off-white/65">
      <p class="font-semibold text-off-white/80">${escapeHtml(t("waxSuggestions.forecastFor", { time: selectedTime.replace("T", " ") }))}</p>
      <p class="mt-1">${escapeHtml(
        t("waxSuggestions.forecastDetails", {
          temperature: formatNumber(hourlyWeather.temperature_2m),
          precipitation: formatNumber(hourlyWeather.precipitation, 1),
          snowfall: formatNumber(hourlyWeather.snowfall, 1),
        }),
      )}</p>
    </div>`;
}

function getSelectedWeatherLocation() {
  if (selectedLocation) {
    return {
      point: {
        lat: selectedLocation.latitude,
        lon: selectedLocation.longitude,
      },
      label: selectedLocation.label,
    };
  }
  return null;
}

async function loadWeather(location) {
  const requestId = ++weatherRequestId;
  const isInitialLoad = $("locationLoader")?.classList.contains("is-finished")
    ? false
    : true;
  const params = new URLSearchParams({
    latitude: String(location.point.lat),
    longitude: String(location.point.lon),
    current:
      "temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
    hourly:
      "temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation,cloud_cover,precipitation,snowfall,snow_depth,precipitation_probability,weather_code",
    daily: "temperature_2m_mean,snowfall_sum",
    past_days: "3",
    forecast_days: "16",
    timezone: "auto",
    wind_speed_unit: "ms",
  });

  try {
    const data = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?${params}`,
    );
    if (requestId !== weatherRequestId) return;
    weatherData = data;
    if (!weatherSelectionTouched && data.current?.time) {
      setSelectedWeatherTime(data.current.time);
    }
    const hourlyTimes = data.hourly?.time || [];
    if (hourlyTimes.length) {
      const dateInput = $("weatherDate");
      if (dateInput) {
        dateInput.min = (data.current?.time || hourlyTimes[0]).slice(0, 10);
        dateInput.max = hourlyTimes[hourlyTimes.length - 1].slice(0, 10);
      }
    }
    renderRecommendations();
    if (isInitialLoad) finishInitialLocationLoading();
  } catch (error) {
    if (requestId !== weatherRequestId) return;
    weatherData = null;
    renderRecommendations();
    if (isInitialLoad) finishInitialLocationLoading();
    console.error("Wetterdaten konnten nicht geladen werden:", error);
  }
}

function hasNumericValue(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value))
  );
}

function formatNumber(value, digits = 1) {
  return hasNumericValue(value)
    ? Number(value).toLocaleString(undefined, { maximumFractionDigits: digits })
    : t("waxSuggestions.notAvailable");
}

const KLISTER_SNOW_TYPES = new Set([
  "Wechselschnee",
  "Nasser Schnee",
  "Grober und nasser Schnee",
  "Grober nasser Pulverschnee",
  "Übergang zu faulem Schnee",
  "Sehr fauler Schnee",
  "Harsch / Firn",
  "Eisig",
]);
const KLISTER_TRACK_CONDITIONS = new Set([
  "Feucht bis nasse Strecke",
  "Hart oder vereiste Strecke",
]);
const KLISTER_PRECIPITATION = new Set(["Regen"]);

function prefersKlister() {
  return (
    KLISTER_SNOW_TYPES.has($("snowSelect")?.value) ||
    KLISTER_TRACK_CONDITIONS.has($("trackConditionSelect")?.value) ||
    KLISTER_PRECIPITATION.has($("precipitationSelect")?.value)
  );
}

function getWaxCategoryLabel(wax) {
  if (wax.category === "liquid") return t("waxSuggestions.liquid");
  if (wax.category === "klister") return t("waxSuggestions.klister");
  if (wax.category === "grip") return t("waxSuggestions.gripWax");
  return wax.ironTemp;
}

function formatTemperature(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "";
  return `${numericValue.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  })}°`;
}

function getWaxCode(wax) {
  return (
    String(wax?.name || "").match(/\b[A-Z]{1,4}\d+[A-Z0-9]*\b/i)?.[0] || ""
  );
}

function getWaxFamilyCodes(waxGroup) {
  return [
    ...new Set(waxGroup.variants.map((wax) => getWaxCode(wax)).filter(Boolean)),
  ];
}

function getWaxFamilyName(waxGroup) {
  const codes = getWaxFamilyCodes(waxGroup);
  if (codes.length) return codes.join(" / ");
  const series = [
    ...new Set(waxGroup.variants.map((wax) => wax.series).filter(Boolean)),
  ];
  return series.length > 1 ? series.join(" / ") : waxGroup.name;
}

function renderWaxDetails(wax) {
  const codes = getWaxFamilyCodes(wax);
  const familyName = getWaxFamilyName(wax);
  const series = [
    ...new Set(wax.variants.map((variant) => variant.series).filter(Boolean)),
  ];
  return `
    <div class="flex min-w-0 items-start gap-2.5">
      <span class="mt-0.5 h-10 w-10 shrink-0 rounded-xl border border-white/15" style="background-color:${escapeHtml(wax.color || "#64748b")}"></span>
      <div class="min-w-0 flex-1">
        <p class="break-words text-sm font-bold text-off-white">${escapeHtml(wax.brand)} ${escapeHtml(familyName)}</p>
        <p class="mt-0.5 text-xs leading-snug text-off-white/60">${escapeHtml(series.length > 1 ? series.join(" · ") : wax.series)} · ${escapeHtml(wax.tempRange)} · ${escapeHtml(getWaxCategoryLabel(wax))}</p>
      </div>
    </div>`;
}

function renderWaxPackage(wax) {
  const packageType = ["grip", "klister"].includes(wax.category)
    ? `wax-canister--${wax.category}`
    : "";
  return `
    <div class="wax-canister ${packageType}" aria-hidden="true">
      <div class="wax-canister-label" style="background:linear-gradient(160deg, ${escapeHtml(wax.color || "#64748b")}, color-mix(in srgb, ${escapeHtml(wax.color || "#64748b")} 72%, #18181b));">
        <span class="text-[10px] font-black uppercase tracking-[0.2em]">${escapeHtml(wax.brand)}</span>
        <span class="text-3xl font-black tracking-tight">${escapeHtml(getWaxCode(wax) || wax.name.split(" ")[0])}</span>
        <span class="text-[9px] font-bold uppercase tracking-wider">${escapeHtml(wax.series || "")}</span>
      </div>
    </div>`;
}

function renderWaxDetailsButton(wax) {
  return `<button type="button" class="mt-3 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-light-blue-info" data-wax-details="${escapeHtml(wax.id)}">${escapeHtml(t("waxSuggestions.waxDetails"))}</button>`;
}

function openWaxDetails(id, trigger) {
  const wax = displayedWaxGroups.get(id);
  const dialog = $("waxDetailsDialog");
  const content = $("waxDetailsContent");
  if (!wax || !dialog || !content) return;
  waxDetailsTrigger = trigger;
  content.innerHTML = `
    <div class="space-y-4">
      <div class="wax-featured-content">
        ${renderWaxPackage(wax)}
        <div class="min-w-0 flex-1 space-y-2">
          <h3 class="break-words text-xl font-bold">${escapeHtml(wax.brand)} ${escapeHtml(getWaxFamilyName(wax))}</h3>
          <p class="text-sm text-off-white/70">${escapeHtml(t(wax.category === "grip" ? "waxSuggestions.gripWax" : wax.category === "klister" ? "waxSuggestions.klister" : wax.category === "liquid" ? "waxSuggestions.liquid" : "waxSuggestions.glideWax"))}</p>
          <p class="text-sm">${escapeHtml(t("waxSuggestions.snowRange"))} · ${escapeHtml(wax.tempRange)}</p>
          ${wax.ironTemp && !["grip", "klister", "liquid"].includes(wax.category) ? `<p class="text-sm">${escapeHtml(t("waxSuggestions.ironTemperature"))} · ${escapeHtml(wax.ironTemp)}</p>` : ""}
        </div>
      </div>
      ${wax.variants.map((variant) => `<div class="rounded-2xl border border-white/10 p-3">${renderWaxDetails({ ...variant, variants: [variant] })}</div>`).join("")}
    </div>`;
  dialog.showModal();
}

function initWaxDetailsDialog() {
  const dialog = $("waxDetailsDialog");
  $("recommendationList")?.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-wax-details]");
    if (trigger) openWaxDetails(trigger.dataset.waxDetails, trigger);
  });
  $("closeWaxDetailsBtn")?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog?.addEventListener("close", () => {
    waxDetailsTrigger?.focus();
    waxDetailsTrigger = null;
  });
}

function renderFeaturedWax(wax, index, temperature, allowNearest) {
  const familyName = getWaxFamilyName(wax);
  const range = parseWaxTemperatureRange(wax.tempRange);
  const isNearestFallback =
    allowNearest &&
    range &&
    (temperature < range.min || temperature > range.max);
function waxRangeStatus(wax, temperature, allowNearest, estimateRange) {
  const range = parseWaxTemperatureRange(wax.tempRange);
  if (!range) return "";
  const interval = estimateRange || { min: temperature, max: temperature };
  if (allowNearest && (interval.max < range.min || interval.min > range.max)) {
    return "nearest";
  }
  if (estimateRange && (range.min > interval.min || range.max < interval.max)) {
    return "partial";
  }
  return "";
}

function renderFeaturedWax(
  wax,
  index,
  temperature,
  allowNearest,
  estimateRange,
) {
  const codes = getWaxFamilyCodes(wax);
  const familyName = getWaxFamilyName(wax);
  const familySeries = [
    ...new Set(wax.variants.map((variant) => variant.series).filter(Boolean)),
  ];
  const status = waxRangeStatus(wax, temperature, allowNearest, estimateRange);
  const isNearestFallback = status === "nearest";
  return `
    <article class="wax-featured-card ${isNearestFallback ? "wax-featured-card--nearest" : ""}" style="--wax-color:${escapeHtml(wax.color || "#64748b")}">
      <div class="wax-featured-content">
        ${renderWaxPackage(wax)}
        <div class="wax-featured-copy min-w-0 flex-1">
          <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] ${isNearestFallback ? "text-amber-200" : "text-emerald-300"}">
            ${escapeHtml(t(isNearestFallback ? "waxSuggestions.nearestRange" : status === "partial" ? "waxSuggestions.partialRange" : "waxSuggestions.recommendedWax"))}
          </p>
          <h3 class="mt-1 break-words text-xl font-extrabold leading-tight text-off-white">
            ${escapeHtml(familyName)}
          </h3>
          ${
            selectedLocation?.label
              ? `<div class="mt-1.5 flex min-w-0 items-center gap-1 text-[11px] font-medium text-light-blue-info/70">
                  <span class="material-symbols-outlined shrink-0 text-[15px]">location_on</span>
                  <span class="truncate" title="${escapeHtml(selectedLocation.label)}">${escapeHtml(selectedLocation.label)}</span>
                </div>`
              : ""
          }
          <div class="mt-3 grid grid-cols-1 gap-2">
            <div class="min-w-0 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2">
              <span class="block whitespace-nowrap font-bold uppercase text-off-white/45" style="font-size:12px;letter-spacing:0">${escapeHtml(t("waxSuggestions.snowRange"))}</span>
              <span class="mt-0.5 block whitespace-nowrap text-sm font-extrabold leading-none text-off-white">${escapeHtml(wax.tempRange)}</span>
            </div>
            <div class="min-w-0 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2">
              <span class="block whitespace-nowrap font-bold uppercase text-off-white/45" style="font-size:12px;letter-spacing:0">${escapeHtml(t(["grip", "klister", "liquid"].includes(wax.category) ? "waxSuggestions.waxType" : "waxSuggestions.ironTemperature"))}</span>
              <span class="mt-0.5 block whitespace-nowrap text-sm font-extrabold leading-none text-off-white">${escapeHtml(getWaxCategoryLabel(wax))}</span>
            </div>
          </div>
          ${renderWaxDetailsButton(wax)}
        </div>
      </div>
    </article>`;
}

function renderAlternativeWax(
  wax,
  index,
  temperature,
  allowNearest,
  estimateRange,
) {
  const status = waxRangeStatus(wax, temperature, allowNearest, estimateRange);
  const isNearestFallback = status === "nearest";
  return `
          <article class="wax-alternative-card rounded-2xl border ${isNearestFallback ? "border-amber-300/25" : ""} p-3" style="--wax-color:${escapeHtml(wax.color || "#64748b")}">
            <div class="mb-2 flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider ${isNearestFallback ? "text-amber-200/70" : "text-off-white/50"}">${escapeHtml(t(isNearestFallback ? "waxSuggestions.nearestRange" : status === "partial" ? "waxSuggestions.partialRange" : "waxSuggestions.alternativeWax"))} ${index + 1}</span>
            </div>
            ${renderWaxDetails(wax)}
            ${renderWaxDetailsButton(wax)}
          </article>`;
}

function renderTemperatureChart(waxes, temperature, estimateRange, usesAirEstimate) {
  const ranges = waxes
    .map((wax) => ({ wax, range: parseWaxTemperatureRange(wax.tempRange) }))
    .filter(
      ({ wax, range }, index, all) =>
        range &&
        all.findIndex(
          (candidate) =>
            candidate.range &&
            candidate.wax.color === wax.color &&
            candidate.range.min === range.min &&
            candidate.range.max === range.max,
        ) === index,
    )
    .slice(0, 5);
  if (!ranges.length || !Number.isFinite(temperature)) return "";

  const center = Math.round(temperature / 2) * 2;
  const minimum = center - 4;
  const maximum = center + 4;
  const span = maximum - minimum;
  const toPercent = (value) => ((value - minimum) / span) * 100;
  const currentPosition = Math.min(100, Math.max(0, toPercent(temperature)));
  const ticks = Array.from({ length: 5 }, (_, index) => {
    const value = minimum + index * 2;
    return `<span>${escapeHtml(formatNumber(value, 0))}°</span>`;
  }).join("");

  return `
    <section class="temperature-panel">
      <div class="mb-1 flex items-center justify-between gap-3">
        <h3 class="text-xs font-extrabold uppercase tracking-[0.16em] text-off-white/55">${escapeHtml(t("waxSuggestions.temperatureRange"))}</h3>
        <span class="text-xs font-bold text-off-white/45">${escapeHtml(t(estimateRange ? "waxSuggestions.rangeMidpoint" : usesAirEstimate ? "waxSuggestions.airComparison" : "waxSuggestions.currentTemperature"))}</span>
      </div>
      <div class="temperature-chart">
        <div class="temperature-axis">${ticks}</div>
        <div class="space-y-2">
          ${ranges
            .map(({ wax, range }, index) => {
              const visibleMinimum = Math.max(minimum, range.min);
              const visibleMaximum = Math.min(maximum, range.max);
              if (visibleMaximum <= visibleMinimum) return "";
              const left = toPercent(visibleMinimum);
              const width = Math.min(
                100 - left,
                Math.max(1.5, toPercent(visibleMaximum) - left),
              );
              return `
                <div class="wax-range-track">
                  <div class="wax-range-bar" style="left:${left}%;width:${width}%;background:linear-gradient(90deg, ${escapeHtml(wax.color || "#64748b")}cc, ${escapeHtml(wax.color || "#64748b")});">
                    <span class="absolute inset-0 flex items-center px-3 text-xs font-extrabold text-white drop-shadow">${escapeHtml(getWaxFamilyCodes(wax)[0] || wax.name.split(" ")[0])} · ${escapeHtml(wax.tempRange)}</span>
                  </div>
                </div>`;
            })
            .join("")}
        </div>
        <div class="temperature-current" style="left:${currentPosition}%;">
          <span class="temperature-current-label">${escapeHtml(formatTemperature(temperature))}</span>
        </div>
      </div>
    </section>`;
}

function renderSkiRecommendation(recommendation, { isSelected = false } = {}) {
  if (!recommendation?.ski) return "";

  const { ski } = recommendation;
  const skiTitle = [ski.brand, ski.model || ski.name]
    .filter(Boolean)
    .filter((part, index, all) => index === 0 || part !== all[0])
    .join(" ");
  const serial = ski.serial || ski.number || "";

  return `
    <article class="rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.055] px-3.5 py-3">
      <div class="flex items-center gap-3">
        <span class="material-symbols-outlined shrink-0 text-2xl text-emerald-300" aria-hidden="true">downhill_skiing</span>
        <div class="min-w-0 flex-1">
        <p class="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-300">
          ${escapeHtml(t(isSelected ? "waxSuggestions.selectedSki" : "waxSuggestions.recommendedSki"))}
        </p>
        <p class="truncate text-base font-bold text-off-white">
          ${escapeHtml(skiTitle || skiName(ski))}
        </p>
        </div>
      </div>
      <div class="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
        <div class="flex items-center justify-between gap-3">
          <span class="shrink-0 text-xs font-medium text-light-blue-info/75">${escapeHtml(t("newSki.grindLabel"))}</span>
          <span class="truncate text-right text-xs font-bold text-off-white">${escapeHtml(ski.grind || "—")}</span>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span class="shrink-0 text-xs font-medium text-light-blue-info/75">${escapeHtml(t("card.skiNumberPrefix"))}</span>
          <span class="truncate text-right text-xs font-bold text-off-white">${escapeHtml(serial || "—")}</span>
        </div>
      </div>
    </article>`;
}

function renderRecommendations() {
  const subscription = getCachedSubscription();
  const selectedTime = getSelectedWeatherTime();
  const selectedWeather = getSelectedHourlyWeather(selectedTime);
  const snowTemperatureInput = $("entrySnowTemp");
  const airTemperatureInput = $("entryAirTemp");
  const manualSnowTemperature = snowTemperatureInput?.value.trim() || "";
  const manualAirTemperature = airTemperatureInput?.value.trim() || "";
  const forecastAirTemperature = selectedWeather?.temperature_2m;
  const precipitation =
    $("precipitationSelect")?.value ||
    getForecastPrecipitation(selectedWeather);
  const hasManualSnowTemperature = manualSnowTemperature !== "";
  const hasManualAirTemperature = manualAirTemperature !== "";
  const parsedManualSnowTemperature = Number(manualSnowTemperature);
  const parsedManualAirTemperature = Number(manualAirTemperature);
  const parsedForecastAirTemperature = Number(forecastAirTemperature);
  const hasValidManualAirTemperature =
    hasManualAirTemperature && Number.isFinite(parsedManualAirTemperature);
  const hasValidForecastAirTemperature = hasNumericValue(
    forecastAirTemperature,
  );
  const usesAirEstimate =
    !hasManualSnowTemperature &&
    (hasValidManualAirTemperature ||
      (!hasManualAirTemperature && hasValidForecastAirTemperature));
  const airTemperature = hasManualAirTemperature
    ? parsedManualAirTemperature
    : parsedForecastAirTemperature;
  const weatherTrend = calculateRecentWeatherTrend(
    weatherData?.daily,
    selectedTime,
  );
  const estimateRange =
    !hasManualSnowTemperature &&
    !hasManualAirTemperature &&
    hasValidForecastAirTemperature
      ? estimateSnowTemperatureRange(weatherData?.hourly, selectedTime)
      : null;
  const baseTemperature = hasManualSnowTemperature
    ? parsedManualSnowTemperature
    : hasManualAirTemperature
      ? parsedManualAirTemperature
      : applyWeatherTrendToAirEstimate(airTemperature, weatherTrend);
  const temperature = estimateRange
    ? (estimateRange.min + estimateRange.max) / 2
    : applyWaxConditionsToTemperature(baseTemperature, {
        snowType: $("snowSelect")?.value,
        precipitation,
        trackCondition: $("trackConditionSelect")?.value,
      });

  const recommendationList = $("recommendationList");
  if (!recommendationList) return;
  const recommendationPanel = $("recommendationPanel");
  recommendationPanel?.style.setProperty("--wax-color", "#64748b");
  $("locationMenuBtn")?.style.setProperty("color", "#64748b");
  const estimateContext = estimateRange
    ? t("waxSuggestions.snowEstimateRange", {
        min: formatNumber(estimateRange.min),
        max: formatNumber(estimateRange.max),
      })
    : usesAirEstimate
      ? t(hasManualAirTemperature
          ? "waxSuggestions.manualAirFallback"
          : "waxSuggestions.weatherEstimateFallback")
      : "";
  const forecastContext =
    (selectedLocation
      ? `<p class="text-xs font-medium text-light-blue-info">${escapeHtml(t("waxSuggestions.locationSelected", { location: selectedLocation.label }))}</p>`
      : "") +
    renderForecastContext(selectedTime, selectedWeather) +
    (estimateContext
      ? `<p class="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-xs text-amber-100/75">${escapeHtml(estimateContext)}</p>`
      : "");
  if (!Number.isFinite(temperature)) {
    recommendationList.innerHTML = `${forecastContext}<p class="text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.recommendationEmpty"))}</p>${
      selectedLocation
        ? ""
        : `<button id="chooseLocationBtn" type="button" class="rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white">${escapeHtml(t("waxSuggestions.locationTitle"))}</button>`
    }`;
    $("chooseLocationBtn")?.addEventListener("click", () => {
      $("locationMenuBtn")?.click();
    });
    return;
  }

  const conditions = {
    snowType: $("snowSelect")?.value,
    precipitation,
    trackCondition: $("trackConditionSelect")?.value,
  };
  const selectedSki = getSelectedSki();
  const skiRecommendation = selectedSki
    ? {
        ...getSkiRecommendations([selectedSki], temperature, conditions)[0],
        ski: selectedSki,
      }
    : getSkiRecommendations(getStoredSkis(), temperature, conditions)[0];
  const isClassic = skiIsClassic(skiRecommendation?.ski);
  const { glideWaxes: glideRecommendations, gripWaxes: gripRecommendations } =
    getWaxRecommendationSets(estimateRange || temperature, {
      classic: isClassic,
      preferredGripCategory: prefersKlister() ? "klister" : "grip",
      allowNearest: usesAirEstimate,
      limit: subscription.entitlements.maxWaxRecommendations,
    });

  const missingKinds = [];
  if (!glideRecommendations.length) {
    missingKinds.push(t("waxSuggestions.glideWax"));
  }
  if (isClassic && !gripRecommendations.length) {
    missingKinds.push(t("waxSuggestions.gripWax"));
  }
  const missingWaxMessage = missingKinds.length
    ? `
      <section class="rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 space-y-3">
        <div class="flex items-start gap-3">
          <span class="material-symbols-outlined shrink-0 text-amber-200">inventory_2</span>
          <div>
            <h2 class="text-sm font-bold text-off-white">${escapeHtml(t("waxSuggestions.noMatchingTitle"))}</h2>
            <p class="mt-1 text-xs leading-relaxed text-amber-100/70">${escapeHtml(estimateRange
              ? t("waxSuggestions.noMatchingWaxRange", { min: formatNumber(estimateRange.min), max: formatNumber(estimateRange.max), kind: missingKinds.join(" / ") })
              : t("waxSuggestions.noMatchingWax", { temperature, kind: missingKinds.join(" / ") }))}</p>
          </div>
        </div>
        <p class="text-xs leading-relaxed text-off-white/55">${escapeHtml(t("waxSuggestions.noMatchingHint"))}</p>
        <div class="grid grid-cols-1 gap-2">
          <a href="wax-library.html" class="flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20">
            <span class="material-symbols-outlined text-[19px]">inventory_2</span>
            <span>${escapeHtml(t("waxSuggestions.openWaxLibrary"))}</span>
          </a>
          <button id="reviewConditionsBtn" type="button" class="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-bold text-off-white/75">
            ${escapeHtml(t("waxSuggestions.reviewConditions"))}
          </button>
        </div>
      </section>`
    : "";

  const sections = isClassic
    ? [
        [
          t("waxSuggestions.glideWax"),
          groupEquivalentWaxRecommendations(glideRecommendations).slice(0, 12),
          "text-sky-300",
        ],
        [
          t("waxSuggestions.gripWax"),
          groupEquivalentWaxRecommendations(gripRecommendations).slice(0, 12),
          "text-amber-300",
        ],
      ]
    : [
        [
          null,
          groupEquivalentWaxRecommendations(glideRecommendations).slice(0, 12),
          "",
        ],
      ];
  const featuredWax = sections.find(([, waxes]) => waxes.length)?.[1][0];
  recommendationPanel?.style.setProperty(
    "--wax-color",
    featuredWax?.color || "#64748b",
  );
  $("locationMenuBtn")?.style.setProperty(
    "color",
    featuredWax?.color || "#64748b",
  );

  displayedWaxGroups.clear();
  for (const [, waxes] of sections) {
    for (const wax of waxes) displayedWaxGroups.set(String(wax.id), wax);
  }

  recommendationList.innerHTML =
    forecastContext +
    sections
      .filter(([, waxes]) => waxes.length)
      .map((section, sectionIndex) => [...section, sectionIndex === 0])
      .map(
        ([label, waxes, accentClass, showSkiRecommendation]) => `
        <div class="space-y-3">
          ${label ? `<p class="px-1 text-[9px] font-bold uppercase tracking-wider ${accentClass}">${escapeHtml(label)}</p>` : ""}
          ${renderFeaturedWax(waxes[0], 0, temperature, usesAirEstimate, estimateRange)}
          ${showSkiRecommendation ? renderSkiRecommendation(skiRecommendation, { isSelected: Boolean(selectedSki) }) : ""}
          ${
            waxes.length > 1
              ? `<div class="space-y-2">
                  <p class="px-1 text-[11px] font-bold uppercase tracking-wider text-off-white/50">${escapeHtml(t("waxSuggestions.alsoWorks"))}</p>
                  ${waxes
                    .slice(1, 2)
                    .map((wax, index) =>
                      renderAlternativeWax(
                        wax,
                        index + 1,
                        temperature,
                        usesAirEstimate,
                        estimateRange,
                      ),
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${renderTemperatureChart(waxes, temperature, estimateRange, usesAirEstimate)}
        </div>`,
      )
      .join("") +
    missingWaxMessage +
    (subscription.plan === "pro" ||
    (!glideRecommendations.length && !gripRecommendations.length)
      ? ""
      : `<a href="profile.html" class="flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4">
          <span class="material-symbols-outlined text-amber-300">workspace_premium</span>
          <span class="text-xs leading-relaxed text-off-white/60">${escapeHtml(t("subscription.suggestionLimited"))}</span>
        </a>`);
  $("reviewConditionsBtn")?.addEventListener("click", () => {
    $("toggleDetailsBtn")?.click();
  });
}

async function resolveLocationName(latitude, longitude, fallbackLabel) {
  try {
    const params = new URLSearchParams({
      lat: String(latitude),
      lon: String(longitude),
      format: "jsonv2",
      "accept-language": document.documentElement.lang || "de",
      zoom: "10",
      addressdetails: "1",
    });
    const result = await fetchJson(
      `https://nominatim.openstreetmap.org/reverse?${params}`,
      { headers: { Accept: "application/json" } },
    );
    const address = result.address || {};
    return (
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      result.name ||
      fallbackLabel
    );
  } catch (error) {
    console.warn("Ortsname konnte nicht ermittelt werden:", error);
    return fallbackLabel;
  }
}

async function chooseLocation(location, resolveName = false) {
  const requestId = ++locationRequestId;
  showLocationLoading();
  selectedLocation = location;
  saveLocation(location);
  weatherRequestId += 1;
  updateLocationConfirmationButton();
  weatherData = null;
  renderRecommendations();
  $("locationStatus").textContent = t("waxSuggestions.loadingWeather");
  renderLocationMarker(location);
  if (resolveName) {
    location = {
      ...location,
      label: await resolveLocationName(
        location.latitude,
        location.longitude,
        location.label,
      ),
    };
    if (requestId !== locationRequestId) return;
    selectedLocation = location;
    saveLocation(location);
    renderLocationMarker(location);
  }
  const weatherLocation = getSelectedWeatherLocation();
  if (weatherLocation) {
    await loadWeather(weatherLocation);
    if (selectedLocation === location) {
      $("locationStatus").textContent = t("waxSuggestions.locationSelected", {
        location: location.label,
      });
    }
  }
}

function renderPlaceResults(results) {
  const container = $("placeSearchResults");
  if (!results.length) {
    container.innerHTML = `<p class="rounded-xl bg-white/[0.04] p-3 text-xs text-off-white/55">${escapeHtml(t("waxSuggestions.noPlaces"))}</p>`;
    container.classList.remove("hidden");
    return;
  }

  container.innerHTML = results
    .map(
      (result, index) => `
        <button type="button" data-place-index="${index}"
          class="w-full rounded-xl bg-white/[0.04] px-3 py-2 text-left text-xs text-off-white/80">
          ${escapeHtml(result.display_name)}
        </button>`,
    )
    .join("");
  container.classList.remove("hidden");
  container.querySelectorAll("[data-place-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const result = results[Number(button.dataset.placeIndex)];
      if (!result) return;
      window.clearTimeout(placeSearchTimer);
      placeSearchRequestId += 1;
      container.classList.add("hidden");
      $("placeSearchInput").value = result.display_name;
      chooseLocation({
        latitude: result.latitude,
        longitude: result.longitude,
        label: result.display_name,
      });
    });
  });
}

function initListeners() {
  const placeSearchInput = $("placeSearchInput");
  const placeSearchResults = $("placeSearchResults");
  const runPlaceSearch = async (query) => {
    const requestId = ++placeSearchRequestId;
    if (!query) {
      $("locationStatus").textContent = t("waxSuggestions.enterLocation");
      return;
    }
    $("locationStatus").textContent = t("waxSuggestions.searchingPlaces");
    try {
      const results = await searchPlaces(
        query,
        document.documentElement.lang || "de",
      );
      if (
        requestId !== placeSearchRequestId ||
        placeSearchInput.value.trim() !== query
      ) {
        return;
      }
      renderPlaceResults(results);
      $("locationStatus").textContent = results.length
        ? t("waxSuggestions.choosePlace")
        : t("waxSuggestions.noPlaces");
    } catch (error) {
      if (requestId !== placeSearchRequestId) return;
      $("locationStatus").textContent =
        `${t("waxSuggestions.placeSearchError")} ${error.message}`;
      console.error("Ortssuche fehlgeschlagen:", error);
    }
  };

  placeSearchInput?.addEventListener("input", () => {
    window.clearTimeout(placeSearchTimer);
    const query = placeSearchInput.value.trim();
    placeSearchRequestId += 1;
    placeSearchResults.classList.add("hidden");
    if (query.length < 2) return;
    placeSearchTimer = window.setTimeout(() => {
      void runPlaceSearch(query);
    }, 400);
  });

  $("placeSearchForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(placeSearchTimer);
    const query = placeSearchInput.value.trim();
    if (!query) {
      $("locationStatus").textContent = t("waxSuggestions.enterLocation");
      return;
    }
    void runPlaceSearch(query);
  });

  const requestCurrentLocation = () => {
    const requestId = ++locationRequestId;
    showLocationLoading();
    const geolocation = globalThis.navigator?.geolocation;
    if (!geolocation) {
      $("locationStatus").textContent = t(
        "waxSuggestions.geolocationUnavailable",
      );
      finishInitialLocationLoading();
      return;
    }

    $("locationStatus").textContent = t("waxSuggestions.locating");
    geolocation.getCurrentPosition(
      ({ coords }) => {
        if (requestId !== locationRequestId) return;
        chooseLocation(
          {
            latitude: coords.latitude,
            longitude: coords.longitude,
            label: t("waxSuggestions.myLocation"),
          },
          true,
        );
      },
      (error) => {
        if (requestId !== locationRequestId) return;
        const key =
          error.code === error.PERMISSION_DENIED
            ? "waxSuggestions.locationDenied"
            : error.code === error.TIMEOUT
              ? "waxSuggestions.locationTimeout"
              : "waxSuggestions.locationError";
        $("locationStatus").textContent = t(key);
        finishInitialLocationLoading();
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };

  $("useCurrentLocationBtn")?.addEventListener("click", requestCurrentLocation);

  const setLocationPanelOpen = (open) => {
    $("locationPanel")?.classList.toggle("hidden", !open);
    $("locationMenuBtn")?.setAttribute("aria-expanded", String(open));
    if (open) {
      window.setTimeout(() => map?.invalidateSize?.(), 0);
      $("placeSearchInput")?.focus();
    }
  };
  $("locationMenuBtn")?.addEventListener("click", () => {
    setLocationPanelOpen(
      $("locationPanel")?.classList.contains("hidden") ?? true,
    );
  });
  $("closeLocationPanelBtn")?.addEventListener("click", () =>
    setLocationPanelOpen(false),
  );
  $("applyLocationSelectionBtn")?.addEventListener("click", () =>
    setLocationPanelOpen(false),
  );

  $("recommendationInfoBtn")?.addEventListener("click", () => {
    const panel = $("recommendationInfoPanel");
    if (!panel) return;
    const shouldOpen = panel.classList.contains("hidden");
    panel.classList.toggle("hidden", !shouldOpen);
    $("recommendationInfoBtn")?.setAttribute(
      "aria-expanded",
      String(shouldOpen),
    );
  });

  const conditionInputIds = [
    "entrySnowTemp",
    "entryAirTemp",
    "snowSelect",
    "trackConditionSelect",
    "precipitationSelect",
    "skiSelect",
  ];
  let conditionDraftValues = null;
  const setConditionsModalOpen = (open) => {
    const modal = $("recommendationConditionsModal");
    modal?.classList.toggle("hidden", !open);
    $("toggleDetailsBtn")?.setAttribute("aria-expanded", String(open));
    $("toggleDetailsBtn")?.classList.toggle("text-emerald-400", open);
    if (open) {
      window.skiBaseSkeleton?.show(modal);
      window.setTimeout(() => window.skiBaseSkeleton?.hide(modal, 40), 220);
      conditionDraftValues = Object.fromEntries(
        conditionInputIds.map((id) => [id, $(id)?.value ?? ""]),
      );
      $("entrySnowTemp")?.focus();
    }
  };
  const cancelConditionsModal = () => {
    if (conditionDraftValues) {
      for (const id of conditionInputIds) {
        const input = $(id);
        if (input) input.value = conditionDraftValues[id];
      }
      renderRecommendations();
    }
    conditionDraftValues = null;
    setConditionsModalOpen(false);
  };
  $("toggleDetailsBtn")?.addEventListener("click", () =>
    setConditionsModalOpen(true),
  );
  $("closeConditionsModalBtn")?.addEventListener(
    "click",
    cancelConditionsModal,
  );
  $("applyConditionsBtn")?.addEventListener("click", () => {
    renderRecommendations();
    conditionDraftValues = null;
    setConditionsModalOpen(false);
  });
  $("recommendationConditionsModal")?.addEventListener("click", (event) => {
    if (event.target === $("recommendationConditionsModal")) {
      cancelConditionsModal();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      !$("recommendationConditionsModal")?.classList.contains("hidden")
    ) {
      cancelConditionsModal();
      $("toggleDetailsBtn")?.focus();
    }
  });

  conditionInputIds.forEach((id) => {
    $(id)?.addEventListener("input", renderRecommendations);
    $(id)?.addEventListener("change", renderRecommendations);
  });

  ["weatherDate", "weatherTime"].forEach((id) => {
    $(id)?.addEventListener("input", () => {
      weatherSelectionTouched = true;
      updateLocationConfirmationButton();
      renderRecommendations();
    });
    $(id)?.addEventListener("change", () => {
      weatherSelectionTouched = true;
      const selectedTime = getSelectedWeatherTime();
      if (selectedTime) setSelectedWeatherTime(selectedTime);
      updateLocationConfirmationButton();
      renderRecommendations();
    });
  });
  updateLocationConfirmationButton();

  if (!automaticLocationRequested) {
    automaticLocationRequested = true;
    const storedLocation = getStoredLocation();
    if (storedLocation) chooseLocation(storedLocation);
    else requestCurrentLocation();
  }
}

async function initWaxSuggestionsPage() {
  initI18n();
  initWaxDetailsDialog();
  refreshSkiOptions();
  setSnowTypeOptions($("snowSelect"));
  setSelectOptions(
    $("trackConditionSelect"),
    TRACK_CONDITION_TYPES,
    translateTrackCondition,
  );
  setSelectOptions(
    $("precipitationSelect"),
    PRECIPITATION_TYPES,
    translatePrecipitation,
  );
  initializeMap();
  initListeners();
  await getSubscription();
  renderRecommendations();
  window.addEventListener("skibase:languagechange", () => {
    refreshSkiOptions();
    setSnowTypeOptions($("snowSelect"));
    setSelectOptions(
      $("trackConditionSelect"),
      TRACK_CONDITION_TYPES,
      translateTrackCondition,
    );
    setSelectOptions(
      $("precipitationSelect"),
      PRECIPITATION_TYPES,
      translatePrecipitation,
    );
    renderRecommendations();
  });
  if (typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new Event("skibase:content-ready"));
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWaxSuggestionsPage);
} else {
  initWaxSuggestionsPage();
}
