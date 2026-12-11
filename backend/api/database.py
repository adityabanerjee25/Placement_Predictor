"""Application data only. Training CSVs and model artifacts remain on disk."""
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from fastapi import HTTPException
from pymongo import MongoClient

load_dotenv(Path(__file__).resolve().parents[2] / '.env')


@lru_cache
def get_database():
    uri = os.getenv('MONGODB_URI')
    if not uri:
        raise HTTPException(503, 'MONGODB_URI is not configured')
    client = MongoClient(uri, serverSelectionTimeoutMS=8000, timeoutMS=10000)
    db = client[os.getenv('MONGODB_DATABASE') or 'placementpulse']
    client.admin.command('ping')
    db.users.create_index('email', unique=True)
    db.sessions.create_index('expires_at', expireAfterSeconds=0)
    db.readiness_results.create_index([('student_id', 1), ('created_at', -1)])
    return db


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    return f'{salt}:{digest}'


def authenticate(email, password, role):
    db = get_database()
    user = db.users.find_one({'email': email.strip().lower(), 'role': role})
    stored = user.get('password_hash') if user else password_hash('invalid-password')
    if not hmac.compare_digest(password_hash(password, stored.split(':')[0]), stored):
        raise HTTPException(401, 'Invalid email or password')
    if not user:
        raise HTTPException(401, 'Invalid email or password')
    token = secrets.token_urlsafe(32)
    db.sessions.insert_one({'_id': hashlib.sha256(token.encode()).hexdigest(), 'user_id': user['_id'], 'expires_at': datetime.now(timezone.utc) + timedelta(hours=12)})
    return {'token': token, 'user': {'id': str(user['_id']), 'name': user['name'], 'role': role}}


def current_user(request, role=None):
    authorization = request.headers.get('authorization', '')
    token = authorization.removeprefix('Bearer ')
    session = get_database().sessions.find_one({'_id': hashlib.sha256(token.encode()).hexdigest(), 'expires_at': {'$gt': datetime.now(timezone.utc)}}) if authorization.startswith('Bearer ') else None
    user = get_database().users.find_one({'_id': session['user_id']}) if session else None
    if not user or (role and user['role'] != role):
        raise HTTPException(401, 'Sign in with an authorized account')
    return user


def save_result(student_id, inputs, form_inputs, result, *, record_id=None, created_at=None):
    db = get_database()
    record = {'_id': record_id or secrets.token_hex(16), 'student_id': student_id,
              'created_at': created_at or datetime.now(timezone.utc).isoformat(),
              'inputs': inputs, 'form_inputs': form_inputs, 'result': result}
    db.readiness_results.update_one({'_id': record['_id']}, {'$setOnInsert': record}, upsert=True)
    latest = db.readiness_results.find_one({'student_id': student_id}, sort=[('created_at', -1)])
    db.users.update_one({'_id': student_id}, {'$set': {'profile': latest['inputs'], 'form_inputs': latest['form_inputs'], 'last_active': latest['created_at']}})
    return record['_id']


def history(student_id):
    return list(get_database().readiness_results.find({'student_id': student_id}, {'_id': 0}).sort('created_at', -1))


def save_github_review(student_id, result):
    db = get_database()
    previous = db.github_reviews.find_one({'_id': student_id})
    record = {**result, 'scanned_at': datetime.now(timezone.utc).isoformat(),
              'previous_summary': previous.get('summary') if previous and previous.get('username', '').lower() == result['username'].lower() else None}
    db.github_reviews.replace_one({'_id': student_id}, {'_id': student_id, **record}, upsert=True)
    return record


def list_students():
    db = get_database()
    students = []
    for user in db.users.find({'role': 'student'}).sort('name', 1):
        latest = db.readiness_results.find_one({'student_id': user['_id']}, sort=[('created_at', -1)])
        profile = latest['inputs'] if latest else user.get('profile', {})
        students.append({'id': user['_id'], 'name': user['name'], 'email': user['email'],
                         'branch': profile.get('branch', 'Unknown'), 'graduation_year': user.get('graduation_year', 2027),
                         'status': user.get('status', 'Preparing'), 'cgpa': profile.get('cgpa', 0),
                         'coding': profile.get('coding_skills', 0) * 10, 'dsa': profile.get('dsa_score', 0) * 10, 'aptitude': profile.get('aptitude_score', 0),
                         'college_tier': profile.get('college_tier', 'Unknown'), 'certifications': profile.get('certifications', 0), 'open_source': profile.get('open_source_contributions', 0),
                         'communication': profile.get('communication_skills', 0) * 10, 'projects': profile.get('projects_count', 0),
                         'readiness': round(latest['result']['placement_probability'] * 100, 1) if latest else 0,
                         'registered_at': user['registered_at'][:10], 'last_active': user.get('last_active', user['registered_at'])[:10],
                         'is_mock': user.get('is_demo', False)})
    return students


def admin_analytics():
    rows = list_students()
    def mean(group, key):
        return round(sum(row[key] for row in group) / len(group), 1) if group else 0
    def cohort(group):
        return {'count': len(group), 'placementRate': round(sum(row['status'] == 'Placed' for row in group) / len(group) * 100, 1) if group else 0, 'averageReadiness': mean(group, 'readiness')}
    branches = [{'branch': branch, **cohort([row for row in rows if row['branch'] == branch])} for branch in sorted({row['branch'] for row in rows})]
    result = {'totalStudents': len(rows), 'placementRate': cohort(rows)['placementRate'], 'averageReadiness': mean(rows, 'readiness'),
              'averagePackage': None, 'byBranch': branches, 'cohorts': [], 'focusSignals': [{'label': label, 'value': mean(rows, key) * scale} for label, key, scale in [('Communication', 'communication', .1), ('Open source', 'open_source', 1), ('Certifications', 'certifications', 1)]],
              'readinessMix': {'Ready': sum(row['readiness'] >= 75 for row in rows), 'Promising': sum(50 <= row['readiness'] < 75 for row in rows), 'Building': sum(row['readiness'] < 50 for row in rows)},
              'featureMeans': [{'label': label, 'value': mean(rows, key) * scale} for label, key, scale in [('CGPA', 'cgpa', 10), ('Coding', 'coding', 1), ('DSA', 'dsa', 1), ('Aptitude', 'aptitude', 1), ('Communication', 'communication', 1)]],
              'source': 'MongoDB student accounts and their latest readiness results', 'generatedAt': datetime.now(timezone.utc).isoformat()}
    for branch, tier in sorted({(row['branch'], row['college_tier']) for row in rows}):
        group = [row for row in rows if row['branch'] == branch and row['college_tier'] == tier]
        result['cohorts'].append({'branch': branch, **cohort(group), 'collegeTier': tier, 'placed': sum(row['status'] == 'Placed' for row in group), 'averageCgpa': mean(group, 'cgpa'), 'averageSalary': None})
    get_database().admin_analytics.replace_one({'_id': 'current'}, {'_id': 'current', **result}, upsert=True)
    return result
