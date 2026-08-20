# GateHood — Frontend

A real, API-connected React/TypeScript frontend for the `gatehood-backend` Express + MongoDB service —
built from the visual reference app you shared, but with every mock data call replaced by the actual
REST API (auth with JWT access/refresh, role-based routing, gate-device binding, and all five roles).

## Roles covered

- **SUPER_ADMIN** — onboard/suspend societies, cross-society audit log
- **SOCIETY_ADMIN** — dashboard, buildings & flats, membership approvals, society settings, audit log
- **OWNER / TENANT** — dashboard, visitor approvals, guest passcodes, daily-help approvals, vehicles,
  entry/exit history, notifications
- **WATCHMAN** — gate console, raise visitors, verify guest passcodes, staff check-in/out, "who's inside"

## Getting started

```bash
npm install
cp .env.example .env      # point VITE_API_BASE_URL at your running backend
npm run dev
```

The backend must be running (see `gatehood-backend`) and reachable at the URL in `.env`
(defaults to `http://localhost:4000/api/v1`).

### Vercel deployment

In the Vercel project settings, add the environment variable `VITE_API_BASE_URL` for the
Production environment, including the `/api/v1` suffix, then redeploy. For example:

```text
VITE_API_BASE_URL=https://your-backend-domain.example/api/v1
```

The backend must also allow the Vercel deployment URL in its CORS configuration. Do not use
`localhost` for a Vercel deployment because it refers to the visitor's own computer.

### Registering your first accounts

- A **Super Admin** account has to already exist in the database (there's no self-service route for it).
- A **Society Admin** is created by the platform team when a society is onboarded from
  `/platform/societies` (an `adminPhone`/`adminName` is required at onboarding time).
- **Owners, Tenants, and Watchmen** can self-register from the "Register" tab on the login screen —
  they need the society's `code` (shown in the platform Societies list).

### Gate devices

Gate-critical actions (raising visitors, verifying guest passcodes, staff check-in/out) require the
signed-in watchman's access token to carry a bound `deviceId`, per the backend's `requireBoundDevice`
middleware. The app generates a persistent device fingerprint in `localStorage` and shows a "Bind this
device" banner on every gate page until `/auth/device/bind` has been called once for that browser.

## Project structure

```
src/
  lib/api.ts            axios client, JWT storage, auto-refresh interceptor
  lib/types.ts           TypeScript types mirroring the backend's actual Mongoose schemas
  context/AuthContext.tsx    login/register/logout, device binding, current user
  context/SocietyContext.tsx cached buildings/flats/memberships, flatLabel() helper
  context/ToastContext.tsx   lightweight toast notifications
  components/Layout.tsx      role-aware nav shell
  components/ui.tsx          generic presentational primitives (Card, Table, Button, ...)
  pages/
    Login.tsx
    AuditLog.tsx
    platform/Societies.tsx
    admin/            AdminDashboard, Structure, Memberships, SocietySettings
    resident/          ResidentDashboard, Visitors, Guests, StaffApprovals, Attendance, Vehicles, Notifications
    gate/              GateConsole, NewVisitor, VerifyPasscode, StaffCheckin, InsideNow
```

## Notes / things worth knowing before you demo this

Every backend endpoint now has a frontend caller except two:

- **Photo capture on visitor entry** (the backend's `requirePhotoOnEntry` society setting and the
  `/visitors` multipart photo upload) still isn't wired up — the form posts JSON without a photo. The
  backend doesn't enforce this server-side either, so nothing breaks if you turn the setting on; it just
  won't force a photo yet.
- **`POST /users/me/fcm`** (register a push token) is wired up in Profile → Notifications, but honestly:
  there's no Firebase SDK in this build, so the "token" it registers is a locally generated placeholder,
  not a real push credential. It exercises the endpoint and won't break anything (FCM is off in this
  deployment anyway), but it will not make a real push notification arrive on your device.

Everything else — buildings/flats CRUD, membership approval and revoke, tenant invites and
staff-approval delegation, guest pass issue/revoke, visitor detail, vehicle lookup and admin hard-delete,
device heartbeat, admin user invite/edit, platform subscriptions, forgot/reset password, sessions — is
built and reachable from the UI (Profile page, Admin → Users/Vehicles/Devices/Staff, and the Login
screen's "Forgot your password?" link).

One thing worth knowing about **admin "invite user"**: it creates the account with no password set. The
invited person completes registration themselves from the Login screen's Register tab, using the exact
phone number they were invited with — the backend matches on phone and finishes setting up that account
rather than creating a duplicate. Same mechanism as tenant invites.

**Forgot/reset password** works end-to-end, but since `SMTP_HOST` is blank by default, the reset token
shows up directly in the UI instead of arriving by email — that's expected on this deployment, not a bug.

The `.env` you'll configure here should point at your backend; nothing about the backend's own
`.env` (Mongo/Redis credentials) is used by this frontend — but since those were shared in this chat,
it's worth rotating them once you're done testing.
