# PlacementPulse

PlacementPulse is a student placement-readiness application. It accepts a structured student profile, runs a placement prediction, and returns an estimated probability, readiness interpretation, and practical recommendations. It also includes protected student and admin dashboard flows.

> The output is an educational estimate, not a hiring decision, guarantee, ranking, or replacement for recruiter or coordinator judgment.

## Features

- React/Vite landing page and readiness workflow.
- Manual profile-based placement prediction.
- Student demo authentication and dashboard.
- Admin authentication and cohort-level analytics.
- Batch CSV prediction endpoint.
- Saved scikit-learn pipeline inference with a calibrated rule-based fallback when a model artifact cannot be used.
- CORS support for local frontend ports.
- Leakage-aware ML training utilities that exclude identifiers, salary, and outcome-dependent fields from model inputs.

## Technical architecture

```text
React + Vite frontend
        |
        | native fetch / JSON / bearer token
        v
FastAPI + Uvicorn backend
        |
        +-- Pydantic profile validation
        +-- Demo authentication
        +-- Prediction and recommendation service
        +-- Admin cohort analytics
        +-- CSV batch inference
        v
scikit-learn serialized pipeline (Joblib)
        ^
        |
Offline ML package: validation -> preprocessing -> candidate training -> evaluation -> artifact
```

### Runtime flow

1. The frontend collects a profile and sends it to `POST /api/predict`.
2. FastAPI validates the request with Pydantic.
3. The backend loads the saved pipeline from `backend/models/`.
4. The model returns a class and probability.
5. The recommendation layer converts weaker profile signals into next-step guidance.
6. The frontend renders the result and the responsible-use disclaimer.

For admin analytics, the backend reads the synthetic cohort CSV, calculates observed placement statistics, and uses model probabilities for readiness summaries. If model inference fails because of an artifact/version mismatch, the endpoint remains available using observed placement status as a temporary fallback and logs a warning.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, JavaScript, CSS |
| Backend | Python 3.13, FastAPI, Uvicorn, Pydantic |
| Data and inference | Pandas, NumPy, Joblib |
| Machine learning | scikit-learn 1.8.x |
| Model candidates | Logistic Regression, Decision Tree, Random Forest, SVM |
| Data validation | Pydantic schemas and ML validation utilities |
| Storage | Local CSV and Joblib artifacts for the MVP |

## Repository structure

```text
backend/
  api/index.py                 FastAPI application and routes
  models/                      Serialized inference pipelines
  data/raw/                    Local synthetic cohort data
  requirements.txt             Backend dependencies
frontend/
  src/App.jsx                  Main UI and page flows
  src/lib/api.js               Frontend API client
  package.json                 Vite scripts and dependencies
ml/
  src/train.py                 Candidate training and metric generation
  src/evaluate.py              Independent dataset evaluation
  src/preprocessing.py         Shared preprocessing pipeline
  src/schema.py                Feature and target definitions
  src/validation.py            Dataset loading and quality checks
  tests/                       ML unit tests
data/
  README.md                    Dataset handling notes
PRD.md                         Product requirements
spec.md                        Implementation specification
design.md                      Visual design system
```

## API overview

