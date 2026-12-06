from unittest.mock import patch

import pytest
from fastapi import HTTPException

from backend.api.resume import extract_resume, profile_from_text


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


def test_multiline_education_and_full_branch():
    result = profile_from_text("""EDUCATION
Class X - Central School (2020)
Percentage: 93.6
Class XII - Science (2022)
Score: 89.2/100
Bachelor of Engineering in Computer Science and Engineering
CGPA: 8.4
Projects: 3
Certifications: 2
""")
    assert result == {"ssc_p": 93.6, "hsc_p": 89.2, "cgpa": 8.4, "branch": "CSE", "project_count": 3, "certification_count": 2}


@pytest.mark.parametrize("label,field", [("SSLC", "ssc_p"), ("10th", "ssc_p"), ("Senior Secondary", "hsc_p"), ("PUC", "hsc_p"), ("12th", "hsc_p")])
def test_education_aliases(label, field):
    assert profile_from_text(f"{label}\nExample School\n2020 - 2022\n87.5% ")[field] == 87.5


def test_does_not_take_another_education_score_or_ordinary_it_word():
    result = profile_from_text("SSC\nSchool 2020\nHSC\nSchool 2022\n87%\nI built it myself")
    assert result == {"hsc_p": 87}


def test_prefers_specialized_branch_and_ignores_unlabelled_counts():
    result = profile_from_text("Computer Science and Engineering (Artificial Intelligence and Machine Learning)\nProjects\n2024 - Web app")
    assert result == {"branch": "AIML"}
