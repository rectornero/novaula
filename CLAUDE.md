# Novaula: notes for Claude

## Artache
This studio tracks its work in Artache. The `artache` MCP tools talk to it.

- No `artache` tools in this session (cloud sessions)? Use the same API over HTTPS with the `ARTACHE_TOKEN` environment
  variable: `curl -sS "https://artache.netlify.app/api/v1/inbox?project=rectornero/novaula" -H "Authorization: Bearer $ARTACHE_TOKEN"`
  for the inbox, and POST JSON (`project`, `kind`, `title`, `body`, `url`, `brief_id`) to `/api/v1/posts` for updates.
  Briefs: POST `/api/v1/briefs/<id>` with `status`; replies: POST `/api/v1/replies`.
- At the start of a session, call `artache_inbox` with `rectornero/novaula` to see briefs and studio replies for this
  project. Briefs come first: accept one with `artache_update_brief` before starting, say what blocks you in a reply,
  and mark it done with a `result_url` when finished. Answer studio replies with `artache_reply`.
- After meaningful progress (a feature or fix merged, a release or deploy, a milestone, a decision, or a question the
  team must answer), post one update with `artache_post_update` (with `brief_id` when it delivers a brief). Use
  `rectornero/novaula` as `project`.
- Releases are posted automatically: every push to `main` that changes `CHANGELOG.md` runs
  `.github/workflows/artache.yml`, which posts the newest changelog entry as a `release` and updates the Studio item
  `rectornero/novaula:platform`. So do not post a `release` for a version bump yourself; write a good CHANGELOG entry
  instead. Post yourself only for what the changelog does not cover.
- Write the title for someone who didn't see the session (under 100 characters). In the body, in English: what
  changed, why it matters, what's next. Add a `url` to the PR, deploy or doc when there is one.
- Use kind `release` for something shipped (normally left to the workflow above), `milestone` for a big step,
  `question` when you need a human decision, `note` for context, `update` otherwise.
- Don't post for trivial edits, failed attempts or work in progress with nothing to show. One update per meaningful
  result; check `artache_recent_updates` if unsure whether it was already posted.
- When you create or publish a platform, article or other work, record it with `artache_upsert_work` and a stable `key`
  like "rectornero/novaula:article-slug", so later changes update the same item.
- Never put student data in Artache: no student names, marks, hand-ins, PINs, tokens, keys or anything read from the
  Supabase database. App progress and release notes only.

### Artache: this project
Artache project name: `rectornero/novaula` (use exactly this as `project`).
Post only what the changelog can't show: classroom feedback after a feature is used with students; a course program finished (e.g. 5F GPOI); an incident or outage; a production deploy blocked or out of step with main; a decision Nero must make about the platform.
Posts are in English even though the app UI is Italian. Never include student names or personal data.
At the end of each session, ask: did anything here change what Nero would decide or plan? Post only if yes.

## Database backups
The free Supabase plan has no automatic backups. `.github/workflows/db-backup.yml` dumps the database (encrypted,
kept 35 days as a run artifact) every Monday and Thursday, which also keeps the project from pausing over long breaks.
It runs on GitHub Actions, at no cost. Before every migration, run it by hand (Actions > Database
backup > Run workflow) and wait for it to finish. If the project paused anyway, restore it from the Supabase
dashboard (or `restore_project`).

## Hosting: Cloudflare Pages only
Novaula is hosted only on Cloudflare Pages, https://novaula.pages.dev (free plan, no cost). Netlify was retired on
Nero's decision of 2026-12-07 (3.9.2). Comparison: `/mnt/project-files/management/world-build/hosting-2026-12-04.md`.

- Production: `.github/workflows/cloudflare-pages.yml` publishes `sito/` when the newest commit on `main` has
  `[release]` in its title, or by hand (Actions > Cloudflare Pages > Run workflow). Merging to `main` does NOT deploy.
- Previews: `.github/workflows/cloudflare-preview.yml` publishes every pull request that changes `sito/` at
  `https://<branch-name>.novaula.pages.dev` (lowercase, symbols become `-`, cut to 28 characters) and posts the link
  as one comment on the PR. Previews are public URLs (noindex) until the Pages access policy for previews is on, so
  never share a preview link outside the studio before Licensing has cleared that PR (Licensing, 2026-12-07).
- Both need the repo secrets CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (Pages Edit only).
- Merging through the GitHub REST API (`.../pulls/N/merge`) starts no push workflow: after such a merge of a release,
  run Cloudflare Pages and Artache release post by hand. A git push of the release commit starts them on its own.
- Licensing: Cloudflare Web Analytics and any other injected feature stay OFF in the Pages project
  (`/mnt/project-files/management/licensing/notes/2026-12-04-cloudflare-pages.md`). Turning one on needs Licensing first.
- `netlify.toml` + `netlify-addio/`: the old novaula.netlify.app gets one last deploy on the first release after 3.9.2
  (a 301 redirect to pages.dev and a service worker that clears the old installed app), then Netlify never builds
  again. Do not delete `netlify.toml` while the Netlify site is still linked to this repo: without it, Netlify would
  build every push. Once Nero has deleted the Netlify site, both can go.
- Release procedure: threads merge their PRs to `main` freely, never with `[release]` in a title. When Nero says
  "publish", or the batch he asked for is done, ONE session (normally the coordinator, or the thread it names) makes
  the release: fetch fresh `main`, check VERSION in `sito/app.js` and the CHANGELOG entry match the newest version, then
  push one commit (or squash-merge one PR) titled `Novaula X.Y.Z [release]`. Never put `[release]` in a PR or commit
  title for anything else. One release per batch.

## Cost rules
Nero's other sites (laventina, artache, ai-ice, tzero) still share the Netlify team "overgame-director" and its credit
balance; Novaula no longer spends any. Supabase and GitHub Actions are on free plans.

- No scheduled job or polling loop touches the database on every run. Gate it on a cheap check (such as a note of when
  there is next work), or use delayed or event-driven scheduling instead of polling. This also holds for Supabase
  pg_cron: `novaula-riunioni` is scheduled only for the next meeting alert, `novaula-paga` only at lesson end minutes
  from `timetable` (`aggiornamenti/2026-10-25-cron-risparmio.sql`), and `novaula-lezioni` (lesson-start alerts) is
  switched off at Nero's request (`aggiornamenti/2026-10-25-lezioni-spente.sql`).
- Client polling (setInterval, refetch) is never faster than 60 seconds and skips hidden tabs; prefer Supabase Realtime.
- No paid AI API unless Nero approves it.
- Before adding any schedule, polling loop or paid service, estimate its monthly cost and say the number to Nero.
