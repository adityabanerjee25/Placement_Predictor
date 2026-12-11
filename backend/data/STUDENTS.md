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

No training dataset or model artifact is imported into MongoDB. Legacy local
SQLite files are preserved on disk but are no longer read by the running app.
The database may contain other pre-existing collections; this code does not
remove them. Demo placement states are illustrative, not verified outcomes.
Signed-in readiness checks persist; anonymous checks return estimates without
creating an account. Both student and admin detail views expose saved history.

Credentials are documented in `DEMO-LOGINS.md`. These are development accounts.
Run tests with `backend/requirements-dev.txt`; tests use an isolated in-memory
MongoDB stand-in and never write to the configured database.
