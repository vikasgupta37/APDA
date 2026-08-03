# APDA — Context Decision Agent Architecture Diagram

This document presents the high-level system architecture and data flow of the **Context Decision Agent** within the **AI Packaging & Deployment Automation (APDA)** ecosystem.

---

## 1. High-Level APDA Agent Pipeline Architecture

```mermaid
flowchart TD
    subgraph Upstream ["Upstream Agents"]
        AA["🔍 Analyzer Agent"]
        SVA["🛡️ Source Validation Agent"]
    end

    subgraph CDA ["⚡ Context Decision Agent Core"]
        direction TB
        subgraph API_UI ["Interface Layer"]
            API["🚀 FastAPI Microservice<br/>(/api/v1/context-decision)"]
            UI["💳 Streamlit Enterprise Dashboard Card"]
        end

        subgraph Ingestion ["Input Validation"]
            PM["📋 Pydantic ApplicationMetadata"]
        end

        subgraph CoreEngine ["Decision Engine"]
            DS["🧠 ContextDecisionService"]
            EG["💡 ExplanationGenerator"]
            
            subgraph RulesEngine ["Configuration-Driven Rules Engine (SOLID OCP)"]
                RE["⚙️ RulesEngine Evaluator"]
                R1["R001: Driver Rule (P:100, System)"]
                R2["R002: Service Rule (P:90, System)"]
                R3["R003: Active Setup Rule (P:85, Hybrid)"]
                R4["R004: Dual Registry Rule (P:80, Hybrid)"]
                R5["R005: AppData Only Rule (P:75, User)"]
                R6["R006: Admin Required Rule (P:60, System)"]
                R7["R007: Program Files Rule (P:50, System)"]
            end
        end

        subgraph Persistence ["Persistence Layer (SOLID DIP)"]
            REPO["Interface: AbstractMemoryEngineRepository"]
            SQL["💾 SQLiteMemoryEngineRepository<br/>(apda_memory.db)"]
        end
    end

    subgraph Downstream ["Downstream Operations"]
        PA["📦 Packaging Agent<br/>(ALLUSERS=1 / Active Setup / Per-User)"]
        NA["🔔 Notification Agent<br/>(If Validation / Decision Fails)"]
    end

    AA --> SVA
    SVA -->|Installer Metadata Payload| API
    SVA -->|Manual / Interactive Test| UI
    
    API --> PM
    UI --> PM
    PM --> DS
    
    DS --> RE
    RE --> R1
    RE --> R2
    RE --> R3
    RE --> R4
    RE --> R5
    RE --> R6
    RE --> R7
    
    RE -- Rule Evaluation Results --> DS
    DS --> EG
    EG -- AI Rationale & Strategies --> DS
    
    DS --> REPO
    REPO --> SQL
    
    DS -->|ContextDecisionOutput JSON| PA
    DS -.->|Validation / High Risk Alert| NA
```

---

## 2. Component Layering & Data Flow

```mermaid
graph LR
    subgraph DataInput ["1. Input Metadata"]
        A1["AppName"]
        A2["Installer Type / Framework"]
        A3["HKLM & HKCU Changes"]
        A4["Drivers & Services"]
        A5["Active Setup Flag"]
    end

    subgraph Processing ["2. Processing Pipeline"]
        B1["Pydantic Ingestion"]
        B2["Rules Engine Evaluation"]
        B3["Confidence & Risk Scoring"]
        B4["AI Explanation Generation"]
    end

    subgraph Storage ["3. Memory Engine"]
        C1["SQLite Audit Logs"]
        C2["Timestamp & User Context"]
    end

    subgraph Output ["4. Strategy Output"]
        D1["Deployment Context: System | User | Hybrid"]
        D2["Packaging Strategy: ALLUSERS=1 / Active Setup"]
        D3["Detection Method & Assignment Rec"]
    end

    DataInput --> Processing
    Processing --> Storage
    Processing --> Output
```
