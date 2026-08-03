"""
APDA Entra ID Role-Based Access Control (RBAC) Engine.
Manages enterprise roles, permissions, user authentication, and session tokens.
"""

import uuid
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, List, Optional
from ..models.rbac import UserIdentity, SessionToken
from .memory_engine import memory_engine

ROLES: Dict[str, Dict[str, Any]] = {
    "packaging_sme": {
        "id": "packaging_sme",
        "displayName": "Packaging SME",
        "color": "#3b82f6",
        "permissions": ["view_dashboard", "view_pipeline", "run_pipeline", "view_packages", "view_knowledgebase", "view_errorcodes", "view_mcp", "view_remediation"]
    },
    "security_lead": {
        "id": "security_lead",
        "displayName": "Security Lead",
        "color": "#ef4444",
        "permissions": ["view_dashboard", "view_pipeline", "view_packages", "view_mcp", "view_remediation", "approve_security"]
    },
    "admin": {
        "id": "admin",
        "displayName": "System Administrator",
        "color": "#8b5cf6",
        "permissions": ["*"]
    }
}

USERS: List[Dict[str, Any]] = [
    {
        "id": "usr_sme_01",
        "displayName": "Vikas Gupta",
        "email": "vikas.gupta@enterprise.com",
        "role": "packaging_sme",
        "avatar": "VG"
    },
    {
        "id": "usr_sec_01",
        "displayName": "Sarah Jenkins",
        "email": "s.jenkins@enterprise.com",
        "role": "security_lead",
        "avatar": "SJ"
    },
    {
        "id": "usr_admin_01",
        "displayName": "Admin Lead",
        "email": "admin@enterprise.com",
        "role": "admin",
        "avatar": "AD"
    }
]

class RBACEngine:
    """RBAC Authentication and Session Management Engine."""

    def __init__(self):
        self.active_sessions: Dict[str, SessionToken] = {}

    def get_users(self) -> List[Dict[str, Any]]:
        return USERS

    def get_roles(self) -> Dict[str, Dict[str, Any]]:
        return ROLES

    def authenticate(self, user_id: str) -> SessionToken:
        user_data = next((u for u in USERS if u["id"] == user_id), USERS[0])
        role_info = ROLES.get(user_data["role"], ROLES["packaging_sme"])
        
        user_obj = UserIdentity(
            id=user_data["id"],
            display_name=user_data["displayName"],
            email=user_data["email"],
            role=user_data["role"],
            permissions=role_info["permissions"]
        )
        
        token = str(uuid.uuid4())
        expires = (datetime.now(timezone.utc) + timedelta(hours=8)).isoformat()
        
        session = SessionToken(
            user=user_obj,
            token=token,
            expires_at=expires
        )
        self.active_sessions[token] = session
        memory_engine.audit("ENTRA_ID_LOGIN", f"User '{user_obj.displayName}' logged in as {role_info['displayName']}", user=user_obj.displayName)
        return session

    def validate_session(self, token: str) -> Optional[SessionToken]:
        return self.active_sessions.get(token)

rbac_engine = RBACEngine()
