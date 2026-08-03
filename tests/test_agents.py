import pytest
from apda.agents.analyzer import analyzer_agent
from apda.agents.context_decision import context_decision_agent
from apda.agents.packaging import packaging_agent
from apda.agents.deployment import deployment_agent
from apda.agents.remediation import remediation_agent
from apda.agents.troubleshooter import troubleshooter_agent
from apda.agents.monitoring import monitoring_agent
from apda.agents.chatbot import chatbot_agent

def test_analyzer_agent():
    res = analyzer_agent.run({"application_name": "7-Zip"})
    assert res["status"] == "SUCCESS"
    assert res["metadata"]["application_name"] == "7-Zip 23.01 (x64)"

def test_context_decision_agent():
    analysis = analyzer_agent.run({"application_name": "7-Zip"})
    res = context_decision_agent.run(analysis)
    assert res["status"] == "SUCCESS"
    assert res["decision"]["context"] == "System"

def test_packaging_agent():
    analysis = analyzer_agent.run({"application_name": "7-Zip"})
    context_res = context_decision_agent.run(analysis)
    res = packaging_agent.run(context_res["decision"])
    assert res["status"] == "SUCCESS"
    assert "psadt_script" in res["package"]

def test_deployment_agent():
    analysis = analyzer_agent.run({"application_name": "7-Zip"})
    context_res = context_decision_agent.run(analysis)
    pkg_res = packaging_agent.run(context_res["decision"])
    res = deployment_agent.run(pkg_res["package"])
    assert res["status"] == "SUCCESS"
    assert "intune_win32_config" in res["deployment_config"]

def test_remediation_agent():
    res = remediation_agent.run({"error_code": "1603", "application_name": "TestApp"})
    assert res["status"] == "SUCCESS"
    assert res["remediation"]["error_code"] == "1603"

def test_troubleshooter_agent():
    res = troubleshooter_agent.run({"log_text": "Error 1603 encountered during install"})
    assert res["status"] == "SUCCESS"
    assert res["detected_error_code"] == "1603"

def test_monitoring_agent():
    res = monitoring_agent.run({})
    assert res["status"] == "SUCCESS"
    assert "telemetry" in res

def test_chatbot_agent():
    res = chatbot_agent.run({"message": "What does error 1603 mean?"})
    assert res["status"] == "SUCCESS"
    assert "1603" in res["reply"]
