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

/**
 * Supported wax status keys for skis.
 */
export const WAX_STATES = ["fresh", "waxed", "scraped", "used", "dry"];

/**
 * Comprehensive catalog of Swix and Toko ski waxes (glide, liquid, top-finish, grip, klister, and legacy).
 * Temperatures represent snow temperature ranges unless noted.
 */
export const WAX_CATALOG = [
  // =========================================================================
  // SWIX — PS (PRO Performance Speed, Fluoro-Free Hot Wax)
  // =========================================================================
  {
    id: "swix-ps-polar",
    brand: "Swix",
    series: "PS",
    name: "PS Polar White",
    category: "glide",
    tempRange: "-14°C bis -32°C",
    ironTemp: "155°C",
    color: "#f8fafc",
  },
  {
    id: "swix-ps5",
    brand: "Swix",
    series: "PS",
    name: "PS5 Turquoise",
    category: "glide",
    tempRange: "-10°C bis -18°C",
    ironTemp: "150°C",
    color: "#06b6d4",
  },
  {
    id: "swix-ps6",
    brand: "Swix",
    series: "PS",
    name: "PS6 Blue",
    category: "glide",
    tempRange: "-6°C bis -12°C",
    ironTemp: "145°C",
    color: "#2563eb",
  },
  {
    id: "swix-ps7",
    brand: "Swix",
    series: "PS",
    name: "PS7 Violet",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "140°C",
    color: "#8b5cf6",
  },
  {
    id: "swix-ps8",
    brand: "Swix",
    series: "PS",
    name: "PS8 Red",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "130°C",
    color: "#ef4444",
  },
  {
    id: "swix-ps10",
    brand: "Swix",
    series: "PS",
    name: "PS10 Yellow",
    category: "glide",
    tempRange: "0°C bis +10°C",
    ironTemp: "120°C",
    color: "#eab308",
  },

  // =========================================================================
  // SWIX — HS (PRO High Speed, Fluoro-Free Race/Training Hot Wax)
  // =========================================================================
  {
    id: "swix-hs5",
    brand: "Swix",
    series: "HS",
    name: "HS5 Turquoise",
    category: "glide",
    tempRange: "-10°C bis -18°C",
    ironTemp: "155°C",
    color: "#06b6d4",
  },
  {
    id: "swix-hs6",
    brand: "Swix",
    series: "HS",
    name: "HS6 Blue",
    category: "glide",
    tempRange: "-6°C bis -12°C",
    ironTemp: "145°C",
    color: "#2563eb",
  },
  {
    id: "swix-hs7",
    brand: "Swix",
    series: "HS",
    name: "HS7 Violet",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "140°C",
    color: "#8b5cf6",
  },
  {
    id: "swix-hs8",
    brand: "Swix",
    series: "HS",
    name: "HS8 Red",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "130°C",
    color: "#ef4444",
  },
  {
    id: "swix-hs10",
    brand: "Swix",
    series: "HS",
    name: "HS10 Yellow",
    category: "glide",
    tempRange: "0°C bis +10°C",
    ironTemp: "120°C",
    color: "#eab308",
  },

  // =========================================================================
  // SWIX — TS (PRO Top Speed & TS Black, Fluoro-Free World Cup Hot Wax)
  // =========================================================================
  {
    id: "swix-ts5",
    brand: "Swix",
    series: "TS",
    name: "TS5 Turquoise",
    category: "glide",
    tempRange: "-10°C bis -18°C",
    ironTemp: "155°C",
    color: "#06b6d4",
  },
  {
    id: "swix-ts6",
    brand: "Swix",
    series: "TS",
    name: "TS6 Blue",
    category: "glide",
    tempRange: "-6°C bis -12°C",
    ironTemp: "145°C",
    color: "#2563eb",
  },
  {
    id: "swix-ts7",
    brand: "Swix",
    series: "TS",
    name: "TS7 Violet",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "140°C",
    color: "#8b5cf6",
  },
  {
    id: "swix-ts8",
    brand: "Swix",
    series: "TS",
    name: "TS8 Red",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "130°C",
    color: "#ef4444",
  },
  {
    id: "swix-ts10",
    brand: "Swix",
    series: "TS",
    name: "TS10 Yellow",
    category: "glide",
    tempRange: "0°C bis +10°C",
    ironTemp: "120°C",
    color: "#eab308",
  },
  {
    id: "swix-ts5-black",
    brand: "Swix",
    series: "TS",
    name: "TS5 Black",
    category: "glide",
    tempRange: "-10°C bis -18°C",
    ironTemp: "155°C",
    color: "#52525b",
  },
  {
    id: "swix-ts6-black",
    brand: "Swix",
    series: "TS",
    name: "TS6 Black",
    category: "glide",
    tempRange: "-6°C bis -12°C",
    ironTemp: "150°C",
    color: "#52525b",
  },
  {
    id: "swix-ts7-black",
    brand: "Swix",
    series: "TS",
    name: "TS7 Black",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "145°C",
    color: "#52525b",
  },
  {
    id: "swix-ts8-black",
    brand: "Swix",
    series: "TS",
    name: "TS8 Black",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "140°C",
    color: "#52525b",
  },
  {
    id: "swix-ts10-black",
    brand: "Swix",
    series: "TS",
    name: "TS10 Black",
    category: "glide",
    tempRange: "0°C bis +10°C",
    ironTemp: "130°C",
    color: "#52525b",
  },

  // =========================================================================
  // SWIX — Marathon, Base Prep & Universal
  // =========================================================================
  {
    id: "swix-marathon-white",
    brand: "Swix",
    series: "Marathon & Base",
    name: "Marathon White",
    category: "glide",
    tempRange: "0°C bis +20°C",
    ironTemp: "155°C",
    color: "#f8fafc",
  },
  {
    id: "swix-marathon-black",
    brand: "Swix",
    series: "Marathon & Base",
    name: "Marathon Black",
    category: "glide",
    tempRange: "0°C bis +20°C",
    ironTemp: "155°C",
    color: "#3f3f46",
  },
  {
    id: "swix-bp77",
    brand: "Swix",
    series: "Marathon & Base",
    name: "BP77 Base Prep Cold",
    category: "glide",
    tempRange: "-5°C bis -20°C",
    ironTemp: "135°C",
    color: "#a855f7",
  },
  {
    id: "swix-bp88",
    brand: "Swix",
    series: "Marathon & Base",
    name: "BP88 Base Prep Medium",
    category: "glide",
    tempRange: "0°C bis -10°C",
    ironTemp: "125°C",
    color: "#f97316",
  },
  {
    id: "swix-bp99",
    brand: "Swix",
    series: "Marathon & Base",
    name: "BP99 Base Prep Warm",
    category: "glide",
    tempRange: "+10°C bis 0°C",
    ironTemp: "115°C",
    color: "#facc15",
  },
  {
    id: "swix-i84-glide-cleaner",
    brand: "Swix",
    series: "Marathon & Base",
    name: "BP88 / Einschmelz-Reinigungswachs",
    category: "glide",
    tempRange: "Alle Temperaturen",
    ironTemp: "120°C",
    color: "#fde047",
  },
  {
    id: "swix-u180",
    brand: "Swix",
    series: "Marathon & Base",
    name: "U180 Universal Glide",
    category: "glide",
    tempRange: "-15°C bis +10°C",
    ironTemp: "130°C",
    color: "#e2e8f0",
  },

  // =========================================================================
  // SWIX — Liquid Glide (PS / HS / TS / F4)
  // =========================================================================
  {
    id: "swix-ps5-liq",
    brand: "Swix",
    series: "Liquid",
    name: "PS5 Liquid Turquoise",
    category: "liquid",
    tempRange: "-10°C bis -18°C",
    ironTemp: "Flüssig",
    color: "#06b6d4",
  },
  {
    id: "swix-ps6-liq",
    brand: "Swix",
    series: "Liquid",
    name: "PS6 Liquid Blue",
    category: "liquid",
    tempRange: "-6°C bis -12°C",
    ironTemp: "Flüssig",
    color: "#2563eb",
  },
  {
    id: "swix-ps7-liq",
    brand: "Swix",
    series: "Liquid",
    name: "PS7 Liquid Violet",
    category: "liquid",
    tempRange: "-2°C bis -8°C",
    ironTemp: "Flüssig",
    color: "#8b5cf6",
  },
  {
    id: "swix-ps8-liq",
    brand: "Swix",
    series: "Liquid",
    name: "PS8 Liquid Red",
    category: "liquid",
    tempRange: "-4°C bis +4°C",
    ironTemp: "Flüssig",
    color: "#ef4444",
  },
  {
    id: "swix-ps10-liq",
    brand: "Swix",
    series: "Liquid",
    name: "PS10 Liquid Yellow",
    category: "liquid",
    tempRange: "0°C bis +10°C",
    ironTemp: "Flüssig",
    color: "#eab308",
  },
  {
    id: "swix-hs6-liq",
    brand: "Swix",
    series: "Liquid",
    name: "HS6 Liquid Blue",
    category: "liquid",
    tempRange: "-6°C bis -12°C",
    ironTemp: "Flüssig",
    color: "#2563eb",
  },
  {
    id: "swix-hs7-liq",
    brand: "Swix",
    series: "Liquid",
    name: "HS7 Liquid Violet",
    category: "liquid",
    tempRange: "-2°C bis -8°C",
    ironTemp: "Flüssig",
    color: "#8b5cf6",
  },
  {
    id: "swix-hs8-liq",
    brand: "Swix",
    series: "Liquid",
    name: "HS8 Liquid Red",
    category: "liquid",
    tempRange: "-4°C bis +4°C",
    ironTemp: "Flüssig",
    color: "#ef4444",
  },
  {
    id: "swix-hs10-liq",
    brand: "Swix",
    series: "Liquid",
    name: "HS10 Liquid Yellow",
    category: "liquid",
    tempRange: "0°C bis +10°C",
    ironTemp: "Flüssig",
    color: "#eab308",
  },
  {
    id: "swix-ts5-liq",
    brand: "Swix",
    series: "Liquid",
    name: "TS5 Liquid Turquoise",
    category: "liquid",
    tempRange: "-10°C bis -18°C",
    ironTemp: "Flüssig",
    color: "#06b6d4",
  },
  {
    id: "swix-ts6-liq",
    brand: "Swix",
    series: "Liquid",
    name: "TS6 Liquid Blue",
    category: "liquid",
    tempRange: "-6°C bis -12°C",
    ironTemp: "Flüssig",
    color: "#2563eb",
  },
  {
    id: "swix-ts7-liq",
    brand: "Swix",
    series: "Liquid",
    name: "TS7 Liquid Violet",
    category: "liquid",
    tempRange: "-2°C bis -8°C",
    ironTemp: "Flüssig",
    color: "#8b5cf6",
  },
  {
    id: "swix-ts8-liq",
    brand: "Swix",
    series: "Liquid",
    name: "TS8 Liquid Red",
    category: "liquid",
    tempRange: "-4°C bis +4°C",
    ironTemp: "Flüssig",
    color: "#ef4444",
  },
  {
    id: "swix-ts10-liq",
    brand: "Swix",
    series: "Liquid",
    name: "TS10 Liquid Yellow",
    category: "liquid",
    tempRange: "0°C bis +10°C",
    ironTemp: "Flüssig",
    color: "#eab308",
  },
  {
    id: "swix-f4-liq",
    brand: "Swix",
    series: "Liquid",
    name: "F4 Universal Glide Liquid",
    category: "liquid",
    tempRange: "-15°C bis +10°C",
    ironTemp: "Flüssig",
    color: "#fb923c",
  },

  // =========================================================================
  // SWIX — Steigwachs / Hard Kick Wax (V & VP Series)
  // =========================================================================
  {
    id: "swix-vg30",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VG30 Base Binder Blue",
    category: "grip",
    tempRange: "-1°C bis -22°C",
    ironTemp: "110°C",
    color: "#1d4ed8",
  },
  {
    id: "swix-vg35",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VG35 Base Binder Green",
    category: "grip",
    tempRange: "-1°C bis -22°C",
    ironTemp: "110°C",
    color: "#16a34a",
  },
  {
    id: "swix-v05",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V05 Polar",
    category: "grip",
    tempRange: "-12°C bis -25°C",
    ironTemp: "Kork",
    color: "#f8fafc",
  },
  {
    id: "swix-v20",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V20 Green",
    category: "grip",
    tempRange: "-8°C bis -15°C",
    ironTemp: "Kork",
    color: "#22c55e",
  },
  {
    id: "swix-v30",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V30 Blue",
    category: "grip",
    tempRange: "-2°C bis -10°C",
    ironTemp: "Kork",
    color: "#3b82f6",
  },
  {
    id: "swix-v40",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V40 Blue Extra",
    category: "grip",
    tempRange: "-1°C bis -7°C",
    ironTemp: "Kork",
    color: "#2563eb",
  },
  {
    id: "swix-v45",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V45 Violet Special",
    category: "grip",
    tempRange: "0°C bis -3°C",
    ironTemp: "Kork",
    color: "#8b5cf6",
  },
  {
    id: "swix-v50",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V50 Violet",
    category: "grip",
    tempRange: "0°C",
    ironTemp: "Kork",
    color: "#a855f7",
  },
  {
    id: "swix-v55",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V55 Red Special",
    category: "grip",
    tempRange: "0°C bis +1°C",
    ironTemp: "Kork",
    color: "#dc2626",
  },
  {
    id: "swix-v60",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "V60 Red/Silver",
    category: "grip",
    tempRange: "0°C bis +3°C",
    ironTemp: "Kork",
    color: "#ef4444",
  },
  {
    id: "swix-vp30",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP30 Pro Light Blue",
    category: "grip",
    tempRange: "-8°C bis -16°C",
    ironTemp: "Kork",
    color: "#38bdf8",
  },
  {
    id: "swix-vp40",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP40 Pro Blue",
    category: "grip",
    tempRange: "-4°C bis -10°C",
    ironTemp: "Kork",
    color: "#2563eb",
  },
  {
    id: "swix-vp45",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP45 Pro Blue/Violet",
    category: "grip",
    tempRange: "-1°C bis -5°C",
    ironTemp: "Kork",
    color: "#6366f1",
  },
  {
    id: "swix-vp50",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP50 Pro Violet",
    category: "grip",
    tempRange: "0°C bis -3°C",
    ironTemp: "Kork",
    color: "#8b5cf6",
  },
  {
    id: "swix-vp55",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP55 Pro Violet/Red",
    category: "grip",
    tempRange: "+1°C bis -1°C",
    ironTemp: "Kork",
    color: "#d946ef",
  },
  {
    id: "swix-vp60",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP60 Pro Red/Orange",
    category: "grip",
    tempRange: "+2°C bis 0°C",
    ironTemp: "Kork",
    color: "#f97316",
  },
  {
    id: "swix-vp65",
    brand: "Swix",
    series: "Steigwachs (V / VP)",
    name: "VP65 Pro Black/Red",
    category: "grip",
    tempRange: "+3°C bis 0°C",
    ironTemp: "Kork",
    color: "#991b1b",
  },

  // =========================================================================
  // SWIX — Klister (KX / KN / K22)
  // =========================================================================
  {
    id: "swix-kx20",
    brand: "Swix",
    series: "Klister",
    name: "KX20 Base Klister Green",
    category: "klister",
    tempRange: "-15°C bis +10°C",
    ironTemp: "Heißluft / Eisen",
    color: "#16a34a",
  },
  {
    id: "swix-kx30",
    brand: "Swix",
    series: "Klister",
    name: "KX30 Blue Ice Klister",
    category: "klister",
    tempRange: "0°C bis -12°C",
    ironTemp: "Spachtel",
    color: "#2563eb",
  },
  {
    id: "swix-kx35",
    brand: "Swix",
    series: "Klister",
    name: "KX35 Violet Special Klister",
    category: "klister",
    tempRange: "+1°C bis -4°C",
    ironTemp: "Spachtel",
    color: "#7c3aed",
  },
  {
    id: "swix-kx40s",
    brand: "Swix",
    series: "Klister",
    name: "KX40S Silver Klister",
    category: "klister",
    tempRange: "+2°C bis -4°C",
    ironTemp: "Spachtel",
    color: "#94a3b8",
  },
  {
    id: "swix-kx45",
    brand: "Swix",
    series: "Klister",
    name: "KX45 Violet Klister",
    category: "klister",
    tempRange: "+4°C bis -2°C",
    ironTemp: "Spachtel",
    color: "#a855f7",
  },
  {
    id: "swix-kx65",
    brand: "Swix",
    series: "Klister",
    name: "KX65 Red Klister",
    category: "klister",
    tempRange: "+5°C bis +1°C",
    ironTemp: "Spachtel",
    color: "#ef4444",
  },
  {
    id: "swix-kx75",
    brand: "Swix",
    series: "Klister",
    name: "KX75 Red Extra Wet Klister",
    category: "klister",
    tempRange: "+15°C bis +2°C",
    ironTemp: "Spachtel",
    color: "#dc2626",
  },
  {
    id: "swix-k22n",
    brand: "Swix",
    series: "Klister",
    name: "K22N Universal VM Klister",
    category: "klister",
    tempRange: "+10°C bis -3°C",
    ironTemp: "Spachtel",
    color: "#cbd5e1",
  },
  {
    id: "swix-kn33",
    brand: "Swix",
    series: "Klister",
    name: "KN33 Nero Klister",
    category: "klister",
    tempRange: "+1°C bis -7°C",
    ironTemp: "Spachtel",
    color: "#52525b",
  },
  {
    id: "swix-kn44",
    brand: "Swix",
    series: "Klister",
    name: "KN44 Nero Warm Klister",
    category: "klister",
    tempRange: "+5°C bis -3°C",
    ironTemp: "Spachtel",
    color: "#3f3f46",
  },

  // =========================================================================
  // SWIX — Legacy (CH / LF / HF Altbestand)
  // =========================================================================
  {
    id: "swix-ch4",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "CH4X Green",
    category: "glide",
    tempRange: "-12°C bis -32°C",
    ironTemp: "155°C",
    color: "#22c55e",
  },
  {
    id: "swix-ch6",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "CH6X Blue",
    category: "glide",
    tempRange: "-5°C bis -10°C",
    ironTemp: "145°C",
    color: "#2563eb",
  },
  {
    id: "swix-ch7",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "CH7X Violet",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "140°C",
    color: "#8b5cf6",
  },
  {
    id: "swix-ch8",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "CH8X Red",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "130°C",
    color: "#ef4444",
  },
  {
    id: "swix-ch10",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "CH10X Yellow",
    category: "glide",
    tempRange: "0°C bis +10°C",
    ironTemp: "120°C",
    color: "#eab308",
  },
  {
    id: "swix-lf6",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "LF6X Blue",
    category: "glide",
    tempRange: "-5°C bis -10°C",
    ironTemp: "145°C",
    color: "#2563eb",
  },
  {
    id: "swix-lf7",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "LF7X Violet",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "140°C",
    color: "#8b5cf6",
  },
  {
    id: "swix-lf8",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "LF8X Red",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "130°C",
    color: "#ef4444",
  },
  {
    id: "swix-hf6",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "HF6X Blue",
    category: "glide",
    tempRange: "-5°C bis -10°C",
    ironTemp: "145°C",
    color: "#2563eb",
  },
  {
    id: "swix-hf7",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "HF7X Violet",
    category: "glide",
    tempRange: "-2°C bis -8°C",
    ironTemp: "140°C",
    color: "#8b5cf6",
  },
  {
    id: "swix-hf8",
    brand: "Swix",
    series: "CH / LF / HF",
    name: "HF8X Red",
    category: "glide",
    tempRange: "-4°C bis +4°C",
    ironTemp: "130°C",
    color: "#ef4444",
  },

  // =========================================================================
  // TOKO — Base Performance (Fluoro-Free Hot Wax & Base)
  // =========================================================================
  {
    id: "toko-bp-yellow",
    brand: "Toko",
    series: "Base Performance",
    name: "Base Performance Hot Wax Yellow",
    category: "glide",
    tempRange: "0°C bis -6°C",
    ironTemp: "130°C",
    color: "#eab308",
  },
  {
    id: "toko-bp-red",
    brand: "Toko",
    series: "Base Performance",
    name: "Base Performance Hot Wax Red",
    category: "glide",
    tempRange: "-4°C bis -12°C",
    ironTemp: "140°C",
    color: "#ef4444",
  },
  {
    id: "toko-bp-blue",
    brand: "Toko",
    series: "Base Performance",
    name: "Base Performance Hot Wax Blue",
    category: "glide",
    tempRange: "-10°C bis -30°C",
    ironTemp: "150°C",
    color: "#2563eb",
  },
  {
    id: "toko-bp-cleaning",
    brand: "Toko",
    series: "Base Performance",
    name: "Base Performance Cleaning / Base",
    category: "glide",
    tempRange: "0°C bis -10°C",
    ironTemp: "130°C",
    color: "#fef08a",
  },
  {
    id: "toko-all-in-one",
    brand: "Toko",
    series: "Base Performance",
    name: "All-in-One Hot Wax Universal",
    category: "glide",
    tempRange: "0°C bis -30°C",
    ironTemp: "140°C",
    color: "#f8fafc",
  },
  {
    id: "toko-all-in-one-warm",
    brand: "Toko",
    series: "Base Performance",
    name: "All-in-One Wipe & Brush",
    category: "glide",
    tempRange: "0°C bis -20°C",
    ironTemp: "135°C",
    color: "#fde047",
  },

  // =========================================================================
  // TOKO — High Performance (Fluoro-Free Race Hot Wax)
  // =========================================================================
  {
    id: "toko-hp-yellow",
    brand: "Toko",
    series: "High Performance",
    name: "High Performance Hot Wax Yellow",
    category: "glide",
    tempRange: "0°C bis -6°C",
    ironTemp: "130°C",
    color: "#eab308",
  },
  {
    id: "toko-hp-red",
    brand: "Toko",
    series: "High Performance",
    name: "High Performance Hot Wax Red",
    category: "glide",
    tempRange: "-4°C bis -12°C",
    ironTemp: "140°C",
    color: "#ef4444",
  },
  {
    id: "toko-hp-blue",
    brand: "Toko",
    series: "High Performance",
    name: "High Performance Hot Wax Blue",
    category: "glide",
    tempRange: "-10°C bis -30°C",
    ironTemp: "150°C",
    color: "#2563eb",
  },
  {
    id: "toko-polar-race",
    brand: "Toko",
    series: "High Performance",
    name: "Polar Race Wax / Powder",
    category: "glide",
    tempRange: "-12°C bis -30°C",
    ironTemp: "155°C",
    color: "#38bdf8",
  },

  // =========================================================================
  // TOKO — Liquid Paraffin & Express
  // =========================================================================
  {
    id: "toko-bp-liq-yellow",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "Base Performance Liquid Yellow",
    category: "liquid",
    tempRange: "0°C bis -6°C",
    ironTemp: "Flüssig",
    color: "#eab308",
  },
  {
    id: "toko-bp-liq-red",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "Base Performance Liquid Red",
    category: "liquid",
    tempRange: "-4°C bis -12°C",
    ironTemp: "Flüssig",
    color: "#ef4444",
  },
  {
    id: "toko-bp-liq-blue",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "Base Performance Liquid Blue",
    category: "liquid",
    tempRange: "-10°C bis -30°C",
    ironTemp: "Flüssig",
    color: "#2563eb",
  },
  {
    id: "toko-hp-liq-yellow",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "High Performance Liquid Yellow",
    category: "liquid",
    tempRange: "0°C bis -6°C",
    ironTemp: "Flüssig",
    color: "#eab308",
  },
  {
    id: "toko-hp-liq-red",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "High Performance Liquid Red",
    category: "liquid",
    tempRange: "-4°C bis -12°C",
    ironTemp: "Flüssig",
    color: "#ef4444",
  },
  {
    id: "toko-hp-liq-blue",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "High Performance Liquid Blue",
    category: "liquid",
    tempRange: "-10°C bis -30°C",
    ironTemp: "Flüssig",
    color: "#2563eb",
  },
  {
    id: "toko-express-universal",
    brand: "Toko",
    series: "Liquid Paraffin",
    name: "Express Liquid / Pocket Universal",
    category: "liquid",
    tempRange: "0°C bis -30°C",
    ironTemp: "Flüssig",
    color: "#facc15",
  },

  // =========================================================================
  // TOKO — Jet Top Finish (Powder & Liquid)
  // =========================================================================
  {
    id: "toko-jet-powder-warm",
    brand: "Toko",
    series: "Jet Top Finish",
    name: "Jet Powder Top Finish Warm",
    category: "glide",
    tempRange: "0°C bis -4°C",
    ironTemp: "160°C",
    color: "#eab308",
  },
  {
    id: "toko-jet-powder-mid",
    brand: "Toko",
    series: "Jet Top Finish",
    name: "Jet Powder Top Finish Mid",
    category: "glide",
    tempRange: "-2°C bis -10°C",
    ironTemp: "160°C",
    color: "#ef4444",
  },
  {
    id: "toko-jet-powder-cold",
    brand: "Toko",
    series: "Jet Top Finish",
    name: "Jet Powder Top Finish Cold",
    category: "glide",
    tempRange: "-8°C bis -20°C",
    ironTemp: "160°C",
    color: "#2563eb",
  },
  {
    id: "toko-jet-liq-warm",
    brand: "Toko",
    series: "Jet Top Finish",
    name: "Jet Liquid Top Finish Warm",
    category: "liquid",
    tempRange: "0°C bis -4°C",
    ironTemp: "Spray",
    color: "#eab308",
  },
  {
    id: "toko-jet-liq-mid",
    brand: "Toko",
    series: "Jet Top Finish",
    name: "Jet Liquid Top Finish Mid",
    category: "liquid",
    tempRange: "-2°C bis -12°C",
    ironTemp: "Spray",
    color: "#ef4444",
  },
  {
    id: "toko-jet-liq-cold",
    brand: "Toko",
    series: "Jet Top Finish",
    name: "Jet Liquid Top Finish Cold",
    category: "liquid",
    tempRange: "-8°C bis -20°C",
    ironTemp: "Spray",
    color: "#2563eb",
  },

  // =========================================================================
  // TOKO — Nordic GripWax (Steigwachs)
  // =========================================================================
  {
    id: "toko-grip-base-green",
    brand: "Toko",
    series: "Nordic GripWax",
    name: "Nordic GripWax Base Green",
    category: "grip",
    tempRange: "-1°C bis -30°C",
    ironTemp: "110°C",
    color: "#16a34a",
  },
  {
    id: "toko-grip-x-cold",
    brand: "Toko",
    series: "Nordic GripWax",
    name: "Nordic GripWax X-Cold",
    category: "grip",
    tempRange: "-12°C bis -30°C",
    ironTemp: "Kork",
    color: "#22c55e",
  },
  {
    id: "toko-grip-blue",
    brand: "Toko",
    series: "Nordic GripWax",
    name: "Nordic GripWax Blue",
    category: "grip",
    tempRange: "-7°C bis -30°C",
    ironTemp: "Kork",
    color: "#2563eb",
  },
  {
    id: "toko-grip-red",
    brand: "Toko",
    series: "Nordic GripWax",
    name: "Nordic GripWax Red",
    category: "grip",
    tempRange: "-2°C bis -10°C",
    ironTemp: "Kork",
    color: "#ef4444",
  },
  {
    id: "toko-grip-yellow",
    brand: "Toko",
    series: "Nordic GripWax",
    name: "Nordic GripWax Yellow",
    category: "grip",
    tempRange: "0°C bis -2°C",
    ironTemp: "Kork",
    color: "#eab308",
  },

  // =========================================================================
  // TOKO — Nordic Klister
  // =========================================================================
  {
    id: "toko-klister-base-green",
    brand: "Toko",
    series: "Nordic Klister",
    name: "Nordic Base Klister Green",
    category: "klister",
    tempRange: "-1°C bis -25°C",
    ironTemp: "Heißluft / Eisen",
    color: "#16a34a",
  },
  {
    id: "toko-klister-blue",
    brand: "Toko",
    series: "Nordic Klister",
    name: "Nordic Klister Blue",
    category: "klister",
    tempRange: "-7°C bis -30°C",
    ironTemp: "Spachtel",
    color: "#2563eb",
  },
  {
    id: "toko-klister-red",
    brand: "Toko",
    series: "Nordic Klister",
    name: "Nordic Klister Red",
    category: "klister",
    tempRange: "-1°C bis -8°C",
    ironTemp: "Spachtel",
    color: "#ef4444",
  },
  {
    id: "toko-klister-yellow",
    brand: "Toko",
    series: "Nordic Klister",
    name: "Nordic Klister Yellow",
    category: "klister",
    tempRange: "+10°C bis -2°C",
    ironTemp: "Spachtel",
    color: "#eab308",
  },
  {
    id: "toko-klister-universal",
    brand: "Toko",
    series: "Nordic Klister",
    name: "Nordic Klister Universal",
    category: "klister",
    tempRange: "+10°C bis -5°C",
    ironTemp: "Spachtel",
    color: "#e2e8f0",
  },

  // =========================================================================
  // TOKO — Legacy (NF / LF / HF Altbestand)
  // =========================================================================
  {
    id: "toko-lf-yellow",
    brand: "Toko",
    series: "NF / LF / HF",
    name: "LF Hot Wax Yellow",
    category: "glide",
    tempRange: "0°C bis -6°C",
    ironTemp: "130°C",
    color: "#eab308",
  },
  {
    id: "toko-lf-red",
    brand: "Toko",
    series: "NF / LF / HF",
    name: "LF Hot Wax Red",
    category: "glide",
    tempRange: "-4°C bis -12°C",
    ironTemp: "140°C",
    color: "#ef4444",
  },
  {
    id: "toko-lf-blue",
    brand: "Toko",
    series: "NF / LF / HF",
    name: "LF Hot Wax Blue",
    category: "glide",
    tempRange: "-10°C bis -30°C",
    ironTemp: "150°C",
    color: "#2563eb",
  },
  {
    id: "toko-hf-yellow",
    brand: "Toko",
    series: "NF / LF / HF",
    name: "HF Hot Wax Yellow",
    category: "glide",
    tempRange: "0°C bis -6°C",
    ironTemp: "130°C",
    color: "#eab308",
  },
  {
    id: "toko-hf-red",
    brand: "Toko",
    series: "NF / LF / HF",
    name: "HF Hot Wax Red",
    category: "glide",
    tempRange: "-4°C bis -12°C",
    ironTemp: "140°C",
    color: "#ef4444",
  },
  {
    id: "toko-hf-blue",
    brand: "Toko",
    series: "NF / LF / HF",
    name: "HF Hot Wax Blue",
    category: "glide",
    tempRange: "-10°C bis -30°C",
    ironTemp: "150°C",
    color: "#2563eb",
  },
];

