/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44
*/

import { renderAvatar } from "../utils/avatar.js";

const profileName = document.getElementById("menuProfileName");
const profileAvatar = document.getElementById("menuProfileAvatar");
const profileAvatarFallback = document.getElementById(
  "menuProfileAvatarFallback",
);

async function loadProfileName() {
  try {
    const response = await fetch("/api/auth/me");
    if (
      !response.ok ||
      !(response.headers.get("content-type") || "").includes("application/json")
    ) {
      throw new Error("Der SkiBase-Server ist nicht erreichbar.");
    }

    const { user } = await response.json();
    const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
    profileName.textContent = fullName || user.email || "Profil";
    renderAvatar(profileAvatar, profileAvatarFallback, user.avatar);
  } catch (error) {
    console.error("Nutzername konnte nicht geladen werden:", error);
  }
}

loadProfileName();
