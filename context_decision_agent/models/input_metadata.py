from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, ConfigDict

class ApplicationMetadata(BaseModel):
    """Pydantic schema for application metadata input received from previous agents."""
    model_config = ConfigDict(populate_by_name=True)

    appName: str = Field(..., alias="application_name", description="Application Name")
    installerType: str = Field(default="MSI", alias="installer_type", description="Installer type (MSI, EXE, MSIX)")
    installerFramework: Optional[str] = Field(default=None, alias="installer_framework", description="Framework (Inno Setup, InstallShield, WiX, NSIS)")
    architecture: str = Field(default="x64", description="Target architecture (x64, x86, ARM64)")
    publisher: Optional[str] = Field(default="Unknown Publisher", description="Application Publisher")
    msiProperties: Dict[str, Any] = Field(default_factory=dict, alias="msi_properties", description="MSI properties like ALLUSERS, MSIINSTALLPERUSER")
    productCode: Optional[str] = Field(default=None, alias="product_code", description="MSI ProductCode GUID")
    registryChanges: List[str] = Field(default_factory=list, alias="registry_changes", description="List of modified registry paths")
    services: Union[List[str], int, bool] = Field(default_factory=list, description="Windows services created")
    drivers: Union[List[str], int, bool] = Field(default_factory=list, description="Drivers installed")
    fileLocations: List[str] = Field(default_factory=list, alias="file_locations", description="Target file paths")
    userProfileChanges: Union[bool, List[str]] = Field(default=False, alias="user_profile_changes", description="User profile changes")
    requiresAdmin: bool = Field(default=False, alias="requires_administrator", description="Requires Administrator privileges")
    installationLocation: Optional[str] = Field(default=None, alias="installation_location", description="Installation target directory")
    appDataChanges: bool = Field(default=False, alias="appdata_changes", description="AppData directory modified")
    hklmChanges: bool = Field(default=False, alias="hklm_changes", description="HKLM registry hive modified")
    hkcuChanges: bool = Field(default=False, alias="hkcu_changes", description="HKCU registry hive modified")
    activeSetupDetected: bool = Field(default=False, alias="active_setup_detected", description="Active Setup configuration detected")

    @property
    def has_drivers(self) -> bool:
        if isinstance(self.drivers, bool):
            return self.drivers
        if isinstance(self.drivers, int):
            return self.drivers > 0
        return len(self.drivers) > 0

    @property
    def has_services(self) -> bool:
        if isinstance(self.services, bool):
            return self.services
        if isinstance(self.services, int):
            return self.services > 0
        return len(self.services) > 0

    @property
    def targets_program_files(self) -> bool:
        if not self.installationLocation:
            return any("Program Files" in path for path in self.fileLocations)
        return "Program Files" in self.installationLocation
