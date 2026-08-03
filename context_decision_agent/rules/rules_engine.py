from typing import List, Tuple
from .rule_interface import AbstractRule
from .business_rules import (
    SourceValidationRule, ConflictRule, DriverRule, ServiceRule,
    ActiveSetupRule, DualHiveRegistryRule, AppDataOnlyRule,
    AdminRightsRule, ProgramFilesRule
)
from ..models.input_metadata import ApplicationMetadata
from ..models.entities import RuleEvaluationResult

class RulesEngine:
    """Configuration-driven Rules Engine for deployment context classification."""

    def __init__(self, rules: List[AbstractRule] = None):
        if rules is None:
            self.rules = [
                SourceValidationRule(),
                ConflictRule(),
                DriverRule(),
                ServiceRule(),
                ActiveSetupRule(),
                DualHiveRegistryRule(),
                AppDataOnlyRule(),
                AdminRightsRule(),
                ProgramFilesRule()
            ]
        else:
            self.rules = sorted(rules, key=lambda r: r.priority, reverse=True)

    def evaluate(self, metadata: ApplicationMetadata) -> Tuple[str, float, str, List[RuleEvaluationResult]]:
        """
        Evaluates rules against incoming metadata and returns:
        - Deployment Context ("System", "User", or "Hybrid")
        - Confidence Score (0.0 to 1.0)
        - Risk Level ("Low", "Medium", "High", "Critical")
        - List of RuleEvaluationResults
        """
        results: List[RuleEvaluationResult] = []
        triggered_results: List[RuleEvaluationResult] = []

        for rule in self.rules:
            res = rule.evaluate(metadata)
            results.append(res)
            if res.triggered:
                triggered_results.append(res)

        # Determine Context
        selected_context = "System" # Default fallback
        confidence_score = 0.85
        risk_level = "Low"

        # Check override rules in order of priority
        override_rule = next((r for r in triggered_results if r.override), None)
        if override_rule:
            selected_context = override_rule.target_context
            confidence_score = override_rule.confidence_boost
        elif triggered_results:
            # Pick context of highest priority triggered rule
            selected_context = triggered_results[0].target_context
            confidence_score = triggered_results[0].confidence_boost
        else:
            # Fallback logic if no specific rule triggered
            if metadata.hklmChanges or metadata.requiresAdmin:
                selected_context = "System"
                confidence_score = 0.80
            elif metadata.hkcuChanges or metadata.appDataChanges:
                selected_context = "User"
                confidence_score = 0.80
            else:
                selected_context = "System"
                confidence_score = 0.70

        # Refine Risk Level
        if metadata.has_drivers:
            risk_level = "High"
        elif metadata.has_services:
            risk_level = "Medium"
        elif metadata.activeSetupDetected:
            risk_level = "Medium"
        elif metadata.requiresAdmin and selected_context == "User":
            risk_level = "Critical"  # Per-user app requiring admin is high friction
        elif metadata.hklmChanges and metadata.hkcuChanges:
            risk_level = "Low"
        else:
            risk_level = "Low"

        return selected_context, confidence_score, risk_level, results
