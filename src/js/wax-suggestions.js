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

import { initI18n, t } from "./lang/lang.js";
import {
  PRECIPITATION_TYPES,
  SNOW_TYPE_GROUPS,
  TRACK_CONDITION_TYPES,
  translatePrecipitation,
  translateSnowType,
  translateTrackCondition,
} from "./data/conditions-catalog.js";
import { WAX_CATALOG } from "./data/wax-catalog.js";
import {
  applyWeatherTrendToAirEstimate,
  applyWaxConditionsToTemperature,
  calculateRecentWeatherTrend,
  getWaxRecommendationSets,
  groupEquivalentWaxRecommendations,
  parseWaxTemperatureRange,
} from "./data/wax-recommendations.js";
import {
  OPEN_METEO_MODELS,
  analyzeMultiModelSnow,
  analyzeSnowAvailability,
  estimateSnowTemperatureRange,
  normalizeMultiModelWeather,
  parseBrightSkySources,
  parseBrightSkyStations,
  parseBrightSkyWeatherSnowDepth,
  parseGeoSphereStations,
  parseMeteoSwissCsvMeasurement,
  parseMeteoSwissStacItems,
  selectNearestGeoSphereStations,
} from "./data/snow-temperature.js";
import { getStoredSkis } from "./data/ski-storage.js";
import { getSkiRecommendations } from "./data/ski-recommendations.js";
import { searchPlaces } from "./data/place-search.js";
import { escapeHtml } from "./utils/dom.js";
import { normalizeHexColor } from "./utils/colors.js";
import { getCachedSubscription, getSubscription } from "./data/subscription.js";
import { apiUrl } from "./utils/api-url.js";

const DEFAULT_MAP_CENTER = [50.5, 10.5];
const LOCATION_STORAGE_KEY = "skibase_wax_suggestions_location";
const WAX_TAB_STORAGE_KEY = "skibase_wax_suggestions_tab";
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
let stationData = null;
let weatherRequestId = 0;
let weatherSelectionTouched = false;
let showRecommendationsWithoutSnow = false;
let automaticLocationRequested = false;
let temperatureChartScale = null;
let activeTemperatureDrag = null;
let temperatureRenderFrame = null;
let locationLoadingStartedAt = performance.now();
let minimumLoaderTimer = 0;
const MINIMUM_LOCATION_LOADER_MS = 1200;

function getStoredWaxTab() {
  try {
    return localStorage.getItem(WAX_TAB_STORAGE_KEY) === "glide"
      ? "glide"
      : "grip";
  } catch {
    return "grip";
  }
}

function saveWaxTab(tab) {
  try {
    localStorage.setItem(
      WAX_TAB_STORAGE_KEY,
      tab === "glide" ? "glide" : "grip",
    );
  } catch {
    // Ignore storage errors (e.g. private mode).
  }
}

const $ = (id) => document.getElementById(id);
const displayedWaxGroups = new Map();
let waxDetailsTrigger = null;
let activeWaxTab = getStoredWaxTab();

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
    map = window.L.map(mapElement, {
      scrollWheelZoom: true,
      touchZoom: true,
      doubleClickZoom: true,
    }).setView(DEFAULT_MAP_CENTER, 6);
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

let geoSphereMetadataCache = null;

function getCustomElevation() {
  const raw = $("locationElevation")?.value?.trim() ?? "";
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 6000) return null;
  return Math.round(value);
}

async function fetchBrightSkyStations(latitude, longitude) {
  if (
    latitude < 46.5 ||
    latitude > 55.5 ||
    longitude < 5.0 ||
    longitude > 16.0
  ) {
    return null;
  }
  try {
    const params = new URLSearchParams({
      lat: String(latitude),
      lon: String(longitude),
      max_dist: "50000",
    });
    const [currentResult, sourcesResult] = await Promise.allSettled([
      fetchJson(
        `https://api.brightsky.dev/current_weather?${params}`,
        {},
        5000,
      ),
      fetchJson(`https://api.brightsky.dev/sources?${params}`, {}, 5000),
    ]);
    const currentData =
      currentResult.status === "fulfilled" ? currentResult.value : null;
    const sourcesData =
      sourcesResult.status === "fulfilled" ? sourcesResult.value : null;

    const parsed = parseBrightSkyStations(currentData, 5);
    const mergedStations = parseBrightSkySources(
      sourcesData,
      parsed?.stations || [],
      10,
    );
    if (!parsed && !mergedStations.length) return null;

    const result = {
      provider: "DWD",
      stations: mergedStations,
      primaryStationName:
        parsed?.primaryStationName || mergedStations[0]?.name || null,
      measuredTemperature: parsed?.measuredTemperature ?? null,
      measuredSnowDepthCm: parsed?.measuredSnowDepthCm ?? null,
    };

    if (result.measuredSnowDepthCm === null) {
      try {
        const today = new Date().toISOString().slice(0, 10);
        const weatherParams = new URLSearchParams({
          lat: String(latitude),
          lon: String(longitude),
          date: today,
          max_dist: "50000",
        });
        const hourlyData = await fetchJson(
          `https://api.brightsky.dev/weather?${weatherParams}`,
          {},
          5000,
        );
        const snowDepthCm = parseBrightSkyWeatherSnowDepth(hourlyData);
        if (snowDepthCm !== null) {
          result.measuredSnowDepthCm = snowDepthCm;
        }
      } catch {
        // Ignore fallback snow-sensor lookup failures.
      }
    }
    return result;
  } catch {
    return null;
  }
}

