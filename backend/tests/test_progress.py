from datetime import timedelta
from unittest.mock import AsyncMock, patch

import mongomock
import pytest
from fastapi.testclient import TestClient

from backend.api.database import authenticate, password_hash
from backend.api.index import app
from backend.api.progress import today
from backend.api.progress import plan_tasks


@pytest.fixture
def progress_client():
    db = mongomock.MongoClient().placementpulse
    for user_id in ['one', 'two']:
        db.users.insert_one({'_id': user_id, 'email': f'{user_id}@example.test', 'name': user_id, 'role': 'student', 'password_hash': password_hash('password')})
    with patch('backend.api.database.get_database', return_value=db):
        headers = [{'Authorization': f"Bearer {authenticate(f'{user_id}@example.test', 'password', 'student')['token']}"} for user_id in ['one', 'two']]
        yield TestClient(app), db, headers


def test_coding_log_goal_revision_and_account_isolation(progress_client):
    client, db, (first, second) = progress_client
    question = {'title': 'Two Sum', 'topic': 'Arrays', 'difficulty': 'Easy', 'status': 'Solved', 'revision_date': (today() - timedelta(days=1)).isoformat()}
    response = client.post('/api/student/coding/questions', json=question, headers=first)
    assert response.status_code == 200
    question_id = response.json()['id']
    assert client.post('/api/student/coding/goal', json={'weekly_goal': 8}, headers=first).status_code == 200
    summary = client.get('/api/student/coding', headers=first).json()
    assert (summary['solved_this_week'], summary['weekly_goal'], summary['due_for_revision']) == (1, 8, 1)
    assert client.get('/api/student/coding', headers=second).json()['questions'] == []
    assert client.post(f'/api/student/coding/questions/{question_id}', json=question, headers=second).status_code == 404
    question['status'] = 'Revisit'
    assert client.post(f'/api/student/coding/questions/{question_id}', json=question, headers=first).status_code == 200
    assert client.get('/api/student/coding', headers=first).json()['solved_this_week'] == 1
    assert db.readiness_results.count_documents({}) == 0


def test_coding_log_validates_inputs_and_requires_login(progress_client):
    client, db, (first, _) = progress_client
    assert client.get('/api/student/coding').status_code == 401
    assert client.post('/api/student/coding/goal', json={'weekly_goal': 0}, headers=first).status_code == 422
    for title, url in [('', None), ('Example', 'javascript:alert(1)')]:
        assert client.post('/api/student/coding/questions', json={'title': title, 'url': url, 'topic': 'Graphs', 'difficulty': 'Hard'}, headers=first).status_code == 422


def test_github_dashboard_persists_compares_and_isolates_reviews(progress_client):
    client, db, (first, second) = progress_client
    assert client.get('/api/student/github', headers=first).json()['review'] is None
    review = {'username': 'example', 'summary': {'projectCount': 1, 'codingProficiency': 5, 'languages': ['Python']}, 'repositories': []}
    with patch('backend.api.progress.scan_github', new=AsyncMock(return_value=review)):
        response = client.post('/api/student/github', headers=first, json={'username': 'example'})
        assert response.status_code == 200
        assert response.json()['review']['previous_summary'] is None
        response = client.post('/api/student/github', headers=first, json={'username': 'example'})
        assert response.json()['review']['previous_summary']['projectCount'] == 1
    assert client.get('/api/student/github', headers=first).json()['review']['scanned_at']
    assert client.get('/api/student/github', headers=second).json()['review'] is None
    assert client.get('/api/student/github').status_code == 401
    assert client.post('/api/student/github', headers=first, json={'username': '../private'}).status_code == 422


def test_weekly_plan_edits_completion_and_repeat_generation(progress_client):
    client, db, (first, second) = progress_client
    assert client.get('/api/student/plan', headers=first).json()['plan'] is None
    response = client.post('/api/student/plan/generate', json={}, headers=first)
    assert response.status_code == 200
    tasks = response.json()['plan']['tasks']
    assert len(tasks) == 2
    response = client.post(f"/api/student/plan/tasks/{tasks[0]['id']}", json={'title': 'My edited practice task', 'done': True}, headers=first)
    assert response.status_code == 200
    plan = client.post('/api/student/plan/generate', json={}, headers=first).json()['plan']
    assert plan['tasks'][0]['title'] == 'My edited practice task' and plan['tasks'][0]['done']
    assert client.post(f"/api/student/plan/tasks/{tasks[0]['id']}", json={'title': 'Changed', 'done': True}, headers=second).status_code == 404
    assert client.post('/api/student/plan/tasks/unknown', json={'title': 'Changed', 'done': True}, headers=first).status_code == 404
    assert client.post(f"/api/student/plan/tasks/{tasks[0]['id']}", json={'title': ' ', 'done': True}, headers=first).status_code == 422
    assert db.readiness_results.count_documents({}) == 0
    next_week = today() + timedelta(days=7)
    with patch('backend.api.progress.today', return_value=next_week):
        assert client.get('/api/student/plan', headers=first).json()['plan'] is None
        assert client.post('/api/student/plan/generate', json={}, headers=first).status_code == 200
    assert db.weekly_plans.count_documents({'student_id': 'one'}) == 2


def test_plan_uses_assessment_revision_dates_and_github_evidence():
    tasks = plan_tasks({'dsa_score': 2, 'coding_skills': 8, 'aptitude_score': 40, 'communication_skills': 7},
                       [{'revision_date': today().isoformat()}],
                       {'repositories': [{'name': 'portfolio', 'suggestions': ['Add tests']}]}, 8)
    assert len(tasks) == 5
    assert 'revision' in tasks[0]['title']
    assert any('Solve 8' in task['title'] for task in tasks)
    assert tasks[-1]['title'] == 'Add tests in portfolio.'
