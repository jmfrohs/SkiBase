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

const HISTORY_HOURS = 48;
const SNOW_AVAILABILITY_HOURS = 240;
const MIN_SNOW_DEPTH_METERS = 0.02;
const SIGMA = 5.67e-8;
const CAPACITY = 22000;

export const OPEN_METEO_MODELS = [
  "best_match",
  "icon_seamless",
  "ecmwf_ifs025",
  "meteofrance_seamless",
  "metno_seamless",
  "gfs_seamless",
];

const HOURLY_WEATHER_FIELDS = [
  "temperature_2m",
  "relative_humidity_2m",
  "wind_speed_10m",
  "shortwave_radiation",
  "cloud_cover",
  "precipitation",
  "snowfall",
  "snow_depth",
  "precipitation_probability",
  "weather_code",
];

function isValue(value, min, max) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  );
}

function simulate(hours, { solarFactor, exchangeFactor, freshAlbedo }) {
  let snow = Math.min(0, hours[0].temperature_2m);
  let deep = snow;
  let albedo = freshAlbedo;

  for (const hour of hours.slice(1)) {
    if (hour.snowfall >= 0.1) albedo = freshAlbedo;
    else albedo = Math.max(0.55, albedo - 0.002);

    const air = hour.temperature_2m;
    const vapor =
      (hour.relative_humidity_2m / 100) *
      6.112 *
      Math.exp((17.62 * air) / (243.12 + air));
    const skyClear = 0.23 + 0.433 * ((vapor * 100) / (air + 273.15)) ** (1 / 8);
    const cloud = hour.cloud_cover / 100;
    const skyEmissivity = Math.min(
      1,
      skyClear * (1 - cloud ** 2) + 0.96 * cloud ** 2,
    );
    const incomingLongwave = skyEmissivity * SIGMA * (air + 273.15) ** 4;
    const wind = Math.max(0.5, hour.wind_speed_10m);
    const steps = Math.max(
      12,
      Math.ceil((3600 * (7 * wind + 8)) / (0.5 * CAPACITY)),
    );
    const stepSeconds = 3600 / steps;

    for (let step = 0; step < steps; step += 1) {
      deep += (Math.min(0, air) - deep) / (72 * steps);
      const snowVapor = 6.112 * Math.exp((22.46 * snow) / (272.62 + snow));
      const flux =
        hour.shortwave_radiation * solarFactor * (1 - albedo) +
        incomingLongwave -
        0.98 * SIGMA * (snow + 273.15) ** 4 +
        exchangeFactor * wind * (air - snow) +
        4.2 * wind * (vapor - snowVapor) +
        1.5 * (deep - snow);
      snow = Math.min(0, snow + (flux * stepSeconds) / CAPACITY);
      if (!Number.isFinite(snow) || snow < -80) return null;
    }
  }
  return snow;
}

export function estimateSnowTemperatureRange(hourly, targetTime) {
  if (!Array.isArray(hourly?.time)) return null;
  const end = hourly.time.indexOf(targetTime);
  if (end < HISTORY_HOURS) return null;

  const fields = {
    temperature_2m: [-80, 60],
    relative_humidity_2m: [0, 100],
    wind_speed_10m: [0, 100],
    shortwave_radiation: [0, 1500],
    cloud_cover: [0, 100],
    snowfall: [0, 500],
    snow_depth: [0, 100],
  };
  const hours = [];
  for (let index = end - HISTORY_HOURS; index <= end; index += 1) {
    const time = hourly.time[index];
    if (typeof time !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(time))
      return null;
    const timestamp = Date.parse(`${time}:00Z`);
    if (
      !Number.isFinite(timestamp) ||
      (hours.length &&
        timestamp - hours[hours.length - 1].timestamp !== 3600000)
    )
      return null;
    const hour = { timestamp };
    for (const [field, [min, max]] of Object.entries(fields)) {
      const value = hourly[field]?.[index];
      if (!isValue(value, min, max)) return null;
      hour[field] = value;
    }
    if (hour.snow_depth <= 0) return null;
    hours.push(hour);
  }

  const scenarios = [
    { solarFactor: 0.3, exchangeFactor: 2, freshAlbedo: 0.85 },
    { solarFactor: 1, exchangeFactor: 4, freshAlbedo: 0.75 },
  ].map((scenario) => simulate(hours, scenario));
  if (scenarios.some((value) => value === null)) return null;

  // The margin is heuristic, not a calibrated prediction interval.
  return {
    min: Math.floor((Math.min(...scenarios) - 1) * 10) / 10,
    max: Math.min(0, Math.ceil((Math.max(...scenarios) + 1) * 10) / 10),
  };
}