async function fetchGeoSphereStations(latitude, longitude) {
  if (
    latitude < 46.2 ||
    latitude > 49.2 ||
    longitude < 9.4 ||
    longitude > 17.3
  ) {
    return null;
  }
  try {
    if (!geoSphereMetadataCache) {
      geoSphereMetadataCache = await fetchJson(
        "https://dataset.api.hub.geosphere.at/v1/station/current/tawes-v1-10min/metadata",
        {},
        5000,
      );
    }
    const nearest = selectNearestGeoSphereStations(
      geoSphereMetadataCache,
      latitude,
      longitude,
      50,
      5,
    );
    if (!nearest.length) return null;

    const params = new URLSearchParams({
      station_ids: nearest.map((s) => s.id).join(","),
      parameters: "TL,SCHNEE",
    });
    const tawesData = await fetchJson(
      `https://dataset.api.hub.geosphere.at/v1/station/current/tawes-v1-10min?${params}`,
      {},
      5000,
    );
    return parseGeoSphereStations(tawesData, nearest);
  } catch {
    return null;
  }
}

async function fetchMeteoSwissStations(latitude, longitude) {
  if (
    latitude < 45.7 ||
    latitude > 47.9 ||
    longitude < 5.8 ||
    longitude > 10.6
  ) {
    return null;
  }
  try {
    const bbox = [
      longitude - 0.5,
      latitude - 0.5,
      longitude + 0.5,
      latitude + 0.5,
    ].join(",");
    const stacData = await fetchJson(
      `https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-smn/items?bbox=${bbox}&limit=25`,
      {},
      5000,
    );
    const parsed = parseMeteoSwissStacItems(
      stacData,
      latitude,
      longitude,
      50,
      5,
    );
    if (!parsed) return null;

    const csvUrl = parsed.stations[0]?.csvUrl;
    if (csvUrl) {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 5000);
        const csvResponse = await fetch(csvUrl, { signal: controller.signal });
        window.clearTimeout(timer);
        if (csvResponse.ok) {
          const measurement = parseMeteoSwissCsvMeasurement(
            await csvResponse.text(),
          );
          if (measurement) {
            parsed.measuredTemperature = measurement.measuredTemperature;
            parsed.measuredSnowDepthCm = measurement.measuredSnowDepthCm;
          }
        }
      } catch {
        // Ignore CSV measurement fetch failures.
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

async function fetchFrostStations(latitude, longitude) {
  if (latitude < 55.0 || longitude < 4.0) return null;
  try {
    const params = new URLSearchParams({
      lat: String(latitude),
      lon: String(longitude),
    });
    const data = await fetchJson(
      apiUrl(`/api/weather/frost?${params}`),
      {},
      5000,
    );
    if (!data?.configured || !data?.stations?.length) return null;
    return data;
  } catch {
    return null;
  }
}

async function fetchAllNearbyStations(latitude, longitude) {
  const results = await Promise.all([
    fetchBrightSkyStations(latitude, longitude),
    fetchGeoSphereStations(latitude, longitude),
    fetchMeteoSwissStations(latitude, longitude),
    fetchFrostStations(latitude, longitude),
  ]);
  const valid = results.filter((entry) => entry && entry.stations?.length);
  if (!valid.length) return null;

  const mergedStations = valid
    .flatMap((entry) =>
      entry.stations.map((station) => ({
        ...station,
        provider: entry.provider || "",
      })),
    )
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    .slice(0, 5);

  const measuredSnowEntry = valid.find(
    (entry) =>
      entry.measuredSnowDepthCm !== null &&
      entry.measuredSnowDepthCm !== undefined,
  );
  const measuredTempEntry = valid.find(
    (entry) =>
      entry.measuredTemperature !== null &&
      entry.measuredTemperature !== undefined,
  );

  return {
    stations: mergedStations,
    providers: [
      ...new Set(valid.map((entry) => entry.provider).filter(Boolean)),
    ],
    measuredSnowDepthCm: measuredSnowEntry?.measuredSnowDepthCm ?? null,
    measuredTemperature: measuredTempEntry?.measuredTemperature ?? null,
  };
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
    models: OPEN_METEO_MODELS.join(","),
    past_days: "10",
    forecast_days: "16",
    timezone: "auto",
    wind_speed_unit: "ms",
  });
  const customElevation = getCustomElevation();
  if (customElevation !== null) {
    params.set("elevation", String(customElevation));
  }

  try {
    const [rawWeather, stations] = await Promise.all([
      fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`),
      fetchAllNearbyStations(location.point.lat, location.point.lon),
    ]);
    if (requestId !== weatherRequestId) return;
    const data = normalizeMultiModelWeather(rawWeather);
    weatherData = data;
    stationData = stations;
    if (
      $("locationElevation") &&
      Number.isFinite(Number(data?.elevation)) &&
      customElevation === null
    ) {
      $("locationElevation").placeholder =
        `${Math.round(Number(data.elevation))} m`;
    }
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
    stationData = null;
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

function isLightHexColor(color) {
  const hex = String(color || "")
    .trim()
    .replace(/^#/, "");
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex)) return false;
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.68;
}

function renderWaxPackage(wax) {
  const packageType = ["grip", "klister"].includes(wax.category)
    ? `wax-canister--${wax.category}`
    : "";
  const color = wax.color || "#64748b";
  const isLight = isLightHexColor(color);
  const labelCode = getWaxCode(wax) || wax.name.split(" ")[0];
  const codeSizeClass =
    labelCode.length >= 7
      ? "text-base"
      : labelCode.length >= 5
        ? "text-2xl"
        : "text-3xl";
  const brandLower = String(wax.brand || "").toLowerCase();
  const isGlideBox = !["grip", "klister", "liquid"].includes(wax.category);

  if (isGlideBox && brandLower === "swix") {
    const match = labelCode.match(/^([A-Z]+)(\d+[A-Z0-9]*)$/i);
    const prefix = match ? match[1] : labelCode;
    const suffix = match ? match[2] : "";
    const suffixStroke = isLight
      ? "-webkit-text-stroke:0.6px rgba(15,23,42,0.35);paint-order:stroke fill;"
      : "";
    return `
    <div class="wax-canister ${packageType}" aria-hidden="true">
      <div class="wax-canister-label" style="background:#ffffff;color:#1e293b;padding:0.55rem 0 0;">
        <div class="flex flex-col items-center px-1.5">
          <span class="text-[9px] font-black uppercase tracking-[0.22em] text-zinc-500">SWIX</span>
          <span class="text-[7px] font-bold uppercase tracking-wider text-zinc-400">${escapeHtml(wax.series || "PRO")}</span>
        </div>
        <div class="flex items-baseline justify-center px-1 leading-none">
          <span class="${codeSizeClass} font-black tracking-tight text-zinc-600">${escapeHtml(prefix)}</span>${suffix ? `<span class="${codeSizeClass} font-black tracking-tight" style="color:${escapeHtml(color)};${suffixStroke}">${escapeHtml(suffix)}</span>` : ""}
        </div>
        <div class="relative w-full h-12 shrink-0 overflow-hidden">
          <svg viewBox="0 0 100 44" preserveAspectRatio="none" class="block h-full w-full">
            <polygon points="0,44 0,31 20,20 35,28 63,5 84,22 100,14 100,44" fill="${escapeHtml(color)}" />
            <polyline points="0,31 20,20 35,28 63,5 84,22 100,14" fill="none" stroke="#64748b" stroke-width="2.6" stroke-linejoin="round" />
          </svg>
          <span class="absolute bottom-1.5 left-1.5 rounded-full bg-zinc-700/95 px-1.5 py-0.5 text-[7px] font-extrabold text-white shadow-sm">${escapeHtml(wax.tempRange || "")}</span>
        </div>
      </div>
    </div>`;
  }

  if (isGlideBox && brandLower === "toko") {
    const headerText = isLight ? "#18181b" : "#ffffff";
    return `
    <div class="wax-canister ${packageType}" aria-hidden="true">
      <div class="wax-canister-label" style="background:repeating-linear-gradient(-25deg, color-mix(in srgb, ${escapeHtml(color)} 14%, #ffffff) 0 3px, #ffffff 3px 7px);color:#18181b;padding:0;justify-content:space-between;">
        <div style="width:100%;padding:5px 4px 4px;text-align:center;background:${escapeHtml(color)};color:${headerText};flex-shrink:0;">
          <span style="display:block;font-size:10px;font-weight:900;letter-spacing:0.16em;line-height:1.1;text-transform:uppercase;">TOKO</span>
          <span style="display:inline-block;margin-top:2px;border-radius:3px;background:#18181b;color:#ffffff;padding:1px 5px;font-size:6px;font-weight:800;letter-spacing:0.08em;line-height:1.2;text-transform:uppercase;white-space:nowrap;">HOT WAX</span>
        </div>
        <div style="display:flex;flex:1 1 auto;width:100%;min-height:0;flex-direction:column;align-items:center;justify-content:center;padding:2px 5px;overflow:hidden;">
          <span class="max-w-full truncate font-extrabold uppercase tracking-wide" style="font-size:7px;line-height:1.2;color:#52525b;">${escapeHtml(wax.series || "Performance")}</span>
          <span class="${codeSizeClass} mt-0.5 max-w-full truncate font-black tracking-tight" style="color:#18181b;line-height:1.05;">${escapeHtml(labelCode)}</span>
        </div>
        <div class="truncate" style="width:100%;background:#18181b;color:#ffffff;padding:3px 4px;text-align:center;font-size:7px;font-weight:800;line-height:1.2;flex-shrink:0;">
          ${escapeHtml(wax.tempRange || "")}
        </div>
      </div>
    </div>`;
  }

  const textColor = isLight ? "#18181b" : "#ffffff";
  const bgEnd = isLight
    ? `color-mix(in srgb, ${escapeHtml(color)} 82%, #cbd5e1)`
    : `color-mix(in srgb, ${escapeHtml(color)} 72%, #18181b)`;
  return `
    <div class="wax-canister ${packageType}" aria-hidden="true">
      <div class="wax-canister-label" style="color:${textColor};background:linear-gradient(160deg, ${escapeHtml(color)}, ${bgEnd});">
        <span class="text-[10px] font-black uppercase tracking-[0.2em]">${escapeHtml(wax.brand)}</span>
        <span class="${codeSizeClass} max-w-full truncate font-black tracking-tight">${escapeHtml(labelCode)}</span>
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
    const tabBtn = event.target.closest("[data-wax-tab]");
    if (tabBtn?.dataset?.waxTab) {
      activeWaxTab = tabBtn.dataset.waxTab === "glide" ? "glide" : "grip";
      saveWaxTab(activeWaxTab);
      renderRecommendations();
      return;
    }
    const openConditionsBtn = event.target.closest("[data-open-conditions]");
    if (openConditionsBtn?.dataset?.openConditions !== undefined) {
      $("toggleDetailsBtn")?.click();
      return;
    }
    const openLocationBtn = event.target.closest("[data-open-location]");
    if (openLocationBtn?.dataset?.openLocation !== undefined) {
      $("locationMenuBtn")?.click();
      return;
    }
    const trigger = event.target.closest("[data-wax-details]");
    if (trigger?.dataset?.waxDetails) {
      openWaxDetails(trigger.dataset.waxDetails, trigger);
    }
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
  const familyName = getWaxFamilyName(wax);
  const familySeries = [
    ...new Set(wax.variants.map((variant) => variant.series).filter(Boolean)),
  ];
  const status = waxRangeStatus(wax, temperature, allowNearest, estimateRange);
  const isNearestFallback = status === "nearest";
  const subtitleParts = [
    wax.brand,
    familySeries.length ? familySeries.join(" / ") : getWaxCategoryLabel(wax),
  ].filter(Boolean);

  return `
    <article class="wax-featured-card cursor-pointer ${isNearestFallback ? "wax-featured-card--nearest" : ""}" style="--wax-color:${escapeHtml(wax.color || "#64748b")}" data-wax-details="${escapeHtml(wax.id)}">
      <div class="flex flex-col items-center text-center">
        <div class="my-1 flex justify-center">
          ${renderWaxPackage(wax)}
        </div>
        <div class="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1">
          <span class="text-[11px] font-extrabold uppercase tracking-[0.14em] ${isNearestFallback ? "text-amber-200" : "text-emerald-300"}">
            ${escapeHtml(t(isNearestFallback ? "waxSuggestions.nearestRange" : status === "partial" ? "waxSuggestions.partialRange" : "waxSuggestions.recommendedWax"))}
          </span>
        </div>
        <h3 class="mt-2 break-words text-2xl font-extrabold tracking-tight text-off-white">
          ${escapeHtml(familyName)}
        </h3>
        <p class="text-xs font-medium text-off-white/60" style="margin-top:0.25rem">
          ${escapeHtml(subtitleParts.join(" · "))}
        </p>
        <div class="grid w-full grid-cols-2 gap-2.5 text-left" style="margin-top:1.25rem">
          <div class="min-w-0 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2">
            <span class="block truncate text-[10px] font-bold uppercase tracking-wider text-off-white/45">${escapeHtml(t("waxSuggestions.snowRange"))}</span>
            <span class="mt-0.5 block truncate text-xs font-extrabold text-off-white">${escapeHtml(wax.tempRange)}</span>
          </div>
          <div class="min-w-0 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2">
            <span class="block truncate text-[10px] font-bold uppercase tracking-wider text-off-white/45">${escapeHtml(t(["grip", "klister", "liquid"].includes(wax.category) ? "waxSuggestions.waxType" : "waxSuggestions.ironTemperature"))}</span>
            <span class="mt-0.5 block truncate text-xs font-extrabold text-off-white">${escapeHtml(getWaxCategoryLabel(wax))}</span>
          </div>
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
  const code = getWaxFamilyCodes(wax)[0] || getWaxFamilyName(wax);
  return `
    <button type="button" data-wax-details="${escapeHtml(wax.id)}"
      class="wax-alternative-card border ${isNearestFallback ? "border-amber-300/25" : ""} text-left transition-transform active:scale-95"
      style="--wax-color:${escapeHtml(wax.color || "#64748b")}">
      <div class="wax-mini-package" aria-hidden="true">
        ${renderWaxPackage(wax)}
      </div>
      <div class="min-w-0 flex-1">
        <p class="truncate text-xs font-extrabold text-off-white">${escapeHtml(code)}</p>
        <p class="truncate text-[10px] font-medium text-off-white/55">${escapeHtml(wax.brand)}</p>
      </div>
      <span class="material-symbols-outlined shrink-0 text-[16px] text-off-white/40" aria-hidden="true">chevron_right</span>
    </button>`;
}

function getHourlyWeatherIcon(weatherCode, precipitation) {
  const code = Number(weatherCode);
  if (RAIN_WEATHER_CODES.has(code)) return "rainy";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "weather_snowy";
  if ([1, 2, 3, 45, 48].includes(code)) return "cloud";
  if (Number(precipitation) > 0.1) return "weather_snowy";
  return "wb_sunny";
}

function renderHourlyWaxTimeline({
  selectedTime,
  isClassic,
  activeTab,
  conditions,
  subscription,
}) {
  const hourly = weatherData?.hourly;
  if (!hourly?.time?.length || !selectedTime) return "";
  const startIndex = hourly.time.indexOf(selectedTime);
  if (startIndex < 0) return "";

  const entries = [];
  const count = Math.min(7, hourly.time.length - startIndex);
  for (let offset = 0; offset < count; offset += 1) {
    const idx = startIndex + offset;
    const timeStr = hourly.time[idx];
    const airTemp = Number(hourly.temperature_2m?.[idx]);
    if (!Number.isFinite(airTemp)) continue;

    const hourWeather = {
      precipitation: hourly.precipitation?.[idx],
      snowfall: hourly.snowfall?.[idx],
      weather_code: hourly.weather_code?.[idx],
    };
    const precip =
      $("precipitationSelect")?.value || getForecastPrecipitation(hourWeather);
    const hourConditions = { ...conditions, precipitation: precip };
    const effectiveTemp = applyWaxConditionsToTemperature(
      airTemp,
      hourConditions,
    );
    const sets = getWaxRecommendationSets(effectiveTemp, {
      classic: true,
      preferredGripCategory: prefersKlister() ? "klister" : "grip",
      allowNearest: true,
      conditions: hourConditions,
      limit: subscription.entitlements.maxWaxRecommendations,
    });
    const list = activeTab === "grip" ? sets.gripWaxes : sets.glideWaxes;
    const grouped = groupEquivalentWaxRecommendations(list);
    const topWax = grouped[0] || null;
    entries.push({
      label: offset === 0 ? "Jetzt" : timeStr.slice(11, 16),
      temp: airTemp,
      icon: getHourlyWeatherIcon(
        hourly.weather_code?.[idx],
        hourly.precipitation?.[idx],
      ),
      wax: topWax,
      code: topWax
        ? getWaxFamilyCodes(topWax)[0] || topWax.name.split(" ")[0]
        : "—",
    });
  }

  if (entries.length < 2) return "";
  const firstCode = entries[0]?.code;
  const nextChange = entries.find(
    (entry, idx) => idx > 0 && entry.code !== firstCode && entry.code !== "—",
  );

  return `
    <section class="wax-hourly-panel space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-[11px] font-extrabold uppercase tracking-[0.14em] text-off-white/55">Kommende Stunden</h3>
        ${
          nextChange
            ? `<span class="text-[11px] font-bold text-sky-300">${escapeHtml(nextChange.code)} ab ${escapeHtml(nextChange.label)}</span>`
            : ""
        }
      </div>
      <div class="wax-hourly-grid">
        ${entries
          .map((entry) => {
            const barColor = entry.wax?.color || "#475569";
            const isLight = isLightHexColor(barColor);
            const barStyle = `background-color:${escapeHtml(barColor)};color:${isLight ? "#18181b" : "#ffffff"};${isLight ? "text-shadow:none;" : ""}${entry.code.length >= 6 ? "font-size:0.56rem;" : ""}`;
            return `
          <div class="flex flex-col items-center gap-1 text-center">
            <span class="text-[10px] font-semibold text-off-white/50">${escapeHtml(entry.label)}</span>
            <span class="material-symbols-outlined text-[16px] text-off-white/65" aria-hidden="true">${escapeHtml(entry.icon)}</span>
            <span class="text-xs font-bold text-off-white">${escapeHtml(formatTemperature(entry.temp))}</span>
            <div class="wax-hourly-bar w-full" title="${escapeHtml(entry.code)}" style="${barStyle}">
              ${escapeHtml(entry.code)}
            </div>
          </div>`;
          })
          .join("")}
      </div>
    </section>`;
}

function renderTemperatureChart(
  waxes,
  temperature,
  { estimateRange = null, usesAirEstimate = false } = {},
) {
  if (!Number.isFinite(temperature)) return "";

  if (
    !temperatureChartScale ||
    temperature < temperatureChartScale.minimum ||
    temperature > temperatureChartScale.maximum
  ) {
    const center = Math.round(temperature / 2) * 2;
    temperatureChartScale = {
      minimum: center - 4,
      maximum: center + 4,
    };
  }
  const { minimum, maximum } = temperatureChartScale;
  const span = maximum - minimum;
  const ranges = waxes
    .map((wax) => ({ wax, range: parseWaxTemperatureRange(wax.tempRange) }))
    .filter(
      ({ wax, range }, index, all) =>
        range &&
        range.max >= minimum &&
        range.min <= maximum &&
        all.findIndex(
          (candidate) =>
            candidate.range &&
            candidate.wax.color === wax.color &&
            candidate.range.min === range.min &&
            candidate.range.max === range.max,
        ) === index,
    )
    .slice(0, 5);

  const toPercent = (value) => ((value - minimum) / span) * 100;
  const currentPosition = Math.min(100, Math.max(0, toPercent(temperature)));
  const ticks = Array.from({ length: 5 }, (_, index) => {
    const value = minimum + index * 2;
    return `<span>${escapeHtml(formatNumber(value, 1))}°</span>`;
  }).join("");

  return `
    <section class="temperature-panel">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-[11px] font-extrabold uppercase tracking-[0.14em] text-off-white/55">${escapeHtml(t("waxSuggestions.temperatureRange"))}</h3>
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
              const barColor = wax.color || "#64748b";
              const isLight = isLightHexColor(barColor);
              return `
                <div class="wax-range-track">
                  <div class="wax-range-bar" style="left:${left}%;width:${width}%;background:linear-gradient(90deg, ${escapeHtml(barColor)}cc, ${escapeHtml(barColor)});">
                    <span class="absolute inset-0 flex items-center px-3 text-xs font-extrabold ${isLight ? "text-zinc-900" : "text-white drop-shadow"}">${escapeHtml(getWaxCode(wax) || wax.name.split(" ")[0])} · ${escapeHtml(wax.tempRange)}</span>
                  </div>
                </div>`;
            })
            .join("")}
        </div>
        <input
          class="temperature-slider"
          type="range"
          min="${minimum}"
          max="${maximum}"
          step="0.1"
          value="${temperature}"
          aria-label="${escapeHtml(t("waxSuggestions.currentTemperature"))}"
        />
        <div class="temperature-current" style="left:${currentPosition}%;">
          <span class="temperature-current-label">${escapeHtml(formatTemperature(temperature))}</span>
        </div>
      </div>
    </section>`;
}


function updateTemperatureScaleForValue(temperature, position) {
  if (!temperatureChartScale) {
    const center = Math.round(temperature / 2) * 2;
    temperatureChartScale = {
      minimum: center - 4,
      maximum: center + 4,
    };
  }

  const span = temperatureChartScale.maximum - temperatureChartScale.minimum;
  const currentPosition =
    position ?? (temperature - temperatureChartScale.minimum) / span;
  const targetPosition = Math.min(0.9, Math.max(0.1, currentPosition));
  if (targetPosition === currentPosition) return;

  const shift =
    temperature -
    (temperatureChartScale.minimum + targetPosition * span);
  temperatureChartScale = {
    minimum: temperatureChartScale.minimum + shift,
    maximum: temperatureChartScale.maximum + shift,
  };
}

function setManualSnowTemperatureForWaxTemperature(temperature) {
  const conditionAdjustment = applyWaxConditionsToTemperature(0, {
    snowType: $("snowSelect")?.value,
    precipitation:
      $("precipitationSelect")?.value ||
      getForecastPrecipitation(
        getSelectedHourlyWeather(getSelectedWeatherTime()),
      ),
    trackCondition: $("trackConditionSelect")?.value,
  });
  const snowTemperature = $("entrySnowTemp");
  if (snowTemperature) {
    snowTemperature.value = String(
      Math.round((temperature - conditionAdjustment) * 10) / 10,
    );
  }
}

function scheduleTemperatureRecommendationRender() {
  if (temperatureRenderFrame !== null) return;

  const render = () => {
    temperatureRenderFrame = null;
    renderRecommendations();
  };
  if (typeof window.requestAnimationFrame === "function") {
    temperatureRenderFrame = window.requestAnimationFrame(render);
  } else {
    temperatureRenderFrame = window.setTimeout(render, 0);
  }
}

function renderSkiRecommendation(recommendation, { isSelected = false } = {}) {
  if (!recommendation?.ski) return "";

  const { ski } = recommendation;
  const skiTitle = [ski.brand, ski.model || ski.name]
    .filter(Boolean)
    .filter((part, index, all) => index === 0 || part !== all[0])
    .join(" ");
  const serial = ski.serial || ski.number || "";

  const skiHref = ski.id
    ? `ski-detail.html?skiId=${encodeURIComponent(ski.id)}`
    : "";
  const skiColor = normalizeHexColor(ski.color) || "#34d399";
  const cardStyle = `--ski-color:${escapeHtml(skiColor)};border-color:color-mix(in srgb, var(--ski-color) 32%, transparent);background:color-mix(in srgb, var(--ski-color) 8%, transparent);`;
  const cardTag = skiHref ? "a" : "article";
  const cardAttrs = skiHref
    ? `href="${escapeHtml(skiHref)}" class="block rounded-2xl border px-3.5 py-3 transition-all active:scale-[0.99]" style="${cardStyle}"`
    : `class="rounded-2xl border px-3.5 py-3" style="${cardStyle}"`;

  return `
    <${cardTag} ${cardAttrs}>
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0 flex-1">
          <p class="text-[11px] font-extrabold uppercase tracking-[0.14em]" style="color:${escapeHtml(skiColor)}">
            ${escapeHtml(t(isSelected ? "waxSuggestions.selectedSki" : "waxSuggestions.recommendedSki"))}
          </p>
          <p class="truncate text-base font-bold text-off-white">
            ${escapeHtml(skiTitle || skiName(ski))}
          </p>
        </div>
        ${skiHref ? `<span class="material-symbols-outlined shrink-0 text-[18px] opacity-75" style="color:${escapeHtml(skiColor)}" aria-hidden="true">chevron_right</span>` : ""}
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
    </${cardTag}>`;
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
      ? t(
          hasManualAirTemperature
            ? "waxSuggestions.manualAirFallback"
            : "waxSuggestions.weatherEstimateFallback",
        )
      : "";
  const estimateNotice = estimateContext
    ? `<p class="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-xs text-amber-100/75">${escapeHtml(estimateContext)}</p>`
    : "";
  const weatherSummaryLine = selectedWeather
    ? `<p class="text-center text-[11px] font-medium text-off-white/60">${escapeHtml(
        t("waxSuggestions.forecastDetails", {
          temperature: formatNumber(selectedWeather.temperature_2m),
          precipitation: formatNumber(selectedWeather.precipitation, 1),
          snowfall: formatNumber(selectedWeather.snowfall, 1),
        }),
      )}</p>`
    : selectedTime
      ? `<p class="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-xs text-amber-100/75">${escapeHtml(t("waxSuggestions.forecastUnavailable", { time: selectedTime.replace("T", " ") }))}</p>`
      : "";
  const forecastContext =
    (selectedLocation
      ? `<p class="text-xs font-medium text-light-blue-info">${escapeHtml(t("waxSuggestions.locationSelected", { location: selectedLocation.label }))}</p>`
      : "") +
    renderForecastContext(selectedTime, selectedWeather) +
    estimateNotice;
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
  const snowAvailability = !hasManualSnowTemperature
    ? analyzeSnowAvailability(weatherData, selectedTime)
    : null;
  const multiModelSnow = !hasManualSnowTemperature
    ? analyzeMultiModelSnow(weatherData, selectedTime)
    : null;
  const hasDwdSnow =
    stationData?.measuredSnowDepthCm !== null &&
    stationData?.measuredSnowDepthCm !== undefined &&
    stationData.measuredSnowDepthCm >= 2;
  const effectiveSnowStatus =
    snowAvailability?.status === "none" &&
    ((multiModelSnow &&
      (multiModelSnow.presentCount > 0 || multiModelSnow.uncertainCount > 0)) ||
      hasDwdSnow)
      ? "uncertain"
      : snowAvailability?.status || null;
  const snowLabel = $("snowSelect")?.value
    ? translateSnowType($("snowSelect").value)
    : "";
  const timeLabel = selectedTime ? selectedTime.slice(11, 16) : "";
  const conditionParts = [
    formatTemperature(temperature),
    snowLabel,
    timeLabel,
  ].filter(Boolean);
  const conditionPill = `
    <div class="grid ${selectedLocation?.label ? "grid-cols-2" : "grid-cols-1"} gap-2">
      ${
        selectedLocation?.label
          ? `<button type="button" data-open-location class="wax-condition-pill">
              <span class="material-symbols-outlined shrink-0 text-[15px] text-emerald-300" aria-hidden="true">location_on</span>
              <span class="truncate">${escapeHtml(selectedLocation.label)}</span>
            </button>`
          : ""
      }
      <button type="button" data-open-conditions class="wax-condition-pill">
        <span class="truncate">${escapeHtml(conditionParts.join(" · "))}</span>
        <span class="material-symbols-outlined shrink-0 text-[16px] text-off-white/60" aria-hidden="true">expand_more</span>
      </button>
    </div>`;

  if (effectiveSnowStatus === "none" && !showRecommendationsWithoutSnow) {
    const daysAnalyzed = Math.max(
      1,
      Math.round(snowAvailability.hoursAnalyzed / 24),
    );
    recommendationList.innerHTML =
      conditionPill +
      weatherSummaryLine +
      `
      <section id="noSnowNotice" class="rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] p-4 space-y-3">
        <div class="flex items-start gap-3">
          <span class="material-symbols-outlined shrink-0 text-rose-300">ac_unit</span>
          <div>
            <h2 class="text-sm font-bold text-off-white">${escapeHtml(t("waxSuggestions.noSnowTitle"))}</h2>
            <p class="mt-1 text-xs leading-relaxed text-rose-100/80">${escapeHtml(
              t("waxSuggestions.noSnowBody", {
                days: daysAnalyzed,
                minTemp: formatNumber(snowAvailability.minTemperature),
              }),
            )}</p>
          </div>
        </div>
        <p class="text-xs leading-relaxed text-off-white/60">${escapeHtml(t("waxSuggestions.noSnowHint"))}</p>
        <div class="grid grid-cols-1 gap-2">
          <button id="showWaxWithoutSnowBtn" type="button" class="rounded-2xl bg-primary px-4 py-3 text-xs font-bold text-white shadow-lg shadow-primary/20">
            ${escapeHtml(t("waxSuggestions.showAnywayBtn"))}
          </button>
          <button id="reviewConditionsBtn" type="button" class="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-bold text-off-white/75">
            ${escapeHtml(t("waxSuggestions.adjustConditions"))}
          </button>
        </div>
      </section>`;
    $("showWaxWithoutSnowBtn")?.addEventListener("click", () => {
      showRecommendationsWithoutSnow = true;
      renderRecommendations();
    });
    $("reviewConditionsBtn")?.addEventListener("click", () => {
      $("toggleDetailsBtn")?.click();
    });
    return;
  }

  const snowAvailabilityBanner =
    effectiveSnowStatus === "uncertain"
      ? `<p id="snowAvailabilityBanner" class="rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2 text-xs text-amber-100/85">${escapeHtml(
          t("waxSuggestions.uncertainSnowBanner", {
            days: Math.max(
              1,
              Math.round((snowAvailability?.hoursAnalyzed || 240) / 24),
            ),
            maxDepthCm: formatNumber(
              Math.max(
                snowAvailability?.maxSnowDepth || 0,
                multiModelSnow?.maxSnowDepth || 0,
              ) * 100,
              0,
            ),
          }),
        )}</p>`
      : effectiveSnowStatus === "none" && showRecommendationsWithoutSnow
        ? `<p id="snowAvailabilityBanner" class="rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-3 py-2 text-xs text-rose-100/85">${escapeHtml(t("waxSuggestions.noSnowOverrideBanner"))}</p>`
        : "";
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
      classic: true,
      preferredGripCategory: prefersKlister() ? "klister" : "grip",
      allowNearest: usesAirEstimate,
      conditions,
      limit: subscription.entitlements.maxWaxRecommendations,
    });

  const effectiveTab = activeWaxTab === "grip" ? "grip" : "glide";
  const missingKinds = [];
  if (effectiveTab === "glide" && !glideRecommendations.length) {
    missingKinds.push(t("waxSuggestions.glideWax"));
  }
  if (effectiveTab === "grip" && !gripRecommendations.length) {
    missingKinds.push(t("waxSuggestions.gripWax"));
  }
  const missingWaxMessage = missingKinds.length
    ? `
      <section class="rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 space-y-3">
        <div class="flex items-start gap-3">
          <span class="material-symbols-outlined shrink-0 text-amber-200">inventory_2</span>
          <div>
            <h2 class="text-sm font-bold text-off-white">${escapeHtml(t("waxSuggestions.noMatchingTitle"))}</h2>
            <p class="mt-1 text-xs leading-relaxed text-amber-100/70">${escapeHtml(
              estimateRange
                ? t("waxSuggestions.noMatchingWaxRange", {
                    min: formatNumber(estimateRange.min),
                    max: formatNumber(estimateRange.max),
                    kind: missingKinds.join(" / "),
                  })
                : t("waxSuggestions.noMatchingWax", {
                    temperature,
                    kind: missingKinds.join(" / "),
                  }),
            )}</p>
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

  const glideGroups = groupEquivalentWaxRecommendations(
    glideRecommendations,
  ).slice(0, 12);
  const gripGroups = groupEquivalentWaxRecommendations(
    gripRecommendations,
  ).slice(0, 12);
  const activeWaxes = effectiveTab === "grip" ? gripGroups : glideGroups;
  const featuredWax = activeWaxes[0] || glideGroups[0] || gripGroups[0];
  const recommendedChartWaxes = [...glideGroups, ...gripGroups];
  const chartWaxes = recommendedChartWaxes.length
    ? recommendedChartWaxes
    : WAX_CATALOG.filter((wax) =>
        isClassic
          ? ["glide", "liquid", "grip", "klister"].includes(wax.category)
          : ["glide", "liquid"].includes(wax.category),
      );
  recommendationPanel?.style.setProperty(
    "--wax-color",
    featuredWax?.color || "#64748b",
  );
  $("locationMenuBtn")?.style.setProperty(
    "color",
    featuredWax?.color || "#64748b",
  );

  displayedWaxGroups.clear();
  for (const wax of glideGroups) displayedWaxGroups.set(String(wax.id), wax);
  for (const wax of gripGroups) displayedWaxGroups.set(String(wax.id), wax);

  const segmentControl = `
    <div class="wax-segment-control" role="tablist" aria-label="${escapeHtml(t("waxSuggestions.title"))}">
      <button type="button" role="tab" aria-selected="${effectiveTab === "glide"}" data-wax-tab="glide"
        class="wax-segment-btn ${effectiveTab === "glide" ? "is-active" : ""}">
        ${escapeHtml(t("waxSuggestions.glideWax"))}
      </button>
      <button type="button" role="tab" aria-selected="${effectiveTab === "grip"}" data-wax-tab="grip"
        class="wax-segment-btn ${effectiveTab === "grip" ? "is-active" : ""}">
        ${escapeHtml(t("waxSuggestions.gripWax"))}
      </button>
    </div>`;

  const activeSectionHtml = activeWaxes.length
    ? `
      <div class="space-y-3">
        ${renderFeaturedWax(activeWaxes[0], 0, temperature, usesAirEstimate, estimateRange)}
        ${renderSkiRecommendation(skiRecommendation, { isSelected: Boolean(selectedSki) })}
        ${
          activeWaxes.length > 1
            ? `<section class="wax-hourly-panel space-y-2.5">
                <h3 class="text-[11px] font-extrabold uppercase tracking-[0.14em] text-off-white/55">${escapeHtml(t("waxSuggestions.alsoWorks"))}</h3>
                <div class="wax-alternative-strip no-scrollbar">
                  ${activeWaxes
                    .slice(1, 5)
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
                </div>
              </section>`
            : ""
        }
        ${renderHourlyWaxTimeline({
          selectedTime,
          isClassic,
          activeTab: effectiveTab,
          conditions,
          subscription,
        })}
      </div>`
    : "";

  recommendationList.innerHTML =
    segmentControl +
    conditionPill +
    weatherSummaryLine +
    snowAvailabilityBanner +
    activeSectionHtml +
    estimateNotice +
    missingWaxMessage +
    (!activeWaxes.length
      ? renderSkiRecommendation(skiRecommendation, { isSelected: Boolean(selectedSki) })
      : "") +
    renderTemperatureChart(chartWaxes, temperature, {
      estimateRange,
      usesAirEstimate,
    }) +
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
  showRecommendationsWithoutSnow = false;
  updateLocationConfirmationButton();
  weatherData = null;
  stationData = null;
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
  const replayRecommendationsLoading = () => {
    showLocationLoading();
    finishInitialLocationLoading();
  };
  $("applyLocationSelectionBtn")?.addEventListener("click", () => {
    setLocationPanelOpen(false);
    replayRecommendationsLoading();
  });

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
    "locationElevation",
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
      conditionDraftValues = {
        ...Object.fromEntries(
          conditionInputIds.map((id) => [id, $(id)?.value ?? ""]),
        ),
        weatherDate: $("weatherDate")?.value ?? "",
        weatherTime: $("weatherTime")?.value ?? "",
        weatherSelectionTouched,
      };
      $("entrySnowTemp")?.focus();
    }
  };
  const cancelConditionsModal = () => {
    if (conditionDraftValues) {
      for (const id of conditionInputIds) {
        const input = $(id);
        if (input) input.value = conditionDraftValues[id];
      }
      if ($("weatherDate"))
        $("weatherDate").value = conditionDraftValues.weatherDate;
      if ($("weatherTime"))
        $("weatherTime").value = conditionDraftValues.weatherTime;
      weatherSelectionTouched = Boolean(
        conditionDraftValues.weatherSelectionTouched,
      );
      updateLocationConfirmationButton();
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
    const elevationChanged =
      conditionDraftValues &&
      ($("locationElevation")?.value ?? "") !==
        (conditionDraftValues.locationElevation ?? "");
    conditionDraftValues = null;
    setConditionsModalOpen(false);
    const weatherLocation = getSelectedWeatherLocation();
    if (elevationChanged && weatherLocation) {
      loadWeather(weatherLocation);
      replayRecommendationsLoading();
      return;
    }
    renderRecommendations();
    replayRecommendationsLoading();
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

  document.querySelectorAll("[data-temp-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.tempTarget;
      const step = Number(button.dataset.tempStep);
      const input = $(targetId);
      if (!input || !Number.isFinite(step)) return;
      const current = Number.parseFloat(input.value);
      const base = Number.isFinite(current) ? current : 0;
      const next = Math.round((base + step) * 10) / 10;
      input.value = next.toFixed(1);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });

  const recommendationList = $("recommendationList");
  recommendationList?.addEventListener("pointerdown", (event) => {
    const slider = event.target;
    if (!slider?.matches?.(".temperature-slider")) return;

    const chart = slider.closest(".temperature-chart");
    const bounds = chart?.getBoundingClientRect();
    const minimum = Number(slider.min);
    const maximum = Number(slider.max);
    if (
      !bounds?.width ||
      !Number.isFinite(minimum) ||
      !Number.isFinite(maximum) ||
      maximum <= minimum
    ) {
      return;
    }

    event.preventDefault();
    recommendationList.setPointerCapture?.(event.pointerId);
    temperatureChartScale = { minimum, maximum };
    const position = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / bounds.width),
    );
    const temperature = minimum + position * (maximum - minimum);
    updateTemperatureScaleForValue(temperature, position);
    activeTemperatureDrag = {
      pointerId: event.pointerId,
      lastClientX: event.clientX,
      chartWidth: bounds.width,
      temperature,
    };
    setManualSnowTemperatureForWaxTemperature(temperature);
    renderRecommendations();
  });
  recommendationList?.addEventListener("pointermove", (event) => {
    if (
      !activeTemperatureDrag ||
      event.pointerId !== activeTemperatureDrag.pointerId
    ) {
      return;
    }

    event.preventDefault();
    const deltaX = event.clientX - activeTemperatureDrag.lastClientX;
    activeTemperatureDrag.lastClientX = event.clientX;
    if (!deltaX) return;

    const span = temperatureChartScale.maximum - temperatureChartScale.minimum;
    const temperature =
      activeTemperatureDrag.temperature +
      (deltaX / activeTemperatureDrag.chartWidth) * span;
    activeTemperatureDrag.temperature = temperature;
    updateTemperatureScaleForValue(temperature);
    setManualSnowTemperatureForWaxTemperature(temperature);
    scheduleTemperatureRecommendationRender();
  });
  const finishTemperatureDrag = (event) => {
    if (
      !activeTemperatureDrag ||
      event.pointerId !== activeTemperatureDrag.pointerId
    ) {
      return;
    }
    activeTemperatureDrag = null;
    if (temperatureRenderFrame === null) renderRecommendations();
  };
  recommendationList?.addEventListener("pointerup", finishTemperatureDrag);
  recommendationList?.addEventListener("pointercancel", finishTemperatureDrag);

  recommendationList?.addEventListener("input", (event) => {
    const slider = event.target;
    if (!slider?.matches?.(".temperature-slider")) return;

    const temperature = Number(slider.value);
    const minimum = Number(slider.min);
    const maximum = Number(slider.max);
    if (
      !Number.isFinite(temperature) ||
      !Number.isFinite(minimum) ||
      !Number.isFinite(maximum) ||
      maximum <= minimum
    ) {
      return;
    }

    temperatureChartScale = { minimum, maximum };
    updateTemperatureScaleForValue(temperature);
    setManualSnowTemperatureForWaxTemperature(temperature);
    const shouldRestoreFocus = slider.matches(":focus");
    renderRecommendations();
    if (shouldRestoreFocus) {
      $("recommendationList")
        ?.querySelector?.(".temperature-slider")
        ?.focus?.();
    }
  });

  ["weatherDate", "weatherTime"].forEach((id) => {
    $(id)?.addEventListener("input", () => {
      weatherSelectionTouched = true;
      showRecommendationsWithoutSnow = false;
      updateLocationConfirmationButton();
      renderRecommendations();
    });
    $(id)?.addEventListener("change", () => {
      weatherSelectionTouched = true;
      showRecommendationsWithoutSnow = false;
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
