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

const PRO_STATUSES = new Set(["active", "trialing", "past_due"]);
const PRICE_CACHE_TTL = 10 * 60 * 1000;
const INTERVALS = Object.freeze({
  month: "STRIPE_PRICE_MONTHLY",
  year: "STRIPE_PRICE_YEARLY",
});

class BillingError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function createBilling({ store, appOrigin, env = process.env, createClient }) {
  let client = null;
  let priceCache = { expiresAt: 0, prices: [] };

  function secretKey() {
    return String(env.STRIPE_SECRET_KEY || "").trim();
  }

  function webhookSecret() {
    return String(env.STRIPE_WEBHOOK_SECRET || "").trim();
  }

  function priceIds() {
    return Object.fromEntries(
      Object.entries(INTERVALS)
        .map(([interval, name]) => [interval, String(env[name] || "").trim()])
        .filter(([, priceId]) => priceId),
    );
  }

  function isEnabled() {
    return Boolean(
      secretKey() && webhookSecret() && Object.keys(priceIds()).length,
    );
  }

  function stripe() {
    if (!isEnabled()) {
      throw new BillingError(
        "billing-disabled",
        "Die Bezahlung ist auf diesem Server nicht eingerichtet.",
        503,
      );
    }
    client ||= createClient(secretKey());
    return client;
  }

  async function publicPlans() {
    if (!isEnabled()) return [];
    const configured = priceIds();
    if (Date.now() < priceCache.expiresAt) return priceCache.prices;

    const plans = await Promise.all(
      Object.entries(configured).map(async ([interval, priceId]) => {
        try {
          const price = await stripe().prices.retrieve(priceId);
          return {
            interval,
            amount: price.unit_amount,
            currency: price.currency,
          };
        } catch (error) {
          console.error(
            `Stripe-Preis ${interval} konnte nicht geladen werden:`,
            error.message,
          );
          return { interval, amount: null, currency: null };
        }
      }),
    );
    const complete = plans.every((plan) => plan.amount !== null);
    priceCache = {
      expiresAt: Date.now() + (complete ? PRICE_CACHE_TTL : 30 * 1000),
      prices: plans,
    };
    return plans;
  }

  function billingSummary(billing) {
    if (!billing) return null;
    return {
      status: billing.status || null,
      interval: billing.interval || null,
      currentPeriodEnd: billing.currentPeriodEnd || null,
      cancelAtPeriodEnd: Boolean(billing.cancelAtPeriodEnd),
      manageable: Boolean(billing.customerId),
    };
  }

