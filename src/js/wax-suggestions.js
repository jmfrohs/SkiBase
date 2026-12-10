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
  calculateRecentWeatherTrend,
  getWaxRecommendationSets,
  groupEquivalentWaxRecommendations,
  parseWaxTemperatureRange,
} from "./data/wax-recommendations.js";
import { getStoredSkis } from "./data/ski-storage.js";
import { escapeHtml } from "./utils/dom.js";

const DEFAULT_MAP_CENTER = [50.5, 10.5];

let map;
let markerLayer;
let selectedLocation = null;
let weatherData = null;
let weatherRequestId = 0;
let automaticLocationRequested = false;
let locationLoadingStartedAt = performance.now();
let minimumLoaderTimer = 0;
const MINIMUM_LOCATION_LOADER_MS = 1200;

const $ = (id) => document.getElementById(id);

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
    MINIMUM_LOCATION_LOADER_MS -
      (performance.now() - locationLoadingStartedAt),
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
  select.innerHTML = [
    `<option value="" class="bg-card-dark text-off-white">${escapeHtml(t("waxSuggestions.notProvided"))}</option>`,
    ...items.map(
      (item) =>
        `<option value="${escapeHtml(item.value)}" class="bg-card-dark text-off-white">${escapeHtml(translate(item.value))}</option>`,
    ),
  ].join("");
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

function selectedSkiIsClassic() {
  const ski = getSelectedSki();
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
      chooseLocation({
        latitude: latlng.lat,
        longitude: latlng.lng,
        label: t("waxSuggestions.mapPoint"),
      }, true);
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
    hourly: "snowfall,snow_depth,precipitation_probability",
    daily: "temperature_2m_mean,snowfall_sum",
    past_days: "3",
    forecast_days: "1",
    timezone: "auto",
  });

  $("weatherSummary").innerHTML =
    `<p class="col-span-2 text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.loadingWeather"))}</p>`;
  $("weatherUpdatedAt").textContent = "";

  try {
    const data = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?${params}`,
    );
    if (requestId !== weatherRequestId) return;
    weatherData = data;
    renderWeather(location.label);
    renderRecommendations();
    if (isInitialLoad) finishInitialLocationLoading();
  } catch (error) {
    if (requestId !== weatherRequestId) return;
    weatherData = null;
    $("weatherSummary").innerHTML =
      `<p class="col-span-2 text-xs text-amber-200/80">${escapeHtml(t("waxSuggestions.weatherError"))} ${escapeHtml(error.message)}</p>`;
    $("weatherUpdatedAt").textContent = "";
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

function renderWeather(locationLabel) {
  const current = weatherData?.current || {};
  const hourly = weatherData?.hourly || {};
  const trend = calculateRecentWeatherTrend(weatherData?.daily, current.time);
  const timeIndex = Array.isArray(hourly.time)
    ? Math.max(0, hourly.time.indexOf(current.time))
    : 0;
  const snowfall = hourly.snowfall?.[timeIndex];
  const snowDepth = hourly.snow_depth?.[timeIndex];
  const cards = [
    [t("waxSuggestions.forecastAirTemperature"), current.temperature_2m, "°C"],
    [t("waxSuggestions.feelsLike"), current.apparent_temperature, "°C"],
    [t("logbook.precipitation"), current.precipitation, " mm"],
    [t("waxSuggestions.snowfall"), snowfall, " cm"],
    [
      t("waxSuggestions.snowDepth"),
      hasNumericValue(snowDepth) ? Number(snowDepth) * 100 : null,
      " cm",
    ],
    trend
      ? [
          t("waxSuggestions.recentTemperature", { days: trend.days }),
          trend.weightedTemperature,
          "°C",
        ]
      : null,
    trend
      ? [
          t("waxSuggestions.recentSnowfall", { days: trend.days }),
          trend.snowfall,
          " cm",
        ]
      : null,
  ];

  $("weatherSummary").innerHTML = cards
    .filter(Boolean)
    .map(
      ([label, value, unit]) => `
        <div class="rounded-xl bg-white/[0.04] px-3 py-2">
          <span class="block text-[10px] text-off-white/45">${escapeHtml(label)}</span>
          <span class="text-sm font-bold">${escapeHtml(formatNumber(value))}${hasNumericValue(value) ? escapeHtml(unit) : ""}</span>
        </div>`,
    )
    .join("");

  const observedTime = current.time || weatherData?.current?.time || "";
  const trendLabel = trend
    ? t("waxSuggestions.recentTrend", {
        days: trend.days,
        change: formatSignedNumber(trend.temperatureChange),
      })
    : "";
  $("weatherUpdatedAt").textContent = [
    t("waxSuggestions.weatherFor", { location: locationLabel }),
    observedTime ? t("waxSuggestions.weatherTime", { time: observedTime }) : "",
    weatherData?.timezone || "",
    trendLabel,
  ]
    .filter(Boolean)
    .join(" · ");
}

function formatSignedNumber(value) {
  if (!hasNumericValue(value)) return "";
  const rounded = Math.round(Number(value) * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${formatNumber(rounded)} °C`;
}

