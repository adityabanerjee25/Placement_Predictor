from unittest.mock import patch

import mongomock
import pytest
from fastapi.testclient import TestClient

from backend.api.index import ALL_FEATURES, StudentProfile, app, calculate_prediction
from backend.seed_demo import seed


@pytest.fixture
def seeded():
    db = mongomock.MongoClient().placementpulse
    with patch('backend.api.database.get_database', return_value=db), patch('backend.api.index.get_database', return_value=db), patch('backend.seed_demo.get_database', return_value=db):
        seed()
        yield db, TestClient(app)


def login(client, index=1):
    response = client.post('/api/auth/login', json={'email': f'student{index:02d}@placementpulse.com', 'password': f'PulseDemo{index:02d}!'})
    assert response.status_code == 200
    return {'Authorization': f"Bearer {response.json()['token']}"}


def test_seed_is_repeatable_and_uses_real_model(seeded):
    db, client = seeded
    before = list(db.readiness_results.find())
    seed()
    assert db.users.count_documents({'role': 'student'}) == 8
    assert db.readiness_results.count_documents({}) == 48
    assert before == list(db.readiness_results.find())
    assert set(db.list_collection_names()) <= {'users', 'readiness_results', 'admin_analytics'}
    for index in range(1, 9):
        headers = login(client, index)
        summary = client.get('/api/dashboard/summary', headers=headers).json()
        assert summary['predictions'] == 6
        for record in summary['history']:
            assert set(record['inputs']) == set(ALL_FEATURES)
            assert len(record['form_inputs']) == 13
            assert record['result'] == calculate_prediction(StudentProfile(**record['inputs']))
    assert all('password_hash' in user and 'password' not in user for user in db.users.find())


def test_login_isolation_and_saved_prediction(seeded):
    db, client = seeded
    headers = login(client)
    other = login(client, 2)
    assert client.get('/api/admin/insights', headers=headers).status_code == 401
    assert client.post('/api/auth/login', json={'email': 'student01@placementpulse.com', 'password': 'wrong'}).status_code == 401
    snapshot = client.get('/api/readiness/history', headers=headers).json()['results'][0]
    response = client.post('/api/predict', headers=headers, json={**snapshot['inputs'], 'form_inputs': snapshot['form_inputs']})
    assert response.status_code == 200
    assert client.get('/api/dashboard/summary', headers=headers).json()['predictions'] == 7
    assert client.get('/api/dashboard/summary', headers=other).json()['predictions'] == 6
    assert all(record['student_id'] == 'demo-student-02' for record in client.get('/api/readiness/history', headers=other).json()['results'])
    assert client.get('/api/dashboard/summary').status_code == 401


def test_admin_analytics_use_student_records_and_are_persisted(seeded):
    db, client = seeded
    response = client.post('/api/auth/admin/login', json={'email': 'admin@placementpulse.com', 'password': 'AdminPulseDemo!'})
    headers = {'Authorization': f"Bearer {response.json()['token']}"}
    response = client.get('/api/admin/insights', headers=headers)
    assert response.status_code == 200
    assert response.json()['totalStudents'] == 8
    assert db.admin_analytics.find_one({'_id': 'current'})['totalStudents'] == 8
    students = client.get('/api/admin/students', headers=headers).json()['students']
    assert len(students) == 8 and all(len(student['history']) == 6 for student in students)
    assert all('password_hash' not in student for student in students)


def test_saved_guidance_is_scoped_to_logged_in_student_and_cached(seeded, monkeypatch):
    from unittest.mock import AsyncMock
    from backend.api.recommendations import fallback_recommendations, RECOMMENDATION_VERSION
    monkeypatch.delenv('GROQ_API_KEY', raising=False)
    db, client = seeded
    headers = login(client)
    other_before = list(db.readiness_results.find({'student_id': 'demo-student-02'}))
    assert client.post('/api/readiness/recommendations').status_code == 401
    response = client.post('/api/readiness/recommendations', headers=headers)
    assert response.status_code == 200
    assert len(response.json()['recommendation_details']) >= 3
    assert db.readiness_results.count_documents({'student_id': 'demo-student-01'}) == 6
    assert list(db.readiness_results.find({'student_id': 'demo-student-02'})) == other_before
    latest = db.readiness_results.find_one({'student_id': 'demo-student-01'}, sort=[('created_at', -1)])
    cached = {**latest['result'], 'recommendation_source': 'groq', 'recommendation_details': fallback_recommendations(latest['inputs']), 'recommendation_version': RECOMMENDATION_VERSION}
    db.readiness_results.update_one({'_id': latest['_id']}, {'$set': {'result': cached}})
    with patch('backend.api.index.elaborate_recommendations', new_callable=AsyncMock) as generate:
        assert client.post('/api/readiness/recommendations', headers=headers).json() == cached
        generate.assert_not_awaited()
    db.readiness_results.delete_many({'student_id': 'demo-student-01'})
    assert client.post('/api/readiness/recommendations', headers=headers).status_code == 404
