from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict, computed_field

class ActiveSetupDetails(BaseModel):
    """Details for Active Setup configuration when recommended."""
    component_guid: Optional[str] = Field(default=None, description="Unique Component GUID")
    version: Optional[str] = Field(default="1,0,0,0", description="Active Setup version string")
    stub_path: Optional[str] = Field(default=None, description="StubPath executable/script command")
    display_name: Optional[str] = Field(default=None, description="Active Setup Display Name")
    is_installed: Optional[int] = Field(default=1, description="IsInstalled DWORD value")
    registry_key: Optional[str] = Field(default=None, description="HKLM Active Setup Registry Location")
    user_config_script: Optional[str] = Field(default=None, description="User context configuration script path")
    uninstall_cleanup: Optional[str] = Field(default=None, description="Uninstall cleanup command for Active Setup")

class ContextDecisionOutput(BaseModel):
    """Structured JSON output for Context Decision Agent matching enterprise APDA specification."""
    model_config = ConfigDict(populate_by_name=True)

    agent: str = Field(default="Context Decision Agent", description="Agent Name")
    applicationName: str = Field(..., alias="application_name", description="Application Name")
    sourceValidationStatus: str = Field(default="Passed", alias="source_validation_status", description="Passed or Failed")
    context: str = Field(..., alias="context", description="System | User | Hybrid | Manual Review")
    confidence: float = Field(..., alias="confidence", description="Confidence score between 0.0 and 1.0")
    decisionReason: List[str] = Field(default_factory=list, alias="decision_reason", description="Structured decision reasons")
    deploymentScope: str = Field(default="Device", alias="deployment_scope", description="Device | User | Device and User | Undetermined")
    executionContext: str = Field(default="Local System", alias="execution_context", description="Local System | Logged-on User | System with User Configuration | Undetermined")
    intuneInstallBehavior: str = Field(default="System", alias="intune_install_behavior", description="System | User | Undetermined")
    sccmInstallationBehavior: str = Field(default="Install for System", alias="sccm_installation_behavior", description="SCCM install behavior string")
    installationLocation: str = Field(default="", alias="installation_location", description="Installation target directory")
    machineRegistryHive: str = Field(default="HKLM", alias="machine_registry_hive", description="HKLM | Not Applicable | Undetermined")
    userRegistryHive: str = Field(default="Not Applicable", alias="user_registry_hive", description="HKCU | Not Applicable | Undetermined")
    requiresAdminPrivileges: bool = Field(default=False, alias="requires_admin_privileges", description="Whether administrative privileges are required")
    installsService: bool = Field(default=False, alias="installs_service", description="Whether Windows Services are installed")
    installsDriver: bool = Field(default=False, alias="installs_driver", description="Whether drivers are installed")
    requiresUserProfileConfiguration: bool = Field(default=False, alias="requires_user_profile_configuration", description="Whether user profile config is required")
    activeSetupRequired: bool = Field(default=False, alias="active_setup_required", description="Whether Active Setup is required")
    activeSetupDetails: Optional[ActiveSetupDetails] = Field(default=None, alias="active_setup_details", description="Active Setup configuration details")
    recommendedUserConfigurationMethod: str = Field(default="None", alias="recommended_user_configuration_method", description="User configuration method")
    packagingInstructions: List[str] = Field(default_factory=list, alias="packaging_instructions", description="Packaging switches & instructions")
    validationNotes: List[str] = Field(default_factory=list, alias="validation_notes", description="Validation findings & notes")
    continuePipeline: bool = Field(default=True, alias="continue_pipeline", description="Pipeline continuation flag")
    nextAgent: str = Field(default="Packaging Agent", alias="next_agent", description="Next agent in APDA pipeline")
    
    # Backward Compatibility Computed Properties
    @computed_field
    @property
    def deployment_context(self) -> str:
        return self.context

    @computed_field
    @property
    def confidence_score(self) -> float:
        return self.confidence

    @computed_field
    @property
    def confidence_percentage(self) -> str:
        return f"{int(self.confidence * 100)}%"

    @computed_field
    @property
    def risk_level(self) -> str:
        if not self.continuePipeline:
            return "Critical" if self.sourceValidationStatus != "Passed" else "High"
        if self.installsDriver or self.context == "Manual Review":
            return "High"
        if self.installsService or self.activeSetupRequired or self.context == "Hybrid":
            return "Medium"
        return "Low"

    @computed_field
    @property
    def reason(self) -> str:
        return "\n".join(self.decisionReason)

    @computed_field
    @property
    def packaging_strategy(self) -> str:
        return ", ".join(self.packagingInstructions) if self.packagingInstructions else ("ALLUSERS=1" if self.context == "System" else "Per-user")

    @computed_field
    @property
    def deployment_recommendation(self) -> str:
        return f"Scope: {self.deploymentScope} | Exec: {self.executionContext} | Intune: {self.intuneInstallBehavior} | SCCM: {self.sccmInstallationBehavior}"

    @computed_field
    @property
    def detection_method(self) -> str:
        return f"Primary Hive: {self.machineRegistryHive} | Path: {self.installationLocation}"

    @computed_field
    @property
    def assignment_recommendation(self) -> str:
        return self.deploymentScope

    @computed_field
    @property
    def administrator_required(self) -> bool:
        return self.requiresAdminPrivileges

    @computed_field
    @property
    def recommended_registry_detection(self) -> str:
        return f"{self.machineRegistryHive}\\SOFTWARE\\App" if self.machineRegistryHive != "Not Applicable" else f"{self.userRegistryHive}\\SOFTWARE\\App"

    @computed_field
    @property
    def recommended_file_detection(self) -> str:
        return self.installationLocation or "%ProgramFiles%\\App\\App.exe"


