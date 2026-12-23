# Exam Timetable Scheduler

A web app for building clash-free school exam timetables. Each school gets a
workspace where you set the exam period, enter classes and subjects per grade,
and generate a timetable that you can then adjust by hand. Changes save
automatically.

- `backend/`: Express 5 API with MongoDB (Mongoose)
- `frontend/`: React 19 app built with Vite and Tailwind CSS

## Running locally

You need Node.js and a MongoDB database.

**Backend.** Create `backend/.env`:

```
MONGO_URI=<your MongoDB connection string>
PORT=3000
# Required: two different secrets (32+ characters) for signing login tokens,
# e.g. each from
# node -e "console.log(require('crypto').randomBytes(64).toString('base64url'))"
ACCESS_TOKEN=<long random string>
REFRESH_TOKEN=<another long random string>
# Required: a third, different secret for admin sign-in
ADMIN_TOKEN=<a third long random string>
# Optional; comma-separated origins allowed to call the API
FRONTEND_ORIGIN=http://localhost:5173
# Optional; set to "none" when the frontend and API are on different
# domains (requires HTTPS). Defaults to "lax".
COOKIE_SAME_SITE=lax
```

Schools register with their name, email and a password, then sign in. Each
school can only see and edit its own timetables.

New schools start as **pending** and see an "awaiting activation" screen with
payment instructions (edit them in `frontend/src/config/billing.js`). An admin
approves the school once payment is confirmed. When the server starts, schools
registered before approval existed are marked active automatically.

## Admin panel

Create an admin account (you will be asked for a password):

```
cd backend
npm run create-admin -- admin@example.com "Your Name"
```

Run the same command again to set a new password. Then open
http://localhost:5173/#admin and sign in. From there you can:

- see how many schools are pending, active, expiring soon or expired
- approve a pending school, with an optional subscription end date
- extend a subscription by a term or a year, or remove the end date
- suspend or reactivate a school
- keep internal notes, such as payment references
- see the history of every admin change

Access states:

| State | Scheduler |
|---|---|
| Pending | Blocked until approved |
| Active | Full access |
| Expired (end date passed) | Can read existing timetables, cannot create or edit |
| Suspended | Blocked |

```
cd backend
npm install
npm run dev
```

**Frontend.** The app calls `http://localhost:3000/api` by default. To use a
different API address, copy `frontend/.env.example` to `frontend/.env` and set
`VITE_API_URL`.

```
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173. The dev server always uses port 5173 because
the backend only accepts requests from that origin by default.

## Checks

```
cd backend
npm test

cd frontend
npm test
npm run lint
npm run build
```
