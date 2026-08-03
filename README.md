# APDA — AI Packaging & Deployment Automation Platform

**Enterprise Python Multi-Agent Packaging & Deployment Intelligence Engine**

---

## ⚡ Overview

APDA is a 100% pure Python enterprise automation platform designed to streamline, classify, package, deploy, and auto-remediate software applications for Microsoft Intune and SCCM/MECM enterprise environments.

It features:
- **Central MCP (Model Context Protocol) Server**: Orchestration, priority job queue, event bus, circuit breaker pattern, and health monitoring.
- **Self-Learning SQLite Memory Engine**: Execution run history, automated pattern learning, and optimization insights.
- **Entra ID RBAC Engine**: Role-based access control (Packaging SME, Security Lead, Administrator).
- **8 Pure Python AI Agents**:
  1. `Analyzer Agent` (Installer binary analysis)
  2. `Context Decision Agent` (System, User, Hybrid, Manual Review classification with Rules Engine)
  3. `Packaging Agent` (PSADT wrappers, Win32 commands, silent switches)
  4. `Deployment Agent` (Intune Win32 app JSON & SCCM deployment manifests)
  5. `Remediation Agent` (Auto-remediation of MSI 1603, locked files, process conflicts)
  6. `Troubleshooter Agent` (Log diagnostics & error code parsing)
  7. `Monitoring Agent` (Agent telemetry & health metrics)
  8. `Chatbot Agent` (Interactive natural language AI assistant)

---

## 🚀 Quick Start

### 1. Run Unit Test Suite

```bash
pytest tests/ context_decision_agent/tests/ -v
```

### 2. Launch Streamlit Enterprise Control Center

```bash
streamlit run apda/ui/streamlit_app.py
```

### 3. Launch FastAPI REST Service

```bash
uvicorn apda.api.main:app --reload --port 8000
```

### 4. Use APDA Command Line Interface (CLI)

```bash
python main.py run-pipeline --app "Google Chrome"
python main.py status
python main.py insights
```
