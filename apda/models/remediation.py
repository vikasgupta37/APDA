from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict

class RemediationRecord(BaseModel):
    """Auto-remediation execution record."""
    model_config = ConfigDict(populate_by_name=True)

    appName: str = Field(..., alias="application_name", description="Application Name")
    errorCode: str = Field(..., alias="error_code", description="Error code e.g. 1603")
    hexCode: Optional[str] = Field(default=None, alias="hex_code", description="Hex error code")
    rootCause: str = Field(..., alias="root_cause", description="Identified root cause")
    actionTaken: str = Field(..., alias="action_taken", description="Remediation action taken")
    remediationSuccess: bool = Field(default=True, alias="remediation_success", description="Remediation outcome")
    timestamp: Optional[str] = Field(default=None, description="ISO Timestamp")
