import os
import yaml
from pathlib import Path
from typing import Dict, Any

class Settings:
    """Application Settings and Configuration Loader."""
    def __init__(self, config_path: str = None):
        if not config_path:
            config_path = os.path.join(Path(__file__).parent, "rules.yaml")
        self.config_path = config_path
        self.rules_config: Dict[str, Any] = self._load_config()
        self.db_path: str = os.getenv("APDA_DB_PATH", os.path.join(Path(__file__).parent.parent, "apda_memory.db"))
        self.agent_name: str = "ContextDecisionAgent"

    def _load_config(self) -> Dict[str, Any]:
        if os.path.exists(self.config_path):
            with open(self.config_path, "r", encoding="utf-8") as f:
                return yaml.safe_load(f) or {}
        return {}

settings = Settings()
