# Quareia Telemetry Worker

Anonymous, opt-out usage-statistics ingest for the **Quareia Divination Android/iOS
apps, website, WeChat Mini Program, and WeChat Mini Game**. It stores aggregate signals only: active-device events, website visits, deck usage, and
completed-reading and chart counts. It never stores raw IP addresses, request bodies,
card faces, card names, orientations, spread layouts, questions, notes, or
local history.

> **Status: deployed.** The first authorized deployment record is in
> [`DEPLOYMENT.md`](DEPLOYMENT.md). No deployment is performed automatically by
> this repository, and nothing here touches the existing website, R2, VPS, or
> Cloudflare configuration outside this worker's binding.

## Licence

Project-authored Worker software, tests, migrations, and maintenance tools in
this directory are licensed under `AGPL-3.0-only`. Dependencies retain their
upstream licences. Secrets, deployed account configuration, analytics data,
and separately copyrighted card/content material are not published or licensed
by that grant. See [`LICENSE.md`](LICENSE.md) and the repository-level
[`LICENSE.md`](../LICENSE.md). Historical MIT permissions already received for
`v1.2.0` and earlier remain valid.

## Endpoints

| Method | Path | Behaviour |
|---|---|---|
| `POST` | `/v1/events` | Accepts exactly one JSON event object, validates the closed schema, writes one Analytics Engine data point, returns `204`. `app_active` additionally upserts the anonymous install state in D1. The AI interpretation event `ai_usage` is stored **only** in D1 and writes no Analytics Engine point. Arrays, invalid requests, and oversized requests return `400`/`413`; rate-limited requests return `429`; a missing binding or synchronous write failure returns `503`. |
| `GET` | `/v1/announcements` | Public announcements for a platform/version/locale; ETag + `If-None-Match` (`304`) and short `public` caching. Never requires an install_hash and never writes per-device state. |
| `GET` | `/admin` | Same-origin admin page (announcements CRUD + active-install statistics). HTML only; all API calls use the token from `sessionStorage`. |
| `POST` | `/admin/verify` | `204`-class token check (`200 {"ok":true}`); `401` on a bad token. |
| `*` | `/admin/api/*` | Token-authenticated announcements CRUD, publish/withdraw, D1 statistics, the read-only Analytics Engine history endpoint, and the D1 AI interpretation usage endpoint. All responses are `Cache-Control: no-store` and default to deny. |
| `GET` | `/health` | Returns `200 {"ok":true}`. |
| `GET` | `/v1/sky-location` | Returns an approximate connection location for the sky view, or an empty `204` when unavailable. |
| cron | `0 3 * * *` | Deletes `install_state` rows inactive for more than 90 days and `ai_usage` rows older than 90 days. The two cleanups are independent: a failure in one never suppresses the other. |

The POST body is one event object, never an array. Rejecting arrays prevents a
partially written batch if a later event is invalid or the Analytics Engine
binding fails during a batch.

## Sky location

Send a simple GET without credentials or query parameters. The response contains
only `{"city":"Paris","zone":"Europe/Paris","lat":48.9,"lon":2.4}` (example).
The Worker reads Cloudflare's `request.cf` city, timezone, latitude and longitude,
rounds coordinates to 0.1°, and returns an empty `204` for missing or invalid data.
VPNs and mobile networks may place the connection far from the actual observer.
This route never reads IP headers, logs the location, tracks installs, or accesses
D1 or Analytics Engine.

All responses use `Cache-Control: private, no-store` and `Vary: Origin`.
Only `https://hedanbaomi.github.io` and `https://appassets.androidplatform.net`
receive CORS access. Other origins including `null` receive `403`. Requests without
an Origin receive no CORS headers. Other methods receive `405` and queries receive `400`.

## Event schema (closed allow-list)

Every event must carry these fields:

