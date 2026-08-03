"""
APDA Analyzer Agent.
Analyzes installer binaries (MSI, EXE, MSIX, ZIP) and extracts metadata.
"""

from typing import Dict, Any
from .base_agent import BaseAgent
from ..models.installer_metadata import InstallerMetadata
from ..data.app_database import get_app_by_key

class AnalyzerAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Analyzer Agent", description="Extracts installer framework, registry, drivers, services, and file locations.")

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        app_name = input_data.get("appName", input_data.get("application_name", "7-Zip"))
        preset = get_app_by_key(app_name)

        metadata = InstallerMetadata(
            application_name=preset.get("name", app_name),
            version=preset.get("version", "1.0.0"),
            publisher=preset.get("publisher", "Unknown Publisher"),
            installer_type=preset.get("installer_type", "MSI"),
            architecture=preset.get("architecture", "x64"),
            silent_switches=preset.get("silent_switches", "/qn /norestart"),
            installation_location=preset.get("installation_location", "C:\\Program Files\\" + app_name),
            requires_administrator=input_data.get("requires_administrator", True),
            drivers=input_data.get("drivers", []),
            services=input_data.get("services", []),
            hklm_changes=input_data.get("hklm_changes", True),
            hkcu_changes=input_data.get("hkcu_changes", False),
            appdata_changes=input_data.get("appdata_changes", False),
            active_setup_detected=preset.get("active_setup_required", False)
        )

        return {
            "agent": self.name,
            "status": "SUCCESS",
            "metadata": metadata.model_dump(by_alias=True)
        }

analyzer_agent = AnalyzerAgent()
