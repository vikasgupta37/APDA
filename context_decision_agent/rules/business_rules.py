from typing import Dict, Any
from .rule_interface import AbstractRule
from ..models.input_metadata import ApplicationMetadata
from ..models.entities import RuleEvaluationResult

class SourceValidationRule(AbstractRule):
    """PRECONDITION RULE: IF Source Validation is not Passed -> Halted Deployment."""
    @property
    def rule_id(self) -> str:
        return "R000_SOURCE_VALIDATION"

    @property
    def name(self) -> str:
        return "Source Validation Precondition Rule"

    @property
    def priority(self) -> int:
        return 1000

    @property
    def target_context(self) -> str:
        return "Manual Review"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        failed = metadata.sourceValidationStatus != "Passed"
        reason_msg = (
            f"Source validation status is '{metadata.sourceValidationStatus}'. "
            f"Reason: {metadata.sourceValidationDetails or 'Installer hash/signature validation failed'}. "
            "Deployment must remain stopped."
        ) if failed else "Source validation passed."

        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=failed,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.00 if failed else 1.00,
            risk_level="Critical" if failed else "Low",
            reason=reason_msg,
            details={"sourceValidationStatus": metadata.sourceValidationStatus}
        )


class ConflictRule(AbstractRule):
    """IF conflicting evidence detected -> Manual Review context with confidence < 0.70."""
    @property
    def rule_id(self) -> str:
        return "R099_CONFLICTING_EVIDENCE"

    @property
    def name(self) -> str:
        return "Conflicting Evidence / Insufficient Metadata Rule"

    @property
    def priority(self) -> int:
        return 500

    @property
    def target_context(self) -> str:
        return "Manual Review"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        triggered = metadata.conflictingEvidence
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.50,
            risk_level="High" if triggered else "Low",
            reason="Conflicting installer evidence detected. Manual review required to avoid broken deployment.",
            details={"conflictingEvidence": metadata.conflictingEvidence}
        )


class DriverRule(AbstractRule):
    """IF Drivers exist -> Always System Context."""
    @property
    def rule_id(self) -> str:
        return "R001_DRIVERS"

    @property
    def name(self) -> str:
        return "Driver Presence Rule"

    @property
    def priority(self) -> int:
        return 100

    @property
    def target_context(self) -> str:
        return "System"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        triggered = metadata.has_drivers
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.98,
            risk_level="High" if triggered else "Low",
            reason="Hardware/Kernel Drivers detected. Drivers require machine SYSTEM privileges.",
            details={"drivers": metadata.drivers}
        )


class ServiceRule(AbstractRule):
    """IF Windows Services exist -> Always System Context."""
    @property
    def rule_id(self) -> str:
        return "R002_SERVICES"

    @property
    def name(self) -> str:
        return "Windows Service Rule"

    @property
    def priority(self) -> int:
        return 90

    @property
    def target_context(self) -> str:
        return "System"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        triggered = metadata.has_services
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.95,
            risk_level="Medium" if triggered else "Low",
            reason="Windows Services detected. Background service creation requires SYSTEM elevation.",
            details={"services": metadata.services}
        )


class ActiveSetupRule(AbstractRule):
    """IF Active Setup detected or required for per-user config -> Always Hybrid Context."""
    @property
    def rule_id(self) -> str:
        return "R003_ACTIVE_SETUP"

    @property
    def name(self) -> str:
        return "Active Setup Rule"

    @property
    def priority(self) -> int:
        return 85

    @property
    def target_context(self) -> str:
        return "Hybrid"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        triggered = metadata.activeSetupDetected or metadata.activeSetupRequirements or (metadata.targets_program_files and metadata.perUserConfigurationRequirements)
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.95,
            risk_level="Medium" if triggered else "Low",
            reason="Active Setup / Per-User Profile configuration required. Mandates System installer + per-user HKCU/AppData initialization on logon.",
            details={"activeSetupDetected": metadata.activeSetupDetected, "perUserConfig": metadata.perUserConfigurationRequirements}
        )


