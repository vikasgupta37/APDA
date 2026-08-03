# APDA Context Decision Agent — Sequence Diagram

The sequence diagram below shows how the Context Decision Agent receives installer metadata from the Source Validation Agent, evaluates rules, stores audit logs in the APDA Memory Engine, and forwards structured strategy outputs to the Packaging Agent.

```mermaid
sequenceDiagram
    autonumber
    actor PackagingEngineer as Enterprise Packaging SME
    participant AnalyzerAgent as Analyzer Agent
    participant ValidationAgent as Source Validation Agent
    participant ContextAgent as Context Decision Agent
    participant RulesEngine as Configuration Rules Engine
    participant DecisionService as Decision Service
    participant MemoryEngine as APDA Memory Engine (SQLite)
    participant PackagingAgent as Packaging Agent

    PackagingEngineer->>AnalyzerAgent: Submit App Source (MSI/EXE)
    AnalyzerAgent->>ValidationAgent: Validate Installer & Extract Metadata
    ValidationAgent->>ContextAgent: Process Metadata (AppName, Registry, Drivers, Services, ActiveSetup)
    
    ContextAgent->>DecisionService: determine_context(ApplicationMetadata)
    DecisionService->>RulesEngine: evaluate(metadata)
    
    loop Rule Priority Evaluation
        RulesEngine->>RulesEngine: Evaluate Driver, Service, ActiveSetup, Registry & Admin Rules
    end
    
    RulesEngine-->>DecisionService: Return (Context, Confidence, Risk, TriggeredRules)
    DecisionService->>DecisionService: Generate AI Explanation & Strategy Recommendations
    
    DecisionService->>MemoryEngine: log_decision(App, Context, Reason, Confidence, Risk)
    MemoryEngine-->>DecisionService: Return Audit Log ID
    
    DecisionService-->>ContextAgent: Return ContextDecisionOutput (JSON)
    ContextAgent-->>PackagingAgent: Forward ContextDecisionOutput (ALLUSERS=1 / Active Setup / Per-User)
    ContextAgent-->>PackagingEngineer: Render Enterprise Dashboard Card & Recommendations
```