| Field | Type | Notes |
|---|---|---|
| `schema_version` | int | Must be exactly `1`. |
| `event` | string | `install_seen`, `daily_active`, `reading_completed`, `app_active`, `astrology_chart_completed`, web-only `web_visit`, or the AI interpretation event `ai_usage`. |
| `install_hash` | string | 64-character lowercase hexadecimal pseudonymous per-install identifier; never an account ID or device fingerprint. |
| `app_version` | string | Android/iOS app version name, web collector release (`web-1`), or the WeChat runtime release version (`0.0.0` when unavailable). |
| `locale` | string | BCP-47 language tag, such as `zh-CN`. |
| `platform` | string | Optional for backward compatibility; omitted means `android`. Otherwise `android`, `ios`, `web`, `miniprogram`, or `minigame`. |
| `env_version` | string | Required for `miniprogram` and `minigame`: `develop`, `trial`, or `release`. Omitted for Android, iOS and web. |
| `android_major` | int | Android only, inclusive range `1..100`; must be omitted by iOS, web and both WeChat runtimes. |
| `ios_major` | int | iOS only, inclusive range `1..100`; must be omitted by Android, web and both WeChat runtimes. |

`reading_completed` additionally carries:

| Field | Type | Notes |
|---|---|---|
| `deck_type` | string | `tarot`, `mystagogus`, `lxxxi`, or `lenormand`. |
| `card_count` | int | Number of cards in the finished spread. Lenormand accepts only 1, 2, 3, 5, 9, or 36. Other decks accept `1..81`. |

`astrology_chart_completed` is available on web and Android. It adds just
`chart_type`, one of `natal`, `transit`, `synastry`, `composite`, `davison`,
`solar`, `lunar`, `progression`, `arc`, `horary`, `election`, `relocation`,
`event`, or `draconic`. No names, birth or chart dates, times, places,
coordinates, positions, notes, or other chart data are accepted. Connection
geography slots also stay empty for this event. Deploy the Worker before
enabling the client hook. Existing Analytics Engine positions are preserved
and no D1 migration is needed.

`app_active` additionally carries:

| Field | Type | Notes |
|---|---|---|
| `version_code` | int | Required for Android/iOS (`1..2147483647`); must be omitted by web and WeChat clients. The server owns the internal `0` sentinel. |

`ai_usage` additionally carries exactly these four fields (all required):

| Field | Type | Notes |
|---|---|---|
| `request_id` | string | Exactly 32 lowercase hexadecimal characters (16 random bytes generated by the client). Primary key and idempotency key; never derived from a person or device. |
| `model_id` | string | 1..128 ASCII characters matching `^[A-Za-z0-9][A-Za-z0-9._:/@+\-]{0,127}$`, e.g. `deepseek-v4-chat`. |
| `usage_kind` | string | `conversation` or `compression`. |
| `total_tokens` | int or null | `null` means the provider returned no usage total (unknown); `0` is a real reported zero. Otherwise an integer in `0..1000000000`. |

`ai_usage` accepts `platform` `android` or `web` only (an omitted `platform`
still means `android`, exactly like every other event). The server clock stamps
`created_at`; no client timestamp is accepted. Questions, answers, prompts,
API keys, URLs, conversation ids, and any other field are rejected with `400`
by the same closed allow-list.

Any field not listed above is rejected with HTTP `400`. This includes card IDs,
card names, orientations, positions, questions, notes, history, raw IP, and
User-Agent.

`app_active` is emitted by the Android app on first launch, on returning to the
foreground, and immediately when the installed version changes. The client
sends it at most once per 6 hours for the same version. `app_active` and the
legacy `daily_active` are the only events that write to D1: the install is
upserted into `install_state` (new installs get `first_seen_at`/`last_seen_at`;
upgrades move the row to the new version group while preserving
`first_seen_at`).

Version handling is one-way: `app_active` always carries the real
`version_code` and always wins — it overwrites a legacy row's
`app_version`/`version_code`, so an upgraded install leaves the legacy group.
A legacy `daily_active` from an old client (no `version_code`, stored as `0`,
"未知/旧客户端" in the console) never downgrades a row that already has a real
`version_code`: it only refreshes `locale`, `android_major` and `last_seen_at`
respecting the 6-hour rule. Between two legacy rows the 6-hour dedupe also
compares `app_version`, so a legacy `1.0 -> 1.1` upgrade migrates immediately
even inside the window. `install_seen` and `reading_completed` never touch D1
(old clients cannot break and no reading/install metadata is retained beyond
the approved columns). The v1.2 Android client no longer sends `daily_active`
at all.

