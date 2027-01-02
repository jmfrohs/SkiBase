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

import { apiUrl } from "../utils/api-url.js";
import { renderAvatar } from "../utils/avatar.js";
import { initMenuOrder } from "./menu-order.js";

initMenuOrder();

const profileName = document.getElementById("menuProfileName");
const profileAvatar = document.getElementById("menuProfileAvatar");
const profileAvatarFallback = document.getElementById(
  "menuProfileAvatarFallback",
);
const profileLink = document.getElementById("menuProfileLink");
const profileHint = document.getElementById("menuProfileHint");

async function loadProfileName() {
  try {
    const response = await fetch(apiUrl("/api/auth/me"));
    if (response.status === 401) {
      profileName.textContent = "Lokales Profil";
      if (profileHint) profileHint.textContent = "Optionales Konto einrichten";
      if (profileLink) profileLink.href = "login.html";
      return;
    }
    if (
      !response.ok ||
      !(response.headers.get("content-type") || "").includes("application/json")
    ) {
      throw new Error("Der SkiBase-Server ist nicht erreichbar.");
    }

    const { user } = await response.json();
    const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
    profileName.textContent = fullName || user.email || "Profil";
    if (profileHint) profileHint.textContent = "Konto verwalten";
    if (profileLink) profileLink.href = "profile.html";
    renderAvatar(profileAvatar, profileAvatarFallback, user.avatar);
  } catch (error) {
    profileName.textContent = "Lokales Profil";
    if (profileHint) profileHint.textContent = "Kein Konto erforderlich";
    if (profileLink) profileLink.href = "login.html";
    console.warn("Konto nicht angemeldet:", error.message);
  }
}

loadProfileName();
