# Quareia Telemetry Worker deployment record

## 2026-12-27 — Persistent Lenormand and astrology totals

- Deployed the admin page update on top of `c8d48cc` with `--keep-vars`. Version `d361a58c-ae6d-43d2-b20c-ef033be4aede` serves 100% of traffic. The previous version was `1cb15b0e-4e9c-4ff0-954a-57c00c17c7cd`. The event schema, queries, bindings and daily cron are unchanged. No migration or backfill was needed.
- The served admin HTML matched the tested page (SHA-256 `f639ad18876e6097870d97906ef84729e3ad355c3f31b2b846abe7b2a15f0d19`). Verified both totals and the zero-count Lenormand row in the authenticated production dashboard against read-only Analytics Engine aggregates.
- All 226 Worker tests and the dry run passed. Isolated browser checks covered empty and populated results, filtering, partial failures, late responses, timeouts and recovery on mobile and desktop layouts. The Lenormand completion check used a local Worker with in-memory bindings and wrote no production events.

## 2026-12-27 — Astrology and Lenormand

- Deployed `4de5418` with `--keep-vars`. Version `1cb15b0e-4e9c-4ff0-954a-57c00c17c7cd` serves 100% of traffic on the existing custom domain. The previous version was `2de4de91-4bff-42a8-9801-edd9d27b28b8`. Bindings and the daily cron are unchanged. No database migration was required.
- All 225 Worker tests and the deploy dry run passed. The live health check and admin page returned 200. The served admin HTML matched the source, including the new chart breakdown.
- Both the GitHub Pages and Android origins received a non-cacheable city estimate from `/v1/sky-location`. On the live site, an unsaved visit repeated the lookup, a saved location skipped it and clearing the saved location restored it.
- The live site and the signed Android v1.6.0 candidate each reported one test `astrology_chart_completed` event with `chart_type=event`. The web POST returned 204. The dashboard query handler ran locally against live Analytics Engine data and returned one matching event per platform with no failed sections. Opening the current sky alone did not increment the counts.

## 2026-11-16: successful AI calls only

- Source: `e844205`. Updated the client completion gate to omit unsuccessful calls, including cancellations and blocked/truncated output. Successful calls without provider usage remain unknown.
- Worker version `2de4de91-4bff-42a8-9801-edd9d27b28b8` updates the admin counting explanation only. Deployment used `--keep-vars`; health and exact admin HTML checks passed. No database migration or historical row mutation was performed.
- Validation: 284 web, 25 Android JavaScript and 216 Worker tests passed; offline browser checks passed for both web and Android resources, including failed calls. Worker dry-run passed.
- The source merge publishes the web collector. Existing open pages must reload; older unknown-usage records cannot be reclassified because they have no outcome field. Android resources are synchronized, with packaging still paused.

## 2026-11-16: AI usage statistics

- Worker source: `e2b743c` (`feat(telemetry): track AI usage across web and Android`).
- Deployed Worker version: `d26c7939-9031-431c-bf9a-6bceb314dd47` on the existing custom domain with `--keep-vars`; bindings, variables and the daily cron are preserved.
- Applied only the additive `0006_ai_usage.sql`. A D1 Time Travel bookmark was recorded beforehand. Announcement count/revision and per-platform install counts matched their pre-migration values; the new AI table started empty. No synthetic events were inserted into production.
- Validation: 259 web, 25 Android JavaScript, 155 Android native, and 216 Worker tests passed. Clean dependency installation, local migrations 0001–0006 and Worker dry-run passed. DSH / DeepSeek V4.1 Flash completed independent read-only client, native-bridge, authentication and migration review with no blocking findings.
- A synthetic local admin preview verified 400 known tokens, three rounds, one unknown-usage request and four total requests, with platform/window filtering and no page overflow at 390px.
- Production checks passed: health 200, exact deployed admin HTML match, security headers, unauthenticated AI summary 401, allowed-origin event preflight 204, and unchanged iOS update response. Authenticated admin behavior was validated locally; no production admin credential was read.
- The website collector is delivered with the associated source merge to `main`. Android source is included for the next app build; packaging remains paused and no APK, release, update announcement or download metadata is published.
- Rollback: restore the previous Worker version `a99bbdb4-5e5d-4367-b510-44cd90a84384` and website revision. Leave the additive AI table and collected records intact.

See [AI usage statistics](../docs/ai-usage-statistics.md) for counting and privacy boundaries.

## 2026-11-09: Cloudflare Web Analytics historical backfill

- Source: `64a2548f5f782f747832eea4d9ecceb86395a287`; deployed Worker version
  `a99bbdb4-5e5d-4367-b510-44cd90a84384` on the existing custom domain, preserving
  existing variables and bindings with `--keep-vars`.
- Applied additive migration `0005_web_analytics_history.sql`, then imported the
  validated aggregate dashboard snapshot. Its day count, page-view total and visit
  total reconciled with the exported source; exactly one snapshot was published.
  Existing per-platform client aggregates and announcement count/revisions matched
  their pre-import values. A D1 Time Travel bookmark was saved before import.
