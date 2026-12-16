import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
process.env.AUTH_DATA_DIR = mkdtempSync(
  path.join(tmpdir(), "skibase-billing-"),
);

const store = require("../server/auth-store.js");
const { createBilling, BillingError } = require("../server/billing.js");

const env = {
  STRIPE_SECRET_KEY: "sk_test_123",
  STRIPE_WEBHOOK_SECRET: "whsec_123",
  STRIPE_PRICE_MONTHLY: "price_month",
  STRIPE_PRICE_YEARLY: "price_year",
};

function fakeStripe(overrides = {}) {
  const calls = { checkout: [], portal: [], cancelled: [] };
  const client = {
    calls,
    checkout: {
      sessions: {
        create: async (params) => {
          calls.checkout.push(params);
          return { url: "https://checkout.stripe.test/session" };
        },
      },
    },
    billingPortal: {
      sessions: {
        create: async (params) => {
          calls.portal.push(params);
          return { url: "https://billing.stripe.test/portal" };
        },
      },
    },
    subscriptions: {
      retrieve: async (id) => subscription({ id }),
      cancel: async (id) => calls.cancelled.push(id),
    },
    prices: {
      retrieve: async (id) => ({
        unit_amount: id === "price_month" ? 399 : 3499,
        currency: "eur",
      }),
    },
    webhooks: {
      constructEvent: (body, signature) => {
        if (signature !== "valid") throw new Error("bad signature");
        return JSON.parse(body.toString());
      },
    },
    ...overrides,
  };
  return client;
}

function subscription(fields = {}) {
  const id = fields.id || "sub_1";
  return {
    id,
    customer: `cus_${id}`,
    status: "active",
    cancel_at_period_end: false,
    metadata: {},
    items: {
      data: [
        {
          current_period_end: 1_900_000_000,
          price: { recurring: { interval: "month" } },
        },
      ],
    },
    ...fields,
  };
}

let counter = 0;
function createUser(subscriptionState) {
  counter += 1;
  const now = new Date().toISOString();
  return store.create({
    id: `billing-user-${counter}`,
    email: `billing${counter}@example.com`,
    firstName: "",
    lastName: "",
    passwordHash: null,
    providers: [],
    credentials: [],
    subscription: subscriptionState,
    createdAt: now,
    updatedAt: now,
  });
}

function setup(clientOverrides, envOverrides = {}) {
  const client = fakeStripe(clientOverrides);
  const billing = createBilling({
    store,
    appOrigin: "https://app.example.com",
    env: { ...env, ...envOverrides },
    createClient: () => client,
  });
  return { billing, client };
}

function completed(user, subscriptionId = "sub_1") {
  return {
    type: "checkout.session.completed",
    data: {
      object: {
        mode: "subscription",
        subscription: subscriptionId,
        client_reference_id: user.id,
      },
    },
  };
}

test("billing stays disabled until keys, webhook secret and a price exist", async () => {
  assert.equal(setup({}, { STRIPE_SECRET_KEY: "" }).billing.isEnabled(), false);
  assert.equal(
    setup(
      {},
      { STRIPE_PRICE_MONTHLY: "", STRIPE_PRICE_YEARLY: "" },
    ).billing.isEnabled(),
    false,
  );
  const { billing } = setup();
  assert.equal(billing.isEnabled(), true);
  assert.deepEqual(await billing.publicPlans(), [
    { interval: "month", amount: 399, currency: "eur" },
    { interval: "year", amount: 3499, currency: "eur" },
  ]);
});

test("checkout creates a subscription session tied to the user", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing, client } = setup();

  assert.equal(
    await billing.createCheckoutSession(user, "year"),
    "https://checkout.stripe.test/session",
  );
  const params = client.calls.checkout[0];
  assert.equal(params.mode, "subscription");
  assert.equal(params.line_items[0].price, "price_year");
  assert.equal(params.client_reference_id, user.id);
  assert.equal(params.customer_email, user.email);
  assert.equal(params.subscription_data.metadata.userId, user.id);
  assert.equal(
    params.success_url,
    "https://app.example.com/profile.html?billing=success",
  );
  await assert.rejects(
    () => billing.createCheckoutSession(user, "weekly"),
    BillingError,
  );
});

test("checkout is refused for accounts that already have Pro", async () => {
  const user = createUser({ plan: "pro", source: "gift-code" });
  const { billing, client } = setup();

  await assert.rejects(
    () => billing.createCheckoutSession(user, "month"),
    (error) => error.status === 409,
  );
  assert.equal(client.calls.checkout.length, 0);
});

