# Setting Up Firebase (Free) for Multi-User PriceWars

This connects the app to a free Firebase project so it can have real logins (admin +
teams) and a shared, live game that updates instantly for everyone. No credit card
needed — Firebase's free "Spark" plan covers this comfortably for classroom use.

## 1. Create a Firebase project

1. Go to **console.firebase.google.com** and sign in with any Google account.
2. Click **Add project**, give it a name (e.g. `pricewars-sim`), and follow the
   prompts (you can disable Google Analytics — not needed here).
3. Once created, you'll land on the project dashboard.

## 2. Register a web app

1. On the project dashboard, click the **</>** (web) icon to add a web app.
2. Give it a nickname (e.g. "PriceWars web"), and click **Register app**.
   You don't need Firebase Hosting — you're already using Vercel.
3. You'll see a code block with a `firebaseConfig` object containing `apiKey`,
   `authDomain`, `projectId`, etc. **Copy these six values** — you'll need them in step 5.

## 3. Turn on Email/Password sign-in

1. In the left sidebar, go to **Build → Authentication**.
2. Click **Get started**.
3. Click **Email/Password** in the provider list, toggle it **on**, and click **Save**.

## 4. Create the Firestore database

1. In the left sidebar, go to **Build → Firestore Database**.
2. Click **Create database**.
3. Choose a location close to you (any is fine), and select **Start in production mode**.
4. Once created, go to the **Rules** tab, delete the existing contents, and paste in
   everything from `firestore.rules` (in this project folder). Click **Publish**.

## 5. Add your config to the app

You have two options — environment variables (recommended, keeps keys out of your
public GitHub repo) or pasting directly into the code.

**Recommended — environment variables:**

1. In the project folder, copy `.env.example` to a new file named `.env`:
   ```
   cp .env.example .env
   ```
2. Open `.env` and paste in the six values from step 2, plus pick your own admin
   invite code (anything you like — you'll give this to yourself, not students).
3. When you deploy to Vercel, add the same variables under
   **Project Settings → Environment Variables** in the Vercel dashboard (one entry
   per line, same names), then redeploy.

**Simpler alternative — paste directly into code:**

Open `src/firebase.js` and replace the `PASTE_..._HERE` placeholders with your six
values, and set `ADMIN_INVITE_CODE` to whatever you like. This works fine too, just
means your Firebase keys are visible to anyone who can see your GitHub repo (keep
the repo **private** if you go this route — Settings → General → Danger Zone →
Change repository visibility).

## 6. Create the admin account

1. Run the app (`npm run dev` locally, or visit your live Vercel URL).
2. On the sign-in screen, click **"Instructor / admin? Create the admin account"**.
3. Fill in your name, email, a password, and the admin invite code you set in step 5.
4. You're now signed in as the admin and can configure teams, market parameters,
   and create individual team-member logins from the dashboard.

## What this costs

Nothing, for a class-sized game. Firebase's free Spark plan includes generous daily
quotas for Authentication and Firestore reads/writes — far more than a single
classroom session (even a large one) will use. No credit card is required to use it.

## A note on security

The admin invite code is a simple gate suitable for a trusted classroom, not a
high-security system — anyone who finds the code (or reads it out of a public
GitHub repo) could create an admin account. If that matters to you, keep your
repository private and change the code each time you run the exercise.
