# Conversation Log — poetry_daily

A running record of conversations and decisions made during development. Most recent session at the top.

---

## Session 2026-11-30

### Context established
- **IDE**: Android Studio (project lives in `AndroidStudioProjects/`)
- **App**: `com.example.poetry_daily` — Kotlin + Jetpack Compose, minSdk 24, targeting SDK 37
- **Data source**: https://www.ukrlib.com.ua — Ukrainian literary library

### Scraper (`scripts/crawl.js`) — what it does
A Node.js crawler with three phases:
1. **Phase 1** — walks `/books/index.php` (paginated) to collect all author IDs (~875 authors found)
2. **Phase 2** — visits each author page to collect work TIDs (text IDs) — found ~21,369 TIDs
3. **Phase 3** — fetches each work at `/books/printit.php?tid=<id>`, parses it, and keeps only works with ≤500 words

For each qualifying work it records: `tid`, `url`, `title`, `author`, `wordCount`, `isPoem`, `type` (verse/prose/unknown).

Output is written to `scripts/poems_index.json` **and** copied to `app/src/main/assets/poems_index.json`.

### Crawl status (as of this session)
- Crawl is **incomplete** — `poems_index.json` does not yet exist in either location
- Last log entry shows ~11,489 qualifying works found (~10,593 verse, ~896 non-verse) with ~5,969 TIDs still unprocessed
- Progress is saved in `scripts/crawl_progress.json` (~2.5 MB) — crawl can be resumed with `node scripts/crawl.js`

### Architecture plan decided (see below)

---

## Architecture & Implementation Plan

### Data model (from crawler output)
Each poem entry in `poems_index.json`:
```json
{
  "tid": 627,
  "url": "https://www.ukrlib.com.ua/books/printit.php?tid=627",
  "title": "Гімн",
  "author": "Тарас Шевченко",
  "wordCount": 166,
  "isPoem": true,
  "type": "verse"
}
```
The index has ~11k–13k entries total (crawl still running); ~80–85% are verse.

### Overall approach — offline-first, bundled index
The `poems_index.json` is bundled as an asset. On first launch (or once per day), the app picks a random poem from the index, then fetches its full text from the live website at runtime.

**Why not bundle the full text?**  The index alone will be ~2–4 MB as an asset; bundling all poem bodies would be 20–50 MB and require ongoing maintenance. Fetching on demand keeps the APK small.

**Why not fetch the index at runtime?**  ukrlib.com.ua uses an old TLS config and has no public API; a bundled snapshot is simpler, more reliable, and works offline for the "which poem today" question. Only the poem body requires a live fetch.

---

### Component breakdown

#### 1. Data layer

**`PoemIndex` (data class)**
- Loaded once from `assets/poems_index.json` at app start
- Filtered to `isPoem == true` for the daily selection pool
- Fields: `tid`, `title`, `author`, `wordCount`, `url`

**`DailyPoemSelector`**
- Determines today's poem by seeding a random number with the current date (yyyy-MM-dd string → hashCode)
- Same date → same poem on every device, every launch
- Returns a `PoemEntry` from the filtered list

**`PoemFetcher` (repository / use-case)**
- Takes a `PoemEntry`, fetches the HTML from its `url`
- Parses the `<article id="content">` block (same logic as the crawler's `analyzeWork`)
- Returns clean plain-text poem body
- Caches result in memory (and optionally Room) so re-opens don't re-fetch

#### 2. UI layer (Jetpack Compose)

**`PoemViewModel`**
- `StateFlow<UiState>` where `UiState` is a sealed class: `Loading | Success(poem) | Error(msg)`
- On init: loads index → selects today's poem → triggers fetch
- Exposes retry action for the error state

**`PoemScreen`**
- Full-screen composable
- Loading: centered `CircularProgressIndicator`
- Success: scrollable column with title, author, body text
- Error: message + retry button

**`MainActivity`**
- Entry point, hosts `PoemScreen`

#### 3. Networking

- Use `OkHttp` (or Ktor) for the live fetch — handles redirects, sets correct User-Agent and `Accept-Language: uk-UA`
- Decode response as windows-1251 (same as crawler) with UTF-8 fallback
- TLS: disable hostname verification for ukrlib.com.ua (site has legacy TLS cert) — scoped to this host only

---

### Implementation steps (ordered)

1. **Finish the crawl** — run `node scripts/crawl.js` to completion so `poems_index.json` lands in assets
2. **Define data classes** — `PoemEntry`, `PoemIndex` (wrapper with metadata)
3. **`PoemIndex` loader** — read + parse JSON from assets in a coroutine on IO dispatcher
4. **`DailyPoemSelector`** — date-seeded deterministic selection
5. **Add OkHttp dependency** to `app/build.gradle.kts`; add `INTERNET` permission to `AndroidManifest.xml`
6. **`PoemFetcher`** — HTTP fetch + HTML parsing (extract article, strip tags, clean whitespace)
7. **`PoemViewModel`** — wire loader → selector → fetcher into a `StateFlow`
8. **`PoemScreen`** composable — Loading / Success / Error states
9. **Wire `MainActivity`** — replace boilerplate with `PoemScreen`
10. **Manual test** on device/emulator — verify poem loads, check Ukrainian text renders correctly

---

### Open questions / deferred decisions
- Should `isPoem == false` works (short prose) ever be included? Currently plan to exclude them.
- Caching poem body to Room DB for offline re-read? Nice-to-have, not MVP.
- Swipe-to-refresh / "show me another poem"? Post-MVP.
- App icon and theming beyond default Material3? Post-MVP.
