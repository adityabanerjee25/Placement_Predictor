"""Student-owned coding practice records; self-reported progress never changes readiness."""
import secrets
from datetime import date, datetime, timedelta
from typing import Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, HttpUrl

from . import database as storage
from .github import scan_github

router = APIRouter(prefix='/api/student')


def today():
    return datetime.now(ZoneInfo('Asia/Kolkata')).date()


class Question(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=160)
    topic: Literal['Arrays', 'Strings', 'Linked lists', 'Trees', 'Graphs', 'Dynamic programming', 'Other']
    difficulty: Literal['Easy', 'Medium', 'Hard']
    status: Literal['Practicing', 'Solved', 'Revisit'] = 'Practicing'
    url: HttpUrl | None = None
    notes: str = Field(default='', max_length=1000)
    revision_date: date | None = None


class CodingGoal(BaseModel):
    weekly_goal: int = Field(ge=1, le=100)


@router.get('/coding')
def coding_progress(request: Request):
    user = storage.current_user(request, 'student')
    db = storage.get_database()
    questions = list(db.coding_questions.find({'student_id': user['_id']}, {'_id': 0}).sort('updated_at', -1))
    settings = db.coding_settings.find_one({'_id': user['_id']}) or {}
    week_start = (today() - timedelta(days=today().weekday())).isoformat()
    return {'questions': questions, 'weekly_goal': settings.get('weekly_goal', 5),
            'solved_this_week': sum((question.get('solved_on') or '') >= week_start for question in questions),
            'due_for_revision': sum(bool(question.get('revision_date')) and question['revision_date'] <= today().isoformat() for question in questions)}


def write_question(request, question, question_id=None):
    user = storage.current_user(request, 'student')
    db = storage.get_database()
    previous = db.coding_questions.find_one({'id': question_id, 'student_id': user['_id']}) if question_id else None
    if question_id and not previous:
        raise HTTPException(404, 'Question not found')
    record = question.model_dump(mode='json')
    record.update({'id': question_id or secrets.token_hex(12), 'student_id': user['_id'],
                   'updated_at': datetime.now(ZoneInfo('Asia/Kolkata')).isoformat(),
                   'solved_on': previous.get('solved_on') if previous else None})
    if question.status == 'Solved' and not record['solved_on']:
        record['solved_on'] = today().isoformat()
    db.coding_questions.replace_one({'id': record['id'], 'student_id': user['_id']}, record, upsert=True)
    return {'id': record['id']}


@router.post('/coding/questions')
def add_question(question: Question, request: Request):
    return write_question(request, question)


@router.post('/coding/questions/{question_id}')
def edit_question(question_id: str, question: Question, request: Request):
    return write_question(request, question, question_id)


@router.post('/coding/goal')
def set_coding_goal(goal: CodingGoal, request: Request):
    user = storage.current_user(request, 'student')
    storage.get_database().coding_settings.update_one({'_id': user['_id']}, {'$set': goal.model_dump()}, upsert=True)
    return goal.model_dump()


class GithubAccount(BaseModel):
    username: str = Field(pattern=r'^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$')


@router.get('/github')
def saved_github(request: Request):
    user = storage.current_user(request, 'student')
    return {'review': storage.get_database().github_reviews.find_one({'_id': user['_id']}, {'_id': 0})}


@router.post('/github')
async def refresh_github(account: GithubAccount, request: Request):
    user = storage.current_user(request, 'student')
    result = await scan_github(account.username)
    return {'review': storage.save_github_review(user['_id'], result)}
