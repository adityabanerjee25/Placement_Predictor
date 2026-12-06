"""Extract only supported profile signals from a text PDF; never retain its bytes."""

import io
import re

from fastapi import HTTPException
from pypdf import PdfReader


PATTERNS = {
    "ssc_p": r"\b(?:SSC|10th|class 10)\b[^\n%]{0,50}?(\d{2}(?:\.\d+)?)\s*%",
    "hsc_p": r"\b(?:HSC|12th|class 12)\b[^\n%]{0,50}?(\d{2}(?:\.\d+)?)\s*%",
    "cgpa": r"\b(?:CGPA|GPA)\b[^\n\d]{0,20}(\d{1,2}(?:\.\d{1,2})?)\b",
    "etest_p": r"\b(?:aptitude|employability test)\b[^\n%]{0,50}?(\d{2}(?:\.\d+)?)\s*%",
    "coding_problems_solved": r"\b(\d{1,4})\s+(?:coding|DSA|algorithm)\s+problems?\s+solved\b",
}

EDUCATION_LABELS = {
    "ssc_p": r"SSC|SSLC|class\s*(?:10|X)\b|10th|secondary school(?: certificate)?|matriculation",
    "hsc_p": r"HSC|HSCE|class\s*(?:12|XII)\b|12th|higher secondary(?: school)?|senior secondary|intermediate|pre[ -]?university|PUC",
}
BRANCHES = {
    "AIML": r"artificial intelligence\s*(?:and|&)?\s*machine learning|AI\s*(?:and|&|/)\s*ML|AIML",
    "CSE": r"computer science(?:\s*(?:and|&)\s*engineering)?|computer engineering|CSE",
    "ISE": r"information science(?:\s*(?:and|&)\s*engineering)?|ISE",
    "IT": r"information technology",
    "ECE": r"electronics\s*(?:and|&)\s*communication(?:\s*engineering)?|ECE",
    "EEE": r"electrical\s*(?:and|&)\s*electronics(?:\s*engineering)?|EEE",
    "ME": r"mechanical engineering",
    "CE": r"civil engineering",
}


def profile_from_text(text: str) -> dict:
    text = text.replace("\u00a0", " ")
    fields = {}
    for name, pattern in PATTERNS.items():
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            value = float(match.group(1)) if name != "coding_problems_solved" else int(match.group(1))
            if value <= (10 if name == "cgpa" else 100000 if name == "coding_problems_solved" else 100):
                fields[name] = value
    labels = "|".join(EDUCATION_LABELS.values())
    for name, label in EDUCATION_LABELS.items():
        for match in re.finditer(rf"\b(?:{label})\b", text, re.IGNORECASE):
            block = text[match.end():match.end() + 240]
            block = re.split(rf"\b(?:{labels}|bachelor|B\.?Tech|CGPA)\b", block, maxsplit=1, flags=re.IGNORECASE)[0]
            score = re.search(r"\b(100|\d{1,2}(?:\.\d+)?)\s*(?:%|percent\b)", block, re.IGNORECASE)
            if not score:
                score = re.search(r"(?:percentage|percent|score|marks)\s*[:=\-]?\s*(100|\d{1,2}(?:\.\d+)?)(?![\d.])(?:\s*/\s*100)?\b", block, re.IGNORECASE)
            if score:
                fields[name] = float(score.group(1))
                break
    for branch, pattern in BRANCHES.items():
        if re.search(rf"\b(?:{pattern})\b", text, re.IGNORECASE):
            fields["branch"] = branch
            break
    if "branch" not in fields:
        match = re.search(r"(?:branch|department)\s*[:\-]\s*(IT|ME|CE)\b", text, re.IGNORECASE)
        if match:
            fields["branch"] = match.group(1).upper()
    for name, label in {"project_count": "projects?", "certification_count": "certifications?", "hackathon_count": "hackathons?", "open_source_contributions": "open[ -]source contributions?"}.items():
        match = re.search(rf"\b(?:{label})\s*[:=]\s*(\d{{1,4}})\b", text, re.IGNORECASE)
        if match:
            fields[name] = int(match.group(1))
    return fields


def extract_resume(content: bytes) -> dict:
    if not content.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Upload a valid PDF resume")
    try:
        reader = PdfReader(io.BytesIO(content), strict=True)
        if len(reader.pages) > 10:
            raise HTTPException(status_code=400, detail="Resume must have 10 pages or fewer")
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail="PDF could not be read") from exc
    if not text.strip():
        raise HTTPException(status_code=422, detail="This PDF has no selectable text; upload a text PDF or enter details manually")
    fields = profile_from_text(text)
    return {"status": "needs_review", "fields": [{"name": name, "value": value, "needsReview": True} for name, value in fields.items()]}
