import pytest
from apda.server.mcp_server import MCPServer

def test_mcp_server_initialization():
    server = MCPServer()
    status = server.get_status()
    assert status["status"] == "online"
    assert status["agents_registered"] == 8
    assert "context_decision" in status["agents"]

def test_mcp_server_dispatch_job():
    server = MCPServer()
    job = server.dispatch_job("7-Zip")
    assert job["app_name"] == "7-Zip"
    assert job["status"] == "COMPLETED"