/**
 * Analyzes up to 10 days of hourly weather data ending at targetTime to
 * determine whether natural snow cover is likely present, uncertain, or absent.
 */
export function analyzeSnowAvailability(weatherData, targetTime) {
  const hourly = weatherData?.hourly;
  if (!Array.isArray(hourly?.time) || !targetTime) return null;

  const end = hourly.time.indexOf(targetTime);
  if (end < 0) return null;

  const currentSnowDepth = hourly.snow_depth?.[end];
  if (!isValue(currentSnowDepth, 0, 100)) return null;

  const start = Math.max(0, end - SNOW_AVAILABILITY_HOURS);
  let maxSnowDepth = 0;
  let snowfallSum = 0;
  let minTemperature = Infinity;
  let tempSum = 0;
  let tempCount = 0;

  for (let index = start; index <= end; index += 1) {
    const depth = hourly.snow_depth?.[index];
    if (isValue(depth, 0, 100) && depth > maxSnowDepth) {
      maxSnowDepth = depth;
    }

    const snowfall = hourly.snowfall?.[index];
    if (isValue(snowfall, 0, 500)) {
      snowfallSum += snowfall;
    }

    const temp = hourly.temperature_2m?.[index];
    if (isValue(temp, -80, 60)) {
      if (temp < minTemperature) minTemperature = temp;
      tempSum += temp;
      tempCount += 1;
    }
  }

  const roundedMinTemp =
    tempCount > 0 ? Math.round(minTemperature * 10) / 10 : null;
  const meanTemperature =
    tempCount > 0 ? Math.round((tempSum / tempCount) * 10) / 10 : null;

  let status = "present";
  if (currentSnowDepth < MIN_SNOW_DEPTH_METERS) {
    const hadRecentSnow =
      currentSnowDepth > 0 ||
      maxSnowDepth >= MIN_SNOW_DEPTH_METERS ||
      snowfallSum >= 1;
    const hadFreezingTemp = roundedMinTemp !== null && roundedMinTemp <= 0;
    status = hadRecentSnow || hadFreezingTemp ? "uncertain" : "none";
  }

  return {
    status,
    currentSnowDepth: Math.round(currentSnowDepth * 1000) / 1000,
    maxSnowDepth: Math.round(maxSnowDepth * 1000) / 1000,
    snowfallSum: Math.round(snowfallSum * 10) / 10,
    minTemperature: roundedMinTemp,
    meanTemperature,
    hoursAnalyzed: end - start + 1,
  };
}

/**
 * Normalizes a multi-model Open-Meteo response so standard unsuffixed hourly
 * fields are populated from the primary model while keeping per-model arrays.
 */
export function normalizeMultiModelWeather(
  data,
  models = OPEN_METEO_MODELS,
) {
  const hourly = data?.hourly;
  if (!hourly || Array.isArray(hourly.temperature_2m)) return data;

  const normalizedHourly = { ...hourly };
  for (const field of HOURLY_WEATHER_FIELDS) {
    if (Array.isArray(normalizedHourly[field])) continue;
    for (const model of models) {
      const candidate = hourly[`${field}_${model}`];
      if (Array.isArray(candidate)) {
        normalizedHourly[field] = candidate;
        break;
      }
    }
  }

  return {
    ...data,
    hourly: normalizedHourly,
  };
}

/**
 * Evaluates snow availability and temperature spread across all Open-Meteo
 * models present in the hourly response for targetTime.
 */
export function analyzeMultiModelSnow(
  weatherData,
  targetTime,
  models = OPEN_METEO_MODELS,
) {
  const hourly = weatherData?.hourly;
  if (!Array.isArray(hourly?.time) || !targetTime) return null;

  const end = hourly.time.indexOf(targetTime);
  if (end < 0) return null;

  const results = [];
  for (const model of models) {
    const snowDepth = hourly[`snow_depth_${model}`];
    if (!Array.isArray(snowDepth)) continue;

    const modelWeather = {
      hourly: {
        time: hourly.time,
        snow_depth: snowDepth,
        snowfall: hourly[`snowfall_${model}`] || hourly.snowfall,
        temperature_2m: hourly[`temperature_2m_${model}`] || hourly.temperature_2m,
      },
    };
    const availability = analyzeSnowAvailability(modelWeather, targetTime);
    if (!availability) continue;

    const temp = modelWeather.hourly.temperature_2m?.[end];
    results.push({
      id: model,
      status: availability.status,
      currentSnowDepth: availability.currentSnowDepth,
      temperature: isValue(temp, -80, 60) ? Math.round(temp * 10) / 10 : null,
    });
  }

  if (!results.length) return null;

  const temps = results
    .map((entry) => entry.temperature)
    .filter((value) => value !== null);

  return {
    modelCount: results.length,
    presentCount: results.filter((entry) => entry.status === "present").length,
    uncertainCount: results.filter((entry) => entry.status === "uncertain")
      .length,
    noneCount: results.filter((entry) => entry.status === "none").length,
    maxSnowDepth: Math.max(...results.map((entry) => entry.currentSnowDepth)),
    minTemp: temps.length ? Math.min(...temps) : null,
    maxTemp: temps.length ? Math.max(...temps) : null,
    models: results,
  };
}

