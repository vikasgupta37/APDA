from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

class UserIdentity(BaseModel):
    """User Identity model for Entra ID RBAC."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    displayName: str = Field(..., alias="display_name")
    email: str
    role: str
    permissions: List[str] = Field(default_factory=list)

class SessionToken(BaseModel):
    """Active user RBAC session."""
    user: UserIdentity
    token: str
    expiresAt: str = Field(..., alias="expires_at")
