import os
from pathlib import Path

class Settings:
    """APDA Application Settings."""
    def __init__(self):
        self.base_dir = Path(__file__).parent.parent.parent
        self.db_path = str(self.base_dir / "apda_memory.db")
        self.app_name = "APDA (AI Packaging & Deployment Automation)"
        self.version = "2.0.0"

settings = Settings()
