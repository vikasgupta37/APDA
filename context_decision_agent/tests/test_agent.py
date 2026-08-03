import pytest
from context_decision_agent.agent.context_decision_agent import ContextDecisionAgent
from context_decision_agent.models.input_metadata import ApplicationMetadata

def test_agent_process_dict_input(tmp_path):
    db_file = str(tmp_path / "agent_test.db")
    from context_decision_agent.repository.sqlite_memory_engine import SQLiteMemoryEngineRepository
    from context_decision_agent.services.decision_service import ContextDecisionService
    
    repo = SQLiteMemoryEngineRepository(db_path=db_file)
    svc = ContextDecisionService(memory_repository=repo)
    agent = ContextDecisionAgent(decision_service=svc)

    raw_input = {
        "application_name": "Chrome Enterprise",
        "installer_type": "MSI",
        "hklm_changes": True,
        "requires_administrator": True
    }

    res_dict = agent.run(raw_input)
    assert res_dict["application_name"] == "Chrome Enterprise"
    assert res_dict["deployment_context"] == "System"
    assert "confidence_score" in res_dict