- Export coverage starts on the site-creation UTC day and ends before
  `2026-11-09T00:00:00Z`. Archived figures retain Cloudflare's bot exclusion and
  sampling semantics. The separate admin panel does not combine them with live
  users, installs, visits or readings. Days without returned samples are marked.
- Validation: 171 Worker tests passed after clean `npm ci`; local Wrangler
  migrations, actual aggregate import and deployment dry-run passed. Browser
  inspection verified summary values, all date rows, repeat refresh and independence
  from the live-history filters. DSH / DeepSeek V4.1 Flash completed independent
  source review with no blocking findings; a bounded native follow-up found none
  in the migration/import/auth paths either.
- Production checks: health, admin security headers/inline JavaScript, exact admin
  HTML match, unauthenticated history denial, event preflight, and unchanged iOS
  update response passed. The production D1 snapshot was checked directly; the
  authenticated visual check used the same snapshot and Worker in local preview.
- Export, import SQL, before/after evidence and screenshot remain in ignored local
  files. No source data or credentials were committed. Rollback may unpublish the
  specific archive snapshot or restore the previous Worker; leave live data and
  additive schema intact.

## 2026-11-09: authorized unified telemetry release

- Worker source: `a0df351de0b0a00200893ed8bc9da74377dd41f0`.
- Deployed Worker version: `2230754f-fe46-4c5b-b8f3-e56c0830e154` on the existing
  `telemetry.luotianyi.fun` domain. Existing bindings and variables were preserved.
- Remote migration `0004_web_platform.sql` applied successfully; already-applied
  `0003_ios_platform.sql` was not replayed. Per-platform record counts and the
  iOS-major aggregate were identical immediately before and after migration.
  A pre-deployment D1 Time Travel bookmark was recorded locally.
- Clean release gate: 198 web/Android tests and 148 Worker tests passed, followed
  by local migrations 0001–0004 and a Worker dry-run. DSH / DeepSeek V4.1 Flash
  independently reviewed the reconciled native-platform and migration paths and
  found no blocking issue.
- Live backend checks passed: `/health`, allowed-origin POST preflight, web/iOS
  admin options, admin security headers and JavaScript parsing. The existing
  `/v1/ios-update` unconfigured 404 response is preserved.
