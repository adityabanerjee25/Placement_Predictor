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
    fields = {}
    for name, pattern in PATTERNS.items():
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            value = float(match.group(1)) if name != "coding_problems_solved" else int(match.group(1))
            if value <= (10 if name == "cgpa" else 4500 if name == "coding_problems_solved" else 100):
                fields[name] = value
    branch = re.search(r"\b(CSE|AIML|ISE|IT|ECE|EEE|ME|CE)\b", text)
    if branch:
        fields["branch"] = branch.group(1)
    return {"status": "needs_review", "fields": [{"name": name, "value": value, "needsReview": True} for name, value in fields.items()]}
