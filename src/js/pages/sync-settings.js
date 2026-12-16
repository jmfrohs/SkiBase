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

import { t } from "../lang/lang.js";
import {
  getDataSyncState,
  initializeDataSync,
  setDataSyncPreferences,
} from "../data/account-sync.js";

const syncSkis = document.getElementById("syncSkis");
const syncLogbook = document.getElementById("syncLogbook");
const dataSyncStatus = document.getElementById("dataSyncStatus");
const dataSyncLogin = document.getElementById("dataSyncLogin");

function renderDataSync() {
  const state = getDataSyncState();
  syncSkis.checked = state.preferences.skis;
  syncLogbook.checked = state.preferences.logbook;
  syncSkis.disabled = !state.signedIn;
  syncLogbook.disabled = !state.signedIn;
  dataSyncLogin.classList.toggle("hidden", !state.loginRequired);
  dataSyncStatus.textContent = state.signedIn
    ? state.error
      ? t("settings.syncError")
      : t(
          state.preferences.skis || state.preferences.logbook
            ? "settings.syncActive"
            : "settings.syncInactive",
        )
    : state.error
      ? t("settings.syncError")
      : t("settings.signInForSync");
  dataSyncStatus.classList.toggle("text-red-300", Boolean(state.error));
}

async function updateDataSync() {
  syncSkis.disabled = true;
  syncLogbook.disabled = true;
  dataSyncStatus.textContent = t("settings.syncSaving");
  dataSyncStatus.classList.remove("text-red-300");
  try {
    await setDataSyncPreferences({
      skis: syncSkis.checked,
      logbook: syncLogbook.checked,
    });
  } catch (error) {
    dataSyncStatus.textContent = error.message || t("settings.syncError");
    dataSyncStatus.classList.add("text-red-300");
  } finally {
    renderDataSync();
  }
}

syncSkis.addEventListener("change", updateDataSync);
syncLogbook.addEventListener("change", updateDataSync);
initializeDataSync().then(renderDataSync);
window.addEventListener("skibase:sync-state-changed", renderDataSync);
