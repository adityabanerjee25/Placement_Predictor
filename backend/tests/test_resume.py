from unittest.mock import patch

import pytest
from fastapi import HTTPException

from backend.api.resume import extract_resume


def test_extracts_supported_values_for_review():
    class Page:
        def extract_text(self):
            return "SSC 88%\nHSC 91%\nCGPA: 8.4\nAptitude 76%\n250 DSA problems solved\nCSE"

    with patch("backend.api.resume.PdfReader") as reader:
        reader.return_value.pages = [Page()]
        result = extract_resume(b"%PDF-sample")
    assert {field["name"]: field["value"] for field in result["fields"]} == {
        "ssc_p": 88, "hsc_p": 91, "cgpa": 8.4, "etest_p": 76,
        "coding_problems_solved": 250, "branch": "CSE",
    }
    assert all(field["needsReview"] for field in result["fields"])


def test_rejects_non_pdf_and_image_only_pdf():
    with pytest.raises(HTTPException) as error:
        extract_resume(b"not a pdf")
    assert error.value.status_code == 400
    with patch("backend.api.resume.PdfReader") as reader:
        reader.return_value.pages = [type("Page", (), {"extract_text": lambda self: ""})()]
        with pytest.raises(HTTPException) as error:
            extract_resume(b"%PDF-sample")
    assert error.value.status_code == 422
