from fastapi.testclient import TestClient
from apda.api.main import app

client = TestClient(app)

def test_health_endpoint():
    res = client.get("/api/v2/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

def test_pipeline_run_endpoint():
    payload = {"application_name": "7-Zip"}
    res = client.post("/api/v2/pipeline/run", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["pipeline_status"] == "SUCCESS"
    assert "context_decision" in data
    assert "packaging" in data
    assert "deployment" in data

def test_mcp_status_endpoint():
    res = client.get("/api/v2/mcp/status")
    assert res.status_code == 200
    assert res.json()["status"] == "online"

def test_memory_insights_endpoint():
    res = client.get("/api/v2/memory/insights")
    assert res.status_code == 200
    assert "success_rate_percentage" in res.json()
