# Teanbris Studio — test and deploy

The completed build is served locally from `public/`. The production domain currently runs on Netlify, while Firebase provides authentication and Firestore.

## Local verification

1. Run `run-local.cmd` from this project root.
2. Open `http://127.0.0.1:3000/`.
3. Check `http://127.0.0.1:3000/api/health` returns JSON with `status: ok`.
4. Run the regression checks:

```powershell
node scripts/test-verification.js
node scripts/qa-app-shell.js
node scripts/qa-dashboard-responsive.js
npx --yes firebase-tools@13.35.1 emulators:exec --only firestore "node scripts/test-firestore-rules.js"
```

## Required production environment

In Netlify, keep these server-only environment variables configured:

- `SMTP_PASS` for the contact notification email transport.
- `SMTP_USER` if the sender differs from `official@teanbrisstudio.in`.
- `NVIDIA_API_KEY` for AI health analysis.

Never place these values in the repository or browser JavaScript.

## Deploy Firestore rules

This workstation currently has no Firebase CLI login, so authenticate first:

```powershell
npx --yes firebase-tools@13.35.1 login
npx --yes firebase-tools@13.35.1 deploy --only firestore:rules,firestore:indexes,storage
```

## Deploy the site and Netlify Functions

Deploy the project root—not only the `public` folder—so contact, health, and scheduled-monitor functions are included:

```powershell
npx --yes netlify-cli login
npx --yes netlify-cli link
npx --yes netlify-cli deploy --build --prod
```

When linking, select the existing site for `teanbrisstudio.in`; do not create a duplicate site.

## Production smoke checks

After deployment, hard-refresh the browser and verify:

```powershell
curl.exe -sS https://teanbrisstudio.in/api/health
curl.exe -sS -o NUL -w "%{http_code}" https://teanbrisstudio.in/
curl.exe -sS -o NUL -w "%{http_code}" https://teanbrisstudio.in/portfolio
```

Expected results: health JSON reports `status: ok`, the homepage returns `200`, and the removed portfolio route returns `404`.
