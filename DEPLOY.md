# PriceWars — Deployment Guide

A web version of the PriceWars competitive pricing simulation, with separate admin
and team logins and a live, shared game. Built with React + Vite + Tailwind +
Firebase (free tier).

> **Before deploying:** this version needs a free Firebase project for logins and
> the live game data. Follow **SETUP_FIREBASE.md** first — it takes about 10
> minutes and walks through creating the project, turning on email/password
> sign-in, and adding your keys to this app. Skip straight to "Deploy to Vercel"
> below only if you've already done that.

## Run it locally first (optional but recommended)

```
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173) to preview before deploying.

## Deploy to Vercel (free, ~5 minutes, no credit card)

Vercel needs your project in a GitHub repository — it deploys straight from there and
auto-redeploys every time you push a change.

**1. Put this folder on GitHub**
- Create a free GitHub account at github.com if you don't have one.
- Create a new repository (e.g. `pricewars-sim`) — keep it Public or Private, either works.
- Upload this entire folder's contents to that repository. The easiest way if you're not
  familiar with git: on the repo's GitHub page, click "Add file" → "Upload files", then
  drag in everything **except** the `node_modules` and `dist` folders (Vercel builds those itself).

**2. Connect Vercel to GitHub**
- Go to vercel.com and sign up — choose "Continue with GitHub" so the accounts link automatically.
- Click "Add New… → Project".
- Select the `pricewars-sim` repository you just created and click "Import".

**3. Deploy**
- Vercel auto-detects this as a Vite project — the default build settings (`npm run build`,
  output directory `dist`) are already correct.
- Before clicking Deploy, open the **Environment Variables** section on the same screen
  and add the same `VITE_FIREBASE_...` and `VITE_ADMIN_INVITE_CODE` values from your
  `.env` file (see SETUP_FIREBASE.md) — one name/value pair per row.
- Click **Deploy**. Wait about a minute. You'll get a live URL like
  `pricewars-sim.vercel.app` you can share with your class.

**4. Future updates**
- Any time you (or I) change the code and push it to the same GitHub repo, Vercel
  automatically rebuilds and redeploys the live site within a minute or two — no extra steps.

**5. Optional — custom domain**
- In the Vercel project's "Settings → Domains" tab, you can attach a domain you own (e.g.
  `pricewars.yourdomain.com`) for free if you'd like something other than the `.vercel.app`
  address. Not required.

## What this costs

Nothing. Vercel's free "Hobby" tier covers personal/educational static sites like this one
with generous limits, and there's no backend or database here to incur any other costs.
