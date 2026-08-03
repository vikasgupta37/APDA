import os
import pytest
from context_decision_agent.repository.sqlite_memory_engine import SQLiteMemoryEngineRepository

def test_memory_engine_logging_and_query(tmp_path):
    db_file = str(tmp_path / "memory_test.db")
    repo = SQLiteMemoryEngineRepository(db_path=db_file)

    log_id = repo.log_decision(
        application="TestApp",
        decision="System",
        reason="Testing logging",
        confidence=0.95,
        risk="Low",
        agent_name="ContextDecisionAgent",
        user="UnitTestUser"
    )

    assert log_id > 0

    records = repo.get_recent_decisions(limit=10)
    assert len(records) >= 1
    assert records[0]["application"] == "TestApp"
    assert records[0]["decision"] == "System"
    assert records[0]["user"] == "UnitTestUser"

    search_res = repo.search_decisions_by_app("Test")
    assert len(search_res) >= 1
    assert search_res[0]["application"] == "TestApp"
