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


def plan_tasks(inputs, questions, github, weekly_goal):
    suggestions = [
        ('dsa_score', 'DSA', 10, f'Solve {weekly_goal} questions in one DSA topic and review their complexity.'),
        ('coding_skills', 'Coding', 10, 'Practice implementation for 30 minutes on four days; rewrite one solution without hints.'),
        ('aptitude_score', 'Aptitude', 100, 'Complete two timed aptitude sets and review the mistakes.'),
        ('communication_skills', 'Communication', 10, 'Record a two-minute introduction and a project explanation; ask a peer for feedback.'),
        ('system_design', 'System design', 10, 'Sketch one project architecture and explain one failure-handling decision.'),
    ]
    valid = [item for item in suggestions if isinstance(inputs.get(item[0]), (int, float))]
    valid.sort(key=lambda item: inputs[item[0]] / item[2])
    tasks = [{'title': action, 'reason': f'Latest {label}: {inputs[key]:g}/{maximum}.', 'done': False} for key, label, maximum, action in valid[:3]]
    due = [question for question in questions if question.get('revision_date') and question['revision_date'] <= today().isoformat()]
    if due:
        tasks.insert(0, {'title': f'Revisit {len(due)} questions due for revision in your coding log.', 'reason': 'Based on the revision dates you entered.', 'done': False})
    for repo in (github or {}).get('repositories', []):
        if repo.get('suggestions'):
            tasks.append({'title': f"{repo['suggestions'][0]} in {repo['name']}.", 'reason': 'Suggested by your latest saved GitHub structure review.', 'done': False})
            break
    if not tasks:
        tasks = [{'title': 'Save your first readiness assessment.', 'reason': 'An assessment helps choose your next practice areas.', 'done': False},
                 {'title': f'Log and solve {weekly_goal} coding questions this week.', 'reason': 'Based on your weekly coding goal.', 'done': False}]
    return [{'id': str(index), **task} for index, task in enumerate(tasks[:5])]


def week_start():
    return (today() - timedelta(days=today().weekday())).isoformat()


@router.get('/plan')
def weekly_plan(request: Request):
    user = storage.current_user(request, 'student')
    return {'plan': storage.get_database().weekly_plans.find_one({'_id': f"{user['_id']}:{week_start()}"}, {'_id': 0})}


@router.post('/plan/generate')
def create_plan(request: Request):
    user = storage.current_user(request, 'student')
    db = storage.get_database()
    latest = db.readiness_results.find_one({'student_id': user['_id']}, sort=[('created_at', -1)])
    questions = list(db.coding_questions.find({'student_id': user['_id']}))
    github = db.github_reviews.find_one({'_id': user['_id']})
    settings = db.coding_settings.find_one({'_id': user['_id']}) or {}
    plan = {'student_id': user['_id'], 'week_start': week_start(),
            'tasks': plan_tasks(latest['inputs'] if latest else {}, questions, github, settings.get('weekly_goal', 5)),
            'assessment_date': latest['created_at'] if latest else None}
    db.weekly_plans.update_one({'_id': f"{user['_id']}:{week_start()}"}, {'$setOnInsert': plan}, upsert=True)
    return weekly_plan(request)


class PlanTask(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=250)
    done: bool


@router.post('/plan/tasks/{task_id}')
def edit_plan_task(task_id: str, task: PlanTask, request: Request):
    user = storage.current_user(request, 'student')
    result = storage.get_database().weekly_plans.update_one(
        {'_id': f"{user['_id']}:{week_start()}", 'tasks.id': task_id},
        {'$set': {'tasks.$.title': task.title, 'tasks.$.done': task.done}})
    if not result.matched_count:
        raise HTTPException(404, 'Plan task not found for this week')
    return weekly_plan(request)
