from abc import ABC, abstractmethod
from ..models.input_metadata import ApplicationMetadata
from ..models.entities import RuleEvaluationResult

class AbstractRule(ABC):
    """Abstract Base Class for Context Decision Rules (SOLID Open-Closed & Dependency Inversion Principles)."""

    @property
    @abstractmethod
    def rule_id(self) -> str:
        pass

    @property
    @abstractmethod
    def name(self) -> str:
        pass

    @property
    @abstractmethod
    def priority(self) -> int:
        pass

    @property
    @abstractmethod
    def target_context(self) -> str:
        """Target deployment context: 'System', 'User', or 'Hybrid'."""
        pass

    @property
    @abstractmethod
    def is_override(self) -> bool:
        """Whether triggering this rule forces an override of context."""
        pass

    @abstractmethod
    def evaluate(self, metadata: ApplicationMetadata) -> RuleEvaluationResult:
        """Evaluates incoming application metadata against business criteria."""
        pass
