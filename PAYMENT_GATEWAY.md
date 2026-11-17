# PayMongo Payment Gateway Integration

This document describes how **DrewStack** integrates [PayMongo](https://paymongo.com/) for online payments. All PayMongo API calls run on the **server**; the React client never uses the secret key.

## Overview

| Area | Provider | Methods |
|------|----------|---------|
| System subscriptions | PayMongo Payment Intents | GCash, Maya (PayMaya) |
| Customized project installments | PayMongo Payment Intents | GCash, Maya (PayMaya) |

Currency is **PHP**. Amounts sent to PayMongo are in **centavos** (e.g. ₱1,500.00 → `150000`).

---

## Architecture

```
┌─────────────┐     REST API      ┌──────────────────┐     PayMongo API     ┌──────────┐
│ React client│ ────────────────► │ Express server   │ ───────────────────► │ PayMongo │
│ (checkout)  │ ◄──────────────── │ paymentController│ ◄─────────────────── │          │
└─────────────┘                   └──────────────────┘                      └──────────┘
                                         │
                                         │ Webhook POST /api/payments/webhook
                                         ▼
                                  Fulfillment (subscription / installment)
```

**Design choices:**

- **Server-side secrets** — `PAYMONGO_SECRET_KEY` stays in `server/.env` only.
- **Payment Intents API** — create intent → create payment method → attach → redirect (e-wallets) or succeed inline.
- **Metadata on intents** — `userId`, `systemId`, `planId`, etc. so fulfillment does not depend on client payloads alone.
- **Dual fulfillment** — client **finalize** endpoint after redirect, plus **webhook** (`payment.paid` / `payment_intent.succeeded`) as backup.

---

## Environment variables

Configure in `server/.env` (see `server/.env.example`):

| Variable | Purpose |
|----------|---------|
| `PAYMONGO_SECRET_KEY` | Server API auth (`sk_test_...` / `sk_live_...`) |
| `PAYMONGO_PUBLIC_KEY` | Exposed via `GET /api/payments/config` if needed by client |
| `PAYMONGO_WEBHOOK_SECRET` | Webhook signature verification (`whsk_...`) |
| `CLIENT_ORIGIN` | Allowed CORS origins (comma-separated) |
| `APP_URL` | Base URL for PayMongo `return_url` redirects (defaults to first `CLIENT_ORIGIN`) |

PayMongo Dashboard → **Developer Tools → Webhooks**:

- URL: `https://<your-server>/api/payments/webhook`
- Events: `payment.paid`, `payment_intent.succeeded`, `payment.failed` (optional logging)

---

## Server modules

| File | Role |
|------|------|
| `server/utils/paymongo.js` | HTTP client: create intent, payment method, attach, get intent |
| `server/utils/paymongoWebhook.js` | Signature verification, extract `payment_intent_id` from events |
| `server/controllers/paymentController.js` | Routes, checkout flows, webhook handler |
| `server/routes/payments.js` | API route definitions |
| `server/utils/subscriptionAmount.js` | Resolve subscription price (centavos) from `systemId` + `planId` |
| `server/services/subscriptionPaymentFulfillment.js` | Create subscription after successful payment |
| `server/services/customizedPaymentRecording.js` | Record customized installment in Firestore |
| `server/server.js` | Registers webhook **before** `express.json()` with raw body parser |

Webhook route (required for signature verification):

```javascript
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  handlePaymongoWebhook
);
```

---

## API endpoints

Base path: `/api/payments`

### Config

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/config` | No | Returns PayMongo public key |

### Subscriptions

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/subscription/intent` | Yes | Create payment intent for a plan |
| POST | `/subscription/pay` | Yes | Attach GCash/Maya and pay |
| POST / GET | `/subscription/finalize` | Yes | Confirm payment & activate subscription |

**Create intent body:**

```json
{
  "systemId": "ckSLeRZsGKEV8cIfCcuH",
  "plan": "Basic",
  "planId": "plan-0",
  "billingCycle": "monthly"
}
```

**Intent metadata** (stored on PayMongo):

```json
{
  "userId": "...",
  "systemId": "...",
  "plan": "Basic",
  "planId": "plan-0",
  "billingCycle": "monthly"
}
```

**Pay body** (after intent created):

```json
{
  "paymentIntentId": "pi_...",
  "clientKey": "...",
  "paymentMethodType": "gcash",
  "billing": { "name": "...", "email": "...", "phone": "..." },
  "returnPath": "/subscribe/payment/confirmation?return=...",
  "systemId": "...",
  "planId": "plan-0",
  "plan": "Basic",
  "billingCycle": "monthly"
}
```

If PayMongo returns `awaiting_next_action`, the API responds with `redirectUrl` — the client sends the user to GCash/Maya to authorize.

### Customized installments

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/customized/installment/intent` | Yes | Create intent for one installment |
| POST | `/customized/installment/pay` | Yes | Attach wallet and pay |
| POST / GET | `/customized/installment/finalize` | Yes | Record payment in `customized_payments` |
| GET | `/customized/order/:orderId/payments` | Yes | List paid installments for an order |

**Intent metadata:**

```json
{
  "checkoutType": "customized_installment",
  "userId": "...",
  "orderId": "...",
  "installmentNumber": "1",
  "installmentDueDate": "..."
}
```

### Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin` | Yes | List subscription + customized payments |

---

## Subscription checkout flow (end-to-end)

```mermaid
sequenceDiagram
  participant User
  participant Client
  participant Server
  participant PayMongo

  User->>Client: Select plan on SystemDetails
  Client->>Client: Save checkout to sessionStorage
  Client->>Server: POST /subscription/intent
  Server->>PayMongo: Create PaymentIntent
  PayMongo-->>Server: paymentIntentId, clientKey
  Server-->>Client: intent data
  User->>Client: Choose GCash/Maya + billing
  Client->>Server: POST /subscription/pay
  Server->>PayMongo: Create PaymentMethod + Attach
  PayMongo-->>Server: redirect URL or succeeded
  alt E-wallet redirect
    Server-->>Client: redirectUrl
    Client->>PayMongo: User pays in wallet app
    PayMongo->>Client: return_url with payment_intent_id
    Client->>Server: POST /subscription/finalize
  else Immediate success
    Client->>Server: POST /subscription/finalize
  end
  Server->>PayMongo: GET PaymentIntent (verify succeeded)
  Server->>Server: createSubscriptionForUser()
  Server-->>Client: Subscription active
```

### Client pages

| Page | Path | Role |
|------|------|------|
| `SystemDetails.jsx` | `/systems/:id` | Builds checkout, navigates to payment |
| `SubscriptionPayment.jsx` | `/subscribe/payment` | Creates intent, collects billing, calls pay |
| `SubscriptionPaymentConfirmation.jsx` | `/subscribe/payment/confirmation` | Calls finalize after redirect |

### Client API (`client/src/services/api/payments.js`)

- `createSubscriptionPaymentIntent`
- `paySubscription`
- `finalizeSubscriptionPayment`
- `createCustomizedInstallmentPaymentIntent`
- `payCustomizedInstallment`
- `finalizeCustomizedInstallmentPayment`
- `fetchCustomizedOrderPayments`

Session keys:

- `drewstack:subscription-checkout` — plan/system checkout context
- `drewstack:pending-subscription` — intent id while paying

---

## Customized installment flow

Same Payment Intent pattern as subscriptions:

1. User opens installment checkout (`CustomizedInstallmentPayment.jsx`).
2. Server creates intent with `checkoutType: customized_installment` metadata.
3. User pays via GCash/Maya.
4. Confirmation page calls `finalizeCustomizedInstallmentPayment`.
5. Server writes to Firestore collection `customized_payments` (idempotent by `paymentIntentId`).

Admin/client payment tab uses `GET /customized/order/:orderId/payments` to mark installments as paid.

---

## Fulfillment logic

### Subscriptions (`subscriptionPaymentFulfillment.js`)

After PayMongo status is `succeeded`:

1. Read metadata (`userId`, `systemId`, `planId`, `billingCycle`).
2. Skip if subscription already exists for that intent/system/plan.
3. Call `createSubscriptionForUser()` — writes subscription item + license code.

Triggered by:

- `POST /api/payments/subscription/finalize`
- Webhook `payment.paid` / `payment_intent.succeeded` (non-customized metadata)

### Customized installments (`customizedPaymentRecording.js`)

1. Verify intent succeeded and `checkoutType === customized_installment'`.
2. Insert into `customized_payments` if not already recorded.

---

## Webhook handler

`handlePaymongoWebhook` in `paymentController.js`:

1. Verify `Paymongo-Signature` with `PAYMONGO_WEBHOOK_SECRET`.
2. Respond `200` immediately (PayMongo requirement).
3. Process asynchronously:
   - `payment.failed` → log only
   - `payment.paid` / `payment_intent.succeeded` → fulfill subscription or customized installment based on metadata

---

## Pricing resolution

Subscription amounts come from:

```
systems/{systemId}/pricingPlans/{planId}
```

via `resolveAmountCentavos()` in `server/utils/subscriptionAmount.js` (monthly/annual price × 100). Minimum charge: **100 centavos** (₱1.00).

---

## Security notes

- Never commit `PAYMONGO_SECRET_KEY` or `PAYMONGO_WEBHOOK_SECRET`.
- All pay/finalize routes require authentication (`restoreSession` + `requireAuth`).
- `verifyPaymentIntentForUser` ensures intent metadata `userId` matches the logged-in user.
- Webhook uses raw body + HMAC signature verification.

---

## Local development

1. Copy `server/.env.example` → `server/.env` and set PayMongo **test** keys.
2. Start server: `npm start` (port `3000`).
3. Start client: `npm run dev` (port `5173`).
4. Point `CLIENT_ORIGIN` / `APP_URL` at your client URL.
5. For webhooks locally, use a tunnel (e.g. ngrok) to `https://<tunnel>/api/payments/webhook`.

Test cards/wallets: use PayMongo **test mode** dashboard and their [testing docs](https://developers.paymongo.com/).

---

## Related files (quick reference)

**Server**

- `server/controllers/paymentController.js`
- `server/routes/payments.js`
- `server/utils/paymongo.js`
- `server/utils/paymongoWebhook.js`
- `server/services/subscriptionPaymentFulfillment.js`
- `server/services/customizedPaymentRecording.js`
- `server/models/customizedPaymentModel.js`

**Client**

- `client/src/pages/SubscriptionPayment.jsx`
- `client/src/pages/SubscriptionPaymentConfirmation.jsx`
- `client/src/pages/CustomizedInstallmentPayment.jsx`
- `client/src/pages/CustomizedInstallmentPaymentConfirmation.jsx`
- `client/src/components/payment/PaymentMethodPicker.jsx`
- `client/src/services/api/payments.js`