- Website delivery uses GitHub Pages from `main` at `/`. Publication and final
  browser acceptance are tracked in [release PR #3](https://github.com/hedanbaomi/tarot-divination-site/pull/3).
  This release does not publish a new Android or iOS binary.

## 2026-11-09: unified web telemetry, pre-release validation

This revision adds `platform=web`, the `web_visit` counter, the guarded web
collector, and combined web/mobile admin displays. The following validation was
completed locally before the authorized production release recorded above.

The authorized release preflight subsequently found that production already
runs the iOS Worker code and `0003_ios_platform.sql`, from the historical
`b228954` source line, while main did not contain them. The matching Worker
modules and original iOS migration were restored before deployment. The web
migration is therefore `0004_web_platform.sql` and preserves `ios_major` and all
native client rows. The existing `/v1/ios-update` route is preserved; its
pre-release production response was the unconfigured `ios_update_unavailable`
404. No iOS application source or signing configuration is part of this change.

After this compatibility reconciliation, 148 Worker tests passed alongside the
198 web/Android JavaScript tests. Production source and schema were checked
read-only before applying any migration.
The downloaded deployed bundle exactly matched a fresh build of `b228954`
after normalizing line endings and the source-map footer, confirming the source
baseline used for this compatibility reconciliation.

Local validation completed on 2026-11-09:

- Web/Android JavaScript suites: 198/198 passed; Worker suites: 132/132 passed.
- A fresh temporary dependency install via `npm ci --no-audit --no-fund`,
  Worker tests, local Wrangler D1 migrations 0001–0003, and `wrangler deploy
  --dry-run` all passed. Populated migration tests preserve Android/WeChat rows,
  timestamps, primary key uniqueness and both indexes.
- A localhost-only preview using synthetic Analytics data and in-memory D1
  verified the real web collector → Worker → admin flow, manual/bulk reveal,
  web platform and 7-day filtering, persistent opt-out and same-document visit
  deduplication after turning statistics back on. The preview substitutes its
  local transport/origin; production CORS is covered by request-level tests.
- Independent read-only DSH / DeepSeek V4.1 Flash review completed. Its confirmed
  same-document duplicate-visit finding was fixed and verified by regression
  tests and the browser preview. No production authenticated API or physical
  device acceptance was performed.

Release procedure:

1. Run the clean-checkout `npm ci` gate and local tests described in README.
2. Verify production has all prior migrations, then apply
   `0004_web_platform.sql` before enabling the new Worker or website collector.
   It copies old install rows and preserves the primary key and both indexes.
3. Deploy the Worker and verify its health and allowed-origin preflight; confirm
   the existing Analytics read configuration is present without exposing secrets.
4. Publish the website assets (`index.html`, `js/app.js`, `js/i18n.js`, and
   `js/web-telemetry.js`) together. The backend must be ready first.
5. The Android JS assets also align manual-flip and Free Board completion. These
   corrections require a future Android app build/release to reach installed apps;
   existing clients' event schema remains compatible throughout.

Rollback: restore the previous Worker and website asset revision; leave the
additive platform migration in place so already collected web rows survive.
Existing Android and WeChat rows remain compatible. Do not remove statistics or
reverse the table migration as part of routine rollback.

## Historical deployment notes (2026-07 / 2026-08)

- Status: first authorized deployment completed; Worker remains deployed.
- Endpoint: `https://telemetry.luotianyi.fun`
- Health check: `GET /health` returns HTTP 200 and the exact JSON `{"ok":true}`.
- Analytics Engine dataset: `quareia_telemetry`
- Analytics Engine binding: `TELEMETRY`
- Historical Analytics API account configuration: ordinary `ACCOUNT_ID` in
  `wrangler.toml`; `ANALYTICS_READ_TOKEN` is a Worker Secret only.
- First deployment date: 2026-07-31
- Data retention: three months; the dataset is suitable for rolling trend
  statistics, not a permanent archive.

> **The current review revision has not been deployed in this task.**
> Evidence refreshed on 2026-08-06 is deliberately narrower: the live
> `/admin` page returns HTTP 200 with the required security headers and a
> parseable inline script, and `wrangler secret list` reports the name
> `ADMIN_TOKEN`. It does not report `ANALYTICS_READ_TOKEN`. No secret value was
> read. The remote D1 migration state and authenticated announcements/stats
> behavior were not re-verified in this phase, so they remain unknown rather
> than being described as absent. The Analytics history code in this review
> revision remains local and undeployed.

The endpoint accepts one event JSON object at a time. It does not accept event
arrays. The fixed Analytics Engine projection remains documented in the main
README and in the Worker source.

## Privacy boundary

The Worker temporarily reads the connection IP for in-memory rate limiting and
abuse prevention. It does not persist the raw IP or an IP digest. Analytics
Engine stores only the Cloudflare-inferred country and first-level subdivision
fields, plus the approved aggregate event fields. It does not store city,
postal code, latitude, longitude, metro code, card faces, card names,
orientations, spreads, questions, notes, or local history. Cloudflare-derived
location can be missing or inaccurate because of VPNs, proxies, and mobile
carrier exits; it is not a user's verified residence.

## Recorded validation

The deployment window used the committed Worker test suite and a clean
dependency install:

```text
npm ci --no-audit --no-fund   passed
npm test                      28/28 passed
node --check src/index.js     passed
npx wrangler deploy --dry-run --outdir dist   passed
```

Production contract checks used the clearly marked app version
`e2e-test-20260731`. The five valid test requests returned HTTP 204. Invalid
arrays, forbidden fields, schema version 2, and an over-1-KiB request returned
the expected 400/413 responses. The test rows are not individually deleted;
they are marked by that app version and will expire with the three-month
Analytics Engine retention period.

The Android UI revision was also verified locally with the full JS contract
suite (5/5), Robolectric tests (7/7), and a successful debug APK build. The
APK is a local build artifact and is not published by this repository.

## Historical Analytics API local contract

The historical endpoint is part of the un-deployed local revision only. It
accepts exactly `window=24h`, `7d`, or `30d`, authenticates with the existing
admin token first, and then sends only fixed SQL templates to
`https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/analytics_engine/sql`
using `POST` and `Authorization: Bearer <ANALYTICS_READ_TOKEN>`. The dataset
is fixed to `quareia_telemetry`; callers cannot provide SQL, field names, or a
table name.

Event totals and distributions use `SUM(_sample_interval)`. Active installs
are an explicitly estimated sampled `DISTINCT` count over both
`daily_active` and `app_active`. App-version, locale, country, and subdivision
distributions are `install_seen` first-report snapshots, not current state.
The daily trend uses UTC-day
buckets inside the rolling window, so its boundary days may be partial. The
response never contains the sampling key or raw install identifier.

The Worker uses an 8-second upstream timeout, at most three concurrent SQL
requests, bounded response bodies and result rows, and `no-store` responses.
Upstream, parsing, and partial failures return `analytics_unavailable` with
affected sections set to `null`; no partial failure is cached, and the D1
stats/announcements routes remain independent. This local contract was not
deployed in this task, and the required `ANALYTICS_READ_TOKEN` name was absent
from the production Worker secret list checked on 2026-08-06.

## Rollback and stop procedure

Only an authorized Cloudflare operator should perform these actions:

1. If a new Worker version is unhealthy, use the Worker version history to
   restore the last known-good version, then rerun `/health` and the single
   event contract check.
2. To stop public ingestion, first remove the Worker Custom Domain
   `telemetry.luotianyi.fun` from this Worker through the Cloudflare Workers
   UI. Do not alter the root domain or unrelated DNS records.
3. Disable Android reporting through the app release/configuration process if
   ingestion is intentionally being retired. Do not delete the Analytics
   Engine dataset as part of routine rollback; its existing rows expire under
   the documented retention policy.

No API token, account identifier, OAuth credential, installation UUID, or full
test install hash is stored in this repository.
