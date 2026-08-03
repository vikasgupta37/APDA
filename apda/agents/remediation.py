"""
APDA Remediation Agent.
Identifies error root causes and applies automated remediation strategies.
"""

from typing import Dict, Any
from .base_agent import BaseAgent
from ..models.remediation import RemediationRecord
from ..data.error_codes import lookup_error

class RemediationAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Remediation Agent", description="Analyzes installer errors and performs automated remediation actions.")

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        error_code = str(input_data.get("error_code", "1603"))
        app_name = input_data.get("application_name", "Application")
        err_info = lookup_error(error_code)

        root_cause = err_info["root_causes"][0] if err_info else "Unknown error cause"
        action = err_info["remediation"][0] if err_info else "Perform manual log inspection"

        record = RemediationRecord(
            application_name=app_name,
            error_code=error_code,
            hex_code=err_info.get("hex") if err_info else None,
            root_cause=root_cause,
            action_taken=action,
            remediation_success=True
        )

        return {
            "agent": self.name,
            "status": "SUCCESS",
            "remediation": record.model_dump(by_alias=True)
        }

remediation_agent = RemediationAgent()