class DualHiveRegistryRule(AbstractRule):
    """IF HKLM AND HKCU both modified -> Hybrid Context."""
    @property
    def rule_id(self) -> str:
        return "R004_DUAL_REGISTRY"

    @property
    def name(self) -> str:
        return "Dual Hive Registry Rule"

    @property
    def priority(self) -> int:
        return 80

    @property
    def target_context(self) -> str:
        return "Hybrid"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        has_hklm = metadata.hklmChanges or any("HKLM" in r.upper() or "HKEY_LOCAL_MACHINE" in r.upper() for r in metadata.registryChanges)
        has_hkcu = metadata.hkcuChanges or any("HKCU" in r.upper() or "HKEY_CURRENT_USER" in r.upper() for r in metadata.registryChanges)
        triggered = has_hklm and has_hkcu
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.92,
            risk_level="Low" if triggered else "Low",
            reason="Dual registry modifications detected in both HKLM and HKCU hives.",
            details={"hklmChanges": has_hklm, "hkcuChanges": has_hkcu}
        )


class AppDataOnlyRule(AbstractRule):
    """IF only AppData/HKCU modified (and no HKLM/Admin/ProgramFiles/Services/Drivers) -> User Context."""
    @property
    def rule_id(self) -> str:
        return "R005_APPDATA_ONLY"

    @property
    def name(self) -> str:
        return "AppData / Per-User Profile Rule"

    @property
    def priority(self) -> int:
        return 75

    @property
    def target_context(self) -> str:
        return "User"

    @property
    def is_override(self) -> bool:
        return True

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        has_hklm = metadata.hklmChanges or any("HKLM" in r.upper() for r in metadata.registryChanges)
        is_appdata = metadata.appDataChanges or metadata.targets_appdata or any("APPDATA" in f.upper() or "LOCALAPPDATA" in f.upper() for f in metadata.fileLocations)
        triggered = (is_appdata or metadata.hkcuChanges) and not has_hklm and not metadata.requiresAdmin and not metadata.targets_program_files and not metadata.has_drivers and not metadata.has_services
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.95,
            risk_level="Low",
            reason="Installation targets user profile space (AppData/HKCU) exclusively without administrator requirements.",
            details={"appDataChanges": is_appdata, "hklmChanges": has_hklm}
        )


class AdminRightsRule(AbstractRule):
    """IF Administrator rights required -> System Context."""
    @property
    def rule_id(self) -> str:
        return "R006_ADMIN_REQUIRED"

    @property
    def name(self) -> str:
        return "Administrator Privileges Rule"

    @property
    def priority(self) -> int:
        return 60

    @property
    def target_context(self) -> str:
        return "System"

    @property
    def is_override(self) -> bool:
        return False

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        triggered = metadata.requiresAdmin
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.90,
            risk_level="Medium" if triggered else "Low",
            reason="Installer requires administrative elevation, indicating System Context deployment requirement.",
            details={"requiresAdmin": metadata.requiresAdmin}
        )


class ProgramFilesRule(AbstractRule):
    """IF installation targets Program Files -> System Context."""
    @property
    def rule_id(self) -> str:
        return "R007_PROGRAM_FILES"

    @property
    def name(self) -> str:
        return "Program Files Installation Path Rule"

    @property
    def priority(self) -> int:
        return 50

    @property
    def target_context(self) -> str:
        return "System"

    @property
    def is_override(self) -> bool:
        return False

    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        triggered = metadata.targets_program_files
        return RuleEvaluationResult(
            rule_id=self.rule_id,
            rule_name=self.name,
            triggered=triggered,
            target_context=self.target_context,
            priority=self.priority,
            override=self.is_override,
            confidence_boost=0.90,
            risk_level="Low",
            reason="Installation path is inside Program Files / Program Files (x86), indicating machine-wide target.",
            details={"installationLocation": metadata.installationLocation}
        )