## D1 schema

See migrations `0001_init.sql`, `0002_miniprogram_platform.sql`,
`0003_ios_platform.sql`, `0004_web_platform.sql`, `0005_web_analytics_history.sql`, and
`0006_ai_usage.sql`. The existing production iOS
migration is retained verbatim; the fourth migration adds web while preserving
all Android/iOS/WeChat rows, `ios_major`, timestamps and both indexes. `0005`
adds the Cloudflare Web Analytics archive; `0006` adds `ai_usage` and changes
no existing table, row, or index. Tables:

- `announcements` — id, revision (incremented on every edit/publish/withdraw),
  status (`draft`/`published`/`withdrawn`), severity
  (`info`/`important`/`update`), zh/en title/body/button, optional HTTPS-only
  `action_url`, platform (`all`/`android`/`ios`/`web`/`miniprogram`/`minigame`), min/max `version_code`,
  `starts_at`/`ends_at` (epoch seconds, `0` = unlimited), `created_at`,
  `updated_at`. All content is plain text; the client never renders HTML.
- `install_state` — `install_hash` (primary key), `app_version`,
  `version_code`, `locale`, `android_major`, `ios_major`, `platform`, `env_version`,
  `first_seen_at`, `last_seen_at`. Existing rows migrate as `platform=android`.
  No raw IP, IP digest, User-Agent, device model, city, card, spread, question,
  note, or history is ever stored. The daily cron deletes rows inactive for
  more than 90 days.
- `ai_usage` — `request_id` (primary key, 32 lowercase hex),
  `model_id`, `platform` (`android`/`web`), `usage_kind`
  (`conversation`/`compression`), nullable `total_tokens`, `created_at`
  (epoch seconds, server clock). Deliberately **no** `install_hash`, locale,
  app version, question, answer, prompt, key, URL, or conversation id column.
  Inserts use `INSERT OR IGNORE` on `request_id`, so one completed request
  reported twice stores one row and still answers `204`. The daily cron deletes
  rows older than 90 days, independently of the `install_state` cleanup; an
  `ai_usage` cleanup failure never blocks the install cleanup, and vice versa.
- `web_analytics_imports` / `web_analytics_daily` — the Cloudflare Web
  Analytics archive described below.

## Announcements API

```text
GET /v1/announcements?platform=android&version_code=4&locale=zh-CN
```

Returns only announcements that are `published`, already started, not expired,
and matching the platform (`android`/`ios`/`web`/`miniprogram`/`minigame`, plus `all`) and version range.
Results are ordered by severity (`update` > `important` > `info`), then publish
time, then id. The response is a stable schema:

```json
{
  "announcements": [
    {
      "id": 1, "revision": 2, "severity": "update",
      "title": "...", "body": "...", "button": "立即更新",
      "action_url": "https://example.com/update",
      "platform": "all", "min_version_code": 0,
      "max_version_code": 2147483647, "starts_at": 0, "ends_at": 0,
      "updated_at": 1754300000
    }
  ],
  "locale": "zh-CN"
}
```

The `ETag` is a content hash over `(id, revision, updated_at)`, so any edit or
withdrawal changes it and busts the short `public, max-age=300` cache. The
client tracks reads locally as `id + revision`, so an edited announcement
reappears.

## Admin API

All admin endpoints require `Authorization: Bearer <ADMIN_TOKEN>`; the token
is compared in constant time and the endpoints default to deny (401 on a bad
token, 503 when the secret is unset). It is never accepted in URLs, query
strings, logs, or client storage other than `sessionStorage` in the admin page.

