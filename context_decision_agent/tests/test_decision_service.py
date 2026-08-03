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

def test_source_validation_failed_precondition(temp_service):
    meta = ApplicationMetadata(
        appName="Untrusted App",
        sourceValidationStatus="Failed",
        sourceValidationDetails="Digital signature invalid or untrusted authority"
    )
    res = temp_service.determine_context(meta)
    assert res.context == "Manual Review"
    assert res.continuePipeline == False
    assert res.nextAgent == "Alert Agent"
    assert res.sourceValidationStatus == "Failed"

def test_conflicting_evidence_manual_review(temp_service):
    meta = ApplicationMetadata(
        appName="Ambiguous App",
        conflictingEvidence=True
    )
    res = temp_service.determine_context(meta)
    assert res.context == "Manual Review"
    assert res.confidence < 0.70
    assert res.continuePipeline == False
    assert res.nextAgent == "Manual Review"

def test_determine_context_system(temp_service):
    meta = ApplicationMetadata(
        appName="GlobalProtect",
        installerType="MSI",
        drivers=["gpdrv.sys"],
        requiresAdmin=True
    )
    res = temp_service.determine_context(meta)
    assert res.applicationName == "GlobalProtect"
    assert res.context == "System"
    assert res.deploymentScope == "Device"
    assert res.executionContext == "Local System"
    assert res.intuneInstallBehavior == "System"
    assert res.sccmInstallationBehavior == "Install for System"
    assert res.continuePipeline == True
    assert res.nextAgent == "Packaging Agent"

def test_determine_context_user(temp_service):
    meta = ApplicationMetadata(
        appName="Slack",
        installerType="EXE",
        appDataChanges=True,
        requiresAdmin=False
    )
    res = temp_service.determine_context(meta)
    assert res.applicationName == "Slack"
    assert res.context == "User"
    assert res.deploymentScope == "User"
    assert res.executionContext == "Logged-on User"
    assert res.intuneInstallBehavior == "User"
    assert res.sccmInstallationBehavior == "Install for User"
    assert res.continuePipeline == True

def test_determine_context_hybrid_active_setup(temp_service):
    meta = ApplicationMetadata(
        appName="AutoCAD",
        activeSetupRequirements=True,
        hklmChanges=True,
        hkcuChanges=True,
        installationLocation="C:\\Program Files\\Autodesk\\AutoCAD"
    )
    res = temp_service.determine_context(meta)
    assert res.context == "Hybrid"
    assert res.deploymentScope == "Device and User"
    assert res.activeSetupRequired == True
    assert res.activeSetupDetails is not None
    assert "Active Setup\\Installed Components" in res.activeSetupDetails.registry_key
    assert res.recommendedUserConfigurationMethod == "Active Setup"
    assert res.continuePipeline == True

