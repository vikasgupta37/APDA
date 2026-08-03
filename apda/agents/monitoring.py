"""
APDA Monitoring Agent.
Tracks agent telemetry, system performance, and pipeline metrics.
"""

from typing import Dict, Any
from .base_agent import BaseAgent
from ..server.mcp_server import mcp_server

class MonitoringAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Monitoring Agent", description="Monitors platform agent health, response latency, and circuit breaker status.")

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        metrics = mcp_server.get_status()
        return {
            "agent": self.name,
            "status": "SUCCESS",
            "telemetry": metrics
        }

monitoring_agent = MonitoringAgent()