test("a completed checkout activates Pro and stores billing details", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing } = setup();

  await billing.handleEvent(completed(user));

  const updated = store.findById(user.id);
  assert.equal(updated.subscription.plan, "pro");
  assert.equal(updated.subscription.source, "stripe");
  assert.equal(updated.subscription.billing.customerId, "cus_sub_1");
  assert.equal(updated.subscription.billing.subscriptionId, "sub_1");
  assert.equal(updated.subscription.billing.interval, "month");
  assert.equal(store.findByStripeCustomer("cus_sub_1").id, user.id);
});

test("scheduled cancellation keeps Pro until the subscription is deleted", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing } = setup();
  await billing.handleEvent(completed(user, "sub_cancel"));

  await billing.handleEvent({
    type: "customer.subscription.updated",
    data: {
      object: subscription({ id: "sub_cancel", cancel_at_period_end: true }),
    },
  });
  let updated = store.findById(user.id);
  assert.equal(updated.subscription.plan, "pro");
  assert.equal(updated.subscription.billing.cancelAtPeriodEnd, true);

  await billing.handleEvent({
    type: "customer.subscription.deleted",
    data: { object: subscription({ id: "sub_cancel", status: "canceled" }) },
  });
  updated = store.findById(user.id);
  assert.equal(updated.subscription.plan, "free");
  assert.ok(updated.subscription.freeSelectedAt);
});

test("a failed payment keeps Pro while Stripe retries and ends it when unpaid", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing } = setup();
  await billing.handleEvent(completed(user, "sub_dunning"));

  await billing.handleEvent({
    type: "customer.subscription.updated",
    data: { object: subscription({ id: "sub_dunning", status: "past_due" }) },
  });
  assert.equal(store.findById(user.id).subscription.plan, "pro");

  await billing.handleEvent({
    type: "customer.subscription.updated",
    data: { object: subscription({ id: "sub_dunning", status: "unpaid" }) },
  });
  assert.equal(store.findById(user.id).subscription.plan, "free");
});

test("events for an older subscription cannot cancel the active one", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing } = setup();
  await billing.handleEvent(completed(user, "sub_new"));

  await billing.handleEvent({
    type: "customer.subscription.deleted",
    data: {
      object: subscription({
        id: "sub_old",
        customer: "cus_sub_new",
        status: "canceled",
      }),
    },
  });

  const updated = store.findById(user.id);
  assert.equal(updated.subscription.plan, "pro");
  assert.equal(updated.subscription.billing.subscriptionId, "sub_new");
});

test("a Stripe event never downgrades a permanent gift-code Pro account", async () => {
  const user = createUser({ plan: "pro", source: "gift-code" });
  const { billing } = setup();

  await billing.handleEvent({
    type: "customer.subscription.deleted",
    data: {
      object: subscription({
        id: "sub_gift",
        customer: "cus_gift",
        status: "canceled",
        metadata: { userId: user.id },
      }),
    },
  });

  assert.equal(store.findById(user.id).subscription.plan, "pro");
  assert.equal(store.findById(user.id).subscription.source, "gift-code");
});

test("the webhook rejects bad signatures and acknowledges valid events", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing } = setup();
  const respond = () => {
    const res = { statusCode: 200 };
    res.status = (code) => ((res.statusCode = code), res);
    res.json = (body) => ((res.body = body), res);
    return res;
  };
  const request = (signature, event) => ({
    body: Buffer.from(JSON.stringify(event)),
    get: () => signature,
  });

  const rejected = respond();
  await billing.webhookHandler(
    request("forged", completed(user, "sub_hook")),
    rejected,
  );
  assert.equal(rejected.statusCode, 400);
  assert.equal(store.findById(user.id).subscription.plan, "free");

  const accepted = respond();
  await billing.webhookHandler(
    request("valid", completed(user, "sub_hook")),
    accepted,
  );
  assert.equal(accepted.statusCode, 200);
  assert.equal(store.findById(user.id).subscription.plan, "pro");
});

test("deleting an account cancels its active subscription first", async () => {
  const user = createUser({
    plan: "free",
    trialStartedAt: new Date().toISOString(),
  });
  const { billing, client } = setup();
  await billing.handleEvent(completed(user, "sub_delete"));

  await billing.cancelSubscriptionForDeletion(store.findById(user.id));
  assert.deepEqual(client.calls.cancelled, ["sub_delete"]);

  const failing = setup({
    subscriptions: {
      cancel: async () => {
        throw new Error("network");
      },
    },
  });
  await assert.rejects(
    () =>
      failing.billing.cancelSubscriptionForDeletion(store.findById(user.id)),
    (error) => error.status === 502,
  );
});
