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
import { getWaxRecommendationSets } from "./data/wax-recommendations.js";
import { getStoredSkis } from "./data/ski-storage.js";
import { escapeHtml } from "./utils/dom.js";
import { openFeatureNotice } from "./utils/notices.js";

const TRAIL_SEARCH_RADIUS_METERS = 15000;
const DEFAULT_MAP_CENTER = [50.5, 10.5];
const EUROPE_OVERPASS = "https://ovp.dresel.systems/api/interpreter";
const GLOBAL_OVERPASS = "https://overpass.private.coffee/api/interpreter";

let map;
let trailLayer;
let markerLayer;
let selectedLocation = null;
let trails = [];
let selectedTrailIndex = -1;
let weatherData = null;
let weatherRequestId = 0;

const $ = (id) => document.getElementById(id);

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
  select.innerHTML = getStoredSkis()
    .map(
      (ski) =>
        `<option value="${escapeHtml(ski.id)}" class="bg-card-dark">${escapeHtml(formatSkiOptionLabel(ski))}</option>`,
    )
    .join("");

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
  const mapElement = $("trailMap");
  if (!window.L || !mapElement) {
    if (mapElement) {
      mapElement.textContent = t("waxSuggestions.mapUnavailable");
    }
    return;
  }

  map = window.L.map(mapElement, { scrollWheelZoom: false }).setView(
    DEFAULT_MAP_CENTER,
    6,
  );
  window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  trailLayer = window.L.featureGroup().addTo(map);
  markerLayer = window.L.featureGroup().addTo(map);
  map.on("click", ({ latlng }) => {
    chooseLocation({
      latitude: latlng.lat,
      longitude: latlng.lng,
      label: t("waxSuggestions.mapPoint"),
    });
  });
}

function renderLocationMarker(location) {
  if (!map || !markerLayer) return;
  markerLayer.clearLayers();
  window.L.marker([location.latitude, location.longitude])
    .bindPopup(escapeHtml(location.label))
    .addTo(markerLayer);
  map.setView([location.latitude, location.longitude], 11);
}

function renderTrailList() {
  const container = $("trailList");
  if (!container) return;
  if (!trails.length) {
    container.innerHTML = `<p class="text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.noTrails"))}</p>`;
    return;
  }

  container.innerHTML = trails
    .map((trail, index) => {
      const selected = index === selectedTrailIndex;
      const distance = Number.isFinite(trail.distanceKm)
        ? `${trail.distanceKm.toLocaleString(undefined, { maximumFractionDigits: 1 })} km`
        : "";
      return `
        <button type="button" data-trail-index="${index}"
          class="w-full rounded-xl border ${selected ? "border-sky-400/50 bg-sky-400/10" : "border-white/10 bg-white/[0.03]"} px-3 py-2 text-left">
          <span class="block text-xs font-semibold text-off-white">${escapeHtml(trail.name)}</span>
          <span class="block text-[10px] text-off-white/50">${escapeHtml([distance, trail.grooming].filter(Boolean).join(" · ") || t("waxSuggestions.trailMapped"))}</span>
        </button>`;
    })
    .join("");

  container.querySelectorAll("[data-trail-index]").forEach((button) => {
    button.addEventListener("click", () =>
      selectTrail(Number(button.dataset.trailIndex)),
    );
  });
}

function drawTrails() {
  if (!map || !trailLayer) return;
  trailLayer.clearLayers();

  trails.forEach((trail, index) => {
    const line = window.L.polyline(
      trail.geometry.map((point) => [point.lat, point.lon]),
      {
        color: index === selectedTrailIndex ? "#38bdf8" : "#fbbf24",
        weight: index === selectedTrailIndex ? 5 : 3,
        opacity: 0.9,
        bubblingMouseEvents: false,
      },
    ).addTo(trailLayer);
    line.bindTooltip(escapeHtml(trail.name));
    line.on("click", () => selectTrail(index));
  });

  if (trails.length && selectedLocation) {
    const bounds = trailLayer.getBounds();
    if (bounds.isValid()) map.fitBounds(bounds.pad(0.12), { maxZoom: 13 });
  }
}

