from typing import Optional
from pydantic import BaseModel, Field, ConfigDict

class ContextDecisionOutput(BaseModel):
    """Structured JSON output for Context Decision Agent consumed by Packaging Agent & Enterprise UI."""
    model_config = ConfigDict(populate_by_name=True)

    applicationName: str = Field(..., alias="application_name", description="Application Name")
    deploymentContext: str = Field(..., alias="deployment_context", description="System, User, or Hybrid")
    confidenceScore: float = Field(..., alias="confidence_score", description="Confidence score between 0.0 and 1.0")
    confidencePercentage: str = Field(..., alias="confidence_percentage", description="Formatted confidence percentage (e.g., 95%)")
    riskLevel: str = Field(..., alias="risk_level", description="Risk level (Low, Medium, High, Critical)")
    reason: str = Field(..., description="Comprehensive decision rationale & AI explanation")
    packagingStrategy: str = Field(..., alias="packaging_strategy", description="Recommended packaging switches & flags (e.g. ALLUSERS=1)")
    deploymentRecommendation: str = Field(..., alias="deployment_recommendation", description="Deployment workflow recommendation (Intune / SCCM)")
    detectionMethod: str = Field(..., alias="detection_method", description="Detection method rule strategy")
    assignmentRecommendation: str = Field(..., alias="assignment_recommendation", description="Target assignment mode (Device vs User)")
    activeSetupRequired: bool = Field(..., alias="active_setup_required", description="Whether Active Setup is recommended")
    administratorRequired: bool = Field(..., alias="administrator_required", description="Whether administrative privileges are required")
    recommendedRegistryDetection: str = Field(..., alias="recommended_registry_detection", description="Registry detection path/key")
    recommendedFileDetection: str = Field(..., alias="recommended_file_detection", description="File system detection path")
    timestamp: Optional[str] = Field(default=None, description="ISO timestamp of decision")
