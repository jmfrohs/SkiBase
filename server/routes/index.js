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

const express = require("express");
const router = express.Router();

// Example route — replace with your own
router.get("/status", (req, res) => {
  res.json({ status: "ok", message: "API is running" });
});

router.get("/weather/frost", async (req, res) => {
  const clientId = process.env.FROST_CLIENT_ID;
  if (!clientId) {
    return res.json({
      configured: false,
      stations: [],
      measuredTemperature: null,
      measuredSnowDepthCm: null,
    });
  }

  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: "Invalid coordinates" });
  }

  try {
    const authHeader = `Basic ${Buffer.from(`${clientId}:`).toString("base64")}`;
    const sourcesUrl = `https://frost.met.no/sources/v0.jsonld?geometry=${encodeURIComponent(`nearest(POINT(${lon} ${lat}))`)}&nearestmaxcount=5&types=SensorSystem`;
    const sourcesRes = await fetch(sourcesUrl, {
      headers: { Authorization: authHeader },
    });
    if (!sourcesRes.ok) {
      return res.json({
        configured: true,
        stations: [],
        measuredTemperature: null,
        measuredSnowDepthCm: null,
      });
    }
    const sourcesJson = await sourcesRes.json();
    const stations = (sourcesJson.data || []).map((s) => ({
      id: s.id,
      name: s.shortName || s.name || s.id,
      height: Number.isFinite(Number(s.geometry?.coordinates?.[2]))
        ? Math.round(Number(s.geometry.coordinates[2]))
        : null,
      distanceKm: Number.isFinite(Number(s.distance))
        ? Math.round(Number(s.distance) * 10) / 10
        : null,
    }));

    let measuredTemperature = null;
    let measuredSnowDepthCm = null;
    if (stations.length) {
      const ids = stations.map((s) => s.id).join(",");
      const obsUrl = `https://frost.met.no/observations/v0.jsonld?sources=${encodeURIComponent(ids)}&referencetime=latest&elements=air_temperature,surface_snow_thickness`;
      const obsRes = await fetch(obsUrl, {
        headers: { Authorization: authHeader },
      });
      if (obsRes.ok) {
        const obsJson = await obsRes.json();
        for (const item of obsJson.data || []) {
          for (const obs of item.observations || []) {
            if (
              obs.elementId === "air_temperature" &&
              measuredTemperature === null &&
              Number.isFinite(obs.value)
            ) {
              measuredTemperature = Math.round(obs.value * 10) / 10;
            }
            if (
              obs.elementId === "surface_snow_thickness" &&
              measuredSnowDepthCm === null &&
              Number.isFinite(obs.value)
            ) {
              measuredSnowDepthCm = Math.round(obs.value * 10) / 10;
            }
          }
        }
      }
    }

    return res.json({
      configured: true,
      provider: "MET Norway",
      stations,
      measuredTemperature,
      measuredSnowDepthCm,
    });
  } catch {
    return res.json({
      configured: true,
      stations: [],
      measuredTemperature: null,
      measuredSnowDepthCm: null,
    });
  }
});

module.exports = router;
