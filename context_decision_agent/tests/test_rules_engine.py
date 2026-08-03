import pytest
from context_decision_agent.models.input_metadata import ApplicationMetadata
from context_decision_agent.rules.rules_engine import RulesEngine
from context_decision_agent.rules.business_rules import (
    DriverRule, ServiceRule, ActiveSetupRule, DualHiveRegistryRule,
    AppDataOnlyRule, AdminRightsRule, ProgramFilesRule
)

def test_driver_rule_forces_system():
    engine = RulesEngine()
    meta = ApplicationMetadata(
        appName="Test Driver App",
        drivers=["sysdrv.sys"],
        requiresAdmin=False
    )
    context, conf, risk, results = engine.evaluate(meta)
    assert context == "System"
    assert conf >= 0.95
    assert risk == "High"
    assert any(r.rule_id == "R001_DRIVERS" and r.triggered for r in results)

def test_service_rule_forces_system():
    engine = RulesEngine()
    meta = ApplicationMetadata(
        appName="Test Service App",
        services=["TestService"]
    )
    context, conf, risk, results = engine.evaluate(meta)
    assert context == "System"
    assert conf >= 0.95
    assert any(r.rule_id == "R002_SERVICES" and r.triggered for r in results)

def test_active_setup_rule_forces_hybrid():
    engine = RulesEngine()
    meta = ApplicationMetadata(
        appName="Test ActiveSetup App",
        activeSetupDetected=True
    )
    context, conf, risk, results = engine.evaluate(meta)
    assert context == "Hybrid"
    assert conf >= 0.90
    assert any(r.rule_id == "R003_ACTIVE_SETUP" and r.triggered for r in results)

def test_dual_hive_registry_forces_hybrid():
    engine = RulesEngine()
    meta = ApplicationMetadata(
        appName="Test Dual Registry App",
        hklmChanges=True,
        hkcuChanges=True
    )
    context, conf, risk, results = engine.evaluate(meta)
    assert context == "Hybrid"
    assert conf >= 0.90

def test_appdata_only_forces_user():
    engine = RulesEngine()
    meta = ApplicationMetadata(
        appName="Test AppData App",
        appDataChanges=True,
        hklmChanges=False,
        requiresAdmin=False,
        installationLocation="C:\\Users\\User\\AppData\\Local\\App"
    )
    context, conf, risk, results = engine.evaluate(meta)
    assert context == "User"
    assert conf >= 0.90

def test_program_files_prefers_system():
    engine = RulesEngine()
    meta = ApplicationMetadata(
        appName="Test App",
        installationLocation="C:\\Program Files\\App"
    )
    context, conf, risk, results = engine.evaluate(meta)
    assert context == "System"