| Method | Path | Behaviour |
|---|---|---|
| `GET` | `/admin/api/announcements` | List all announcements, newest first. |
| `POST` | `/admin/api/announcements` | Create (revision 1; closed allow-list, length/range bounds, HTTPS-only `action_url`). |
| `GET` | `/admin/api/announcements/:id` | Fetch one announcement. |
| `PUT` | `/admin/api/announcements/:id` | Update; `revision` and `updated_at` bump. |
| `POST` | `/admin/api/announcements/:id/publish` | Set `published`; `revision` bumps. |
| `POST` | `/admin/api/announcements/:id/withdraw` | Set `withdrawn`; `revision` bumps. |
| `GET` | `/admin/api/stats` | Active installs in the last 24h/7d/30d windows, per-window version distributions grouped by platform, WeChat environment, and app version, plus `platform_distribution` and `known_installs_90d`. A `version_code` of `0` is labelled legacy/unknown only for Android; WeChat rows use their `app_version` and environment. |
| `GET` | `/admin/api/analytics?window=24h\|7d\|30d&platform=all\|android\|ios\|web\|miniprogram\|minigame` | Read-only historical Analytics Engine summary and distributions. Window and platform are strict allow-lists; all platforms are combined by default and can be filtered without accepting arbitrary SQL, fields, or table names. |
| `GET` | `/admin/api/ai-usage?window=24h\|7d\|30d&platform=all\|web\|android` | Read-only D1 AI interpretation usage: a window summary and a per-model+platform table. Window and platform are strict allow-lists bound as SQL parameters; any other value returns `400`. A D1 failure returns `503` with `available:false` rather than zeroes. |

### Unified website and mobile statistics

The website collector `../js/web-telemetry.js` runs only under
`https://hedanbaomi.github.io/tarot-divination-site/`. It uses a random,
SHA-256-derived browser identifier stored locally; it does not fingerprint the
device, use an account ID, or link the browser to a mobile installation.

- `web_visit`: one accepted report per visible document load, including refresh;
  returning to the same document does not add a visit. This is a page-view count,
  not a unique-visitor count. Failed reports may retry on a later visibility change.
- `install_seen`: first successful report for that browser's local identifier.
- `app_active`: at most one successful client report per six hours, also recorded
  in the same D1 table as mobile activity. Returning to the page or reading again
  refreshes activity when due. Browser storage clearing creates a new identifier.
- `reading_completed`: only deck type and card count, with the same completion
  hooks in web and the updated Android assets. Preset/custom spreads count once
  after a complete spread is explicitly revealed (all-at-once or manual flips).
  Free Board counts once on Reveal All until a new/cleared board. Restoring or
  viewing history does not emit an event. Old Android releases retain their old hooks.

- `astrology_chart_completed`: count a successful, user-requested chart once.
  Internal calculations, redraws and history views are excluded. The same
  opt-out controls apply. Delivery is best effort with no retry.

The admin shows combined active clients (mobile installs + web browsers), a
platform breakdown, a web platform filter, website visits, completed readings and chart counts by type.
Counts are estimates; different devices/browsers are not deduplicated into people.
Local markers are best effort across simultaneous tabs. Web counts start only
after this collector is deployed; past Cloudflare Web Analytics visits cannot be
reconstructed from these events. Existing Cloudflare Web Analytics performance
collection stays separate; its totals need not match this opt-out collector.

The footer has a bilingual disclosure and an off/on switch for unified usage
statistics. Turning it off cancels pending/in-flight work, clears its local
identifier and delivery markers, and persists the opt-out. Previously accepted
aggregate events remain until normal retention expiry. The original Cloudflare
Web Analytics performance beacon is separate and is not controlled by this switch.
With unavailable storage, this collector does not run. No URL, referrer,
question, card identity or history is included in event payloads. The Worker
continues to derive coarse country/province/state from connection metadata.

Only `/v1/events` enables CORS for the exact GitHub Pages origin above; OPTIONS
allows POST with Content-Type only, without cookies or credentials. Unknown
browser origins are rejected. Native requests without Origin remain supported.
CORS is a browser boundary, not authentication against forged native clients;
the existing closed schema, size limits and rate limits still apply. Admin CORS
and authentication are unchanged.

Combined statistics use "活跃客户端数"; platform rows use active mobile
installs or active web browsers, never exact user counts. The numbers come from 6-hourly
anonymous `app_active` and `daily_active` reports and are an estimate, not a
precise audience.

Every admin response is `Cache-Control: no-store` with a strict
`Content-Security-Policy` (`frame-ancestors 'none'`, no third-party scripts),
`Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`. The admin
page is served same-origin at `/admin`, loads no third-party JS or CSS, renders
announcement content with DOM/text APIs — never `innerHTML` — and never puts
the token in console output, error strings, or the page source; the token lives
only in `sessionStorage` and is cleared on logout.

