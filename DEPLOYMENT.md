# Deploy frontend and backend on Vercel

Current production frontend: https://placement-predictor-ten.vercel.app

Current production backend: https://placementpulse-api.vercel.app

The frontend production variable `VITE_API_BASE_URL` points to
`https://placementpulse-api.vercel.app/api`.

Use two Vercel projects connected to this repository. Keep the existing frontend
project and create a backend project with Root Directory **backend**.

## Backend project

1. Import the repository again in Vercel under a new project name such as
   `placementpulse-api`. Set Root Directory to `backend`.
2. Select the FastAPI framework preset. Leave Install Command, Build Command,
   and Output Directory at their defaults. `main.py` exports the application;
   `requirements.txt` supplies runtime dependencies and Python is pinned to 3.12.
3. Add these environment variables to the backend project:

   | Variable | Value |
   | --- | --- |
   | `MONGODB_URI` | Your existing Atlas connection string, entered privately |
   | `MONGODB_DATABASE` | `placementpulse` (or the database already in use) |
   | `CORS_ORIGINS` | `https://placement-predictor-ten.vercel.app` (add custom domains with commas) |
   | `GROQ_API_KEY` | Optional; enables detailed AI guidance |
   | `GROQ_MODEL` | Optional; your configured Groq model |

   Separate additional trusted frontend origins with commas. Add your custom
   domain and any preview origin you want to use explicitly.
4. Ensure MongoDB Atlas Network Access permits connections from your Vercel
   deployment. Use a supported networking arrangement for your plan.
5. Deploy. Visit `https://YOUR-BACKEND.vercel.app/api/health` and `/docs`.
   Health confirms API/model loading; logging in also verifies database access.

The backend bundle includes `backend/models` and excludes training data, tests,
local virtual environments, and seed scripts. Student records, results, sessions,
and analytics continue to use MongoDB. No training dataset is uploaded to MongoDB.
Seeding is a deliberate local operation, not a deployment startup step.

## Connect the existing frontend

1. Keep its Root Directory set to `frontend` and framework set to Vite.
2. Set `VITE_API_BASE_URL=https://YOUR-BACKEND.vercel.app/api` in the frontend
   project's environment variables. Include `/api` and use HTTPS.
3. Redeploy the frontend: Vite embeds this setting at build time.
4. Verify student login, saved history, readiness prediction, and admin insights.

Set variables for both Production and Preview if both environments are used.
Never place MongoDB credentials or Groq keys in frontend environment variables.

## Troubleshooting

- Browser calls `127.0.0.1`: the frontend needs its API variable and a new build.
- CORS error: put the exact frontend origin in backend `CORS_ORIGINS` and redeploy.
- Login returns 503 or database connection error: check backend variables and
  Atlas network access; health alone does not exercise MongoDB.
- Model unavailable: ensure model files are committed and Root Directory is `backend`.
- Upload rejected before reaching FastAPI: Vercel request body limits also apply;
  platform limits can be smaller than the application's 5 MB resume limit.

Reference: https://vercel.com/docs/frameworks/backend/fastapi
