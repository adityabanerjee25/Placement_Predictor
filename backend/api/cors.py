"""Explicit browser origins for local and separately deployed frontends."""
import os


def allowed_origins():
    configured = os.getenv('CORS_ORIGINS', '')
    return list(dict.fromkeys([
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'https://placement-predictor-ten.vercel.app',
        *(origin.strip().rstrip('/') for origin in configured.split(',') if origin.strip()),
    ]))