### Historical Analytics API

`GET /admin/api/analytics?window=24h|7d|30d` requires the same
`Authorization: Bearer <ADMIN_TOKEN>` header as every other admin route. It
then calls Cloudflare's Analytics Engine SQL API with the ordinary `ACCOUNT_ID`
configuration and the `ANALYTICS_READ_TOKEN` Worker secret. Both must be
present; otherwise the endpoint returns HTTP `503` with
`{"error":"analytics_unavailable"}`. The read token is never logged or
returned, and upstream response bodies are never echoed.

The endpoint uses the fixed `quareia_telemetry` dataset and fixed SQL templates
only. The supported windows are exactly `24h`, `7d`, and `30d`; they are
rolling timestamp windows. Each event total and distribution count uses
`SUM(_sample_interval)`. The active value is an estimate from a sampled
`DISTINCT` count covering both `daily_active` and `app_active`; it is labelled
`active_estimate` and must not be read as an exact audience count. Reading
metrics also expose a sample-weighted card-count average.

The response includes weighted `install_seen`, `reading_completed`,
`astrology_chart_completed`, active and event totals. Chart events contribute
to the all-events trend and stay separate from deck counts and average spread sizes.
The history panel keeps Lenormand and astrology visible for every window and
platform. Lenormand counts completed spreads within the reading total. The
astrology card counts user-requested charts and excludes the automatic sky view.
The deck filter includes all four decks, with zeroes for absent groups in a
complete result. A failed query or a missing group in truncated results cannot
establish a zero. The affected card shows “不可用” until a usable result arrives.
Distributions cover `chart_type`, `deck_type`, `event`, `app_version`, `locale`,
`country`, and `subdivision`; and a per-day trend. `app_version`, `locale`,
`country`, and `subdivision` use `install_seen` and are explicitly named
`first_report_snapshot` — they do not describe current state or location.
No response field contains the Analytics sampling key or the raw install
identifier.

The daily trend groups the same rolling window into UTC-day buckets, so the
first and last UTC days can be partial. Dimension results are limited to the
top 50 with an explicit `truncated` flag and `limit` metadata. The Worker
limits each upstream response body to 256 KiB, limits result rows, allows at
most three concurrent SQL requests, and aborts each request after 8 seconds.
Any upstream, parsing, or partial-query failure returns the historical module
as `analytics_unavailable` with affected sections set to `null`; no partial
failure is cached. These failures do not change the existing D1
`/admin/api/stats` or announcements routes.

### AI interpretation statistics

`GET /admin/api/ai-usage?window=24h|7d|30d&platform=all|web|android` requires
the same `Authorization: Bearer <ADMIN_TOKEN>` header as every other admin
route. Both parameters are validated against the fixed allow-lists above and
bound as SQL parameters; the SQL text is a module constant, so no caller input
reaches it. An absent parameter uses `24h` / `all`; a present but unknown or
empty value returns `400`.

Response shape:

```json
{
  "module": "ai_usage",
  "available": true,
  "window": "24h", "window_seconds": 86400, "platform": "all",
  "generated_at": 1760000000,
  "summary": {
    "requests": 12, "conversation_rounds": 9, "compression_requests": 3,
    "total_tokens": 45210, "unknown_usage_requests": 2, "known_usage_requests": 10
  },
  "models": [
    {
      "model_id": "deepseek-v4-chat", "platform": "web",
      "requests": 7, "conversation_rounds": 5, "compression_requests": 2,
      "total_tokens": 30100, "unknown_usage_requests": 1, "known_usage_requests": 6
    }
  ],
  "models_limit": 200, "truncated": false
}
```

Definitions, as shown in the admin panel:

Current web/Android clients emit only successfully completed calls; failures,
cancellation, blocked/truncated output and premature EOF emit no AI event.
Success without usage metadata still emits `total_tokens: null`. Older records
and already-open old pages did not distinguish success from failure, so historical
unknown-usage records are retained without guessing their outcome.

- `requests` is the number of AI calls. It is **not** a count of distinct
  people: the table stores no install hash, so users cannot be derived and are
  never claimed. A person using two devices counts as two call sources.
