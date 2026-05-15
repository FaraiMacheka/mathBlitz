"""Smoke test for the unauthenticated `/health` endpoint.

This intentionally doesn't hit the DB-backed `/api/v1/health` so the test
runs anywhere without a database.
"""

from fastapi.testclient import TestClient

from app.main import app


def test_health_returns_ok():
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
