"""
APDA FastAPI Route Handlers.
Exposes REST endpoints for pipeline orchestration, individual agents, MCP Server, Memory Engine, and RBAC.
"""

from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List, Dict, Any, Optional

from ..models.installer_metadata import InstallerMetadata
from ..models.context_decision import ContextDecisionOutput
from ..models.packaging_output import PackagingOutput
from ..models.deployment_config import DeploymentConfig
from ..models.remediation import RemediationRecord

from ..agents.analyzer import analyzer_agent
from ..agents.context_decision import context_decision_agent
from ..agents.packaging import packaging_agent
from ..agents.deployment import deployment_agent
from ..agents.remediation import remediation_agent
from ..agents.troubleshooter import troubleshooter_agent
from ..agents.monitoring import monitoring_agent
from ..agents.chatbot import chatbot_agent

from ..server.mcp_server import mcp_server
from ..server.memory_engine import memory_engine
from ..server.rbac_engine import rbac_engine

router = APIRouter(prefix="/api/v2", tags=["APDA Platform API"])

@router.get("/health", summary="Health Check")
async def health_check():
    return {"status": "healthy", "platform": "APDA Python Engine", "version": "2.0.0"}

@router.post("/pipeline/run", summary="Run Full APDA Multi-Agent Pipeline")
async def run_pipeline(payload: Dict[str, Any]):
    app_name = payload.get("application_name", payload.get("appName", "7-Zip"))
    
    # Step 1: Analyzer
    analyzer_res = analyzer_agent.run(payload)
    
    # Step 2: Context Decision
    context_res = context_decision_agent.run(analyzer_res)
    decision = context_res.get("decision", {})
    
    # Step 3: Packaging
    packaging_res = packaging_agent.run(decision)
    
    # Step 4: Deployment
    deployment_res = deployment_agent.run(packaging_res)
    
    # Log to Memory Engine
    memory_engine.record_run({
        "app_name": app_name,
        "status": "SUCCESS" if decision.get("continue_pipeline", True) else "MANUAL_REVIEW",
        "context": decision.get("context", "System"),
        "confidence": decision.get("confidence", 0.95),
        "risk_level": decision.get("risk_level", "Low"),
        "steps_completed": 4
    })
    
    return {
        "pipeline_status": "SUCCESS",
        "application_name": app_name,
        "analyzer": analyzer_res,
        "context_decision": context_res,
        "packaging": packaging_res,
        "deployment": deployment_res
    }

@router.post("/context-decision", response_model=ContextDecisionOutput, summary="Determine Context Decision")
async def context_decision(metadata: Dict[str, Any]):
    res = context_decision_agent.run(metadata)
    return res["decision"]

@router.post("/chatbot/message", summary="Send AI Assistant Chat Message")
async def chatbot_message(payload: Dict[str, Any]):
    return chatbot_agent.run(payload)

@router.get("/mcp/status", summary="Get Central MCP Server Telemetry")
async def mcp_status():
    return mcp_server.get_status()

@router.get("/memory/insights", summary="Get Self-Learning Memory Engine Insights")
async def memory_insights():
    return memory_engine.get_insights()

@router.get("/memory/runs", summary="Get Pipeline Run History")
async def memory_runs(limit: int = Query(default=50)):
    return memory_engine.get_recent_runs(limit=limit)

@router.get("/rbac/users", summary="Get Entra ID RBAC Users")
async def rbac_users():
    return rbac_engine.get_users()
