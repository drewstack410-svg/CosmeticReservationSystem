# Subscription Renewal

This document describes how **DrewStack** renews expired premade-system subscriptions. Renewals **update the same subscription item in place** — they do not create a second subscription row.

## Overview

| Topic | Behavior |
|-------|----------|
| Trigger | Active subscription past its billing period → status `expired` |
| Customer action | Renew (manual receipt or online PayMongo) with `renewFromItemId` |
| Data model | Same `items[]` entry is reused (`id`, license, seats, server URL, platform links) |
| Admin review (manual) | One pending payment row with proof; prior links are reused when present |
| After approve / pay | Item returns to `active`; period restarts from new `activatedAt` |
| History | Each settled period is appended to `paymentHistory` on that item |
| Reject renew | Item restores to `expired` (not `rejected`) |

Currency is **PHP**. Billing cycles are **monthly** or **annual**.

---

## Lifecycle

```
active ──(period ends)──► expired
                              │
                    customer renews (manual / online)
                              │
                              ▼
                           pending   ← same item id; renewalPending = true
                              │
              ┌───────────────┼───────────────┐
              ▼                               ▼
         approve / pay                   reject renew
              │                               │
              ▼                               ▼
           active                          expired
     (new activatedAt,                  (links & license kept)
      paymentHistory += renewal)
```

**Important:** The subscription `id` never changes on renew. Legacy flows that created a second pending item are suppressed in the admin payments list; new renewals always patch the source item.

---

## Expiry

Overdue actives are marked expired before renew checkout (and on relevant reads).

| Piece | Role |
|-------|------|
| `server/utils/subscriptionPeriod.js` | `getPeriodEnd`, `shouldExpireSubscription` |
| `server/services/subscriptionExpiryService.js` | Persist `status: 'expired'`, `expiredAt` / `expiresAt`; cancel linked PayMongo subscription when present |

Period start prefers `activatedAt`, then `subscribedAt`, then license `createdAt`. Period length follows `billingCycle` (monthly / annual).

---

## Customer renew flows

Both flows must pass **`renewFromItemId`** (the expired item’s `id`) so the server updates that record.

### Manual receipt

1. Customer uploads proof for the plan (web / mobile).
2. `POST` manual subscription payment with `renewFromItemId`.
3. Server:
   - Creates a **Pending** manual payment (for admin review + proof).
   - Calls `createSubscriptionForUser({ status: 'pending', renewFromItemId, … })`.
   - Sets the **same** item to `pending`, `renewalPending: true`, keeps `expiredAt`, copies prior `serverUrl` / `platformLinks` when available.
4. Admin approves → item becomes `active`; manual payment → `Settled`.
5. Admin rejects → manual payment rejected; item restored to `expired`.

### Online (PayMongo)

1. Customer starts checkout with `renewFromItemId`.
2. Pending local item is updated in place (same as manual).
3. Checkout metadata stores `renewFromItemId`.
4. On successful payment, fulfillment calls `createSubscriptionForUser({ status: 'active', renewFromItemId, … })` and activates that item.

Relevant entry points:

| File | Role |
|------|------|
| `server/controllers/paymentController.js` | Manual submit, online intent/checkout, approve preview, review |
| `server/services/subscriptionService.js` | In-place renew / activate; `paymentHistory`; twin cleanup |
| `server/services/subscriptionPaymentFulfillment.js` | Online activate with `renewFromItemId` from checkout |
| `server/services/subscriptionExpiryService.js` | Expire overdue actives before renew |

---

## In-place renew rules (`createSubscriptionForUser`)

When `renewFromItemId` is set (or an expired item for that system is the renew target):

1. **Seed history** — if `paymentHistory` is empty, append a `prior_period` entry from the last known payment refs.
2. **Pending renew** — same item: `status: 'pending'`, `renewalPending: true`, update plan/payment refs; keep license, seats, links, `expiredAt`.
3. **Activate** — same item: `status: 'active'`, new `activatedAt`, clear `expiredAt` / `expiresAt` / `renewalPending`, new period `paymentId`, append `paymentHistory` entry with `kind: 'renewal'`.
4. **Cleanup** — remove legacy pending twins that pointed at this item via `renewFromItemId`.

Reject path (`cancelPendingSubscriptionForUser`): if `renewalPending` or `expiredAt` is present, restore `expired` and clear the open payment refs instead of marking `rejected`.

---

## Payment history

Stored on the subscription item:

```js
paymentHistory: [
  {
    id, paymentId, amount, amountDisplay, paidAt,
    status,           // e.g. Settled
    kind,             // initial | renewal | prior_period
    method,           // manual | online | subscription
    planId, plan, billingCycle,
    manualPaymentId, paymentIntentId
  }
]
```

Admin payment APIs expose this as `paymentHistory` on both:

- Local subscription payment rows (`buildLocalPaymentRecord`)
- Pending manual renew rows (loaded from the linked / renew-from item)

UI label: **Payment breakdown** — history for **this** subscription only (not other systems or duplicate items).

| Client | Location |
|--------|----------|
| Web | `client/src/pages/admin/AdminPaymentDetail.jsx` |
| Mobile | `mobile/lib/screens/admin/payment_detail_page.dart` |

---

## Admin payments list

| Rule | Purpose |
|------|---------|
| Skip pending items that have `manualPaymentId` | Avoid twin rows; the manual receipt is the reviewable payment |
| Skip legacy pending twins with `renewFromItemId` | Hide old duplicate pending items |
| Skip expired sources while a legacy twin is pending | One renew path visible |
| Settled manuals omitted | Represented by the subscription row after approve |

During renew review, admins typically see **one** Pending manual row (with proof). After approve, they see **one** Settled / active subscription for that system.

### Approving renewals (links)

`GET /api/payments/manual/:id/approve-preview`:

- Loads prior `serverUrl` + `platformLinks` from the renew source item.
- If all required links are already filled → `requiresSubscriptionUrls: false` (approve without re-entry).
- Otherwise dialog/sheet is prefilled; admin can confirm or edit.

Approve still accepts body overrides; missing fields fall back to the prior subscription links.

---

## Admin / customer UX checklist

**Customer**

- [ ] Expired system shows renew CTA (web + mobile).
- [ ] Renew sends `renewFromItemId` of the expired item.
- [ ] After approve/pay, same subscription is active with a new period end.

**Admin**

- [ ] Payments list shows a single pending renew receipt (not doubled).
- [ ] Approve renew does not require re-entering links when they already exist.
- [ ] Payment details show **Payment breakdown** for that subscription’s history.
- [ ] Reject renew leaves the subscription `expired` and usable for another renew attempt.

---

## Key fields on a subscription item

| Field | Notes |
|-------|--------|
| `id` | Stable across renewals |
| `status` | `active` \| `pending` \| `expired` \| … |
| `renewalPending` | Set while a renew receipt awaits review |
| `expiredAt` / `expiresAt` | Cleared on successful renew activate |
| `activatedAt` | Reset on renew (starts the new paid period) |
| `subscribedAt` | Original first subscribe time (kept) |
| `serverUrl` / `platformLinks` | Carried forward on renew |
| `manualPaymentId` / `paymentIntentId` | Current open or last payment refs |
| `paymentHistory` | Settled periods for admin breakdown |
| `renewFromItemId` | Only used on payment/checkout payloads; cleared on the item after in-place renew |

---

## Related docs

- [PayMongo Payment Gateway](./PAYMENT_GATEWAY.md) — online checkout and webhooks
- [License integration](./LICENSE_INTEGRATION.md) — licensing after subscription is active
