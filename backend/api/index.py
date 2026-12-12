import sys
import hashlib
import re
import httpx
from pathlib import Path
from typing import Dict, Any, List
import joblib
import pandas as pd
import numpy as np
from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel, Field
from .resume import extract_resume
from .cors import allowed_origins
from .github import scan_github
from .database import list_students, authenticate, current_user, get_database, save_result, history, admin_analytics, save_github_review
from pymongo.errors import PyMongoError
from .progress import router as progress_router
from .recommendations import elaborate_recommendations, RECOMMENDATION_VERSION

# Setup pathing
API_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = API_DIR.parent

CATEGORICAL_FEATURES = ["branch", "college_tier"]
NUMERIC_FEATURES = [
    "cgpa", "backlogs", "coding_skills", "dsa_score", "aptitude_score",
    "communication_skills", "ml_knowledge", "system_design", "internships",
    "projects_count", "certifications", "hackathons",
    "open_source_contributions", "extracurriculars"
]
ALL_FEATURES = CATEGORICAL_FEATURES + NUMERIC_FEATURES

app = FastAPI(
    title="PlacementIQ API",
    description="Student Placement Prediction & Intelligence API",
    version="2.0.0"
)

app.include_router(progress_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Load pipeline model safely
MODEL_PIPELINE = None
MODEL_NAME = "None"
MODEL_VERSION = None

def get_model():
    global MODEL_PIPELINE, MODEL_NAME, MODEL_VERSION
    if MODEL_PIPELINE is not None:
        return MODEL_PIPELINE
    
    # Search in multiple potential locations
    candidate_dirs = [
        PROJECT_ROOT / "models",
        API_DIR / "models",
        API_DIR.parent / "models",
    ]
    
    candidates = []
    for c_dir in candidate_dirs:
        if c_dir.exists():
            candidates.extend(sorted(c_dir.glob("*_pipeline.pkl")))
            
    if candidates:
        preferred = [p for p in candidates if "RandomForest" in p.name or "XGBoost" in p.name]
        chosen = preferred[0] if preferred else candidates[0]
        try:
            MODEL_PIPELINE = joblib.load(chosen)
            MODEL_NAME = chosen.name
            MODEL_VERSION = f"{chosen.stem}-{hashlib.sha256(chosen.read_bytes()).hexdigest()[:12]}"
            print(f"Loaded ML model: {MODEL_NAME}")
        except Exception as e:
            print(f"Error loading model {chosen}: {e}")
            MODEL_PIPELINE = None
    return MODEL_PIPELINE

class FormInputs(BaseModel):
    ssc_p: float | None = Field(default=None, ge=0, le=100)
    hsc_p: float | None = Field(default=None, ge=0, le=100)
    cgpa: float | None = Field(default=None, ge=0, le=10)
    etest_p: float | None = Field(default=None, ge=0, le=100)
    branch: str | None = Field(default=None, max_length=40)
    workex: str | None = Field(default=None, pattern='^(Yes|No)$')
    communication_level: str | None = Field(default=None, pattern='^(Beginner|Intermediate|Advanced)$')
    project_count: int | None = Field(default=None, ge=0)
    coding_proficiency: float | None = Field(default=None, ge=0, le=10)
    coding_problems_solved: int | None = Field(default=None, ge=0)
    certification_count: int | None = Field(default=None, ge=0)
    hackathon_count: int | None = Field(default=None, ge=0)
    open_source_contributions: int | None = Field(default=None, ge=0)


class StudentProfile(BaseModel):
    form_inputs: FormInputs | None = None
    branch: str = Field(default="CSE")
    college_tier: str = Field(default="Tier-2")
    cgpa: float = Field(default=7.8, ge=0.0, le=10.0)
    backlogs: int = Field(default=0, ge=0)
    coding_skills: float = Field(default=7.0, ge=0.0, le=10.0)
    dsa_score: float = Field(default=6.8, ge=0.0, le=10.0)
    aptitude_score: float = Field(default=75.0, ge=0.0, le=100.0)
    communication_skills: float = Field(default=7.0, ge=0.0, le=10.0)
    system_design: float = Field(default=5.5, ge=0.0, le=10.0)
    ml_knowledge: float = Field(default=6.0, ge=0.0, le=10.0)
    internships: int = Field(default=1, ge=0)
    projects_count: int = Field(default=3, ge=0)
    certifications: int = Field(default=2, ge=0)
    hackathons: int = Field(default=1, ge=0)
    open_source_contributions: int = Field(default=1, ge=0)
    extracurriculars: int = Field(default=2, ge=0)

class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=1024)

