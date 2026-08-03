from typing import List
from ..models.input_metadata import ApplicationMetadata
from ..models.entities import RuleEvaluationResult

class ExplanationGenerator:
    """Generates detailed AI explanations and packaging instructions for deployment context decisions."""

    @staticmethod
    def generate_reason_list(
        metadata: ApplicationMetadata,
        context: str,
        triggered_rules: List[RuleEvaluationResult]
    ) -> List[str]:
        """Generates a structured list of decision reasons supporting the classification."""
        reasons = []

        if metadata.has_drivers:
            reasons.append("Application installs hardware/kernel drivers requiring machine-level SYSTEM privileges.")
        if metadata.has_services:
            reasons.append("Application installs background Windows Services requiring administrative elevation.")
        if metadata.targets_program_files:
            reasons.append("Target installation directory is under Program Files / Program Files (x86).")
        if metadata.requiresAdmin:
            reasons.append("Installer requests administrative elevation privileges.")
        if metadata.hklmChanges:
            reasons.append("Installer writes machine-wide configuration keys into HKLM registry hive.")
        if metadata.activeSetupDetected or metadata.activeSetupRequirements:
            reasons.append("Active Setup configuration detected or required for per-user profile initialization.")
        if metadata.hkcuChanges or metadata.appDataChanges or metadata.targets_appdata:
            reasons.append("Application creates user profile configuration files under AppData / HKCU registry hive.")
        if metadata.perUserConfigurationRequirements:
            reasons.append("Application requires per-user settings, templates, shortcuts, or add-ins.")

        for rule in triggered_rules:
            if rule.triggered and rule.reason not in reasons:
                reasons.append(rule.reason)

        if not reasons:
            reasons.append(f"Application evaluated against standard packaging best practices for '{context}' context.")

        return reasons

    @staticmethod
    def generate_packaging_instructions(metadata: ApplicationMetadata, context: str) -> List[str]:
        """Generates specific packaging instructions for the Packaging Agent."""
        instructions = []

        if context == "System":
            if metadata.installerType.upper() == "MSI":
                instructions.append("Use MSI property ALLUSERS=1 for machine-wide installation.")
                instructions.append("Apply /qn for silent execution without UI prompts.")
                instructions.append("Suppress forced reboots using REBOOT=ReallySuppress.")
            elif metadata.installerType.upper() == "EXE":
                instructions.append("Detect installer framework (InstallShield, Inno Setup, NSIS, WiX) and pass silent switches (/S, /verysilent, /qn, /quiet).")
                instructions.append("Wrap command execution with PSADT Execute-Process.")
        elif context == "User":
            instructions.append("Package installer for logged-on user context execution without elevation.")
            instructions.append("Redirect installation paths to %LocalAppData%\\Programs if applicable.")
            instructions.append("Do not use ALLUSERS property in MSI.")
        elif context == "Hybrid":
            instructions.append("Configure core application installation in System Context (ALLUSERS=1).")
            if metadata.activeSetupRequirements or metadata.activeSetupDetected or (metadata.targets_program_files and metadata.perUserConfigurationRequirements):
                instructions.append("Create HKLM Active Setup component stub to launch per-user initialization script on user sign-in.")
            else:
                instructions.append("Use PSADT Execute-ProcessAsUser to apply HKCU configuration during active session.")

        return instructions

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

