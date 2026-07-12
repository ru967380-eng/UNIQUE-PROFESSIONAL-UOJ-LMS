# Deploying University of Jhang LMS Online (Free)

This gets your LMS onto the public internet as **one link** classmates can open
from any device — no more localhost-only access.

You'll use 2 free services:
- **MongoDB Atlas** → your database
- **Render** → hosts everything else (the React UI *and* the Express/Socket.io API, as a single web service)

Total time: ~10-15 minutes. No credit card required on the free tiers.

---

## 0. Put this project on GitHub

1. Create a free GitHub account if you don't have one: https://github.com
2. Create a new **private** repository (keep it private so random people can't see your code or, once real students use it, their data).
3. Push/upload this whole folder to that repo.

> **Never commit real secrets.** `server/.env` has your real values for local testing, and `.gitignore` already excludes it — `git status` won't even show it as changed. Leave that exclusion in place. `render.yaml` and `.env.example` only ever contain placeholders; the real values get typed into Render's dashboard in step 2, not into any file in the repo.
>
> **Important - client env file:** the local-dev API/socket URL overrides live in `client/.env.development`, which Vite only loads for the local dev server (`npm run dev:client`). Do **not** create a plain `client/.env` file - Vite loads that one for every mode, including production builds, and it would bake `http://localhost:5000` into the deployed site's JavaScript, breaking login/registration in production. In production the app is meant to call its own domain (`/api`, same-origin sockets), which is exactly what happens when `client/.env` is absent.
>
> Since your database password, JWT secret, and Gemini key were pasted into a chat to get this project built, it's good practice to rotate all three before this goes live for real classmates — see "Rotate your secrets" at the bottom.

---

## 1. Create the database (MongoDB Atlas)

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up (free).
2. Create a **free M0 cluster** (any region close to Pakistan, e.g. Mumbai).
3. Under **Database Access**, create a database user with a username and password (save these).
4. Under **Network Access**, click "Add IP Address" → "Allow Access from Anywhere" (0.0.0.0/0). This is needed since Render's servers have changing IPs.
5. Click **Connect** → **Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/university_of_jhang_lms?retryWrites=true&w=majority
   ```
   Replace `<username>` and `<password>` with the real values, and keep the database name `university_of_jhang_lms` at the end.

Keep this string handy for the next step.

---

## 2. Deploy to Render (one service, whole app)

1. Go to https://render.com, sign up free, and connect your GitHub account.
2. Click **New +** → **Blueprint** → pick this repo. Render reads `render.yaml` automatically and pre-fills the build/start commands.
   - (If you use **New + → Web Service** instead, it won't read `render.yaml` — set these manually: **Build Command** `npm run install:all && npm run build`, **Start Command** `npm start`.)
3. When prompted for environment variables, fill in the ones marked "will be set during deploy":

   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas connection string from step 1 |
   | `CLIENT_URL` | your Render URL once you know it, e.g. `https://university-of-jhang-lms.onrender.com` (safe to leave blank for the first deploy and fill in after) |
   | `GEMINI_API_KEY` | your Gemini key from https://aistudio.google.com/apikey |
   | `JWT_SECRET` | leave this to Render — `generateValue: true` in render.yaml makes Render generate a random one for you automatically |

4. Click **Apply** / **Create Web Service**. Wait for the build to finish — you'll get a single URL like:
   ```
   https://university-of-jhang-lms.onrender.com
   ```
   That's the link — share it with classmates. Visiting it now shows the actual LMS login page instead of a 404.

> Free Render services "sleep" after 15 minutes of no traffic and take ~30-50 seconds to wake up on the next request. That's normal on the free tier — fine for a class project.

---

## 3. Create your first admin account

Render's free tier doesn't give you a persistent shell, so run the admin-creation script **locally** against your live Atlas database:

1. Make sure `server/.env` has `MONGO_URI` set to the same Atlas connection string you used in Render.
2. Run:
   ```bash
   cd server
   npm install
   node scripts/createAdmin.js
   ```
3. This creates the admin user directly in your live Atlas database. Log in at your Render URL with those credentials.

---

## Done

Share your Render link with classmates — that's the whole LMS, live, reachable from anywhere, both UI and API from one URL.

## Notes & limits of the free tier
- Backend sleeps after inactivity (30-50s wake-up delay on first request after idle).
- File uploads (assignments, PDFs) saved to Render's local disk are **wiped on every redeploy** — fine for a class demo, but for real long-term use you'd want to switch file storage to something like Cloudinary or S3 (ask if you want help wiring that up).
- Atlas free tier: 512MB storage — plenty for a class project.

## Rotate your secrets

Because your database password, JWT secret, and Gemini key were shared in a chat conversation to get this far, it's worth spending 5 minutes rotating them before real classmates start using it:

- **MongoDB Atlas** → Database Access → edit your database user → set a new password → update `MONGO_URI` (locally and in Render).
- **Gemini key** → https://aistudio.google.com/apikey → revoke the old key → generate a new one → update `GEMINI_API_KEY`.
- **JWT_SECRET** → if you used Render's Blueprint flow, it already auto-generated a fresh one you never typed anywhere. If you set it manually, generate a new random one (e.g. `openssl rand -hex 32`) and update it in Render — note this logs out anyone currently signed in, since existing tokens stop verifying.