- `conversation_rounds` counts `usage_kind = conversation` requests. A
  regeneration is a separate request and therefore a separate round.
- `compression_requests` counts `usage_kind = compression` (context
  compaction). Those calls consume tokens but add no conversation round.
- Test-connection calls are not emitted by the clients and therefore never
  counted.
- `total_tokens` sums only the requests that carried a provider total.
  `unknown_usage_requests` counts the calls where `total_tokens` is `NULL`;
  those tokens are unknown, **not** zero. When it is non-zero the token sum is
  incomplete. `known_usage_requests` is the complementary count.
- Group rows are ordered by `requests` DESC, then `model_id`, then `platform`,
  and capped at 200 with an explicit `truncated` flag. The summary is computed
  in SQL over the whole window, so the top-200 cap never truncates the totals.

An empty table returns HTTP `200` with all-zero values — that is a real zero.
A missing or failing D1 returns HTTP `503` with `available:false` and no
summary/models, so a database failure is never displayed as "no AI usage".

## Analytics Engine data-point mapping

The worker writes one data point for each accepted event. Arrays are positional:

| Array | Position | Value |
|---|---:|---|
| `blobs` | `blob1` | `event` |
|  | `blob2` | `install_hash` |
|  | `blob3` | `deck_type`, or `""` for non-reading events |
|  | `blob4` | Cloudflare connection country code, or `""` |
|  | `blob5` | `subdivision_code`, `country-regionCode`, or `""` |
|  | `blob6` | Cloudflare first-level subdivision name, capped at 64 characters, or `""` |
|  | `blob7` | `app_version` |
|  | `blob8` | `locale` |
|  | `blob9` | `platform`; historical empty slots are interpreted as `android` by admin analytics |
|  | `blob10` | WeChat `env_version`, or `""` for Android/iOS/web |
|  | `blob11` | `chart_type` for `astrology_chart_completed`, omitted otherwise |
| `doubles` | `double1` | `card_count`, or `0` for non-reading events |
|  | `double2` | `android_major`, or `0` for an iOS/web/WeChat client |
|  | `double3` | `ios_major`, or `0` for a non-iOS client (preserved production mapping) |
| `indexes` | `index1` | `install_hash` — the only index |

