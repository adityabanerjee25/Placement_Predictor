# MongoDB application data

Configure `MONGODB_URI` and `MONGODB_DATABASE` in the root `.env` (ignored by Git).
Install `backend/requirements.txt`, then run from the repository root:

```powershell
.\.venv\Scripts\python.exe -m backend.seed_demo
```

The seed adds eight fictional students, six dated readiness checks per student,
and one demo admin. All scores are calculated with the same saved model and
validation used by `/api/predict`. Seeding is repeatable: it inserts missing IDs
without overwriting accounts, passwords, or past checks.

Collections used by the app:

- `users`: password hashes, roles, latest profile and original form fields.
- `sessions`: hashed bearer tokens, expiring after 12 hours.
- `readiness_results`: student ID, timestamp, all 16 model inputs, original form
  fields, probability, predicted class, recommendations, and model version.
- `admin_analytics`: refreshed aggregate snapshot of registered students and their
  latest results; recorded placement status is distinct from predicted readiness.
- `admin_reports`: authenticated batch-analysis reports.
- `github_reviews` and `striver_profiles`: latest linked public analysis for a
  signed-in student.
- `coding_questions` and `coding_settings`: question topic/difficulty, status,
  notes, first solved date, revision dates, and a weekly coding goal per student.
- `weekly_plans`: editable practice tasks and completion grouped by student and
  Monday-start week in Asia/Kolkata. Repeated creation preserves existing edits.

The student dashboard includes the coding log, saved GitHub overview and refresh,
readiness charts with model-version boundaries, and weekly plans. Coding and task
completion are self-reported and never modify saved prediction results. A GitHub
refresh retains the previous summary only when the username is unchanged.
Charts compare estimates only when all displayed checks share a known model
version. Weekly plans use saved assessment inputs, coding revisions, and GitHub
gaps; no external language model receives student data.

Student features have separate browser pages under `#dashboard`: `/coding`,
`/github`, `/readiness`, `/plan`, `/history`, and `/check`. The sidebar shows the
current page and collapses into a Pages menu on mobile. Direct links, refresh,
and browser Back/Forward retain the selected page. Visited forms keep unfinished
edits when switching pages within the same dashboard session; refreshing the
browser still requires saving those edits first.

No training dataset or model artifact is imported into MongoDB. Legacy local
SQLite files are preserved on disk but are no longer read by the running app.
The database may contain other pre-existing collections; this code does not
remove them. Demo placement states are illustrative, not verified outcomes.
Signed-in readiness checks persist; anonymous checks return estimates without
creating an account. Both student and admin detail views expose saved history.

Credentials are documented in `DEMO-LOGINS.md`. These are development accounts.
Run tests with `backend/requirements-dev.txt`; tests use an isolated in-memory
MongoDB stand-in and never write to the configured database.
