from typing import List
from ..models.input_metadata import ApplicationMetadata
from ..models.entities import RuleEvaluationResult

class ExplanationGenerator:
    """Generates detailed AI explanations for deployment context decisions."""

    @staticmethod
    def generate_explanation(
        metadata: ApplicationMetadata,
        context: str,
        confidence_score: float,
        risk_level: str,
        triggered_rules: List[RuleEvaluationResult]
    ) -> str:
        """Synthesizes structured human & machine readable AI explanation."""
        indicators = []
        if metadata.has_drivers:
            indicators.append("Kernel Drivers Installed")
        if metadata.has_services:
            indicators.append("Windows Services Registered")
        if metadata.activeSetupDetected:
            indicators.append("Active Setup Registry Stub Detected")
        if metadata.hklmChanges:
            indicators.append("HKLM Machine Registry Writes")
        if metadata.hkcuChanges:
            indicators.append("HKCU User Registry Writes")
        if metadata.appDataChanges:
            indicators.append("AppData User Directory Modifications")
        if metadata.requiresAdmin:
            indicators.append("Administrator Privileges Required")
        if metadata.targets_program_files:
            indicators.append("Program Files Directory Installation")

        triggered_rule_names = [r.rule_name for r in triggered_rules if r.triggered]
        indicators_str = ", ".join(indicators) if indicators else "Standard Installer Defaults"
        rules_str = ", ".join(triggered_rule_names) if triggered_rule_names else "Fallback Evaluator"

        explanation_parts = [
            f"SELECTED CONTEXT: {context.upper()}",
            f"CONFIDENCE SCORE: {int(confidence_score * 100)}%",
            f"RISK LEVEL: {risk_level.upper()}",
            f"PRIMARY TRIGGER RULES: {rules_str}.",
            f"KEY INDICATORS EVALUATED: [{indicators_str}].",
            ""
        ]

        if context == "System":
            explanation_parts.append(
                "WHY SELECTED: The application makes machine-wide modifications (HKLM registry, Program Files, Services, or Drivers) "
                "or requires administrative privileges. System Context guarantees elevated silent execution for all machine users."
            )
        elif context == "User":
            explanation_parts.append(
                "WHY SELECTED: The application operates strictly within user profile space (AppData, HKCU) without administrative "
                "elevation requirements. User Context enables per-user unprivileged deployment."
            )
        elif context == "Hybrid":
            explanation_parts.append(
                "WHY SELECTED: The application exhibits dual characteristics—requiring machine-wide installation (HKLM/Program Files) "
                "alongside per-user profile configuration (HKCU/AppData/Active Setup). Hybrid Context ensures system installation coupled with logon stub execution."
            )

        if risk_level in ["High", "Critical"]:
            explanation_parts.append(
                "POTENTIAL RISKS: High complexity installer. Ensure drivers are WHQL signed, reboot suppression switches (/norestart) are applied, "
                "and pre-deployment testing is performed under non-admin standard user sessions."
            )
        elif risk_level == "Medium":
            explanation_parts.append(
                "POTENTIAL RISKS: Requires process management (e.g. closing browser or active app instances) during deployment to prevent file lock errors (Error 1603)."
            )
        else:
            explanation_parts.append("POTENTIAL RISKS: Low risk standard deployment.")

        return "\n".join(explanation_parts)

    @staticmethod
    def get_recommended_registry_detection(metadata: ApplicationMetadata, context: str) -> str:
        if metadata.productCode:
            return f"HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{metadata.productCode}"
        if context == "System" or context == "Hybrid":
            return f"HKLM\\SOFTWARE\\{metadata.publisher or 'Publisher'}\\{metadata.appName}"
        return f"HKCU\\SOFTWARE\\{metadata.publisher or 'Publisher'}\\{metadata.appName}"

    @staticmethod
    def get_recommended_file_detection(metadata: ApplicationMetadata, context: str) -> str:
        if metadata.fileLocations:
            return metadata.fileLocations[0]
        if context == "System" or context == "Hybrid":
            return f"%ProgramFiles%\\{metadata.appName}\\{metadata.appName}.exe"
        return f"%LocalAppData%\\Programs\\{metadata.appName}\\{metadata.appName}.exe"
