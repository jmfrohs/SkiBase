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

import {
  applyWeatherTrendToAirEstimate,
  calculateRecentWeatherTrend,
} from "./wax-recommendations.js";
import { searchPlaces } from "./place-search.js";
import { estimateSnowTemperatureRange } from "./snow-temperature.js";

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchLocationTemperatures(
  location,
  date,
  time,
  language = "de",
) {
  const hasCoordinates =
    location &&
    typeof location === "object" &&
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude));
  const place = hasCoordinates
    ? location
    : (await searchPlaces(String(location || ""), language))[0];
  if (
    !place ||
    !Number.isFinite(Number(place.latitude)) ||
    !Number.isFinite(Number(place.longitude))
  ) {
    return null;
  }

  const weatherParams = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "temperature_2m",
    hourly:
      "temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation,cloud_cover,snowfall,snow_depth",
    daily: "temperature_2m_mean,snowfall_sum",
    past_days: "92",
    forecast_days: "16",
    timezone: "auto",
    wind_speed_unit: "ms",
  });
  const weather = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?${weatherParams}`,
  );
  const currentTime = String(weather.current?.time || "");
  const targetDate = date || currentTime.slice(0, 10);
  const targetTime =
    time ||
    (targetDate === currentTime.slice(0, 10)
      ? currentTime.slice(11, 16)
      : "12:00");
  const targetHour = `${targetDate}T${targetTime.slice(0, 2)}:00`;
  const hourlyIndex = weather.hourly?.time?.indexOf(targetHour) ?? -1;
  const hourlyTemperature =
    hourlyIndex >= 0 ? Number(weather.hourly.temperature_2m[hourlyIndex]) : NaN;
  const currentTemperature = Number(weather.current?.temperature_2m);
  const usesCurrentTemperature =
    !time && targetDate === currentTime.slice(0, 10);
  const airTemperature = usesCurrentTemperature
    ? currentTemperature
    : hourlyTemperature;

  if (!Number.isFinite(airTemperature)) {
    throw new Error(
      "Weather data is unavailable for the selected date and time.",
    );
  }

  const trend = calculateRecentWeatherTrend(
    weather.daily,
    `${targetDate}T${targetTime}`,
  );
  const snowTemperatureRange = estimateSnowTemperatureRange(
    weather.hourly,
    targetHour,
  );
  return {
    airTemperature: Math.round(airTemperature * 10) / 10,
    snowTemperature: snowTemperatureRange
      ? Math.round((snowTemperatureRange.min + snowTemperatureRange.max) * 5) /
        10
      : applyWeatherTrendToAirEstimate(airTemperature, trend),
    snowTemperatureRange,
  };
}