/**
 * Extracts nearby physical DWD observation stations and current measurements
 * from a Bright Sky /current_weather response.
 */
export function parseBrightSkyStations(data, limit = 5) {
  if (!data || !Array.isArray(data.sources)) return null;

  const stations = data.sources
    .filter(
      (source) =>
        source &&
        typeof source.station_name === "string" &&
        source.observation_type !== "forecast",
    )
    .sort((a, b) => (Number(a.distance) || 0) - (Number(b.distance) || 0))
    .slice(0, limit)
    .map((source) => ({
      id: source.id,
      name: source.station_name,
      height: Number.isFinite(Number(source.height))
        ? Math.round(Number(source.height))
        : null,
      distanceKm: Number.isFinite(Number(source.distance))
        ? Math.round((Number(source.distance) / 1000) * 10) / 10
        : null,
    }));

  if (!stations.length) return null;

  const weather = Array.isArray(data.weather) ? data.weather[0] : data.weather;
  const measuredTemperature = isValue(weather?.temperature, -80, 60)
    ? Math.round(weather.temperature * 10) / 10
    : null;
  const measuredSnowDepthCm = isValue(weather?.snow_depth, 0, 10000)
    ? Math.round(weather.snow_depth * 10) / 10
    : null;
  const primaryStation =
    stations.find((station) => station.id === weather?.source_id) ||
    stations[0];

  return {
    stations,
    primaryStationName: primaryStation?.name || null,
    measuredTemperature,
    measuredSnowDepthCm,
  };
}

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Finds the most recent non-null snow_depth (in cm) from a Bright Sky /weather
 * response when /current_weather did not include a snow sensor reading.
 */
export function parseBrightSkyWeatherSnowDepth(data) {
  if (!data || !Array.isArray(data.weather)) return null;
  for (let i = data.weather.length - 1; i >= 0; i -= 1) {
    const depth = data.weather[i]?.snow_depth;
    if (isValue(depth, 0, 10000)) {
      return Math.round(depth * 10) / 10;
    }
  }
  return null;
}

/**
 * Extracts all non-forecast observation stations from a Bright Sky /sources
 * response (including secondary snow/precipitation stations absent from
 * /current_weather) and merges them with any existing station list.
 */
export function parseBrightSkySources(sourcesData, existingStations = [], limit = 10) {
  const rawSources = Array.isArray(sourcesData?.sources)
    ? sourcesData.sources
    : [];
  const byName = new Map();

  for (const station of existingStations) {
    if (station?.name) {
      byName.set(station.name.toLowerCase(), station);
    }
  }

  for (const source of rawSources) {
    if (
      !source ||
      typeof source.station_name !== "string" ||
      source.observation_type === "forecast"
    ) {
      continue;
    }
    const key = source.station_name.toLowerCase();
    if (byName.has(key)) continue;

    byName.set(key, {
      id: source.id,
      name: source.station_name,
      height: Number.isFinite(Number(source.height))
        ? Math.round(Number(source.height))
        : null,
      distanceKm: Number.isFinite(Number(source.distance))
        ? Math.round((Number(source.distance) / 1000) * 10) / 10
        : null,
      observationType: source.observation_type || null,
    });
  }

  return [...byName.values()]
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    .slice(0, limit);
}

/**
 * Selects the nearest active GeoSphere Austria TAWES stations from /metadata.
 */
