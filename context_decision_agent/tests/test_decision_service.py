import os
import pytest
from context_decision_agent.models.input_metadata import ApplicationMetadata
from context_decision_agent.services.decision_service import ContextDecisionService
from context_decision_agent.repository.sqlite_memory_engine import SQLiteMemoryEngineRepository

@pytest.fixture
def temp_service(tmp_path):
    db_file = str(tmp_path / "test_apda.db")
    repo = SQLiteMemoryEngineRepository(db_path=db_file)
    return ContextDecisionService(memory_repository=repo)

def test_determine_context_system(temp_service):
    meta = ApplicationMetadata(
        appName="GlobalProtect",
        installerType="MSI",
        drivers=["gpdrv.sys"],
        requiresAdmin=True
    )
    res = temp_service.determine_context(meta)
    assert res.applicationName == "GlobalProtect"
    assert res.deploymentContext == "System"
    assert res.packagingStrategy == "ALLUSERS=1"
    assert res.administratorRequired == True

def test_determine_context_user(temp_service):
    meta = ApplicationMetadata(
        appName="Slack",
        installerType="EXE",
        appDataChanges=True,
        requiresAdmin=False
    )
    res = temp_service.determine_context(meta)
    assert res.applicationName == "Slack"
    assert res.deploymentContext == "User"
    assert "Per-user" in res.packagingStrategy
    assert res.administratorRequired == False

def test_determine_context_hybrid(temp_service):
    meta = ApplicationMetadata(
        appName="AutoCAD",
        activeSetupDetected=True,
        hklmChanges=True,
        hkcuChanges=True
    )
    res = temp_service.determine_context(meta)
    assert res.deploymentContext == "Hybrid"
    assert res.activeSetupRequired == True
