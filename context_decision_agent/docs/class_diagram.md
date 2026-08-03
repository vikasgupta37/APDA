# APDA Context Decision Agent — Class Diagram

The class diagram below illustrates the SOLID object-oriented architecture, dependency injection, and repository pattern employed by the Context Decision Agent.

```mermaid
classDiagram
    class ContextDecisionAgent {
        +string name
        +string description
        +ContextDecisionService service
        +process(input_data, user) ContextDecisionOutput
        +run(input_data, user) dict
    }

    class ContextDecisionService {
        +RulesEngine rules_engine
        +AbstractMemoryEngineRepository memory_repository
        +determine_context(metadata, user) ContextDecisionOutput
    }

    class RulesEngine {
        +List~AbstractRule~ rules
        +evaluate(metadata) Tuple~str, float, str, List~RuleEvaluationResult~~
    }

    class AbstractRule {
        <<abstract>>
        +string rule_id*
        +string name*
        +int priority*
        +string target_context*
        +bool is_override*
        +evaluate(metadata)* RuleEvaluationResult
    }

    class DriverRule {
        +evaluate(metadata) RuleEvaluationResult
    }
    class ServiceRule {
        +evaluate(metadata) RuleEvaluationResult
    }
    class ActiveSetupRule {
        +evaluate(metadata) RuleEvaluationResult
    }
    class DualHiveRegistryRule {
        +evaluate(metadata) RuleEvaluationResult
    }
    class AppDataOnlyRule {
        +evaluate(metadata) RuleEvaluationResult
    }
    class AdminRightsRule {
        +evaluate(metadata) RuleEvaluationResult
    }
    class ProgramFilesRule {
        +evaluate(metadata) RuleEvaluationResult
    }

    class AbstractMemoryEngineRepository {
        <<interface>>
        +log_decision(...)* int
        +get_recent_decisions(...)* List~dict~
        +search_decisions_by_app(...)* List~dict~
    }

    class SQLiteMemoryEngineRepository {
        +string db_path
        +log_decision(...) int
        +get_recent_decisions(...) List~dict~
        +search_decisions_by_app(...) List~dict~
    }

    class ApplicationMetadata {
        +string appName
        +string installerType
        +bool requiresAdmin
        +bool hklmChanges
        +bool hkcuChanges
        +bool appDataChanges
        +bool activeSetupDetected
        +has_drivers() bool
        +has_services() bool
        +targets_program_files() bool
    }

    class ContextDecisionOutput {
        +string applicationName
        +string deploymentContext
        +float confidenceScore
        +string confidencePercentage
        +string riskLevel
        +string reason
        +string packagingStrategy
        +string deploymentRecommendation
        +string detectionMethod
        +string assignmentRecommendation
        +bool activeSetupRequired
        +bool administratorRequired
        +string recommendedRegistryDetection
        +string recommendedFileDetection
    }

    ContextDecisionAgent --> ContextDecisionService
    ContextDecisionService --> RulesEngine
    ContextDecisionService --> AbstractMemoryEngineRepository
    SQLiteMemoryEngineRepository ..|> AbstractMemoryEngineRepository
    RulesEngine o-- AbstractRule
    DriverRule --|> AbstractRule
    ServiceRule --|> AbstractRule
    ActiveSetupRule --|> AbstractRule
    DualHiveRegistryRule --|> AbstractRule
    AppDataOnlyRule --|> AbstractRule
    AdminRightsRule --|> AbstractRule
    ProgramFilesRule --|> AbstractRule
    ContextDecisionService ..> ApplicationMetadata
    ContextDecisionService ..> ContextDecisionOutput
```
