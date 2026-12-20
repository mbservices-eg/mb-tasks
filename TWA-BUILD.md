# MB Tasks — Android app (TWA) build notes

The Android app is a **Trusted Web Activity**: the same PWA wrapped in a real Android app that runs on
Chrome's engine. That is what lets it deliver **Web Push** notifications while the app is closed
(the old WebView APK could not).

## Identity
- Package id: `eg.mbservices.mbtasks`
- Version name / code: `1.0.0.0` / `1`
- Site + scope: `https://mbservices-eg.github.io/mb-tasks/`
- Launcher name: `MB Tasks`
- Built with PWABuilder's Android packager (Bubblewrap) on Dec 20, 2026
- Notification delegation: **enabled** (`DelegationService` in the APK), so notifications show as
  the app, not as Chrome.
- minSdkVersion 24 (Android 7+)

## Signing key (keep it — updates must be signed with the same key)
- Keystore: `signing.keystore` (alias `mb-tasks-key`)
- Password: in the Instinct vault under **"MB Tasks TWA signing key"**; a copy of the keystore and
  `signing-key-info.txt` is in his Google Drive:
  - https://drive.google.com/file/d/1Q0bEy-b_ZA0ydBEKo-SAT6E0nn2d_DcU/view
  - https://drive.google.com/file/d/12owYhT31P5i7BYPtl_WKOIrHo-9lDk0F/view
- SHA-256 cert fingerprint:
  `FA:DB:D0:0B:BE:E7:6E:5E:61:1C:8A:6D:5F:63:F7:F9:08:F1:30:AD:29:39:F4:D7:33:A6:BA:6C:24:23:56:9A`

## Digital Asset Links (needed for the app to open full-screen, no browser bar)
`https://mbservices-eg.github.io/.well-known/assetlinks.json` — lives in the
`mbservices-eg/mbservices-eg.github.io` repo (the domain root), not in this one.
Verify with:
`https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://mbservices-eg.github.io&relation=delegate_permission/common.handle_all_urls`

## Rebuilding for a new version
1. Bump `appVersionCode` (must increase every release).
2. Package job:
   `POST https://pwabuilder-cloudapk.azurewebsites.net/enqueuePackageJob` with the same JSON body used
   for this build (see git history / the request below), changing `appVersion`, `appVersionCode`,
   and `signingMode:"new"` → upload the existing keystore instead, so the signature stays the same.
   - Response: `{id, accessToken}`.
3. Poll `GET https://pwabuilder-cloudapk.azurewebsites.net/getPackageJob?id=<id>` with header
   `Authorization: Bearer <accessToken>` until `status: "Completed"`.
4. `GET https://pwabuilder-cloudapk.azurewebsites.net/downloadPackageZip?id=<id>` (same header) → zip
   with the APK, AAB, `assetlinks.json` and the keystore.
5. Replace `MB-Tasks.apk` in this repo with the new APK.

## Not done
- Not on Google Play (needs a paid developer account). Distributed by sideload from
  `https://mbservices-eg.github.io/mb-tasks/MB-Tasks.apk`.
