import asyncio
import json
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.api.index import app
from backend.api.recommendations import elaborate_recommendations, fallback_recommendations

INPUTS = {'cgpa': 7.5, 'coding_skills': 5.23456, 'dsa_score': .5311111111,
          'aptitude_score': 60, 'communication_skills': 5, 'projects_count': 1,
          'internships': 0, 'branch': 'CSE'}
RESULT = {'placement_probability': .7345, 'will_be_placed': True, 'confidence': 'Moderate', 'model_version': 'test-v1', 'recommendations': []}
DETAILS = [{'title': f'Practice focus {index}', 'reason': 'Your recorded profile suggests this is a useful area to practise.',
            'steps': ['Complete five practice problems.', 'Review the mistakes with a peer.'],
            'timeframe': 'Over the next 2 weeks', 'success_measure': 'Explain three solutions without hints.'} for index in range(3)]


def groq_response(content=None, status=200, finish='stop'):
    return httpx.Response(status, json={'choices': [{'finish_reason': finish, 'message': {'content': content if content is not None else json.dumps({'recommendations': DETAILS})}}]}, request=httpx.Request('POST', 'https://api.groq.com/openai/v1/chat/completions'))


@pytest.fixture(autouse=True)
def no_real_groq_key(monkeypatch):
    monkeypatch.delenv('GROQ_API_KEY', raising=False)
    monkeypatch.delenv('GROQ_MODEL', raising=False)


def test_no_key_returns_at_least_three_detailed_recommendations_without_network():
    with patch('backend.api.recommendations.httpx.AsyncClient') as client:
        result = asyncio.run(elaborate_recommendations(INPUTS, RESULT))
        client.assert_not_called()
    assert result['recommendation_source'] == 'rule_based'
    assert result['recommendation_status'] == 'not_configured'
    assert len(result['recommendation_details']) >= 3
    assert all(len(item['steps']) >= 2 and item['success_measure'] for item in result['recommendation_details'])
    assert '.531111' not in str(result)
    assert len(fallback_recommendations({'coding_skills': 9, 'dsa_score': 9, 'internships': 2, 'projects_count': 5})) >= 3
    assert result['placement_probability'] == RESULT['placement_probability']
    assert 'recommendation_details' not in RESULT


def test_groq_success_uses_server_key_and_sends_only_profile_indicators(monkeypatch):
    monkeypatch.setenv('GROQ_API_KEY', 'test-only-key')
    monkeypatch.setenv('GROQ_MODEL', 'configured-model')
    with patch('backend.api.recommendations.httpx.AsyncClient') as client:
        post = AsyncMock(return_value=groq_response())
        client.return_value.__aenter__.return_value.post = post
        result = asyncio.run(elaborate_recommendations({**INPUTS, 'email': 'private@example.com'}, RESULT, {'coding_problems_solved': 239, 'email': 'private@example.com', 'token': 'private-token'}))
    args = post.call_args
    assert args.args[0] == 'https://api.groq.com/openai/v1/chat/completions'
    assert args.kwargs['headers']['Authorization'] == 'Bearer test-only-key'
    assert args.kwargs['json']['model'] == 'configured-model'
    prompt = str(args.kwargs['json']['messages'])
    assert '239' in prompt
    assert 'private@example.com' not in prompt and 'private-token' not in prompt
    assert result['recommendation_source'] == 'groq'
    assert result['recommendation_details'] == DETAILS
    assert result['placement_probability'] == RESULT['placement_probability']


@pytest.mark.parametrize('response', [groq_response(status=429), groq_response(status=401), groq_response('not json'), groq_response(json.dumps({'recommendations': DETAILS[:1]})), groq_response(finish='length'), groq_response(json.dumps({'recommendations': [{**item, 'steps': ['', 'x']} for item in DETAILS]})), httpx.Response(200, json={'choices': [None]}, request=httpx.Request('POST', 'https://api.groq.com'))])
def test_provider_failure_or_invalid_output_preserves_prediction(monkeypatch, response):
    monkeypatch.setenv('GROQ_API_KEY', 'test-only-key')
    with patch('backend.api.recommendations.httpx.AsyncClient') as client:
        client.return_value.__aenter__.return_value.post = AsyncMock(return_value=response)
        result = asyncio.run(elaborate_recommendations(INPUTS, RESULT))
    assert result['recommendation_source'] == 'rule_based'
    assert result['recommendation_status'] == 'unavailable'
    assert result['recommendation_model'] is None
    assert result['placement_probability'] == RESULT['placement_probability']
    assert len(result['recommendation_details']) >= 3


def test_timeout_falls_back(monkeypatch):
    monkeypatch.setenv('GROQ_API_KEY', 'test-only-key')
    with patch('backend.api.recommendations.httpx.AsyncClient') as client:
        client.return_value.__aenter__.return_value.post = AsyncMock(side_effect=httpx.ReadTimeout('timeout'))
        assert asyncio.run(elaborate_recommendations(INPUTS, RESULT))['recommendation_status'] == 'unavailable'


@pytest.mark.parametrize('change', [
    {'reason': 'Strengthening DSA will directly raise your placement estimate.'},
    {'success_measure': 'Increase your DSA score to at least 7.'},
    {'steps': ['Solve 10 medium-level problems daily.', 'Review each solution.']},
])
def test_unrealistic_or_promissory_advice_is_rejected(monkeypatch, change):
    monkeypatch.setenv('GROQ_API_KEY', 'test-only-key')
    content = json.dumps({'recommendations': [{**DETAILS[0], **change}, *DETAILS[1:]]})
    with patch('backend.api.recommendations.httpx.AsyncClient') as client:
        client.return_value.__aenter__.return_value.post = AsyncMock(return_value=groq_response(content))
        result = asyncio.run(elaborate_recommendations(INPUTS, RESULT))
    assert result['recommendation_source'] == 'rule_based'
    assert result['recommendation_status'] == 'unavailable'


def test_prediction_route_returns_detailed_guidance():
    with patch('backend.api.index.calculate_prediction', return_value=RESULT):
        response = TestClient(app).post('/api/predict', json=INPUTS)
    assert response.status_code == 200
    assert response.json()['placement_probability'] == RESULT['placement_probability']
    assert len(response.json()['recommendation_details']) >= 3


def test_safe_explanation_of_derived_scores_is_allowed(monkeypatch):
    monkeypatch.setenv('GROQ_API_KEY', 'test-only-key')
    details = [{**item, 'reason': 'This will help you understand the limitations of your derived DSA score.'} for item in DETAILS]
    with patch('backend.api.recommendations.httpx.AsyncClient') as client:
        client.return_value.__aenter__.return_value.post = AsyncMock(return_value=groq_response(json.dumps({'recommendations': details})))
        result = asyncio.run(elaborate_recommendations(INPUTS, RESULT))
    assert result['recommendation_source'] == 'groq'