Analytics Engine currently accepts an ordered array with one sampling index;
passing multiple indexes prevents the data point from being recorded. See the
[official write and binding documentation](https://developers.cloudflare.com/analytics/analytics-engine/get-started/).

The Analytics Engine dataset currently retains data for **three months**, so it
is suitable for rolling trend statistics rather than a historical archive; see
Cloudflare's [current limits and retention documentation](https://developers.cloudflare.com/analytics/analytics-engine/limits/).
The worker sends exactly one index and the fixed blob/double order above.

## Privacy contract (enforced in code)

- The UTF-8 encoded request body is capped at **1 KiB** (`413` if exceeded).
- The server temporarily reads the connection IP for rate limiting and abuse
  prevention. It trusts only Cloudflare's `CF-Connecting-IP` header, ignores
  client-controlled `X-Forwarded-For`, and keeps only process-local rolling
  buckets. It does not save the raw IP or a persistent IP digest in Analytics
  Engine, D1, logs, or responses.
- Cloudflare derives the country and first-level subdivision fields from the
  connection IP. Analytics Engine stores only the country code, the combined
  `subdivision_code`, and the capped first-level `region_name`; it does not
  store city, postal code, latitude, longitude, metro code, or any IP field.
  `region` and `regionCode` may be missing. VPNs, proxies, and mobile-carrier
  exits can make the inferred location inaccurate; these fields must not be
  interpreted as the user's precise residence.
- No client-supplied country, region, or subdivision field is accepted, and no
  third-party IP geolocation service is called.
- Timestamps come from the server clock; client timestamps are not accepted.
- Rate-limit buckets are in-memory only and are not a metering or analytics
  dataset.
- D1 stores only the anonymous per-install state listed under "D1 schema",
  the anonymous AI usage counters, and
  the admin-authored announcements; it never receives an IP, User-Agent,
  device model, city, card, spread, question, note, or history value, and rows
  older than 90 days are deleted daily.
- The AI counters store only `request_id`, `model_id`, `platform`,
  `usage_kind`, nullable `total_tokens`, and the server timestamp. No install
  hash, locale, app version, question, answer, prompt, API key, URL, model
  response, or conversation id is stored, and `ai_usage` is never written to
  Analytics Engine. `request_id` is 16 random client bytes, not a device or
  account identifier; it exists so a retried report cannot double count.
- Announcement content is plain text end to end: the admin page writes it with
  DOM APIs, the worker passes it through verbatim, and the Android client
  renders it as plain text (never HTML).

## Cloudflare Web Analytics archive

`GET /admin/api/web-history` uses the existing admin authentication and returns
only the latest fully published aggregate snapshot. It is independent of the
Analytics Engine windows and live `web_visit` / reading counters. The admin page
labels the archived page views and visits as estimates, excludes bots, and never
interprets them as unique people, installs, or completed readings.

Migration `0005_web_analytics_history.sql` adds two archive tables without
changing existing tables. Export source files and generated SQL belong under
ignored `.local/web-analytics-backfill-*/`, never in Git. They contain only
aggregate dashboard results and source metadata, never request headers or tokens.

The offline operator tool validates site/path/bot filters, complete contiguous
UTC-day coverage, per-batch path totals and time-series totals, unique buckets,
and the pre-launch cutoff `2026-11-09T00:00:00Z`. It refuses results on the
dashboard's inclusive end boundary, so adjacent export batches cannot overlap.
Hourly results are reduced to UTC days. Dates with no returned samples remain
explicitly marked; their stored zero is not a claim of zero actual traffic.

```bash
node tools/web-history-import.mjs .local/web-analytics-backfill-DATE/source.json
node tools/web-history-import.mjs .local/web-analytics-backfill-DATE/source.json --sql .local/web-analytics-backfill-DATE/import.sql
# After clean local validation and in an authorized backfill window:
npx wrangler d1 migrations apply quareia --remote
npx wrangler d1 execute quareia --remote --file .local/web-analytics-backfill-DATE/import.sql
```

The final SQL statement publishes only a snapshot whose day count and both
totals reconcile. Re-running the same export resumes missing rows and does not
increment totals or reset publication time. A newer export replaces the displayed
snapshot rather than being added to it. Verify the final SELECT has a non-null
`published_at`, then query the read-only endpoint. Preserve the export for audit.
Rollback hides the specific import by setting its `published_at` to NULL; leave
the additive schema and existing live data intact. The UI can also be rolled back
to the previous Worker version. Neither operation reconstructs old reading events.

## Reproducible local checks

No Cloudflare binding is needed for the test suite; the tests run the real
migration SQL against an in-memory SQLite database and mock the Analytics
Engine binding. They never deploy the worker or touch production data.

```bash
# Mandatory clean-environment gate before any authorized deployment:
npm ci
npm test
node --check src/index.js
node --check src/admin.js
node --check src/analytics.js
node --check src/ai-usage.js
node --check src/ai-stats.js
npx wrangler d1 migrations apply quareia --local
```

`check:admin` parses the deployed page's inline script. It accepts an optional
base URL, so it can be verified locally without touching production:

```bash
node tools/check-admin-page.mjs http://127.0.0.1:8787
```

`npm ci` must be run from a clean checkout or temporary clean directory using
the committed `package-lock.json`; do not substitute `npm install`.

## Deployment (manual, requires Cloudflare access)

The production endpoint and custom-domain state are recorded in
[`DEPLOYMENT.md`](DEPLOYMENT.md). If an authorized operator deploys a later
worker revision:

1. Run `npm ci` and `npx wrangler login` in this directory.
2. Keep the `[[analytics_engine_datasets]]` block in `wrangler.toml` and change
   only the dataset name if a different stable name is required. The dataset is
   created automatically by Cloudflare on the first write after the binding is
   configured; do **not** create it manually in the dashboard first.
3. Create the D1 database with `npx wrangler d1 create quareia`, replace the
   placeholder `database_id` in `wrangler.toml` with the returned id, and apply
   the committed migrations with `npx wrangler d1 migrations apply quareia`.
4. Set the ordinary `ACCOUNT_ID` in `wrangler.toml` to the target account id.
5. Set the admin and Analytics read secrets separately with
   `npx wrangler secret put ADMIN_TOKEN` and
   `npx wrangler secret put ANALYTICS_READ_TOKEN`. Neither token is stored in
   the repository, `wrangler.toml`, URLs, or logs.
6. Run `npx wrangler deploy` only in an explicitly authorized deployment window.
7. Keep the existing `telemetry.luotianyi.fun` Custom Domain attached to this
   worker; do not add a broad route or change other DNS records.

Run the clean-environment `npm ci` gate before every authorized deployment.
Do not place API tokens, account identifiers, OAuth credentials, or local
`.env`/`.dev.vars` files in this repository.

The [Cloudflare Analytics Engine getting-started guide](https://developers.cloudflare.com/analytics/analytics-engine/get-started/)
documents the current binding, automatic dataset creation, and single-index
rules.

## Querying Analytics Engine

Replace `quareia_telemetry` below if the dataset name in `wrangler.toml` is
changed. Analytics Engine can sample rows. For event counts and numeric sums,
use `_sample_interval` as the row weight; for averages, weight both the sum and
the denominator. The [SQL API documentation](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/)
and [sampling guide](https://developers.cloudflare.com/analytics/analytics-engine/sampling/)
describe these rules.

**Daily active-device events (one `daily_active` per install per UTC day)**

```sql
SELECT
  intDiv(toUInt32(timestamp), 86400) AS utc_day,
  SUM(_sample_interval) AS active_devices
FROM quareia_telemetry
WHERE blob1 = 'daily_active'
GROUP BY utc_day
ORDER BY utc_day DESC;
```

**Install events**

```sql
SELECT SUM(_sample_interval) AS installs
FROM quareia_telemetry
WHERE blob1 = 'install_seen';
```

**Completed readings by deck**

```sql
SELECT
  blob3 AS deck_type,
  SUM(_sample_interval) AS readings
FROM quareia_telemetry
WHERE blob1 = 'reading_completed'
GROUP BY deck_type
ORDER BY readings DESC;
```

**Average cards drawn by deck**

```sql
SELECT
  blob3 AS deck_type,
  SUM(_sample_interval * double1) / SUM(_sample_interval) AS avg_card_count
FROM quareia_telemetry
WHERE blob1 = 'reading_completed'
GROUP BY deck_type;
```

**Country-level install events**

```sql
SELECT
  blob4 AS country,
  SUM(_sample_interval) AS installs
FROM quareia_telemetry
WHERE blob1 = 'install_seen'
GROUP BY country
ORDER BY installs DESC;
```

**First-level subdivision install events**

```sql
SELECT
  blob5 AS subdivision_code,
  SUM(_sample_interval) AS installs
FROM quareia_telemetry
WHERE blob1 = 'install_seen' AND blob5 <> ''
GROUP BY subdivision_code
ORDER BY installs DESC;
```

**First-level subdivision active-device events**

`daily_active` is emitted at most once per install hash per UTC day by the
Android client. The query therefore counts sampled daily-active events by
subdivision; it is not a deduplicated historical residence count.

```sql
SELECT
  blob5 AS subdivision_code,
  SUM(_sample_interval) AS active_device_events
FROM quareia_telemetry
WHERE blob1 = 'daily_active' AND blob5 <> ''
GROUP BY subdivision_code
ORDER BY active_device_events DESC;
```

**Completed readings by first-level subdivision and deck**

```sql
SELECT
  blob5 AS subdivision_code,
  blob3 AS deck_type,
  SUM(_sample_interval) AS readings
FROM quareia_telemetry
WHERE blob1 = 'reading_completed' AND blob5 <> ''
GROUP BY subdivision_code, deck_type
ORDER BY readings DESC;
```

These queries cannot reveal card faces, names, orientations, spread layouts,
questions, notes, history, raw IP, or a persistent IP digest because none of
those values are written. All event counts use `SUM(_sample_interval)` because
Analytics Engine may sample rows; see the [sampling guide](https://developers.cloudflare.com/analytics/analytics-engine/sampling/).
