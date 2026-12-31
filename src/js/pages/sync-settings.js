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
import { renderProFeatureNotice } from "../components/plan-limit-notice.js";

const syncSkis = document.getElementById("syncSkis");
const syncLogbook = document.getElementById("syncLogbook");
const mainSection = syncSkis?.closest("main");
const dataSyncStatus = document.getElementById("dataSyncStatus");
const syncProNotice = document.getElementById("syncProNotice");

function renderDataSync() {
  const state = getDataSyncState();

  if (mainSection) mainSection.inert = !state.signedIn;
  syncSkis.checked = state.preferences.skis;
  syncLogbook.checked = state.preferences.logbook;
  syncSkis.disabled = !state.signedIn;
  syncLogbook.disabled = !state.signedIn;

  if (!state.signedIn) {
    renderProFeatureNotice(syncProNotice, {
      signedIn: false,
      title: t("settings.syncAuthTitle"),
      message: t("settings.signInForSync"),
      hint: t("settings.syncAuthHint"),
      showSubscriptionLink: false,
    });
  } else {
    syncProNotice.classList.add("hidden");
    syncProNotice.replaceChildren();
  }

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
renderDataSync();
initializeDataSync().then(renderDataSync);
window.addEventListener("skibase:sync-state-changed", renderDataSync);