const WAX_BY_ID = new Map(WAX_CATALOG.map((wax) => [wax.id, wax]));

/**
 * Looks up a catalog wax item by its ID.
 * @param {string|null|undefined} waxId
 * @returns {object|null}
 */
export function getWaxById(waxId) {
  if (!waxId) return null;
  return WAX_BY_ID.get(String(waxId)) || null;
}

/**
 * Returns the full display label of a catalog wax (e.g. "Swix PS6 Blue").
 * @param {object|null|undefined} wax
 * @returns {string}
 */
export function formatWaxLabel(wax) {
  if (!wax) return "";
  return `${wax.brand} ${wax.name}`.trim();
}

/**
 * Returns distinct series names for a given brand ("Swix" or "Toko") in catalog order,
 * optionally filtered by wax category keys (e.g. ['glide', 'liquid'] or ['grip', 'klister']).
 * @param {string} brand
 * @param {Array<string>|null} [categories=null]
 * @returns {Array<string>}
 */
export function getSeriesForBrand(brand, categories = null) {
  const seen = new Set();
  const result = [];
  WAX_CATALOG.forEach((item) => {
    if (brand !== "all" && item.brand !== brand) return;
    if (Array.isArray(categories) && !categories.includes(item.category)) {
      return;
    }
    if (!seen.has(item.series)) {
      seen.add(item.series);
      result.push(item.series);
    }
  });
  return result;
}

