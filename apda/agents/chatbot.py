"""
APDA Chatbot Agent.
Natural language AI assistant for packaging guidance, error code troubleshooting, and platform queries.
"""

from typing import Dict, Any
from .base_agent import BaseAgent
from ..data.error_codes import lookup_error

class ChatbotAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Chatbot Agent", description="Provides interactive conversational support for packaging questions and error code diagnostics.")

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        user_message = input_data.get("message", "hello")
        msg_lower = user_message.lower()

        if "1603" in msg_lower:
            err_info = lookup_error("1603")
            reply = f"**MSI Error 1603 (Fatal Error)**\n\n{err_info['description']}\n\n**Remediation Steps:**\n" + "\n".join([f"- {r}" for r in err_info['remediation']])
        elif "context" in msg_lower or "system" in msg_lower or "user" in msg_lower or "hybrid" in msg_lower:
            reply = (
                "**APDA Context Decision Rules Summary:**\n\n"
                "- **System Context**: For machine-wide apps (Program Files, Services, Drivers, Admin required, HKLM, ALLUSERS=1).\n"
                "- **User Context**: For per-user apps (AppData, HKCU only, no elevation required).\n"
                "- **Hybrid Context**: Core install in System Context + per-user HKCU/AppData configuration (via Active Setup or PSADT ProcessAsUser).\n"
                "- **Manual Review**: When evidence is conflicting or source validation failed."
            )
        elif "intune" in msg_lower or "sccm" in msg_lower:
            reply = (
                "**Deployment Guidance:**\n\n"
                "- **Intune**: Packaging Agent generates `.intunewin` wrappers with Win32 App JSON manifests and PowerShell detection rules.\n"
                "- **SCCM/MECM**: Generates Script Installer deployment types with ALLUSERS=1 parameters and compliance rules."
            )
        else:
            reply = (
                f"Hello! I am your **APDA AI Packaging Assistant**.\n\n"
                "I can help you with:\n"
                "- 📦 Packaging silent switches & PSADT templates\n"
                "- 🎯 Context classification (System, User, Hybrid)\n"
                "- ❌ Error code lookups (e.g. 1603, 1618, 0x87D1041C)\n"
                "- 🚀 Intune and SCCM deployment options"
            )

        return {
            "agent": self.name,
            "status": "SUCCESS",
            "reply": reply
        }

chatbot_agent = ChatbotAgent()
