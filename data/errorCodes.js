/**
 * APDA — Comprehensive Error Code Reference
 * Covers MSI, SCCM, Intune, and common EXE installer return codes
 * with detailed descriptions and remediation steps.
 */

const ERROR_CODES = {

  /* ═══════════════════════════════════════════════════════
     Windows Installer (MSI) Error Codes
     ═══════════════════════════════════════════════════════ */
  msi: {
    0: { code: 0, severity: "success", title: "Success", description: "Installation completed successfully.", remediation: "No action needed." },
    1601: { code: 1601, severity: "error", title: "ERROR_INSTALL_SERVICE_FAILURE", description: "The Windows Installer service could not be accessed.", remediation: "1. Verify the Windows Installer service is running (services.msc → Windows Installer → Start)\n2. Re-register msiexec: msiexec /unregister && msiexec /regserver\n3. Check if Group Policy is blocking the service" },
    1602: { code: 1602, severity: "warning", title: "ERROR_INSTALL_USEREXIT", description: "User cancelled installation.", remediation: "1. Ensure silent switches are correct (/qn)\n2. Check if a UI prompt is appearing despite silent flags\n3. Verify no interactive dialog boxes are being shown" },
    1603: { code: 1603, severity: "critical", title: "ERROR_INSTALL_FAILURE", description: "Fatal error during installation. This is the most common MSI error.", remediation: "1. Check MSI verbose log: msiexec /i <msi> /l*v install.log\n2. Look for 'Return value 3' in the log to find the exact failing action\n3. Common causes: insufficient permissions, missing prerequisites, locked files, disk space\n4. Try running the install manually as SYSTEM using psexec -s\n5. Check for pending reboots that block installation" },
    1604: { code: 1604, severity: "warning", title: "ERROR_INSTALL_SUSPEND", description: "Installation suspended, incomplete.", remediation: "1. Reboot the machine and retry\n2. Check for pending Windows Updates that require restart" },
    1605: { code: 1605, severity: "error", title: "ERROR_UNKNOWN_PRODUCT", description: "This action is only valid for products that are currently installed.", remediation: "1. The product code does not match any installed product\n2. Verify the correct product code/GUID\n3. Check both 32-bit and 64-bit registry hives" },
    1606: { code: 1606, severity: "error", title: "ERROR_UNKNOWN_FEATURE", description: "Feature ID not registered.", remediation: "1. The MSI feature specified does not exist\n2. Review ADDLOCAL property values\n3. Run repair: msiexec /fa <product_code>" },
    1607: { code: 1607, severity: "error", title: "ERROR_UNKNOWN_COMPONENT", description: "Component ID not registered.", remediation: "1. MSI component registration is corrupt\n2. Try full uninstall then reinstall\n3. Use MSIZAP or the Windows Installer Cleanup tool" },
    1608: { code: 1608, severity: "error", title: "ERROR_UNKNOWN_PROPERTY", description: "Unknown property.", remediation: "1. A property passed on the command line is not recognized by the MSI\n2. Review MSI properties in Orca or InstEd\n3. Check for typos in command-line properties" },
    1609: { code: 1609, severity: "error", title: "ERROR_INVALID_HANDLE_STATE", description: "Handle is in an invalid state.", remediation: "1. MSI database or handle corruption\n2. Re-download the installer\n3. Verify file integrity (checksum)" },
    1610: { code: 1610, severity: "error", title: "ERROR_BAD_CONFIGURATION", description: "The configuration data for this product is corrupt.", remediation: "1. Uninstall the product using: msiexec /x <product_code>\n2. If uninstall fails, use Microsoft's Install and Uninstall Troubleshooter\n3. Clean registry entries manually as last resort" },
    1612: { code: 1612, severity: "error", title: "ERROR_INSTALL_SOURCE_ABSENT", description: "Installation source for this product is not available.", remediation: "1. The original MSI source path is no longer accessible\n2. Update the source path in registry: HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Installer\\UserData\n3. Use INSTALLDIR or SOURCEDIR properties" },
    1613: { code: 1613, severity: "error", title: "ERROR_INSTALL_PACKAGE_VERSION", description: "This installation package cannot be installed by the Windows Installer service.", remediation: "1. MSI was built with a newer Windows Installer schema\n2. Update Windows Installer to the latest version\n3. Rebuild the MSI with compatible schema version" },
    1618: { code: 1618, severity: "warning", title: "ERROR_INSTALL_ALREADY_RUNNING", description: "Another installation is already in progress.", remediation: "1. Wait for the current installation to complete\n2. Check Task Manager for running msiexec.exe processes\n3. Restart the Windows Installer service\n4. In SCCM, increase retry interval between deployments\n5. Use a mutex/lock mechanism in PSADT scripts" },
    1619: { code: 1619, severity: "error", title: "ERROR_INSTALL_PACKAGE_OPEN_FAILED", description: "This installation package could not be opened.", remediation: "1. MSI file is corrupt, missing, or inaccessible\n2. Verify the file path is correct and accessible by the SYSTEM account\n3. Re-download the installer\n4. Check UNC path permissions if installing from a network share" },
    1620: { code: 1620, severity: "error", title: "ERROR_INSTALL_PACKAGE_INVALID", description: "This installation package could not be opened. Contact the application vendor.", remediation: "1. MSI file is corrupt or not a valid Windows Installer package\n2. Try opening in Orca to verify structure\n3. Re-download from official source" },
    1622: { code: 1622, severity: "error", title: "ERROR_INSTALL_LOG_FAILURE", description: "Error opening installation log file.", remediation: "1. The log path specified does not exist or is not writable\n2. Verify the log directory exists\n3. Check disk space on the log drive" },
    1623: { code: 1623, severity: "error", title: "ERROR_INSTALL_LANGUAGE_UNSUPPORTED", description: "This language of this installation package is not supported.", remediation: "1. Download the language-specific MSI or use language transform\n2. Use TRANSFORMS property: msiexec /i <msi> TRANSFORMS=<mst>" },
    1624: { code: 1624, severity: "error", title: "ERROR_INSTALL_TRANSFORM_FAILURE", description: "Error applying transforms. Verify the transform paths are valid.", remediation: "1. The MST transform file path is incorrect or the file is corrupt\n2. Verify the MST file exists at the specified path\n3. Ensure the MST was created for this specific MSI version" },
    1625: { code: 1625, severity: "error", title: "ERROR_INSTALL_PACKAGE_REJECTED", description: "This installation is forbidden by system policy.", remediation: "1. Group Policy 'Disable Windows Installer' is enabled\n2. Check: Computer Config → Admin Templates → Windows Components → Windows Installer\n3. Software Restriction Policies may be blocking the MSI\n4. AppLocker rules may be preventing execution" },
    1627: { code: 1627, severity: "error", title: "ERROR_FUNCTION_NOT_CALLED", description: "Function could not be executed.", remediation: "1. A custom action in the MSI failed to execute\n2. Check verbose log for the specific failing custom action\n3. Missing DLL or EXE referenced by custom action" },
    1628: { code: 1628, severity: "error", title: "ERROR_FUNCTION_FAILED", description: "Function failed during execution.", remediation: "1. A custom action returned a failure code\n2. Review the verbose log for custom action output\n3. Ensure all custom action dependencies are present" },
    1629: { code: 1629, severity: "error", title: "ERROR_INVALID_TABLE", description: "Invalid or unknown table specified.", remediation: "1. MSI database is corrupt\n2. Re-create or re-download the MSI\n3. Verify with Orca" },
    1633: { code: 1633, severity: "error", title: "ERROR_INSTALL_PLATFORM_UNSUPPORTED", description: "This installation package is not supported on this platform.", remediation: "1. Architecture mismatch: trying to install x64 MSI on x86 OS or vice versa\n2. OS version requirement not met\n3. Verify the target platform requirements" },
    1635: { code: 1635, severity: "error", title: "ERROR_PATCH_PACKAGE_OPEN_FAILED", description: "This patch package could not be opened.", remediation: "1. MSP patch file is corrupt or inaccessible\n2. Re-download the patch\n3. Verify the base MSI product is installed before applying patch" },
    1636: { code: 1636, severity: "error", title: "ERROR_PATCH_PACKAGE_INVALID", description: "This patch package could not be opened.", remediation: "1. MSP file is invalid\n2. Ensure the patch matches the installed product version\n3. Re-download from the vendor" },
    1638: { code: 1638, severity: "warning", title: "ERROR_PRODUCT_VERSION", description: "Another version of this product is already installed.", remediation: "1. Uninstall the existing version first\n2. Use REINSTALL=ALL REINSTALLMODE=vomus to force reinstall\n3. Check for both per-user and per-machine installations" },
    1639: { code: 1639, severity: "error", title: "ERROR_INVALID_COMMAND_LINE", description: "Invalid command line argument.", remediation: "1. Review the msiexec command line syntax\n2. Check for missing or extra quotes around property values\n3. Verify property names are correct (case-sensitive in some MSIs)" },
    1641: { code: 1641, severity: "success", title: "ERROR_SUCCESS_REBOOT_INITIATED", description: "The installer has initiated a restart.", remediation: "1. This is a success code — installation succeeded and reboot was triggered\n2. Use /norestart to suppress automatic reboot\n3. Handle as success in detection rules with reboot handling" },
    1643: { code: 1643, severity: "error", title: "ERROR_PATCH_PACKAGE_UNSUPPORTED", description: "The patch is not applicable to this product.", remediation: "1. The patch (MSP) was not created for the installed product version\n2. Check that the base product version matches the patch requirements\n3. Contact the vendor for the correct patch version" },
    3010: { code: 3010, severity: "success", title: "ERROR_SUCCESS_REBOOT_REQUIRED", description: "A restart is required to complete the install.", remediation: "1. This is a SUCCESS code — installation succeeded but reboot is needed\n2. Schedule a reboot during maintenance window\n3. Configure return code 3010 as 'Soft reboot' in Intune/SCCM\n4. CRITICAL: Map this as SUCCESS in your deployment tool" }
  },

  /* ═══════════════════════════════════════════════════════
     SCCM / ConfigMgr Status Messages & Error Codes
     ═══════════════════════════════════════════════════════ */
  sccm: {
    0: { code: 0, severity: "success", title: "Success", description: "Deployment succeeded.", remediation: "No action needed." },
    1: { code: 1, severity: "error", title: "General Failure", description: "Unspecified error during deployment.", remediation: "1. Check AppEnforce.log on the client\n2. Verify content was distributed to the DP\n3. Check client connectivity" },
    2: { code: 2, severity: "warning", title: "Pending Reboot", description: "A reboot is pending before this deployment can proceed.", remediation: "1. Reboot the client machine\n2. Check Component Based Servicing for pending operations\n3. Clear PendingFileRenameOperations registry value if stale" },
    8: { code: 8, severity: "error", title: "SCCM CI Error", description: "Configuration Item evaluation failed.", remediation: "1. Review CIAgent.log and DCMAgent.log\n2. Verify detection method\n3. Re-evaluate machine policy" },
    259: { code: 259, severity: "warning", title: "STILL_ACTIVE", description: "Installation is still in progress.", remediation: "1. Wait for the installation to complete\n2. Check execmgr.log for progress\n3. Increase maximum allowed runtime if deployment times out" },
    997: { code: 997, severity: "warning", title: "Overlapping I/O", description: "Overlapping I/O operation in progress.", remediation: "1. Wait and retry\n2. Check for disk bottlenecks\n3. Verify no other installations are running" },
    1602: { code: 1602, severity: "warning", title: "User Cancelled", description: "User or system cancelled the deployment.", remediation: "1. Verify deployment is set to required, not available\n2. Check user notification settings\n3. Verify deadline is configured correctly" },
    1618: { code: 1618, severity: "warning", title: "Another Install Running", description: "Another MSI installation is in progress.", remediation: "1. Configure retry behavior in deployment settings\n2. Increase deployment deadline window\n3. Check for stuck MSI processes" },
    16389: { code: 16389, severity: "success", title: "Reboot Outside Service Window", description: "Install succeeded but reboot deferred to maintenance window.", remediation: "1. This is expected behavior when maintenance windows are configured\n2. Verify maintenance window schedule\n3. No remediation needed — reboot will occur during window" },
    16777215: { code: 16777215, severity: "error", title: "Unknown/Generic", description: "Generic SCCM error. Must check client logs.", remediation: "1. Check AppEnforce.log, execmgr.log, and AppDiscovery.log\n2. Verify content hash matches\n3. Re-distribute content to DP\n4. Force machine policy refresh: {00000000-0000-0000-0000-000000000021}" }
  },

  /* ═══════════════════════════════════════════════════════
     Intune / IME Error Codes
     ═══════════════════════════════════════════════════════ */
  intune: {
    0: { code: 0, severity: "success", title: "Success", description: "Application installed successfully.", remediation: "No action needed." },
    1: { code: 1, severity: "error", title: "General Failure", description: "Unspecified installation failure.", remediation: "1. Check IntuneManagementExtension.log in %ProgramData%\\Microsoft\\IntuneManagementExtension\\Logs\n2. Verify the install command and switches\n3. Test manual installation as SYSTEM" },
    2: { code: 2, severity: "error", title: "ERROR_FILE_NOT_FOUND", description: "The installer file was not found in the content package.", remediation: "1. Verify the .intunewin package contains the correct installer\n2. Re-create the .intunewin package\n3. Check the install command filename matches the packaged file" },
    87: { code: 87, severity: "error", title: "ERROR_INVALID_PARAMETER", description: "Invalid parameter in install command.", remediation: "1. Review the install command line in the Intune portal\n2. Check for special characters or encoding issues\n3. Verify command line syntax" },
    1603: { code: 1603, severity: "critical", title: "MSI Fatal Error", description: "Fatal MSI installation error (same as MSI 1603).", remediation: "See MSI 1603 remediation steps above." },
    1618: { code: 1618, severity: "warning", title: "Install In Progress", description: "Another installation is in progress.", remediation: "1. Wait and retry — IME has built-in retry logic\n2. Check for stuck MSI processes\n3. Restart the IntuneManagementExtension service" },
    2147549445: { code: 2147549445, severity: "error", title: "Unspecified Error (0x80004005)", description: "Generic COM/unspecified error.", remediation: "1. Check IntuneManagementExtension.log for details\n2. Verify the .intunewin package integrity\n3. Re-upload the package to Intune\n4. Check for antivirus blocking" },
    2147942402: { code: 2147942402, severity: "error", title: "File Not Found (0x80070002)", description: "The system cannot find the file specified.", remediation: "1. Verify the install command references the correct filename\n2. Check file paths in the .intunewin package\n3. Ensure the IntuneWinAppUtil wrapped the correct source folder" },
    2147942487: { code: 2147942487, severity: "error", title: "Invalid Parameter (0x80070057)", description: "Invalid parameter.", remediation: "1. Review install command line\n2. Check for unsupported characters\n3. Verify command line switches" },
    2147943568: { code: 2147943568, severity: "error", title: "Timeout (0x80070102)", description: "The wait operation timed out.", remediation: "1. Increase the 'Maximum run time' for the app (default 60 min)\n2. The installer is taking longer than Intune allows\n3. Check network connectivity for large downloads during install" },
    2147944122: { code: 2147944122, severity: "error", title: "Network Issue (0x8007045A)", description: "The system could not find the network path.", remediation: "1. The install command references a network path not accessible\n2. Ensure all content is packaged in the .intunewin\n3. Do not reference UNC paths in Intune deployments" },
    2147946523: { code: 2147946523, severity: "error", title: "Wrong Architecture (0x80070725)", description: "Incompatible version of the RPC stub.", remediation: "1. Architecture mismatch — check 32-bit vs 64-bit\n2. Verify the correct architecture in Intune app settings\n3. Check 'Install behavior' setting (System vs User)" },
    2016345612: { code: 2016345612, severity: "error", title: "App Not Detected After Install", description: "Intune installed the app but detection rule did not match.", remediation: "1. CRITICAL: Review detection rules\n2. Check 32-bit app toggle for registry rules\n3. Verify file path, registry path, or script output\n4. Test detection manually using the SYSTEM account\n5. Wait 5 minutes — detection runs on a delay after install" }
  },

  /* ═══════════════════════════════════════════════════════
     Common EXE Installer Return Codes
     ═══════════════════════════════════════════════════════ */
  exe: {
    0: { code: 0, severity: "success", title: "Success", description: "Installation completed successfully.", remediation: "No action needed." },
    1: { code: 1, severity: "error", title: "General Error", description: "Unspecified error.", remediation: "1. Run the installer manually with verbose logging\n2. Check %TEMP% for installer logs\n3. Run as administrator" },
    2: { code: 2, severity: "error", title: "File Not Found", description: "Required file not found.", remediation: "1. Verify all required files are present\n2. Check extraction directory\n3. Re-download installer" },
    3: { code: 3, severity: "error", title: "Path Not Found", description: "Installation path not found.", remediation: "1. Verify target directory exists or can be created\n2. Check for invalid characters in path" },
    5: { code: 5, severity: "error", title: "Access Denied", description: "Insufficient permissions.", remediation: "1. Run as administrator / SYSTEM\n2. Check folder permissions\n3. Verify UAC settings\n4. Check if antivirus is blocking" },
    740: { code: 740, severity: "error", title: "Elevation Required", description: "This program requires elevation.", remediation: "1. Run the installer as administrator\n2. In Intune, set 'Install behavior' to 'System'\n3. In SCCM, ensure the deployment runs in SYSTEM context" },
    1602: { code: 1602, severity: "warning", title: "User Cancelled", description: "User cancelled installation.", remediation: "1. Ensure silent switch is applied\n2. Check for hidden dialogs" },
    1603: { code: 1603, severity: "critical", title: "Fatal Error", description: "Fatal error during installation.", remediation: "See MSI 1603 remediation." },
    1618: { code: 1618, severity: "warning", title: "Another Install Running", description: "Another installation is in progress.", remediation: "Wait and retry. Check for running msiexec processes." },
    1641: { code: 1641, severity: "success", title: "Reboot Initiated", description: "Installation succeeded, reboot was initiated.", remediation: "Map as success with reboot handling." },
    3010: { code: 3010, severity: "success", title: "Reboot Required", description: "Installation succeeded, reboot required.", remediation: "Map as success. Schedule reboot." },
    5100: { code: 5100, severity: "error", title: "Insufficient Disk Space", description: "Not enough disk space.", remediation: "1. Free up disk space\n2. Change installation path to a drive with more space\n3. Clean up %TEMP% and Windows Update cache" }
  },

  /* ═══════════════════════════════════════════════════════
     InnoSetup Return Codes (used by many EXE installers)
     ═══════════════════════════════════════════════════════ */
  innosetup: {
    0: { code: 0, severity: "success", title: "Success", description: "Installation completed successfully.", remediation: "No action needed." },
    1: { code: 1, severity: "error", title: "Setup Failed", description: "Setup failed to initialize or a general error occurred.", remediation: "1. Check if another instance is running\n2. Verify temp directory permissions\n3. Re-download installer" },
    2: { code: 2, severity: "warning", title: "User Cancelled", description: "User cancelled the installation.", remediation: "Use /VERYSILENT switch to suppress all UI." },
    3: { code: 3, severity: "error", title: "Fatal Error Preparing", description: "A fatal error occurred while preparing to move to the next install phase.", remediation: "1. Check disk space\n2. Verify file system permissions\n3. Check for locked files" },
    4: { code: 4, severity: "error", title: "Fatal Error During Install", description: "A fatal error occurred during the installation process.", remediation: "1. Check log file if /LOG was specified\n2. Verify prerequisites are met\n3. Run as administrator" },
    5: { code: 5, severity: "warning", title: "User Cancelled (Confirm)", description: "The user clicked Cancel during file copy or quit at the 'Are you sure?' dialog.", remediation: "Use /VERYSILENT /SUPPRESSMSGBOXES to suppress all dialogs." },
    6: { code: 6, severity: "error", title: "Setup Not Closed Properly", description: "The Setup process was forcefully terminated.", remediation: "1. Increase timeout values\n2. Check for system resource constraints" },
    7: { code: 7, severity: "warning", title: "Reboot Required", description: "The installation was not completed because a restart is required.", remediation: "Restart the machine and re-run if needed, or use /NORESTART." },
    8: { code: 8, severity: "error", title: "PrepareToInstall Failed", description: "The [Code] PrepareToInstall function returned a non-empty string.", remediation: "1. A prerequisite check failed\n2. Review the InnoSetup script's PrepareToInstall function\n3. Install required prerequisites first" }
  }
};

