"""Idempotent demo seed: generated profiles, real inference, no training CSV import."""
from datetime import datetime, timedelta, timezone

from .api.database import admin_analytics, get_database, password_hash, save_result
from .api.index import FormInputs, StudentProfile, calculate_prediction

STUDENTS = [
    ('Aanya Sharma', 'CSE'), ('Arjun Patel', 'AIML'), ('Diya Nair', 'ISE'),
    ('Rohan Gupta', 'ECE'), ('Ishita Rao', 'EEE'), ('Kabir Singh', 'ME'),
    ('Meera Iyer', 'IT'), ('Aditya Joshi', 'CE'),
]


def seed():
    db = get_database()
    now = datetime.now(timezone.utc)
    for index, (name, branch) in enumerate(STUDENTS, start=1):
        student_id = f'demo-student-{index:02d}'
        db.users.update_one({'_id': student_id}, {'$setOnInsert': {
            'name': name, 'email': f'student{index:02d}@placementpulse.com',
            'password_hash': password_hash(f'PulseDemo{index:02d}!'), 'role': 'student',
            'registered_at': (now - timedelta(days=45)).isoformat(), 'graduation_year': 2027,
            'status': ['Preparing', 'Applying', 'Interviewing', 'Placed'][(index - 1) % 4], 'is_demo': True,
        }}, upsert=True)
        for attempt in range(6):
            coding = round(min(9.8, 2.5 + index * .48 + attempt * .35), 2)
            profile = StudentProfile(
                branch=branch, college_tier=['Tier-1', 'Tier-2', 'Tier-3'][index % 3],
                cgpa=round(min(9.8, 6 + index * .3 + attempt * .08), 2), backlogs=1 if index < 3 and attempt < 2 else 0,
                coding_skills=coding, dsa_score=round(min(9.5, coding - .4), 2),
                aptitude_score=48 + index * 3 + attempt * 2, communication_skills=round(4 + index * .4 + attempt * .2, 2),
                ml_knowledge=round(2 + index * .35 + attempt * .2, 2), system_design=round(2 + index * .3 + attempt * .25, 2),
                internships=int(attempt >= 3), projects_count=1 + index % 3 + attempt // 2,
                certifications=attempt // 2, hackathons=attempt // 3, open_source_contributions=attempt + index % 3,
                extracurriculars=index % 4,
            )
            form = FormInputs(ssc_p=72 + index * 2, hsc_p=68 + index * 2, cgpa=profile.cgpa,
                              etest_p=profile.aptitude_score, branch=branch, workex='Yes' if profile.internships else 'No',
                              communication_level='Intermediate', project_count=profile.projects_count,
                              coding_proficiency=coding, coding_problems_solved=80 + index * 20 + attempt * 25,
                              certification_count=profile.certifications, hackathon_count=profile.hackathons,
                              open_source_contributions=profile.open_source_contributions)
            result = calculate_prediction(profile)
            save_result(student_id, profile.model_dump(exclude={'form_inputs'}), form.model_dump(), result,
                        record_id=f'{student_id}-check-{attempt + 1}', created_at=(now - timedelta(days=35 - attempt * 6)).isoformat())
    db.users.update_one({'_id': 'demo-admin'}, {'$setOnInsert': {
        'name': 'Placement Admin', 'email': 'admin@placementpulse.com',
        'password_hash': password_hash('AdminPulseDemo!'), 'role': 'admin',
        'registered_at': now.isoformat(), 'is_demo': True,
    }}, upsert=True)
    admin_analytics()
    print(f"Demo students: {db.users.count_documents({'role': 'student', 'is_demo': True})}; seeded results: {db.readiness_results.count_documents({'student_id': {'$in': [f'demo-student-{i:02d}' for i in range(1, 9)]}})}")


if __name__ == '__main__':
    seed()