Base URL: `http://127.0.0.1:8000/api`

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/health` | Service and model status | No |
| POST | `/auth/login` | Student demo login | No |
| POST | `/auth/admin/login` | Admin demo login | No |
| GET | `/dashboard/summary` | Student dashboard data | Student bearer token |
| GET | `/admin/insights` | Cohort analytics | Admin bearer token |
| POST | `/predict` | Single-profile prediction | No |
| POST | `/batch` | CSV batch prediction | No in current MVP |

Demo credentials:

```text
Student: demo@placementpulse.com / placementpulse
Admin:   admin@placementpulse.com / adminpulse
```

These are local demo credentials only and must be replaced before production use.

## Model and data contract

The current model input features are:

```text
branch, college_tier, cgpa, backlogs, coding_skills, dsa_score,
aptitude_score, communication_skills, ml_knowledge, system_design,
internships, projects_count, certifications, hackathons,
open_source_contributions, extracurriculars
```

Target:

```text
placement_status
```

Excluded from inference are salary and other post-placement fields. The current local cohort file contains 100,000 synthetic records and 18 columns: 16 model features, the placement target, and salary metadata.

## Model performance metrics

The repository currently contains serialized model files but does not contain a committed held-out evaluation report. Therefore, no accuracy, precision, recall, F1, or confusion-matrix number is claimed here as a validated performance result.

The training implementation reports:

- Accuracy
- Precision for the `Placed` class
- Recall for the `Placed` class
- F1 score for the `Placed` class
- Confusion matrix
- Five-fold weighted cross-validation F1

The training script uses an 80/20 stratified split with `random_state=42`, compares four candidate classifiers, and selects the candidate with the highest hold-out F1. The external evaluator reports the same core metrics on an independent labelled dataset.

Generate a reproducible model comparison report with:

```powershell
cd E:\Hackathon\PlacementPredictor
.\.venv\Scripts\python.exe -m ml.src.train path\to\Placement_Data_Full_Class.csv --artifacts ml\artifacts
```

Evaluate a saved artifact on an independent labelled dataset with:

```powershell
.\.venv\Scripts\python.exe -m ml.src.evaluate `
  ml\artifacts\placement_model.joblib `
  path\to\external_evaluation.csv
```

The generated `ml/artifacts/model_metadata.json` is the source of truth for the reported model metrics. Metrics from training data alone should not be presented as generalization performance.

## Setup

### Backend

```powershell
cd E:\Hackathon\PlacementPredictor\backend
..\.venv\Scripts\python.exe -m pip install -r requirements.txt
..\.venv\Scripts\python.exe -m uvicorn api.index:app --host 127.0.0.1 --port 8000
```

The dependency range pins scikit-learn to `>=1.8.0,<1.9.0`, matching the current serialized model artifact.

### Frontend

In a second terminal:

```powershell
cd E:\Hackathon\PlacementPredictor\frontend
npm install
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite, normally `http://127.0.0.1:5173/`. If another Vite process is using that port, Vite may select `5174` or `5175`; the backend accepts local browser origins on any port.

## Verification

Frontend production build:

```powershell
cd E:\Hackathon\PlacementPredictor\frontend
npm run build
```

Backend health check:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

Expected health response includes `"status": "healthy"` and the active model name.

The ML tests can be run with:

```powershell
cd E:\Hackathon\PlacementPredictor
.\.venv\Scripts\python.exe -m pytest ml\tests
```

## Limitations and responsible use

- The model reflects historical placement patterns and may encode institution- or cohort-specific bias.
- Synthetic data is useful for development and demonstrations, not proof of real-world generalization.
- Model probabilities should be treated as estimates unless separately calibrated.
- Demo authentication is not production authentication.
- Local CSV and Joblib storage is not suitable for multi-user production deployment.
- Raw personal documents should not be retained without an explicit privacy policy and consent flow.
- Admin analytics are aggregate summaries; the system should not be used to automatically reject or rank students.

## Roadmap

- Commit reproducible model metadata and evaluation reports.
- Add an independent, outcome-labelled external evaluation set.
- Add production authentication and role-based authorization.
- Add document extraction with mandatory human confirmation.
- Add persistent, privacy-reviewed storage.
- Add CI tests for API contracts, model loading, CORS, and frontend smoke flows.

## Groq recommendation guidance

Set `GROQ_API_KEY` in the root `.env` file and restart the backend. The optional
`GROQ_MODEL` defaults to `openai/gpt-oss-20b`. See `.env.example` for the settings;
never put the Groq key in a frontend `VITE_` variable.

Each new readiness check requests 3–5 personalized recommendations with a reason,
2–4 action steps, a timeframe, and a measurable practice goal. Groq receives profile
indicators and numeric form values, without names, account credentials, or resume
text. It does not calculate or change the placement score.

Students can also select **Get detailed guidance** on the dashboard to enrich their
latest saved assessment (`POST /api/readiness/recommendations`). Successful Groq
guidance is saved with that result and reused. Missing configuration, timeouts,
provider errors, and invalid output fall back to a detailed profile-based plan.
The UI identifies which source produced the recommendations. Batch inference and
demo seeding stay local and do not make Groq requests.
