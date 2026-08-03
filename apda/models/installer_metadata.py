from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, ConfigDict

class InstallerMetadata(BaseModel):
    """Installer analysis metadata output by Analyzer Agent."""
    model_config = ConfigDict(populate_by_name=True)

    appName: str = Field(..., alias="application_name", description="Application Name")
    version: str = Field(default="1.0.0", description="Application Version")
    publisher: str = Field(default="Unknown Publisher", description="Application Publisher")
    installerType: str = Field(default="MSI", alias="installer_type", description="MSI, EXE, MSIX, ZIP, Loose Files")
    installerFramework: Optional[str] = Field(default=None, alias="installer_framework", description="Framework (Inno Setup, InstallShield, WiX, NSIS)")
    architecture: str = Field(default="x64", description="Target Architecture (x64, x86, ARM64)")
    fileSizeMb: float = Field(default=15.0, alias="file_size_mb", description="Installer file size in MB")
    productCode: Optional[str] = Field(default=None, alias="product_code", description="MSI ProductCode GUID")
    upgradeCode: Optional[str] = Field(default=None, alias="upgrade_code", description="MSI UpgradeCode GUID")
    silentSwitches: str = Field(default="/qn /norestart", alias="silent_switches", description="Silent installation flags")
    installationLocation: str = Field(default="C:\\Program Files\\App", alias="installation_location", description="Target path")
    requiresAdmin: bool = Field(default=True, alias="requires_administrator", description="Administrative elevation required")
    drivers: List[str] = Field(default_factory=list, description="Drivers installed")
    services: List[str] = Field(default_factory=list, description="Windows Services registered")
    registryChanges: List[str] = Field(default_factory=list, alias="registry_changes", description="Registry modifications")
    hklmChanges: bool = Field(default=True, alias="hklm_changes", description="HKLM writes")
    hkcuChanges: bool = Field(default=False, alias="hkcu_changes", description="HKCU writes")
    appDataChanges: bool = Field(default=False, alias="appdata_changes", description="AppData modifications")
    userProfileChanges: bool = Field(default=False, alias="user_profile_changes", description="User profile modifications")
    activeSetupDetected: bool = Field(default=False, alias="active_setup_detected", description="Active Setup detected")
    sourceValidationStatus: str = Field(default="Passed", alias="source_validation_status", description="Passed or Failed")
    sourceValidationDetails: Optional[str] = Field(default=None, alias="source_validation_details", description="Validation details")