@app.exception_handler(PyMongoError)
async def database_error(request, exc):
    return JSONResponse(status_code=503, content={"detail": "Database unavailable. Check MongoDB connectivity."})

@app.post("/api/auth/login")
async def login(credentials: LoginRequest):
    return authenticate(credentials.email, credentials.password, 'student')

@app.post("/api/auth/admin/login")
async def admin_login(credentials: LoginRequest):
    return authenticate(credentials.email, credentials.password, 'admin')

def require_admin(request: Request):
    return current_user(request, 'admin')


@app.get("/api/admin/students")
async def admin_students(request: Request):
    require_admin(request)
    return {'students': [{**student, 'history': history(student['id'])} for student in list_students()]}

@app.get("/api/admin/insights")
async def admin_insights(request: Request):
    require_admin(request)
    return admin_analytics()

@app.get("/api/dashboard/summary")
async def dashboard_summary(request: Request):
    user = current_user(request, 'student')
    records = history(user['_id'])
    latest = records[0]['result'] if records else None
    return {
        'readinessScore': round(latest['placement_probability'] * 100, 1) if latest else 0,
        'readinessLevel': latest['confidence'] if latest else 'No checks yet',
        'profileCompletion': 100 if records else 0, 'predictions': len(records),
        'focusAreas': latest['recommendations'] if latest else [],
        'recentActivity': [{'label': f"Readiness check: {round(record['result']['placement_probability'] * 100, 1)}%", 'date': record['created_at'][:10]} for record in records[:6]],
        'history': records,
    }

@app.get("/api/readiness/history")
async def readiness_history(request: Request):
    return {'results': history(current_user(request, 'student')['_id'])}


def generate_recommendations(data: dict, proba: float) -> List[str]:
    recs = []
    if data["backlogs"] > 0:
        recs.append(f"Clear active backlogs: you entered {data['backlogs']}. Check eligibility rules for your target drives.")
    if data["dsa_score"] < 6.5:
        recs.append(f"Practice DSA: your entered DSA score is {data['dsa_score']}/10.")
    if data["coding_skills"] < 6.5:
        recs.append(f"Practice coding: your entered coding score is {data['coding_skills']}/10.")
    if data["internships"] == 0:
        recs.append("Explore internship opportunities: you entered 0 internships.")
    if data["projects_count"] < 2:
        recs.append(f"Build and document a project: you entered {data['projects_count']} projects.")
    if data["communication_skills"] < 6.5:
        recs.append(f"Practice interview communication: your entered communication score is {data['communication_skills']}/10.")
    if not recs and proba > 0.8:
        recs.append("Keep practicing and reviewing your goals; this estimate does not guarantee a placement outcome.")
    return recs


@app.get("/", response_class=HTMLResponse)
@app.get("/api/index.py", response_class=HTMLResponse)
@app.get("/api", response_class=HTMLResponse)
async def serve_index():
    template_path = API_DIR / "templates" / "index.html"
    if template_path.exists():
        return HTMLResponse(content=template_path.read_text(encoding="utf-8"))
    
    # Check parent templates
    parent_template = PROJECT_ROOT / "api" / "templates" / "index.html"
    if parent_template.exists():
        return HTMLResponse(content=parent_template.read_text(encoding="utf-8"))
        
    return HTMLResponse(content="<h1>PlacementIQ Server Online</h1>")


@app.get("/api/health")
@app.get("/api/index.py/api/health")
async def health_check():
    model = get_model()
    return {
        "status": "healthy",
        "service": "PlacementIQ",
        "model_loaded": model is not None,
        "model_name": MODEL_NAME
    }


@app.post("/api/documents/extract")
async def extract_document(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=415, detail="Only text PDF resumes are supported")
    content = await file.read(5 * 1024 * 1024 + 1)
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Resume must be 5 MB or smaller")
    return extract_resume(content)


@app.get("/api/striver/{username}")
async def striver_profile(username: str, request: Request = None):
    if not re.fullmatch(r"[A-Za-z0-9_-]{3,40}", username):
        raise HTTPException(status_code=400, detail="Enter a valid public Striver username")
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.get(f"https://takeuforward.org/profile/{username}")
        response.raise_for_status()
        # shortcut: reads the public profile markup, update if takeUforward changes its stats layout.
        match = re.search(r'>\s*Problems solved\s*</span>\s*<span\b[^>]*>\s*([0-9]+(?:,[0-9]{3})*)\s*</span>', response.text)
        if match is None:
            match = re.search(r'dsaChartSolved[^>]*>\s*([0-9]+(?:,[0-9]{3})*)\s*</span>', response.text)
        if match is None:
            raise ValueError("Public profile solved count unavailable")
        count = int(match[1].replace(",", ""))
        if not 0 <= count <= 100000:
            raise ValueError("Invalid solved count")
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="Striver profile could not be checked") from exc
    result = {"username": username, "totalSolved": count, "source": "Official takeUforward public profile"}
    if request and request.headers.get('authorization'):
        user = current_user(request, 'student')
        get_database().striver_profiles.replace_one({'_id': user['_id']}, {'_id': user['_id'], **result}, upsert=True)
    return result


