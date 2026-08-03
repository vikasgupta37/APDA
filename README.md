# APDA — AI Packaging & Deployment Automation Platform

<p align="center">
  <img src="logo.jpg" alt="APDA Official Logo" width="180" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.4);" />
</p>

<p align="center">
  <b>Enterprise 100% Pure Python Multi-Agent Packaging & Deployment Intelligence Platform</b>
</p>

---

## 📐 Platform Architecture Diagram

![APDA System Architecture Diagram](architecture_diagram.png)

---

## ⚡ Project Directory & Folder Structure

```
c:\MY PROJECT\APDA\
├── logo.jpg                             # Official APDA Brand Logo
├── architecture_diagram.png             # High-Level Architecture Diagram
├── main.py                              # Application Entrypoint & CLI Runner
├── requirements.txt                     # Python Dependencies (FastAPI, Streamlit, Pydantic, PyYAML, Pytest)
├── README.md                            # Comprehensive Platform Documentation
├── .gitignore                           # Git Exclusion Rules
│
├── apda/                                # Core APDA Python Enterprise Package
│   ├── __init__.py                      # Package Initializer (v2.0.0)
│   │
│   ├── config/                          # Configuration & Structured Logging
│   │   ├── __init__.py
│   │   ├── logging.py                   # JSON Formatter & Structured Audit Logger
│   │   └── settings.py                  # Global Settings Loader
│   │
│   ├── data/                            # Enterprise Signature Repositories
│   │   ├── __init__.py
│   │   ├── app_database.py              # 20+ Enterprise Application Signatures (7-Zip, Chrome, Adobe, VS Code, etc.)
│   │   └── error_codes.py               # 50+ Windows Installer, Intune & SCCM Error Code Remediations
│   │
│   ├── models/                          # Pydantic Domain & API Models
│   │   ├── __init__.py
│   │   ├── installer_metadata.py        # Installer Metadata Schema
│   │   ├── context_decision.py          # Context Decision & Active Setup Output Schema
│   │   ├── packaging_output.py          # PSADT & Win32 Packaging Output Schema
│   │   ├── deployment_config.py         # Intune & SCCM Deployment Manifest Schema
│   │   ├── remediation.py               # Auto-Remediation Record Schema
│   │   └── rbac.py                      # Entra ID User & Session Token Schema
│   │
│   ├── server/                          # Enterprise Platform Servers & Engines
│   │   ├── __init__.py
│   │   ├── mcp_server.py                # Central MCP (Model Context Protocol) Server & Circuit Breakers
│   │   ├── memory_engine.py             # Self-Learning SQLite Persistent Memory Engine
│   │   └── rbac_engine.py               # Microsoft Entra ID Role-Based Access Control Engine
│   │
│   ├── agents/                          # 8 Enterprise AI Agents Suite
│   │   ├── __init__.py
│   │   ├── base_agent.py                # Abstract Agent Interface
│   │   ├── analyzer.py                  # Installer Analysis Agent
│   │   ├── context_decision.py          # Context Decision Agent Wrapper
│   │   ├── packaging.py                 # PSADT Wrapper & Silent Switch Builder Agent
│   │   ├── deployment.py                # Intune Win32 & SCCM Deployment Manifest Agent
│   │   ├── remediation.py               # Diagnostic & Auto-Remediation Agent
│   │   ├── troubleshooter.py            # Verbose Log File Diagnostic Agent
│   │   ├── monitoring.py                # Agent Telemetry & Health Monitoring Agent
│   │   └── chatbot.py                   # Natural Language AI Assistant Agent
│   │
│   ├── api/                             # FastAPI Microservice REST API
│   │   ├── __init__.py
│   │   ├── main.py                      # FastAPI Application Entrypoint & CORS Middleware
│   │   └── routes.py                    # REST Route Handlers for Pipeline, Agents, MCP & Memory
│   │
│   ├── cli/                             # Command Line Interface (CLI) Tool
│   │   ├── __init__.py
│   │   └── main.py                      # Terminal Argument Parser & Pipeline Runner
│   │
│   └── ui/                              # Streamlit Enterprise Control Center UI
│       ├── __init__.py
│       └── streamlit_app.py             # Multi-Tab Web Application & Control Dashboard
│
├── context_decision_agent/              # Standalone Context Decision Microservice
│   ├── __init__.py
│   ├── README.md                        # Microservice Documentation
│   ├── requirements.txt
│   ├── agent/                           # Agent Orchestrator
│   ├── api/                             # FastAPI Routes & Main App
│   ├── config/                          # YAML Rules Configuration & Loader (`rules.yaml`)
│   ├── docs/                            # Architecture & Class Diagrams
│   ├── logging/                         # Structured Logger
│   ├── models/                          # Pydantic Schemas & Domain Entities
│   ├── repository/                      # SQLite Repository Pattern
│   ├── rules/                           # Config-Driven Rules Engine & Business Priority Rules
│   ├── samples/                         # Input/Output Sample JSON Payloads
│   ├── services/                        # Context Decision Service & AI Explanation Generator
│   ├── tests/                           # Unit Tests
│   └── ui/                              # Streamlit Dashboard Card
│
└── tests/                               # Comprehensive Platform Unit Test Suite
    ├── __init__.py
    ├── test_agents.py                   # 8 AI Agents Integration Tests
    ├── test_api.py                      # FastAPI Endpoint Integration Tests
    ├── test_mcp_server.py               # Central MCP Server & Job Queue Tests
    ├── test_memory_engine.py            # SQLite Memory Engine & Insights Tests
    └── test_rbac.py                     # Entra ID RBAC Session Tests
```

