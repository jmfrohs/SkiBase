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

const LOCAL_SUBSCRIPTION_KEY = "skibase_local_subscription";
const LIMITED_ENTITLEMENTS = Object.freeze({
  maxSkis: 3,
  maxLogEntriesPerDay: 3,
  maxWaxEntriesPerDay: 3,
  maxWaxRecommendations: 1,
  showWaxAlternatives: false,
});
const PRO_ENTITLEMENTS = Object.freeze({
  maxSkis: Infinity,
  maxLogEntriesPerDay: Infinity,
  maxWaxEntriesPerDay: Infinity,
  maxWaxRecommendations: 12,
  showWaxAlternatives: true,
});

let cachedSubscription = null;
let subscriptionPromise = null;

function localSubscriptionState(freePremiumMode = false) {
  let state = null;
  try {
    state = JSON.parse(localStorage.getItem(LOCAL_SUBSCRIPTION_KEY) || "null");
  } catch (error) {
    console.error("Lokaler Abo-Status konnte nicht gelesen werden:", error);
  }

  return normalizeSubscription({
    plan: freePremiumMode || state?.plan === "pro" ? "pro" : "free",
    freePremiumMode,
    trialStartedAt: null,
    trialEndsAt: null,
  });
}

function normalizeSubscription(subscription = {}) {
  const freePremiumMode = subscription.freePremiumMode === true;
  const isPro = freePremiumMode || subscription.plan === "pro";
  const trialEndsAt = Number.isFinite(Date.parse(subscription.trialEndsAt))
    ? Date.parse(subscription.trialEndsAt)
    : 0;
  const trial = subscription.plan === "trial" && trialEndsAt > Date.now();
  return {
    plan: isPro ? "pro" : trial ? "trial" : "free",
    trialStartedAt: subscription.trialStartedAt || null,
    trialEndsAt: subscription.trialEndsAt || null,
    trialDaysRemaining: trial
      ? Math.max(
          1,
          Math.ceil((trialEndsAt - Date.now()) / (24 * 60 * 60 * 1000)),
        )
      : 0,
    freePremiumMode,
    entitlements: {
      ...(isPro ? PRO_ENTITLEMENTS : LIMITED_ENTITLEMENTS),
      ...(freePremiumMode ? { maxWaxRecommendations: Infinity } : {}),
    },
  };
}

export async function getSubscription({ refresh = false } = {}) {
  if (cachedSubscription && !refresh) return cachedSubscription;
  if (subscriptionPromise && !refresh) return subscriptionPromise;
  if (!globalThis.location?.origin || globalThis.location.origin === "null") {
    cachedSubscription = localSubscriptionState();
    return cachedSubscription;
  }

  subscriptionPromise = fetch(apiUrl("/api/auth/me"), {
    headers: { accept: "application/json" },
  })
    .then(async (response) => {
      if (response.status === 401) {
        const configResponse = await fetch(apiUrl("/api/auth/config"), {
          headers: { accept: "application/json" },
        });
        if (!configResponse.ok) return localSubscriptionState();
        const config = await configResponse.json();
        return localSubscriptionState(config.freePremiumMode === true);
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      return normalizeSubscription(payload.user?.subscription);
    })
    .catch((error) => {
      console.error("Abo-Status konnte nicht geladen werden:", error);
      return localSubscriptionState();
    })
    .then((subscription) => {
      cachedSubscription = subscription;
      return subscription;
    })
    .finally(() => {
      subscriptionPromise = null;
    });

  return subscriptionPromise;
}

export function getCachedSubscription() {
  return cachedSubscription || localSubscriptionState();
}