/**
 * Grouped catalog of common cross-country ski hand structures (rilling).
 */
export const HAND_STRUCTURE_GROUPS = [
  {
    groupKey: "waxPrep.handStructureGroupLinear",
    items: [
      { id: "linear-0.5", i18nKey: "waxPrep.hsLinear05" },
      { id: "linear-0.75", i18nKey: "waxPrep.hsLinear075" },
      { id: "linear-1.0", i18nKey: "waxPrep.hsLinear10" },
      { id: "linear-1.5", i18nKey: "waxPrep.hsLinear15" },
      { id: "linear-2.0", i18nKey: "waxPrep.hsLinear20" },
    ],
  },
  {
    groupKey: "waxPrep.handStructureGroupV",
    items: [
      { id: "v-0.5", i18nKey: "waxPrep.hsV05" },
      { id: "v-1.0", i18nKey: "waxPrep.hsV10" },
      { id: "v-1.5", i18nKey: "waxPrep.hsV15" },
    ],
  },
  {
    groupKey: "waxPrep.handStructureGroupSpecial",
    items: [
      { id: "cross-1.0", i18nKey: "waxPrep.hsCross10" },
      { id: "screw-fine", i18nKey: "waxPrep.hsScrewFine" },
      { id: "screw-coarse", i18nKey: "waxPrep.hsScrewCoarse" },
    ],
  },
];

