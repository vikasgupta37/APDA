import pytest
from apda.server.rbac_engine import RBACEngine

def test_rbac_authentication():
    engine = RBACEngine()
    users = engine.get_users()
    assert len(users) >= 3

    session = engine.authenticate(users[0]["id"])
    assert session.user.displayName == users[0]["displayName"]
    assert session.token is not None
    
    val = engine.validate_session(session.token)
    assert val is not None
    assert val.user.id == users[0]["id"]
