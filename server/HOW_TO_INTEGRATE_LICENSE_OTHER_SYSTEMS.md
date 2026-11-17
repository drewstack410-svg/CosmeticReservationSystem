# How to Integrate DrewStack License on Other Systems

Step-by-step guide for adding DrewStack licensing to **your own product** (not SmartCare specifically).

There are **no license keys**. Access is based on:

1. An active DrewStack subscription for your `systemId`
2. The user’s login email matching a seat email
3. (Optional) Device seats claimed through DrewStack QR scan, Activator, or your desktop agent

**API base (production):** `https://drew-stack-main-server.vercel.app`  
**API base (local):** `http://localhost:3000`

Related docs:

- [LICENSE_QR_INTEGRATION.md](../LICENSE_QR_INTEGRATION.md) — signed QR activation from this product's screen
- [LICENSE_PLAN_FEATURES.md](../LICENSE_PLAN_FEATURES.md) — plan limitation feature gates
- [LICENSE_SEAT_EMAILS.md](../LICENSE_SEAT_EMAILS.md) — seat emails and per-email limits

---

## Choose an integration model

| Model | Best for | What you do |
|-------|----------|-------------|
| **A — Webhook + email** | Browser / SaaS / web apps | Receive webhooks, match login email to `seatEmails` |
| **B — Verify API** | Desktop apps / installers | Claim a device seat with a hardware fingerprint |

**Use Model A for web products.** Do **not** call DrewStack verify from a browser — that claims a device seat.

SmartCare itself uses **Model A**.

---

## Model A — Webhook + email (recommended)

### Step 1. Get your `systemId`

In DrewStack, your product has a `systemId`. Store it in your server env:

```env
LICENSE_SYSTEM_ID=your-system-id
LICENSE_API_URL=https://drew-stack-main-server.vercel.app
LICENSE_QR_SECRET=
```

Ignore webhook events whose `subscription.systemId` does not match yours.

### Step 2. Expose a Platform URL

Create a public HTTPS endpoint on your server, for example:

```text
https://your-app.example.com/hooks/drewstack
```

Requirements:

- Accept `POST` with `Content-Type: application/json`
- Return `2xx` quickly (timeout ~8s)
- Be idempotent (heartbeats may repeat)

Then set this URL on the DrewStack subscription:

**Admin → Subscriptions → edit → Subscription URLs (Platform URL)**

### Step 3. Handle webhook events

Accept these events:

| Event | Meaning |
|-------|---------|
| `subscription.activation` | Device activated or heartbeat refresh |
| `subscription.deactivation` | Device activation removed |
| `subscription.seat_emails` | Owner changed seat emails / device limits |

#### Example payload (short)

```json
{
  "event": "subscription.activation",
  "timestamp": "2026-08-07T04:30:00.000Z",
  "subscription": {
    "id": "subscription-item-uuid",
    "systemId": "your-system-id",
    "ownerEmail": "customer@company.com",
    "seatEmails": [
      { "email": "customer@company.com", "deviceLimit": 2 },
      { "email": "ops@company.com", "deviceLimit": 3 }
    ],
    "plan": "Pro",
    "status": "active",
    "userLimit": 5,
    "activationCount": 2
  },
  "activations": [
    {
      "id": "activation-uuid",
      "email": "customer@company.com",
      "desktopName": "OFFICE-PC-01",
      "online": true
    }
  ]
}
```

Hardware fingerprints are **never** included in webhooks.

### Step 4. Store license data locally

Upsert by `ownerEmail` (normalized: trim + lowercase). Persist at least:

| Field | Why |
|-------|-----|
| `ownerEmail` | Document key / purchaser |
| `seatEmails` | Who may log in |
| `status` | Must be `active` |
| `plan` / `planId` | Optional feature gating |
| `activations` | Optional device usage display |
| `systemId` | Filter multi-product deployments |

### Step 5. Gate login / access in your app

When a user signs in:

```text
normalize(loginEmail) is in subscription.seatEmails[].email
AND subscription.status === "active"
AND subscription.systemId === YOUR_LICENSE_SYSTEM_ID
```

#### Minimal check

```js
function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase()
}

function findSeat(loginEmail, subscription) {
  const email = normalizeEmail(loginEmail)
  const seats =
    Array.isArray(subscription?.seatEmails) && subscription.seatEmails.length
      ? subscription.seatEmails
      : [{ email: subscription?.ownerEmail, deviceLimit: subscription?.userLimit || 1 }]

  return (
    seats.find((entry) => {
      const seatEmail = typeof entry === 'string' ? entry : entry?.email
      return normalizeEmail(seatEmail) === email
    }) || null
  )
}

function isLicensed(loginEmail, subscription, systemId) {
  if (!subscription) return false
  if (normalizeEmail(subscription.systemId) !== normalizeEmail(systemId)) return false
  if (String(subscription.status || '').toLowerCase() !== 'active') return false
  return Boolean(findSeat(loginEmail, subscription))
}
```

