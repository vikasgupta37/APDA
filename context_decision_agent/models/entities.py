from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any

@dataclass
class RuleEvaluationResult:
    """Represents the evaluation outcome of an individual rule."""
    rule_id: str
    rule_name: str
    triggered: bool
    target_context: str
    priority: int
    override: bool
    confidence_boost: float
    risk_level: str
    reason: str
    details: Dict[str, Any] = field(default_factory=dict)

@dataclass
class ContextDecisionEntity:
    """Domain entity representing the full decision context prior to output serialization."""
    application_name: str
    context: str  # "System", "User", "Hybrid"
    confidence_score: float
    risk_level: str
    primary_reason: str
    triggered_rules: List[RuleEvaluationResult]
    packaging_strategy: str
    deployment_recommendation: str
    detection_method: str
    assignment_recommendation: str
    active_setup_required: bool
    administrator_required: bool
    registry_detection: str
    file_detection: str
