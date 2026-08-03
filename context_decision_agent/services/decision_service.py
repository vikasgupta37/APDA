import json
import uuid
from datetime import datetime, timezone
from typing import Optional, List
from ..models.input_metadata import ApplicationMetadata
from ..models.decision_output import ContextDecisionOutput, ActiveSetupDetails
from ..rules.rules_engine import RulesEngine
from ..services.explanation_generator import ExplanationGenerator
from ..repository.base_repository import AbstractMemoryEngineRepository
from ..repository.sqlite_memory_engine import SQLiteMemoryEngineRepository
from ..config.settings import settings
from ..logging.logger import logger

class ContextDecisionService:
    """Core domain decision service orchestrating rules evaluation, explanation synthesis, and audit logging."""

    def __init__(
        self,
        rules_engine: Optional[RulesEngine] = None,
        memory_repository: Optional[AbstractMemoryEngineRepository] = None
    ):
        self.rules_engine = rules_engine or RulesEngine()
        self.memory_repository = memory_repository or SQLiteMemoryEngineRepository(db_path=settings.db_path)

    def determine_context(self, metadata: ApplicationMetadata, user: str = "System") -> ContextDecisionOutput:
        """
        Processes application metadata to classify deployment context, generates strategy recommendations,
        and logs the decision into APDA Memory Engine.
        """
        logger.info(f"Evaluating deployment context for application '{metadata.appName}'")

        # 1. Evaluate rules
        context, confidence_score, risk_level, triggered_results = self.rules_engine.evaluate(metadata)

        # 2. Handle Precondition (Source Validation Failure)
        if metadata.sourceValidationStatus != "Passed":
            context = "Manual Review"
            confidence_score = 0.00
            continue_pipeline = False
            next_agent = "Alert Agent"
            validation_notes = [
                f"PRECONDITION FAILED: Source validation status is '{metadata.sourceValidationStatus}'.",
                metadata.sourceValidationDetails or "Installer source validation or integrity verification failed.",
                "Deployment pipeline must remain stopped."
            ]
            decision_reason = [
                f"Source validation status is '{metadata.sourceValidationStatus}'. Deployment halted before classification."
            ]
            packaging_instructions = ["STOP_PIPELINE: Do not generate packaging scripts."]
        elif context == "Manual Review":
            continue_pipeline = False
            next_agent = "Manual Review"
            validation_notes = [
                "CONFLICT / INSUFFICIENT EVIDENCE: Installer evidence is ambiguous or contradictory.",
                "Manual packaging review required before continuing deployment pipeline."
            ]
            decision_reason = [
                "Installer metadata is conflicting or incomplete. Confidence score below required threshold (0.70)."
            ]
            packaging_instructions = ["MANUAL_REVIEW: Request SME analysis before packaging."]
        else:
            continue_pipeline = True
            next_agent = "Packaging Agent"
            validation_notes = [
                "Source Validation: Passed.",
                f"Deployment context determined as '{context}' with confidence {int(confidence_score * 100)}%."
            ]
            decision_reason = ExplanationGenerator.generate_reason_list(
                metadata=metadata,
                context=context,
                triggered_rules=triggered_results
            )
            packaging_instructions = ExplanationGenerator.generate_packaging_instructions(metadata, context)

        # 3. Context Specific Attributes & Recommendations
        if context == "System":
            deployment_scope = "Device"
            execution_context = "Local System"
            intune_behavior = "System"
            sccm_behavior = "Install for System"
            machine_hive = "HKLM"
            user_hive = "Not Applicable"
            install_loc = metadata.installationLocation or "C:\\Program Files\\" + (metadata.appName or "App")
            req_user_profile_config = metadata.perUserConfigurationRequirements or metadata.userProfileChanges != False
            active_setup_req = False
            user_config_method = "None"
        elif context == "User":
            deployment_scope = "User"
            execution_context = "Logged-on User"
            intune_behavior = "User"
            sccm_behavior = "Install for User"
            machine_hive = "Not Applicable"
            user_hive = "HKCU"
            install_loc = metadata.installationLocation or "%LocalAppData%\\Programs\\" + (metadata.appName or "App")
            req_user_profile_config = True
            active_setup_req = False
            user_config_method = "None"
        elif context == "Hybrid":
            deployment_scope = "Device and User"
            execution_context = "System with User Configuration"
            intune_behavior = "System"
            sccm_behavior = "Install for System if resource is device; otherwise install for user"
            machine_hive = "HKLM"
            user_hive = "HKCU"
            install_loc = metadata.installationLocation or "C:\\Program Files\\" + (metadata.appName or "App")
            req_user_profile_config = True
            
            # Active Setup rules check
            if metadata.activeSetupRequirements or metadata.activeSetupDetected or (metadata.targets_program_files and metadata.perUserConfigurationRequirements):
                active_setup_req = True
                user_config_method = "Active Setup"
            else:
                active_setup_req = False
                user_config_method = "PSADT Execute-ProcessAsUser"
        else: # Manual Review / Fallback
            deployment_scope = "Undetermined"
            execution_context = "Undetermined"
            intune_behavior = "Undetermined"
            sccm_behavior = "Undetermined"
            machine_hive = "Undetermined"
            user_hive = "Undetermined"
            install_loc = metadata.installationLocation or "Undetermined"
            req_user_profile_config = False
            active_setup_req = False
            user_config_method = "Manual Review"

        # 4. Generate Active Setup Details if Active Setup is required
        active_setup_details_obj = None
        if active_setup_req:
            comp_guid = f"{{{str(uuid.uuid5(uuid.NAMESPACE_DNS, metadata.appName or 'APDAApp')).upper()}}}"
            active_setup_details_obj = ActiveSetupDetails(
                component_guid=comp_guid,
                version="1,0,0,0",
                stub_path=f"powershell.exe -ExecutionPolicy Bypass -NoProfile -File \"{install_loc}\\ConfigureUser.ps1\"",
                display_name=f"{metadata.appName} User Configuration Stub",
                is_installed=1,
                registry_key=f"HKLM\\SOFTWARE\\Microsoft\\Active Setup\\Installed Components\\{comp_guid}",
                user_config_script=f"{install_loc}\\ConfigureUser.ps1",
                uninstall_cleanup=f"Remove-Item -Path \"HKLM:\\SOFTWARE\\Microsoft\\Active Setup\\Installed Components\\{comp_guid}\" -Recurse -Force"
            )

        requires_admin = metadata.requiresAdmin or (context in ["System", "Hybrid"] and (metadata.has_drivers or metadata.has_services or metadata.targets_program_files))

        output = ContextDecisionOutput(
            agent="Context Decision Agent",
            application_name=metadata.appName,
            source_validation_status=metadata.sourceValidationStatus,
            context=context,
            confidence=confidence_score,
            decision_reason=decision_reason,
            deployment_scope=deployment_scope,
            execution_context=execution_context,
            intune_install_behavior=intune_behavior,
            sccm_installation_behavior=sccm_behavior,
            installation_location=install_loc,
            machine_registry_hive=machine_hive,
            user_registry_hive=user_hive,
            requires_admin_privileges=requires_admin,
            installs_service=metadata.has_services,
            installs_driver=metadata.has_drivers,
            requires_user_profile_configuration=req_user_profile_config,
            active_setup_required=active_setup_req,
            active_setup_details=active_setup_details_obj,
            recommended_user_configuration_method=user_config_method,
            packaging_instructions=packaging_instructions,
            validation_notes=validation_notes,
            continue_pipeline=continue_pipeline,
            next_agent=next_agent
        )

        # 5. Log decision to APDA Memory Engine
        try:
            self.memory_repository.log_decision(
                application=metadata.appName,
                decision=context,
                reason="\n".join(decision_reason),
                confidence=confidence_score,
                risk=output.riskLevel,
                agent_name=settings.agent_name,
                user=user,
                metadata_json=metadata.model_dump_json()
            )
        except Exception as e:
            logger.error(f"Failed to log context decision to Memory Engine: {e}")

        return output

