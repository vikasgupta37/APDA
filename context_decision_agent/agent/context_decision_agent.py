from typing import Dict, Any, Union
from ..models.input_metadata import ApplicationMetadata
from ..models.decision_output import ContextDecisionOutput
from ..services.decision_service import ContextDecisionService
from ..logging.logger import logger

class ContextDecisionAgent:
    """
    APDA Context Decision Agent.
    Determines deployment context (System, User, Hybrid) for applications prior to packaging stage.
    """

    def __init__(self, decision_service: ContextDecisionService = None):
        self.name = "ContextDecisionAgent"
        self.description = "Determines deployment context (System, User, Hybrid) based on installer indicators."
        self.service = decision_service or ContextDecisionService()

    def process(self, input_data: Union[Dict[str, Any], ApplicationMetadata], user: str = "System") -> ContextDecisionOutput:
        """
        Executes Context Decision workflow.
        Input: Dict or ApplicationMetadata
        Output: ContextDecisionOutput
        """
        if isinstance(input_data, dict):
            metadata = ApplicationMetadata(**input_data)
        else:
            metadata = input_data

        logger.info(f"ContextDecisionAgent processing input for: {metadata.appName}")
        return self.service.determine_context(metadata, user=user)

    def run(self, input_data: Union[Dict[str, Any], ApplicationMetadata], user: str = "System") -> Dict[str, Any]:
        """Convenience method returning raw JSON dictionary for pipeline integration."""
        output = self.process(input_data, user=user)
        return output.model_dump(by_alias=True)
