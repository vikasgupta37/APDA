"""
APDA Command Line Interface (CLI).
Command line utility for triggering pipeline runs, running individual agents, and querying memory logs.
"""

import sys
import json
import argparse
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from apda.agents.analyzer import analyzer_agent
from apda.agents.context_decision import context_decision_agent
from apda.agents.packaging import packaging_agent
from apda.agents.deployment import deployment_agent
from apda.server.memory_engine import memory_engine
from apda.server.mcp_server import mcp_server

def main():
    parser = argparse.ArgumentParser(description="APDA — AI Packaging & Deployment Automation CLI")
    subparsers = parser.add_subparsers(dest="command", help="Sub-command help")

    # Pipeline command
    pipeline_parser = subparsers.add_parser("run-pipeline", help="Run full packaging pipeline for an application")
    pipeline_parser.add_argument("--app", type=str, default="7-Zip", help="Application name")

    # Status command
    status_parser = subparsers.add_parser("status", help="Get Central MCP Server status")

    # Insights command
    insights_parser = subparsers.add_parser("insights", help="Get Memory Engine insights")

    args = parser.parse_args()

    if args.command == "run-pipeline":
        print(f"🚀 Running APDA Pipeline for application: {args.app}")
        analysis = analyzer_agent.run({"application_name": args.app})
        context = context_decision_agent.run(analysis)
        packaging = packaging_agent.run(context.get("decision", {}))
        deployment = deployment_agent.run(packaging.get("package", {}))
        result = {
            "application": args.app,
            "context_decision": context.get("decision", {}).get("context"),
            "confidence": context.get("decision", {}).get("confidence"),
            "packaging_type": packaging.get("package", {}).get("package_type"),
            "status": "SUCCESS"
        }
        print(json.dumps(result, indent=2))
    elif args.command == "status":
        print(json.dumps(mcp_server.get_status(), indent=2))
    elif args.command == "insights":
        print(json.dumps(memory_engine.get_insights(), indent=2))
    else:
        parser.print_help()

if __name__ == "__main__":
    main()
