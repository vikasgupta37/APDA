"""
APDA Context Decision Agent.
Integrates ContextDecisionService and RulesEngine into unified APDA agent suite.
"""

from typing import Dict, Any, Union
from .base_agent import BaseAgent
from ..models.installer_metadata import InstallerMetadata
from ..models.context_decision import ContextDecisionOutput
from context_decision_agent.agent.context_decision_agent import ContextDecisionAgent as CoreContextAgent

class ContextDecisionAgentWrapper(BaseAgent):
    def __init__(self):
        super().__init__(name="Context Decision Agent", description="Determines deployment context (System, User, Hybrid, Manual Review).")
        self.core_agent = CoreContextAgent()

    def run(self, input_data: Union[Dict[str, Any], InstallerMetadata]) -> Dict[str, Any]:
        if isinstance(input_data, dict) and "metadata" in input_data:
            data_payload = input_data["metadata"]
        else:
            data_payload = input_data

        output = self.core_agent.run(data_payload)
        return {
            "agent": self.name,
            "status": "SUCCESS" if output.get("continue_pipeline", True) else "MANUAL_REVIEW",
            "decision": output
        }

context_decision_agent = ContextDecisionAgentWrapper()