---

## 🤖 AI Agents Suite Overview

| Agent Name | Description | Key Capabilities |
| --- | --- | --- |
| **🔍 Analyzer Agent** | Installer Binary Analysis | Extracts installer framework (WiX, Inno Setup, InstallShield, NSIS), architecture, registry hives, drivers, and services. |
| **🎯 Context Decision Agent** | Context Classification Engine | Classifies applications into **System**, **User**, **Hybrid**, or **Manual Review** using a configuration-driven Rules Engine and Source Validation preconditions. |
| **📦 Packaging Agent** | Wrapper & Script Generator | Builds PowerShell App Deployment Toolkit (PSADT v3.8.4) scripts, silent switches (`/qn`, `/S`), and `.intunewin` packaging instructions. |
| **🚀 Deployment Agent** | Intune & SCCM Configuration | Generates Intune Win32 app JSON schemas, SCCM Application deployment manifests, PowerShell detection rules, and return codes. |
| **🛡️ Remediation Agent** | Auto-Remediation Engine | Identifies failure root causes (MSI Error 1603, 1618, pending reboot, locked files) and executes automated resolution steps. |
| **🔎 Troubleshooter Agent** | Log Diagnostic Parser | Parses MSI verbose log files and Intune IME logs, identifying specific error line numbers and recommended fixes. |
| **📊 Monitoring Agent** | Telemetry & Health Tracker | Tracks agent response latencies, execution metrics, circuit breaker states, and server health. |
| **💬 Chatbot Agent** | AI Assistant Advisor | Natural language conversational advisor for error code lookups, packaging recommendations, and deployment strategy queries. |

---

## 🚀 Quick Start & Usage

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Run Full Automated Unit Test Suite (32/32 Passing)

```bash
pytest tests/ context_decision_agent/tests/ -v
```

### 3. Launch Streamlit Enterprise Control Center

```bash
streamlit run apda/ui/streamlit_app.py
```

### 4. Launch FastAPI REST Service

```bash
uvicorn apda.api.main:app --reload --port 8000
```
- Open Swagger API Documentation: `http://localhost:8000/docs`

### 5. Run Command Line Interface (CLI)

```bash
python main.py run-pipeline --app "Google Chrome"
python main.py status
python main.py insights
```

---

## 📜 License & Compliance

Developed for Enterprise Application Packaging & Deployment Automation (APDA). Compliant with Microsoft Intune Win32 App, SCCM/MECM, PSADT, and Windows Installer standards.