function haversineDistanceKm(a, b) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(b.lat - a.lat);
  const longitudeDifference = radians(b.lon - a.lon);
  const value =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(a.lat)) *
      Math.cos(radians(b.lat)) *
      Math.sin(longitudeDifference / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function trailDistanceKm(trail, location) {
  return Math.min(
    ...trail.geometry.map((point) => haversineDistanceKm(point, location)),
  );
}

function getTrailWeatherPoint(trail) {
  return trail.geometry[Math.floor(trail.geometry.length / 2)];
}

function buildOverpassQuery(location) {
  const latitude = Number(location.latitude).toFixed(5);
  const longitude = Number(location.longitude).toFixed(5);
  return `[out:json][timeout:20];way(around:${TRAIL_SEARCH_RADIUS_METERS},${latitude},${longitude})["piste:type"~"nordic|cross_country|skating|classic",i];out tags geom;`;
}

async function findNearbyTrails(location) {
  const isEurope =
    location.latitude >= 34 &&
    location.latitude <= 72 &&
    location.longitude >= -25 &&
    location.longitude <= 45;
  const endpoints = isEurope
    ? [EUROPE_OVERPASS, GLOBAL_OVERPASS]
    : [GLOBAL_OVERPASS];
  const errors = [];
  let response = null;

  for (const endpoint of endpoints) {
    try {
      response = await fetchJson(
        endpoint,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          },
          body: `data=${encodeURIComponent(buildOverpassQuery(location))}`,
        },
        25000,
      );
      if (!Array.isArray(response.elements) || response.remark) {
        throw new Error(
          response.remark || t("waxSuggestions.invalidServiceResponse"),
        );
      }
      break;
    } catch (error) {
      response = null;
      errors.push(`${new URL(endpoint).hostname}: ${error.message}`);
    }
  }

  if (!response) {
    throw new Error(errors.join(" · "));
  }

  const matchingTrails = response.elements
    .filter(
      (element) =>
        element.type === "way" &&
        Array.isArray(element.geometry) &&
        element.geometry.length > 1,
    )
    .map((element) => {
      const geometry = element.geometry
        .map((point) => ({ lat: Number(point.lat), lon: Number(point.lon) }))
        .filter(
          (point) => Number.isFinite(point.lat) && Number.isFinite(point.lon),
        );
      const tags = element.tags || {};
      return {
        id: String(element.id),
        name: tags.name || tags.ref || t("waxSuggestions.unnamedTrail"),
        grooming: tags["piste:grooming"] || "",
        geometry,
      };
    })
    .filter((trail) => trail.geometry.length > 1)
    .map((trail) => ({
      ...trail,
      distanceKm: trailDistanceKm(trail, {
        lat: location.latitude,
        lon: location.longitude,
      }),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    trails: matchingTrails,
    timestamp: response.osm3s?.timestamp_osm_base || "",
  };
}

function getSelectedWeatherLocation() {
  if (selectedTrailIndex >= 0 && trails[selectedTrailIndex]) {
    return {
      point: getTrailWeatherPoint(trails[selectedTrailIndex]),
      label: trails[selectedTrailIndex].name,
    };
  }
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
  const params = new URLSearchParams({
    latitude: String(location.point.lat),
    longitude: String(location.point.lon),
    current:
      "temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
    hourly: "snowfall,snow_depth,precipitation_probability",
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
  } catch (error) {
    if (requestId !== weatherRequestId) return;
    weatherData = null;
    $("weatherSummary").innerHTML =
      `<p class="col-span-2 text-xs text-amber-200/80">${escapeHtml(t("waxSuggestions.weatherError"))} ${escapeHtml(error.message)}</p>`;
    $("weatherUpdatedAt").textContent = "";
    renderRecommendations();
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
  ];

  $("weatherSummary").innerHTML = cards
    .map(
      ([label, value, unit]) => `
        <div class="rounded-xl bg-white/[0.04] px-3 py-2">
          <span class="block text-[10px] text-off-white/45">${escapeHtml(label)}</span>
          <span class="text-sm font-bold">${escapeHtml(formatNumber(value))}${hasNumericValue(value) ? escapeHtml(unit) : ""}</span>
        </div>`,
    )
    .join("");

  const observedTime = current.time || weatherData?.current?.time || "";
  $("weatherUpdatedAt").textContent = [
    t("waxSuggestions.weatherFor", { location: locationLabel }),
    observedTime ? t("waxSuggestions.weatherTime", { time: observedTime }) : "",
    weatherData?.timezone || "",
  ]
    .filter(Boolean)
    .join(" · ");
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

function renderWaxDetails(wax) {
  return `
    <div class="flex min-w-0 items-start gap-2.5">
      <span class="mt-0.5 h-9 w-9 shrink-0 rounded-xl border border-white/15" style="background-color:${escapeHtml(wax.color || "#64748b")}"></span>
      <div class="min-w-0 flex-1">
        <p class="break-words text-xs font-bold text-off-white">${escapeHtml(wax.brand)} ${escapeHtml(wax.name)}</p>
        <p class="mt-0.5 text-[10px] leading-snug text-off-white/55">${escapeHtml(wax.series)} · ${escapeHtml(wax.tempRange)} · ${escapeHtml(getWaxCategoryLabel(wax))}</p>
      </div>
    </div>`;
}

function renderRecommendationCard(wax, index) {
  return `
          <article class="rounded-2xl border ${index === 0 ? "border-emerald-400/35 bg-emerald-400/[0.06]" : "border-white/10 bg-white/[0.03]"} p-3">
            <div class="mb-2 flex items-center justify-between gap-2">
              <span class="text-[9px] font-bold uppercase tracking-wider text-off-white/45">${escapeHtml(t("waxSuggestions.bestMatch"))} ${index + 1}</span>
              ${index === 0 ? '<span class="text-[9px] font-bold uppercase text-emerald-200">★</span>' : ""}
            </div>
            ${renderWaxDetails(wax)}
          </article>`;
}

function renderRecommendations() {
  const snowTemperatureInput = $("entrySnowTemp");
  const airTemperatureInput = $("entryAirTemp");
  const manualSnowTemperature = snowTemperatureInput?.value.trim() || "";
  const manualAirTemperature = airTemperatureInput?.value.trim() || "";
  const forecastAirTemperature = weatherData?.current?.temperature_2m;
  const hasManualSnowTemperature = manualSnowTemperature !== "";
  const hasManualAirTemperature = manualAirTemperature !== "";
  const airTemperature = hasManualAirTemperature
    ? Number(manualAirTemperature)
    : Number(forecastAirTemperature);
  const temperature = hasManualSnowTemperature
    ? Number(manualSnowTemperature)
    : airTemperature;

  let basis = "";
  if (hasManualSnowTemperature && Number.isFinite(temperature)) {
    basis = t("waxSuggestions.basisManualSnow", { temperature });
  } else if (Number.isFinite(airTemperature)) {
    basis = t("waxSuggestions.basisAirEstimate", {
      temperature: airTemperature,
    });
  } else {
    basis = t("waxSuggestions.basisMissing");
  }

  const snowType = $("snowSelect")?.value || "";
  const trackCondition = $("trackConditionSelect")?.value || "";
  const precipitation = $("precipitationSelect")?.value || "";
  const conditionNotes = $("entryConditionNote")?.value.trim() || "";
  const context = [
    snowType ? translateSnowType(snowType) : "",
    trackCondition ? translateTrackCondition(trackCondition) : "",
    precipitation ? translatePrecipitation(precipitation) : "",
    conditionNotes,
  ].filter(Boolean);
  const recommendationBasis = $("recommendationBasis");
  if (!recommendationBasis) return;
  recommendationBasis.textContent = [
    basis,
    $("manualTrailName")?.value.trim()
      ? `${t("waxSuggestions.trailLabel")}: ${$("manualTrailName").value.trim()}`
      : "",
    context.length
      ? `${t("waxSuggestions.conditionContext")}: ${context.join(" · ")}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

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
        [t("waxSuggestions.glideWax"), glideRecommendations, "text-sky-300"],
        [t("waxSuggestions.gripWax"), gripRecommendations, "text-amber-300"],
      ]
    : [[null, glideRecommendations, ""]];

  recommendationList.innerHTML = sections
    .map(
      ([label, waxes, accentClass]) => `
        <div class="space-y-2">
          ${label ? `<p class="px-1 text-[9px] font-bold uppercase tracking-wider ${accentClass}">${escapeHtml(label)}</p>` : ""}
          ${waxes.map(renderRecommendationCard).join("")}
        </div>`,
    )
    .join("");
}

async function chooseLocation(location) {
  weatherRequestId += 1;
  selectedLocation = location;
  selectedTrailIndex = -1;
  trails = [];
  weatherData = null;
  renderRecommendations();
  $("locationStatus").textContent = t("waxSuggestions.searchingTrails", {
    location: location.label,
  });
  $("weatherSummary").innerHTML =
    `<p class="col-span-2 text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.loadingWeather"))}</p>`;
  $("trailList").innerHTML =
    `<p class="text-xs text-off-white/45">${escapeHtml(t("waxSuggestions.loadingTrails"))}</p>`;
  renderLocationMarker(location);
  drawTrails();
  loadWeather(getSelectedWeatherLocation());

  try {
    const result = await findNearbyTrails(location);
    if (selectedLocation !== location) return;
    trails = result.trails;
    selectedTrailIndex = trails.length ? 0 : -1;
    drawTrails();
    renderTrailList();
    $("locationStatus").textContent = trails.length
      ? t("waxSuggestions.trailsFound", {
          count: trails.length,
          location: location.label,
        })
      : t("waxSuggestions.trailsNotFound", { location: location.label });
    if (result.timestamp) {
      $("locationStatus").textContent +=
        ` · ${t("waxSuggestions.trailDataTime", { time: result.timestamp })}`;
    }
    if (selectedTrailIndex >= 0) {
      loadWeather(getSelectedWeatherLocation());
    }
  } catch (error) {
    if (selectedLocation !== location) return;
    $("locationStatus").textContent = t("waxSuggestions.trailSearchError");
    $("trailList").innerHTML =
      `<p class="text-xs text-amber-200/80">${escapeHtml(t("waxSuggestions.trailSearchError"))}</p>`;
    console.error("Loipen konnten nicht geladen werden:", error);
  }
}

async function selectTrail(index) {
  if (!Number.isInteger(index) || !trails[index]) return;
  selectedTrailIndex = index;
  renderTrailList();
  drawTrails();
  const weatherLocation = getSelectedWeatherLocation();
  if (weatherLocation) await loadWeather(weatherLocation);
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
  $("recommendWaxesBtn")?.addEventListener("click", () => {
    renderRecommendations();
    $("recommendationList")?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  });

  $("placeSearchForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = $("placeSearchInput").value.trim();
    if (!query) {
      $("locationStatus").textContent = t("waxSuggestions.enterLocation");
      return;
    }

    $("locationStatus").textContent = t("waxSuggestions.searchingPlaces");
    $("placeSearchResults").classList.add("hidden");
    try {
      renderPlaceResults(await searchPlaces(query));
      $("locationStatus").textContent = t("waxSuggestions.choosePlace");
    } catch (error) {
      $("locationStatus").textContent =
        `${t("waxSuggestions.placeSearchError")} ${error.message}`;
      console.error("Ortssuche fehlgeschlagen:", error);
    }
  });

  $("useCurrentLocationBtn")?.addEventListener("click", () => {
    if (!navigator.geolocation) {
      $("locationStatus").textContent = t(
        "waxSuggestions.geolocationUnavailable",
      );
      return;
    }

    $("locationStatus").textContent = t("waxSuggestions.locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        chooseLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
          label: t("waxSuggestions.myLocation"),
        }),
      (error) => {
        const key =
          error.code === error.PERMISSION_DENIED
            ? "waxSuggestions.locationDenied"
            : error.code === error.TIMEOUT
              ? "waxSuggestions.locationTimeout"
              : "waxSuggestions.locationError";
        $("locationStatus").textContent = t(key);
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  });

  [
    "entrySnowTemp",
    "entryAirTemp",
    "snowSelect",
    "trackConditionSelect",
    "precipitationSelect",
    "entryConditionNote",
    "skiSelect",
    "manualTrailName",
  ].forEach((id) => {
    $(id)?.addEventListener("input", renderRecommendations);
    $(id)?.addEventListener("change", renderRecommendations);
  });

  $("navSettingsBtn")?.addEventListener("click", () =>
    openFeatureNotice(t("overview.menuAndSettings")),
  );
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
    renderTrailList();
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
