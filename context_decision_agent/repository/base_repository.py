from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional

class AbstractMemoryEngineRepository(ABC):
    """Abstract repository pattern interface for APDA Memory Engine database persistence."""

    @abstractmethod
    def log_decision(
        self,
        application: str,
        decision: str,
        reason: str,
        confidence: float,
        risk: str,
        agent_name: str = "ContextDecisionAgent",
        user: str = "System",
        metadata_json: Optional[str] = None
    ) -> int:
        """Stores decision record in memory engine database."""
        pass

    @abstractmethod
    def get_recent_decisions(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Retrieves recent decision records."""
        pass

    @abstractmethod
    def search_decisions_by_app(self, app_name: str) -> List[Dict[str, Any]]:
        """Searches decision records by application name."""
        pass