function getRecommendationKindLabel() {
  return selectedSkiIsClassic()
    ? `${t("waxSuggestions.glideWax")} / ${t("waxSuggestions.gripWax")}`
    : t("waxSuggestions.glideWax");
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
    ...new Set(
      waxGroup.variants
        .map((wax) => getWaxCode(wax))
        .filter(Boolean),
    ),
  ];
}

function getWaxFamilyName(waxGroup) {
  const codes = getWaxFamilyCodes(waxGroup);
  if (codes.length) return codes.join(" / ");
  const series = [
    ...new Set(
      waxGroup.variants.map((wax) => wax.series).filter(Boolean),
    ),
  ];
  return series.length > 1 ? series.join(" / ") : waxGroup.name;
}

function renderWaxDetails(wax) {
  const codes = getWaxFamilyCodes(wax);
  const familyName = getWaxFamilyName(wax);
  const series = [
    ...new Set(
      wax.variants.map((variant) => variant.series).filter(Boolean),
    ),
  ];
  return `
    <div class="flex min-w-0 items-start gap-2.5">
      <span class="mt-0.5 h-9 w-9 shrink-0 rounded-xl border border-white/15" style="background-color:${escapeHtml(wax.color || "#64748b")}"></span>
      <div class="min-w-0 flex-1">
        <p class="break-words text-xs font-bold text-off-white">${escapeHtml(wax.brand)} ${escapeHtml(familyName)}</p>
        <p class="mt-0.5 text-[10px] leading-snug text-off-white/55">${escapeHtml(series.length > 1 ? series.join(" · ") : wax.series)} · ${escapeHtml(wax.tempRange)} · ${escapeHtml(getWaxCategoryLabel(wax))}</p>
      </div>
    </div>`;
}

function renderFeaturedWax(wax, index, temperature, allowNearest) {
  const codes = getWaxFamilyCodes(wax);
  const familyName = getWaxFamilyName(wax);
  const familySeries = [
    ...new Set(
      wax.variants.map((variant) => variant.series).filter(Boolean),
    ),
  ];
  const range = parseWaxTemperatureRange(wax.tempRange);
  const isNearestFallback =
    allowNearest &&
    range &&
    (temperature < range.min || temperature > range.max);
  return `
    <article class="wax-featured-card ${isNearestFallback ? "wax-featured-card--nearest" : ""}">
      <div class="wax-featured-content">
        <div class="wax-canister" aria-hidden="true">
          <div class="wax-canister-label" style="background:linear-gradient(160deg, ${escapeHtml(wax.color || "#64748b")}, color-mix(in srgb, ${escapeHtml(wax.color || "#64748b")} 72%, #18181b));">
            <span class="text-[10px] font-black uppercase tracking-[0.2em]">${escapeHtml(wax.brand)}</span>
            <span class="text-3xl font-black tracking-tight">${escapeHtml(codes[0] || wax.name.split(" ")[0])}</span>
            <span class="text-[9px] font-bold uppercase tracking-wider">${escapeHtml(familySeries.join(" · "))}</span>
          </div>
        </div>
        <div class="wax-featured-copy min-w-0 flex-1">
          <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] ${isNearestFallback ? "text-amber-200" : "text-emerald-300"}">
            ${escapeHtml(t(isNearestFallback ? "waxSuggestions.nearestRange" : "waxSuggestions.recommendedWax"))}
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
              <span class="block whitespace-nowrap font-bold uppercase text-off-white/45" style="font-size:12px;letter-spacing:0">${escapeHtml(t("waxSuggestions.ironTemperature"))}</span>
              <span class="mt-0.5 block whitespace-nowrap text-sm font-extrabold leading-none text-off-white">${escapeHtml(getWaxCategoryLabel(wax))}</span>
            </div>
          </div>
        </div>
      </div>
    </article>`;
}