Legacy rule: if `seatEmails` is empty, fall back to `ownerEmail`.

### Step 6. Optional UX

Show users:

- Plan name
- Seat list
- Per-email usage: `activations.filter(a => a.email === seat.email).length / seat.deviceLimit`
- Online desktops from webhook `activations`

Block unlicensed users with a clear “not licensed / not on seat list / subscription inactive” message.

### Minimal Node webhook handler

```js
app.post('/hooks/drewstack', express.json(), (req, res) => {
  const { event, subscription, activations } = req.body || {}
  const allowed = new Set([
    'subscription.activation',
    'subscription.deactivation',
    'subscription.seat_emails',
  ])

  if (!allowed.has(event)) {
    return res.status(400).json({ ok: false })
  }

  const systemId = String(subscription?.systemId || '').trim()
  if (systemId && systemId !== process.env.LICENSE_SYSTEM_ID) {
    return res.json({ ok: true, ignored: true })
  }

  const ownerEmail = String(subscription?.ownerEmail || '')
    .trim()
    .toLowerCase()

  if (!ownerEmail) {
    return res.status(400).json({ ok: false, message: 'ownerEmail required' })
  }

  // upsertLicense({
  //   ownerEmail,
  //   systemId,
  //   seatEmails: subscription.seatEmails,
  //   status: subscription.status,
  //   plan: subscription.plan,
  //   activations,
  // })

  return res.json({ ok: true })
})
```

---

## Model B — Desktop / installer (optional)

Use this only if your product runs on a machine and must claim a DrewStack device seat itself.

### Verify / claim seat

```http
POST https://drew-stack-main-server.vercel.app/api/systems/licenses/verify
Content-Type: application/json

{
  "email": "ops@company.com",
  "systemId": "your-system-id",
  "hardwareFingerprint": "stable-device-hash",
  "desktopName": "OFFICE-PC-01"
}
```

- Same fingerprint again = refresh (no new seat)
- New fingerprint = claims another seat under that email’s `deviceLimit`

### Deactivate / free seat

```http
POST https://drew-stack-main-server.vercel.app/api/systems/licenses/deactivate
Content-Type: application/json

{
  "email": "ops@company.com",
  "systemId": "your-system-id",
  "hardwareFingerprint": "stable-device-hash"
}
```

### Common errors

| Status | Meaning |
|--------|---------|
| `400` | Missing email/fingerprint, or multiple licenses and no `systemId` |
| `403` | Inactive subscription or device limit full |
| `404` | No subscription for that email (+ systemId) |

Fingerprint guidelines:

- Stable across restarts for the same machine
- Unique per machine
- Do not send fingerprints from a browser SPA

---

## Customer setup checklist (what the buyer does)

1. Buy your system on DrewStack.
2. Open **My Subscriptions** and add seat emails + per-email device limits.
3. Confirm Admin set your **Platform URL**.
4. Activate a device by scanning the **license QR** on this product (or use DrewStack Activator).
5. Log into your product with a seat email.

---

## Your engineering checklist

1. [ ] Set `LICENSE_SYSTEM_ID` on your server.
2. [ ] Deploy `POST /hooks/drewstack` (or equivalent) over HTTPS.
3. [ ] Register that URL as the DrewStack Platform URL.
4. [ ] Persist `ownerEmail`, `seatEmails`, `status`, `plan`, `activations`.
5. [ ] On login, match email ↔ `seatEmails` and require `status === "active"`.
6. [ ] Do not ask users for a license key.
7. [ ] Do not call verify from a browser app.
8. [ ] Return `2xx` quickly on webhooks; handle retries safely.
9. [ ] Store `LICENSE_QR_SECRET` on the server only; staff mint QR via `POST /api/licenses/qr-challenge`.

---

## Quick decision guide

| Goal | Do this |
|------|---------|
| Know who may log in | Match login email to webhook `seatEmails` |
| Keep license data fresh | Platform URL webhook |
| Manage device seats | Scan the product QR in DrewStack, or use Activator |
| Activate via QR from this product | [LICENSE_QR_INTEGRATION.md](../LICENSE_QR_INTEGRATION.md) |
| Claim a seat from your installer | `POST /api/systems/licenses/verify` (Model B) |
| Free a seat via API | `POST /api/systems/licenses/deactivate` |
| Cap concurrent devices per email | Use `seatEmails[].deviceLimit` + `activations` |

---

## Support

- Production API: `https://drew-stack-main-server.vercel.app`
- Customer catalog: `https://drew-stack-client.vercel.app/premade-systems`

If webhooks never arrive: confirm the Platform URL is public HTTPS and returns `2xx` within ~8 seconds.
