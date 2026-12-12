from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

from backend.api.cors import allowed_origins


def test_configured_frontend_preflight(monkeypatch):
    monkeypatch.setenv('CORS_ORIGINS', ' https://placement.example/,https://preview.example ')
    app = FastAPI()
    app.add_middleware(CORSMiddleware, allow_origins=allowed_origins(),
                       allow_methods=['GET', 'POST', 'OPTIONS'],
                       allow_headers=['Content-Type', 'Authorization'])
    client = TestClient(app)
    headers = {'Origin': 'https://placement.example',
               'Access-Control-Request-Method': 'POST',
               'Access-Control-Request-Headers': 'authorization,content-type'}
    response = client.options('/api/predict', headers=headers)
    assert response.status_code == 200
    assert response.headers['access-control-allow-origin'] == 'https://placement.example'
    headers['Origin'] = 'https://unrelated.example'
    assert client.options('/api/predict', headers=headers).status_code == 400


def test_local_origins_without_configuration(monkeypatch):
    monkeypatch.delenv('CORS_ORIGINS', raising=False)
    assert allowed_origins() == ['http://localhost:5173', 'http://127.0.0.1:5173',
                                 'https://placement-predictor-ten.vercel.app']
