import pytest
from apda.server.memory_engine import MemoryEngine

def test_memory_engine_record_and_insights(tmp_path):
    db_file = str(tmp_path / "test_memory.db")
    engine = MemoryEngine(db_path=db_file)
    
    engine.record_run({
        "app_name": "Google Chrome",
        "status": "SUCCESS",
        "context": "System",
        "confidence": 0.98
    })

    runs = engine.get_recent_runs(limit=10)
    assert len(runs) == 1
    assert runs[0]["app_name"] == "Google Chrome"

    insights = engine.get_insights()
    assert insights["total_runs"] == 1
    assert insights["successful_runs"] == 1