@app.get("/api/github/{username}")
async def github_profile(username: str, request: Request = None):
    result = await scan_github(username)
    if request and request.headers.get('authorization'):
        user = current_user(request, 'student')
        save_github_review(user['_id'], result)
    return result


@app.post("/api/predict")
@app.post("/api/index.py/api/predict")
@app.post("/api/index.py")
async def predict_single(student: StudentProfile, request: Request):
    user = current_user(request, 'student') if request.headers.get('authorization') else None
    result = calculate_prediction(student)
    result = await elaborate_recommendations(student.model_dump(exclude={'form_inputs'}), result, student.form_inputs.model_dump() if student.form_inputs else None)
    if user:
        save_result(user['_id'], student.model_dump(exclude={'form_inputs'}), student.form_inputs.model_dump() if student.form_inputs else {}, result)
    return result


@app.post('/api/readiness/recommendations')
async def saved_recommendations(request: Request):
    user = current_user(request, 'student')
    db = get_database()
    record = db.readiness_results.find_one({'student_id': user['_id']}, sort=[('created_at', -1)])
    if not record:
        raise HTTPException(404, 'Save a readiness check before requesting guidance')
    result = record['result']
    if result.get('recommendation_source') == 'groq' and result.get('recommendation_details') and result.get('recommendation_version') == RECOMMENDATION_VERSION:
        return result
    result = await elaborate_recommendations(record['inputs'], result, record.get('form_inputs'))
    db.readiness_results.update_one({'_id': record['_id'], 'student_id': user['_id']}, {'$set': {'result': result}})
    return result


def calculate_prediction(student: StudentProfile):
    model = get_model()
    data_dict = student.model_dump(exclude={'form_inputs'})
    df_input = pd.DataFrame([data_dict])
    
    if model is None:
        raise HTTPException(status_code=503, detail="Prediction model unavailable")
    try:
        pred = int(model.predict(df_input[ALL_FEATURES])[0])
        proba = float(model.predict_proba(df_input[ALL_FEATURES])[0][1])
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Prediction model unavailable") from exc

    recs = generate_recommendations(data_dict, proba)
    confidence = "High" if proba > 0.75 else "Moderate" if proba > 0.50 else "Low"

    return {
        "will_be_placed": bool(pred),
        "placement_probability": round(proba, 4),
        "confidence": confidence,
        "model_version": MODEL_VERSION,
        "recommendations": recs
    }


@app.post("/api/batch")
@app.post("/api/index.py/api/batch")
async def predict_batch(request: Request, file: UploadFile = File(...)):
    require_admin(request)
    try:
        content = await file.read()
        df = pd.read_csv(pd.io.common.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid CSV file: {e}")

    missing_cols = [c for c in ALL_FEATURES if c not in df.columns]
    if missing_cols:
        raise HTTPException(status_code=400, detail=f"CSV missing required columns: {missing_cols}")

    if len(df) > 1000:
        raise HTTPException(400, 'Batch limit is 1000 students')
    try:
        results = [calculate_prediction(StudentProfile(**row)) for row in df[ALL_FEATURES].to_dict(orient='records')]
    except ValueError as exc:
        raise HTTPException(400, 'CSV contains invalid student profile values') from exc
    preds = np.array([result['will_be_placed'] for result in results])
    probas = np.array([result['placement_probability'] for result in results])

    df["Predicted_Status"] = np.where(preds == 1, "Placed", "Not Placed")
    df["Placement_Probability"] = np.round(probas, 4)

    total = len(df)
    placed = int(np.sum(preds))

    report = {
        "total_records": total,
        "placed_count": placed,
        "unplaced_count": total - placed,
        "placement_rate": round(placed / total, 4) if total > 0 else 0,
        "sample_records": df.head(30).replace({np.nan: None}).to_dict(orient="records")
    }
    get_database().admin_reports.insert_one({'report': report, 'model_version': MODEL_VERSION})
    return report

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api.index:app", host="0.0.0.0", port=8000, reload=True)
