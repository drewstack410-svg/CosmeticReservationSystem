# Client license API (POSE ↔ DrewStack Model A + QR)

Documentation for integrating DrewStack licensing lives in:

- [`../server/HOW_TO_INTEGRATE_LICENSE_OTHER_SYSTEMS.md`](../server/HOW_TO_INTEGRATE_LICENSE_OTHER_SYSTEMS.md)
- [`../LICENSE_QR_INTEGRATION.md`](../LICENSE_QR_INTEGRATION.md)
- [`../LICENSE_PLAN_FEATURES.md`](../LICENSE_PLAN_FEATURES.md)
- [`../LICENSE_SEAT_EMAILS.md`](../LICENSE_SEAT_EMAILS.md)

## Flow

```
Client  →  POSE /api/licenses/status|refresh  →  local Firestore webhook snapshot
Staff   →  POSE /api/licenses/qr-challenge    →  DrewStack signed QR (or local HMAC fallback)
DrewStack app scan → subscription.activation webhook → POST /hooks/drewstack
```

There are **no license codes**. Access is based on:

1. Active DrewStack subscription for `LICENSE_SYSTEM_ID`
2. Login email on `seatEmails`
3. Device activations from **QR scan** (or DrewStack Activator) — staff login slots

## Env

| Variable | Where | Purpose |
|----------|-------|---------|
| `LICENSE_SYSTEM_ID` | server `.env` | DrewStack system id (also exposed to the client via `GET /health`) |
| `LICENSE_API_URL` | server `.env` | DrewStack API base |
| `LICENSE_QR_SECRET` | server `.env` | Per-system secret from DrewStack rotate (**never in client**) |
| `LICENSE_QR_HMAC_SECRET` | server `.env` | Alias for `LICENSE_QR_SECRET` |
| `LICENSE_QR_TTL_SECONDS` | server `.env` | QR lifetime (default 300) |

## Key files

| Path | Role |
|------|------|
| `src/config/licenseApi.js` | Local license API paths |
| `src/api/license.js` | Status / refresh / QR challenge helpers |
| `src/contexts/LicenseContext.jsx` | App-wide license state + poll |
| `src/components/LicenseGuard.jsx` | Blocks dashboard when unlicensed |
| `src/components/LicenseActivateQr.jsx` | Device activation QR UI |
| `src/components/PlanFeatureGuard.jsx` | Route gate by DrewStack plan limitation |
| `src/config/planFeatures.js` | Stable DrewStack limitation names |
| `src/pages/License.jsx` | Unlicensed staff screen; QR when awaiting activation |
| `src/pages/LicenseDetails.jsx` | Plan, seats, activations, QR |
| `src/utils/licenseSession.js` | Browser login-slot session id |
| `server/routes/licenseRoutes.js` | status / refresh / qr-challenge / webhook |
| `server/services/licenseService.js` | Seat-email + QR minting |
| `server/models/subscriptionLicense.js` | Firestore webhook store |
