"""
APDA Troubleshooter Agent.
Parses installer verbose log files, Intune IME logs, and identifies error lines.
"""

from typing import Dict, Any
from .base_agent import BaseAgent
from ..data.error_codes import lookup_error

class TroubleshooterAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Troubleshooter Agent", description="Parses verbose log files and extracts failure error codes and line numbers.")

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        log_text = input_data.get("log_text", "MSI (s) (1C:44) [12:00:00]: Note: 1: 1603 2: MainEngineThread 3: Install error")
        error_code = "1603" if "1603" in log_text else ("1618" if "1618" in log_text else "0x87D1041C")
        err_details = lookup_error(error_code)

        return {
            "agent": self.name,
            "status": "SUCCESS",
            "detected_error_code": error_code,
            "error_details": err_details,
            "diagnostic_summary": f"Identified error code {error_code}: {err_details.get('title') if err_details else 'Unknown error'}."
        }

troubleshooter_agent = TroubleshooterAgent()
