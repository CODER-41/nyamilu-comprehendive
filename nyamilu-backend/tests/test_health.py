"""
Smoke test — confirms the app boots and /healthz responds. First test to run
once you've got `docker compose up` working (PRD.md milestone 1).
"""
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_healthz():
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
