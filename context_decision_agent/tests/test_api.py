from fastapi.testclient import TestClient
from context_decision_agent.api.main import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["agent"] == "ContextDecisionAgent"

def test_context_decision_endpoint():
    payload = {
        "application_name": "FastAPI App Test",
        "installer_type": "MSI",
        "drivers": ["test.sys"],
        "requires_administrator": True
    }
    response = client.post("/api/v1/context-decision", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["application_name"] == "FastAPI App Test"
    assert data["deployment_context"] == "System"
    assert "packaging_strategy" in data

def test_audit_logs_endpoint():
    response = client.get("/api/v1/context-decision/logs?limit=5")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
