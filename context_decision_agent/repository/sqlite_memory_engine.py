import sqlite3
import json
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from .base_repository import AbstractMemoryEngineRepository
from ..logging.logger import logger

class SQLiteMemoryEngineRepository(AbstractMemoryEngineRepository):
    """SQLite implementation of APDA Memory Engine database repository."""

    def __init__(self, db_path: str = "apda_memory.db"):
        self.db_path = db_path
        self._init_db()

    def _get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        """Initializes database schema if not present."""
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS context_decision_logs (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        application TEXT NOT NULL,
                        timestamp TEXT NOT NULL,
                        decision TEXT NOT NULL,
                        reason TEXT NOT NULL,
                        confidence REAL NOT NULL,
                        risk TEXT NOT NULL,
                        agent_name TEXT NOT NULL,
                        user TEXT NOT NULL,
                        metadata_json TEXT
                    )
                """)
                conn.commit()
                logger.info(f"APDA Memory Engine SQLite initialized at {self.db_path}")
        except Exception as e:
            logger.error(f"Failed to initialize APDA Memory Engine SQLite DB: {e}")
            raise e

    def log_decision(
        self,
        application: str,
        decision: str,
        reason: str,
        confidence: float,
        risk: str,
        agent_name: str = "ContextDecisionAgent",
        user: str = "System",
        metadata_json: Optional[str] = None
    ) -> int:
        """Inserts audit log record into SQLite APDA Memory Engine."""
        timestamp = datetime.now(timezone.utc).isoformat()
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    INSERT INTO context_decision_logs
                    (application, timestamp, decision, reason, confidence, risk, agent_name, user, metadata_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (application, timestamp, decision, reason, confidence, risk, agent_name, user, metadata_json))
                conn.commit()
                log_id = cursor.lastrowid
                logger.info(f"Decision logged to Memory Engine DB [ID={log_id}, App={application}, Decision={decision}]")
                return log_id
        except Exception as e:
            logger.error(f"Error logging decision to Memory Engine DB: {e}")
            return -1

    def get_recent_decisions(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Retrieves recent decision audit records."""
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT id, application, timestamp, decision, reason, confidence, risk, agent_name, user, metadata_json
                    FROM context_decision_logs
                    ORDER BY id DESC
                    LIMIT ?
                """, (limit,))
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except Exception as e:
            logger.error(f"Error fetching decisions from Memory Engine DB: {e}")
            return []

    def search_decisions_by_app(self, app_name: str) -> List[Dict[str, Any]]:
        """Searches decision records matching app_name."""
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT id, application, timestamp, decision, reason, confidence, risk, agent_name, user, metadata_json
                    FROM context_decision_logs
                    WHERE application LIKE ?
                    ORDER BY id DESC
                """, (f"%{app_name}%",))
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except Exception as e:
            logger.error(f"Error searching decisions in Memory Engine DB: {e}")
            return []
