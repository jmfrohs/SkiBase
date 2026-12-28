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

const HISTORY_HOURS = 48;
const SIGMA = 5.67e-8;
const CAPACITY = 22000;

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