/**
 * Look up an error code by type and code number.
 */
function lookupErrorCode(type, code) {
  const category = ERROR_CODES[type.toLowerCase()];
  if (!category) return null;
  return category[code] || null;
}

/**
 * Search all error code categories for a specific code.
 * Returns an array of matches across categories.
 */
function searchErrorCode(code) {
  const numCode = parseInt(code, 10);
  if (isNaN(numCode)) return [];

  const results = [];
  for (const [category, codes] of Object.entries(ERROR_CODES)) {
    if (codes[numCode]) {
      results.push({ category, ...codes[numCode] });
    }
  }
  return results;
}

/**
 * Get all error codes for a specific category.
 */
function getErrorCodesByCategory(category) {
  return ERROR_CODES[category.toLowerCase()] || {};
}

/**
 * Get severity color class name.
 */
function getSeverityClass(severity) {
  const map = {
    success: "severity-success",
    warning: "severity-warning",
    error: "severity-error",
    critical: "severity-critical"
  };
  return map[severity] || "severity-error";
}

// Export for use by other modules
window.ERROR_CODES = ERROR_CODES;
window.lookupErrorCode = lookupErrorCode;
window.searchErrorCode = searchErrorCode;
window.getErrorCodesByCategory = getErrorCodesByCategory;
window.getSeverityClass = getSeverityClass;
