import json
from datetime import datetime, timezone
from typing import Optional
from ..models.input_metadata import ApplicationMetadata
from ..models.decision_output import ContextDecisionOutput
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

        # 2. Synthesize AI Explanation
        reason = ExplanationGenerator.generate_explanation(
            metadata=metadata,
            context=context,
            confidence_score=confidence_score,
            risk_level=risk_level,
            triggered_rules=triggered_results
        )

        # 3. Lookup Strategy Config Defaults
        strategy_config = settings.rules_config.get("strategies", {}).get(context, {})
        packaging_strategy = strategy_config.get("packaging_strategy", "ALLUSERS=1" if context == "System" else "Per-user")
        deployment_rec = strategy_config.get("deployment_recommendation", "Deploy via Intune / SCCM")
        detection_method = strategy_config.get("detection_method", f"{context} Detection")
        assignment_rec = strategy_config.get("assignment_recommendation", f"{context} Assignment")

        reg_detection = ExplanationGenerator.get_recommended_registry_detection(metadata, context)
        file_detection = ExplanationGenerator.get_recommended_file_detection(metadata, context)

        active_setup_req = metadata.activeSetupDetected or (context == "Hybrid")
        admin_req = metadata.requiresAdmin or (context == "System" and (metadata.has_drivers or metadata.has_services or metadata.targets_program_files))

        output = ContextDecisionOutput(
            applicationName=metadata.appName,
            deploymentContext=context,
            confidenceScore=confidence_score,
            confidencePercentage=f"{int(confidence_score * 100)}%",
            riskLevel=risk_level,
            reason=reason,
            packagingStrategy=packaging_strategy,
            deploymentRecommendation=deployment_rec,
            detectionMethod=detection_method,
            assignmentRecommendation=assignment_rec,
            activeSetupRequired=active_setup_req,
            administratorRequired=admin_req,
            recommendedRegistryDetection=reg_detection,
            recommendedFileDetection=file_detection,
            timestamp=datetime.now(timezone.utc).isoformat()
        )

        # 4. Log decision to APDA Memory Engine
        try:
            self.memory_repository.log_decision(
                application=metadata.appName,
                decision=context,
                reason=reason,
                confidence=confidence_score,
                risk=risk_level,
                agent_name=settings.agent_name,
                user=user,
                metadata_json=metadata.model_dump_json()
            )
        except Exception as e:
            logger.error(f"Failed to log context decision to Memory Engine: {e}")

        return output
