# Duo Fit

A training tracker for Cass and Angel, HYROX doubles partners. One Expo (React Native) codebase ships as:

- an **Android app** (APK you install directly, no Play Store), and
- a **web app** (PWA) you add to the iPhone home screen from Safari.

Both talk to the same free Supabase project, with email sign-in. Each person has her own account and data, and partners can see each other's.

## What it does

| Screen | What you can do |
| --- | --- |
| **Today** | HYROX countdown (Sun, Apr 4, 2027), show countdown (NPC Lonestar, editable, placeholder Aug 28, 2027), today's planned workout, food vs targets, morning weigh-in, upcoming partner sessions, Sunday check-in reminder |
| **Train** | Log workouts with exercises, sets, reps, weight, time, notes, knee pain and back pain (0 to 10). See this week's imported plan and tap "Log this workout" to prefill it |
| **Food** | Log calories, protein, carbs and fat by meal, see progress against daily targets, reuse recent foods, 7 day averages |
| **Team** | Your partner's week: workouts, pain scores, food summary, Sunday check-in, goals and milestones, and your shared sessions |
| **Me** | Sunday check-ins (weight, measurements, sleep, steps, energy, hunger), goals and milestones, progress charts, weekly plan import, settings |
| **Joint calendar** | Either partner can add, edit or remove shared sessions |
| **Progress** | Weight with 7 day average, measurements, knee and back pain, sleep and energy. Works for your partner too |

Weekly plans are JSON files (week-01.json is Dec 21 to 27, 2026). See [docs/plan-format.md](docs/plan-format.md) and the example [docs/examples/week-01.json](docs/examples/week-01.json). Units are pounds and inches.

## One time setup

You need two free accounts: **GitHub** (code, web hosting and Android builds) and **Supabase** (database and sign-in). Neither needs a credit card.

### 1. Supabase (the backend)

1. Go to supabase.com, sign up (free plan) and create a new project. Pick any name and a strong database password, and a region close to Texas (for example East US).
2. When it is ready, open **SQL Editor**, click **New query**, paste the whole of [supabase/schema.sql](supabase/schema.sql) and press **Run**. You should see "Success. No rows returned".
3. Open **Authentication > Sign In / Providers > Email**. Email sign-in is on by default. For just the two of you it is simplest to turn **Confirm email** off (the free plan only sends a few emails an hour). If you leave it on, each person clicks the link in her confirmation email before signing in.
4. Open **Authentication > URL Configuration** and set **Site URL** to the web app link (step 2.4 below), so password reset emails open the app.
5. Open **Project Settings > API** (or the **Connect** button) and copy the **Project URL** and the **anon public** key (it may be called the publishable key). These two are safe to put in the app; your data is protected by the access rules in schema.sql.
6. After both of you have created accounts, you can turn off **Allow new users to sign up** under Authentication settings so nobody else can make an account.

The free plan pauses a project after about a week with no activity. Logging something every few days keeps it awake; if it does pause, press **Restore** in the Supabase dashboard.

### 2. GitHub (code, web app and APK)

The project's Supabase URL and anon key are already in `app.config.ts`, so the builds need no settings. (To point a build at a different Supabase project, add repository variables `SUPABASE_URL` and `SUPABASE_ANON_KEY` under **Settings > Secrets and variables > Actions > Variables**.)

1. Every push to `main` runs **Web app (GitHub Pages)**, which publishes the app to the `gh-pages` branch. If the site does not appear, open **Settings > Pages** and set the source to **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`.
2. The web app is at `https://<your-github-username>.github.io/<repo-name>/` (here: https://cpen7370.github.io/duo-fit/).
3. Pushing to the `release` branch, pushing a tag such as `v1.0.1`, or **Actions > Android APK > Run workflow** builds the APK. In about 15 minutes a new release appears under **Releases** with `duo-fit.apk` attached.

Optional, for smooth Android updates: Android only installs an update over the old app if both are signed with the same key. Without a saved key you can still update by uninstalling the old app first (your data lives in Supabase, so nothing is lost; just sign in again). To save a key once, run this on any computer with Java, then add the output as a repository **secret** named `ANDROID_KEYSTORE_BASE64`:

```sh
keytool -genkeypair -v -keystore duo.keystore -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -storepass android -keypass android -dname "CN=Duo Fit"
base64 -w0 duo.keystore
```

Alternative build service: if you prefer Expo's cloud builds, make a free Expo account and run `npx eas-cli@latest build -p android --profile apk` (the `apk` profile is in eas.json). Add the two Supabase values as EAS environment variables named `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` first.

## Install on each phone

### Cass (Android)

1. On your phone, open the repository's **Releases** page in Chrome and tap `duo-fit.apk` to download it.
2. Open the downloaded file. If Android asks, allow **Install unknown apps** for Chrome (or your Files app), then tap **Install**.
3. Open **Duo Fit**, tap **Create account**, enter your name, email and a password.
4. Tap **Start our team**. Go to **Team** (or **Me > Settings**) and send Angel the 6 letter team code.
5. In **Me > Settings**, set your daily food targets and tap the NPC Lonestar button to turn on your show countdown (change the date any time).

### Angel (iPhone)

1. Open the web app link in **Safari** (it must be Safari for the home screen install).
2. Tap the **Share** button, scroll down and tap **Add to Home Screen**, then **Add**.
3. Open **Duo Fit** from your home screen, tap **Create account** and sign up.
4. Tap **Join my partner** and enter Cass's team code.

## Weekly plans

Open **Me > Weekly plans** (or **Train > Plans**), tap **Choose plan file**, pick the week's JSON file, check the preview and tap **Save this week**. You can also paste the JSON text. Importing the same week again replaces it. Food targets in a plan override the targets in Settings for those days.

## For developers

```sh
npm install
cp .env.example .env.local   # fill in your Supabase URL and anon key
npm run web                  # web in the browser
npm start                    # Expo dev server
npm test                     # plan import, dates, 7 day average, countdowns
npm run typecheck
```

- Routes live in `src/app` (Expo Router). Shared UI is in `src/components`, logic in `src/lib`.
- `supabase/schema.sql` creates the tables, row level security (you can edit only your own logs; your partner can read them; either partner can edit the shared calendar) and the `create_team` / `join_team` functions.
- `scripts/pwa.mjs` turns the web export into an installable PWA (manifest, iPhone tags, offline cache, GitHub Pages deep links).
- Keep visible text friendly and plain, and do not use em dashes anywhere the user can see. The plan importer turns any em dashes in plan files into commas.