  async function createCheckoutSession(user, interval) {
    const priceId = priceIds()[interval];
    if (!priceId) {
      throw new BillingError(
        "billing-interval",
        "Dieser Tarif ist nicht verfügbar.",
      );
    }
    if (user.subscription?.plan === "pro") {
      throw new BillingError(
        "billing-already-pro",
        "Für dieses Konto ist Pro bereits aktiv.",
        409,
      );
    }
    const customerId = user.subscription?.billing?.customerId;
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      ...(customerId
        ? { customer: customerId }
        : { customer_email: user.email }),
      subscription_data: { metadata: { userId: user.id } },
      allow_promotion_codes: true,
      success_url: `${appOrigin}/profile.html?billing=success`,
      cancel_url: `${appOrigin}/profile.html?billing=cancelled`,
    });
    return session.url;
  }

  async function createPortalSession(user) {
    const customerId = user.subscription?.billing?.customerId;
    if (!customerId) {
      throw new BillingError(
        "billing-no-customer",
        "Für dieses Konto gibt es kein Abonnement.",
        404,
      );
    }
    const session = await stripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: `${appOrigin}/profile.html`,
    });
    return session.url;
  }

  function periodEnd(subscription) {
    const seconds =
      subscription.items?.data?.[0]?.current_period_end ??
      subscription.current_period_end;
    return Number.isFinite(seconds)
      ? new Date(seconds * 1000).toISOString()
      : null;
  }

  function resolveUser(subscription, fallbackUserId) {
    const customerId =
      typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer?.id;
    return (
      store.findByStripeCustomer(customerId) ||
      store.findById(subscription.metadata?.userId || fallbackUserId)
    );
  }

  function applySubscription(subscription, fallbackUserId) {
    const user = resolveUser(subscription, fallbackUserId);
    if (!user) return null;

    const current = user.subscription?.billing;
    const isCurrent =
      !current?.subscriptionId || current.subscriptionId === subscription.id;
    if (!isCurrent && PRO_STATUSES.has(current.status)) return user;
    if (
      !current?.subscriptionId &&
      user.subscription?.plan === "pro" &&
      user.subscription?.source !== "stripe"
    ) {
      return user;
    }

    const active = PRO_STATUSES.has(subscription.status);
    const customerId =
      typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer?.id;
    const now = new Date().toISOString();
    return store.update(user.id, {
      subscription: {
        ...(user.subscription || {}),
        plan: active ? "pro" : "free",
        source: "stripe",
        ...(active
          ? {}
          : {
              freeSelectedAt: user.subscription?.freeSelectedAt || now,
              trialStartedAt:
                user.subscription?.trialStartedAt ||
                new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
            }),
        billing: {
          customerId,
          subscriptionId: subscription.id,
          status: subscription.status,
          interval:
            subscription.items?.data?.[0]?.price?.recurring?.interval || null,
          currentPeriodEnd: periodEnd(subscription),
          cancelAtPeriodEnd: Boolean(
            subscription.cancel_at_period_end || subscription.cancel_at,
          ),
          updatedAt: now,
        },
      },
    });
  }

  async function handleEvent(event) {
    const object = event.data?.object;
    if (!object) return;

    if (event.type === "checkout.session.completed") {
      if (object.mode !== "subscription" || !object.subscription) return;
      const subscriptionId =
        typeof object.subscription === "string"
          ? object.subscription
          : object.subscription.id;
      const subscription =
        await stripe().subscriptions.retrieve(subscriptionId);
      applySubscription(subscription, object.client_reference_id);
      return;
    }

    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      applySubscription(object);
    }
  }

  async function webhookHandler(req, res) {
    let event;
    try {
      event = stripe().webhooks.constructEvent(
        req.body,
        req.get("stripe-signature") || "",
        webhookSecret(),
      );
    } catch (error) {
      if (error instanceof BillingError) {
        return res.status(error.status).json({ error: error.message });
      }
      console.error("Stripe-Webhook abgelehnt:", error.message);
      return res.status(400).json({ error: "Ungültige Signatur." });
    }

    try {
      await handleEvent(event);
      res.json({ received: true });
    } catch (error) {
      console.error(
        `Stripe-Ereignis ${event.type} fehlgeschlagen:`,
        error.message,
      );
      res
        .status(500)
        .json({ error: "Ereignis konnte nicht verarbeitet werden." });
    }
  }

  async function cancelSubscriptionForDeletion(user) {
    const billing = user.subscription?.billing;
    if (!billing?.subscriptionId || !PRO_STATUSES.has(billing.status)) return;
    try {
      await stripe().subscriptions.cancel(billing.subscriptionId);
    } catch (error) {
      if (error.code === "resource_missing") return;
      throw new BillingError(
        "billing-cancel-failed",
        "Das Abonnement konnte nicht gekündigt werden. Bitte kündige es zuerst über „Abo verwalten“.",
        502,
      );
    }
  }

  return {
    BillingError,
    isEnabled,
    publicPlans,
    billingSummary,
    createCheckoutSession,
    createPortalSession,
    cancelSubscriptionForDeletion,
    handleEvent,
    webhookHandler,
  };
}

module.exports = { createBilling, BillingError, PRO_STATUSES };