export function selectNearestGeoSphereStations(
  metadata,
  latitude,
  longitude,
  maxDistanceKm = 50,
  limit = 5,
) {
  const stations = Array.isArray(metadata?.stations) ? metadata.stations : [];
  if (!stations.length) return [];

  return stations
    .filter(
      (station) =>
        station &&
        station.is_active !== false &&
        Number.isFinite(Number(station.lat)) &&
        Number.isFinite(Number(station.lon)),
    )
    .map((station) => ({
      id: String(station.id),
      name: String(station.name || station.id),
      height: Number.isFinite(Number(station.altitude))
        ? Math.round(Number(station.altitude))
        : null,
      distanceKm:
        Math.round(
          calculateDistanceKm(
            latitude,
            longitude,
            Number(station.lat),
            Number(station.lon),
          ) * 10,
        ) / 10,
    }))
    .filter((station) => station.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

/**
 * Parses GeoSphere Austria TAWES GeoJSON current station observations.
 */
export function parseGeoSphereStations(tawesData, selectedStations = []) {
  const features = Array.isArray(tawesData?.features) ? tawesData.features : [];
  if (!features.length && !selectedStations.length) return null;

  const stationById = new Map(
    selectedStations.map((station) => [String(station.id), station]),
  );
  const stations = [];
  let measuredTemperature = null;
  let measuredSnowDepthCm = null;

  for (const feature of features) {
    const props = feature?.properties || {};
    const stationId = String(props.station || "");
    const meta = stationById.get(stationId);
    const params = props.parameters || {};
    const temp = params.TL?.data?.[0];
    const snow = params.SCHNEE?.data?.[0];

    if (measuredTemperature === null && isValue(temp, -80, 60)) {
      measuredTemperature = Math.round(temp * 10) / 10;
    }
    if (measuredSnowDepthCm === null && isValue(snow, 0, 10000)) {
      measuredSnowDepthCm = Math.round(snow * 10) / 10;
    }
    if (meta) {
      stations.push(meta);
    }
  }

  const finalStations = stations.length ? stations : selectedStations;
  if (!finalStations.length) return null;

  return {
    provider: "GeoSphere",
    stations: finalStations,
    measuredTemperature,
    measuredSnowDepthCm,
  };
}

/**
 * Extracts nearest SwissMetNet stations from MeteoSwiss STAC GeoJSON items.
 */
export function parseMeteoSwissStacItems(
  stacData,
  latitude,
  longitude,
  maxDistanceKm = 50,
  limit = 5,
) {
  const features = Array.isArray(stacData?.features) ? stacData.features : [];
  if (!features.length) return null;

  const stations = features
    .filter(
      (feature) =>
        Array.isArray(feature?.geometry?.coordinates) &&
        feature.geometry.coordinates.length >= 2,
    )
    .map((feature) => {
      const [lon, lat, alt] = feature.geometry.coordinates;
      const props = feature.properties || {};
      const assets = feature.assets || {};
      const nowAsset = Object.entries(assets).find(([key]) =>
        /_t_now\.csv$/i.test(key),
      )?.[1];
      return {
        id: String(feature.id || ""),
        name: String(props.station_name || props.title || feature.id || ""),
        height: Number.isFinite(Number(props.elevation ?? alt))
          ? Math.round(Number(props.elevation ?? alt))
          : null,
        distanceKm:
          Math.round(
            calculateDistanceKm(latitude, longitude, Number(lat), Number(lon)) *
              10,
          ) / 10,
        csvUrl: nowAsset?.href || null,
      };
    })
    .filter((station) => station.name && station.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);

  if (!stations.length) return null;

  return {
    provider: "MeteoSwiss",
    stations,
    measuredTemperature: null,
    measuredSnowDepthCm: null,
  };
}

/**
 * Parses the latest air temperature (tre200s0) and snow depth (hto000s0/d0)
 * from a semicolon-delimited MeteoSwiss OGD-SMN CSV file.
 */
export function parseMeteoSwissCsvMeasurement(csvText) {
  if (typeof csvText !== "string" || !csvText.trim()) return null;
  const lines = csvText
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  if (lines.length < 2) return null;

  const headers = lines[0].split(";").map((h) => h.trim());
  const values = lines[lines.length - 1].split(";").map((v) => v.trim());
  const tempIndex = headers.indexOf("tre200s0");
  const snowIndex =
    headers.indexOf("hto000s0") >= 0
      ? headers.indexOf("hto000s0")
      : headers.indexOf("hto000d0");

  const tempVal = tempIndex >= 0 ? Number(values[tempIndex]) : NaN;
  const snowVal = snowIndex >= 0 ? Number(values[snowIndex]) : NaN;

  return {
    measuredTemperature: isValue(tempVal, -80, 60)
      ? Math.round(tempVal * 10) / 10
      : null,
    measuredSnowDepthCm: isValue(snowVal, 0, 10000)
      ? Math.round(snowVal * 10) / 10
      : null,
  };
}
