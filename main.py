"""
APDA Platform Entrypoint.
Run CLI or launch Streamlit dashboard.
"""

import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).parent))

from apda.cli.main import main as cli_main

if __name__ == "__main__":
    cli_main()
