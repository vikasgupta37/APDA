from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List, Dict, Any, Optional
from ..models.input_metadata import ApplicationMetadata
from ..models.decision_output import ContextDecisionOutput
from ..agent.context_decision_agent import ContextDecisionAgent
from ..services.decision_service import ContextDecisionService

router = APIRouter(prefix="/api/v1", tags=["Context Decision Agent"])

def get_agent() -> ContextDecisionAgent:
    return ContextDecisionAgent()

@router.post("/context-decision", response_model=ContextDecisionOutput, summary="Determine Deployment Context")
async def evaluate_context(
    metadata: ApplicationMetadata,
    user: Optional[str] = Query(default="System", description="User or service triggering request"),
    agent: ContextDecisionAgent = Depends(get_agent)
):
    """
    Evaluates application installer metadata and determines deployment context (System, User, Hybrid).
    Returns structured JSON strategy, detection, and assignment recommendations.
    """
    try:
        result = agent.process(metadata, user=user)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error evaluating context decision: {str(e)}")

@router.get("/context-decision/logs", response_model=List[Dict[str, Any]], summary="Get APDA Memory Engine Audit Logs")
async def get_audit_logs(
    limit: int = Query(default=50, ge=1, le=500, description="Max log records to return"),
    app_name: Optional[str] = Query(default=None, description="Filter logs by application name"),
    agent: ContextDecisionAgent = Depends(get_agent)
):
    """Retrieves decision log records stored in the APDA Memory Engine database."""
    try:
        repo = agent.service.memory_repository
        if app_name:
            return repo.search_decisions_by_app(app_name)
        return repo.get_recent_decisions(limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching audit logs: {str(e)}")

@router.get("/health", summary="Health Check")
async def health_check():
    """Health check endpoint for Context Decision Agent microservice."""
    return {
        "status": "healthy",
        "agent": "ContextDecisionAgent",
        "version": "1.0.0"
    }
