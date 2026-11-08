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
npm run predeploy:check
npx --yes firebase-tools@14.19.0 emulators:exec --only firestore "node scripts/test-firestore-rules.js"
npx --yes firebase-tools@14.19.0 emulators:exec --only storage "node scripts/test-storage-rules.js"
```

## Required production environment

In Netlify, keep these server-only environment variables configured:

- `SMTP_PASS` for the contact notification email transport.
- `SMTP_USER` if the sender differs from `official@teanbrisstudio.in`.
- `NVIDIA_API_KEY` for AI health analysis.
- `MONITOR_SECRET`, generated as a long random value, for the scheduled health job.
- `FIREBASE_SERVICE_ACCOUNT`, containing minified service-account JSON, so server-side functions can verify admin ID tokens and write protected reports.

Never place these values in the repository or browser JavaScript.

The previously browser-exposed NVIDIA key must be revoked and replaced in the NVIDIA dashboard before deployment. Only store the replacement as the server-side `NVIDIA_API_KEY` environment variable.

## Deploy Firestore rules

This workstation currently has no Firebase CLI login, so authenticate first:

```powershell
npx --yes firebase-tools@14.19.0 login
npx --yes firebase-tools@14.19.0 deploy --only firestore:rules,firestore:indexes,storage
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

## Search indexing after deployment

1. Open Google Search Console for `teanbrisstudio.in` and confirm the existing verification file is accepted.
2. Submit `https://teanbrisstudio.in/sitemap.xml`.
3. Use URL Inspection to request indexing for `/`, `/services`, `/ai-data-services`, and `/arfat-ansari`.
4. Validate the homepage organization markup and the founder ProfilePage markup with Google's Rich Results Test.

Search visibility is earned after Google recrawls and evaluates the pages; metadata cannot guarantee a particular ranking or indexing date.