function renderAlternativeWax(wax, index, temperature, allowNearest) {
  const range = parseWaxTemperatureRange(wax.tempRange);
  const isNearestFallback =
    allowNearest &&
    range &&
    (temperature < range.min || temperature > range.max);
  return `
          <article class="rounded-2xl border ${isNearestFallback ? "border-amber-300/25 bg-amber-300/[0.04]" : "border-white/10 bg-white/[0.03]"} p-3">
            <div class="mb-2 flex items-center justify-between gap-2">
              <span class="text-[9px] font-bold uppercase tracking-wider ${isNearestFallback ? "text-amber-200/70" : "text-off-white/45"}">${escapeHtml(t(isNearestFallback ? "waxSuggestions.nearestRange" : "waxSuggestions.alternativeWax"))} ${index + 1}</span>
            </div>
            ${renderWaxDetails(wax)}
          </article>`;
}

function renderTemperatureChart(waxes, temperature) {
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
        <h3 class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-off-white/55">${escapeHtml(t("waxSuggestions.temperatureRange"))}</h3>
        <span class="text-[10px] font-bold text-off-white/45">${escapeHtml(t("waxSuggestions.currentTemperature"))}</span>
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
                    <span class="absolute inset-0 flex items-center px-3 text-[10px] font-extrabold text-white drop-shadow">${escapeHtml(getWaxFamilyCodes(wax)[0] || wax.name.split(" ")[0])} · ${escapeHtml(wax.tempRange)}</span>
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

function renderRecommendations() {
  const snowTemperatureInput = $("entrySnowTemp");
  const airTemperatureInput = $("entryAirTemp");
  const manualSnowTemperature = snowTemperatureInput?.value.trim() || "";
  const manualAirTemperature = airTemperatureInput?.value.trim() || "";
  const forecastAirTemperature = weatherData?.current?.temperature_2m;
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
    weatherData?.current?.time,
  );
  const temperature = hasManualSnowTemperature
    ? parsedManualSnowTemperature
    : hasManualAirTemperature
      ? parsedManualAirTemperature
      : applyWeatherTrendToAirEstimate(airTemperature, weatherTrend);

  const recommendationList = $("recommendationList");
  if (!recommendationList) return;
  if (!Number.isFinite(temperature)) {
    recommendationList.innerHTML = `<p class="text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.recommendationEmpty"))}</p>`;
    return;
  }

  const isClassic = selectedSkiIsClassic();
  const { glideWaxes: glideRecommendations, gripWaxes: gripRecommendations } =
    getWaxRecommendationSets(temperature, {
      classic: isClassic,
      preferredGripCategory: prefersKlister() ? "klister" : "grip",
      allowNearest: usesAirEstimate,
      ownedWaxIds: null,
      limit: 24,
    });

  if (
    !glideRecommendations.length ||
    (isClassic && !gripRecommendations.length)
  ) {
    recommendationList.innerHTML = `<p class="text-xs text-amber-200/80">${escapeHtml(t("waxSuggestions.noMatchingWax", { temperature, kind: getRecommendationKindLabel() }))}</p>`;
    return;
  }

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

  recommendationList.innerHTML = sections
    .map(
      ([label, waxes, accentClass]) => `
        <div class="space-y-3">
          ${label ? `<p class="px-1 text-[9px] font-bold uppercase tracking-wider ${accentClass}">${escapeHtml(label)}</p>` : ""}
          ${renderFeaturedWax(waxes[0], 0, temperature, usesAirEstimate)}
          ${
            waxes.length > 1
              ? `<div class="space-y-2">
                  <p class="px-1 text-[9px] font-bold uppercase tracking-wider text-off-white/45">${escapeHtml(t("waxSuggestions.alsoWorks"))}</p>
                  ${waxes
                    .slice(1, 2)
                    .map((wax, index) =>
                      renderAlternativeWax(
                        wax,
                        index + 1,
                        temperature,
                        usesAirEstimate,
                      ),
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${renderTemperatureChart(waxes, temperature)}
        </div>`,
    )
    .join("");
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
  showLocationLoading();
  if (resolveName) {
    location = {
      ...location,
      label: await resolveLocationName(
        location.latitude,
        location.longitude,
        location.label,
      ),
    };
  }
  weatherRequestId += 1;
  selectedLocation = location;
  weatherData = null;
  renderRecommendations();
  $("locationStatus").textContent = t("waxSuggestions.loadingWeather");
  $("weatherSummary").innerHTML =
    `<p class="col-span-2 text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.loadingWeather"))}</p>`;
  renderLocationMarker(location);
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

async function searchPlaces(query) {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "5",
    "accept-language": document.documentElement.lang || "de",
  });
  return fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: "application/json" },
  });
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
      container.classList.add("hidden");
      $("placeSearchInput").value = result.display_name;
      chooseLocation({
        latitude: Number(result.lat),
        longitude: Number(result.lon),
        label: result.display_name,
      });
    });
  });
}

function initListeners() {
  $("placeSearchForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = $("placeSearchInput").value.trim();
    if (!query) {
      $("locationStatus").textContent = t("waxSuggestions.enterLocation");
      return;
    }

    showLocationLoading();
    $("locationStatus").textContent = t("waxSuggestions.searchingPlaces");
    $("placeSearchResults").classList.add("hidden");
    try {
      renderPlaceResults(await searchPlaces(query));
      $("locationStatus").textContent = t("waxSuggestions.choosePlace");
    } catch (error) {
      $("locationStatus").textContent =
        `${t("waxSuggestions.placeSearchError")} ${error.message}`;
      console.error("Ortssuche fehlgeschlagen:", error);
    } finally {
      finishInitialLocationLoading();
    }
  });

  const requestCurrentLocation = () => {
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
      ({ coords }) =>
        chooseLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
          label: t("waxSuggestions.myLocation"),
        }, true),
      (error) => {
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

  $("toggleDetailsBtn")?.addEventListener("click", () => {
    const details = $("recommendationDetails");
    if (!details) return;
    const shouldOpen = details.classList.contains("hidden");
    details.classList.toggle("hidden", !shouldOpen);
    $("toggleDetailsBtn")?.setAttribute("aria-expanded", String(shouldOpen));
    $("toggleDetailsBtn")?.classList.toggle("text-emerald-400", shouldOpen);
    if (shouldOpen) {
      details.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  [
    "entrySnowTemp",
    "entryAirTemp",
    "snowSelect",
    "trackConditionSelect",
    "precipitationSelect",
    "entryConditionNote",
    "skiSelect",
  ].forEach((id) => {
    $(id)?.addEventListener("input", renderRecommendations);
    $(id)?.addEventListener("change", renderRecommendations);
  });

  if (!automaticLocationRequested) {
    automaticLocationRequested = true;
    requestCurrentLocation();
  }
}

function initWaxSuggestionsPage() {
  initI18n();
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
    const location = getSelectedWeatherLocation();
    if (weatherData && location) renderWeather(location.label);
    renderRecommendations();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWaxSuggestionsPage);
} else {
  initWaxSuggestionsPage();
}