const HAND_STRUCTURE_BY_ID = new Map(
  HAND_STRUCTURE_GROUPS.flatMap((group) =>
    group.items.map((item) => [item.id, item]),
  ),
);

/**
 * Looks up a catalog hand structure item by its ID.
 * @param {string|null|undefined} id
 * @returns {{ id: string, i18nKey: string } | null}
 */
export function getHandStructureById(id) {
  if (!id) return null;
  return HAND_STRUCTURE_BY_ID.get(String(id)) || null;
}

/**
 * Catalog of common base-cleaning methods for cross-country skis.
 */
export const BASE_CLEANING_CATALOG = [
  { id: "done", i18nKey: "waxPrep.bcDone" },
  { id: "flour-cleaner", i18nKey: "waxPrep.bcFlourCleaner" },
  { id: "glide-cleaner", i18nKey: "waxPrep.bcGlideCleaner" },
  { id: "hot-scrape", i18nKey: "waxPrep.bcHotScrape" },
  { id: "base-prep", i18nKey: "waxPrep.bcBasePrep" },
  { id: "kick-cleaner", i18nKey: "waxPrep.bcKickCleaner" },
  { id: "brush-clean", i18nKey: "waxPrep.bcBrushClean" },
];

const BASE_CLEANING_BY_ID = new Map(
  BASE_CLEANING_CATALOG.map((item) => [item.id, item]),
);

/**
 * Looks up a catalog base-cleaning item by its ID.
 * @param {string|null|undefined} id
 * @returns {{ id: string, i18nKey: string } | null}
 */
export function getBaseCleaningById(id) {
  if (!id) return null;
  return BASE_CLEANING_BY_ID.get(String(id)) || null;
}
