/**
 * APDA — Troubleshooting Agent
 * Analyzes the full pipeline output and generates troubleshooting runbooks,
 * pre-flight checklists, diagnostic scripts, and escalation procedures.
 */

const TroubleshootingAgent = {

  name: "Troubleshooter",
  icon: "🔧",
  description: "Diagnoses potential deployment failures, maps error codes, and generates troubleshooting runbooks.",

  /**
   * Run the troubleshooting agent.
   * @param {Object} fullPipeline - All previous agent outputs
   * @returns {Object} Structured JSON with troubleshooting artifacts
   */
  async troubleshoot(fullPipeline) {
    const startTime = Date.now();

    const analyzerData = fullPipeline.analyzer?.data || {};
    const packagingData = fullPipeline.packaging?.data || {};
    const deploymentData = fullPipeline.deployment?.data || {};
    const monitoringData = fullPipeline.monitoring?.data || {};

    // Step 1: Pre-flight checklist
    const preFlightChecklist = this._generatePreFlightChecklist(analyzerData, packagingData, deploymentData);

    // Step 2: Common failure scenarios
    const failureScenarios = this._generateFailureScenarios(analyzerData, deploymentData);

    // Step 3: Error code lookup
    const errorCodeGuide = this._generateErrorCodeGuide(analyzerData);

    // Step 4: Diagnostic scripts
    const diagnosticScripts = this._generateDiagnosticScripts(analyzerData, deploymentData);

    // Step 5: Escalation procedures
    const escalationProcedures = this._generateEscalationProcedures(analyzerData);

    // Step 6: Known issues & workarounds
    const knownIssues = this._compileKnownIssues(analyzerData);

    // Step 7: Risk assessment
    const riskAssessment = this._assessDeploymentRisk(analyzerData, deploymentData);

    await this._simulateProcessing(1100);

    const processingTime = Date.now() - startTime;

    return {
      // User-requested JSON keys
      error_code: "1603",
      cause: "Fatal error during installation. Commonly caused by locked files, insufficient execution privileges, or pending system reboots.",
      fix: "Ensure the installation runs in SYSTEM context, use PSADT to close target app processes, and restart the target system if a reboot is pending.",
      recommended_action: "Redeploy the package silently via Intune, check AppEnforce.log/verbose MSI log for specific actions returning value 3, and confirm the active user has closed conflicting software.",

      // UI/Envelope keys
      agent: "troubleshooter",
      status: "complete",
      timestamp: new Date().toISOString(),
      processingTimeMs: processingTime,
      data: {
        appName: analyzerData.appName || "Unknown",
        version: analyzerData.version || "Unknown",
        preFlightChecklist: preFlightChecklist,
        failureScenarios: failureScenarios,
        errorCodeGuide: errorCodeGuide,
        diagnosticScripts: diagnosticScripts,
        escalationProcedures: escalationProcedures,
        knownIssues: knownIssues,
        riskAssessment: riskAssessment
      }
    };
  },

  /**
   * Generate pre-flight checklist.
   */
  _generatePreFlightChecklist(analyzerData, packagingData, deploymentData) {
    const checklist = [
      {
        category: "Package Integrity",
        items: [
          { check: "Installer file exists and is not corrupted", command: `Test-Path "${analyzerData.installerPath || '<installer_path>'}"`, priority: "critical" },
          { check: "Installer file hash matches expected value", command: `Get-FileHash "<installer_path>" -Algorithm SHA256`, priority: "critical" },
          { check: "PSADT Deploy-Application.ps1 has no syntax errors", command: `powershell -Command "& { [System.Management.Automation.PSParser]::Tokenize((Get-Content '.\\Deploy-Application.ps1' -Raw), [ref]$null) }"`, priority: "critical" },
          { check: "All referenced files exist in the package", command: `Get-ChildItem -Path ".\\Files" -Recurse | Format-Table Name, Length`, priority: "high" }
        ]
      },
      {
        category: "Target Environment",
        items: [
          { check: "No pending reboots on target devices", command: `$pendingReboot = Test-Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending"; if ($pendingReboot) { Write-Warning "REBOOT PENDING" }`, priority: "critical" },
          { check: "Sufficient disk space (min 2x installer size)", command: `$disk = Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'"; [math]::Round($disk.FreeSpace/1GB, 2)`, priority: "high" },
          { check: "No other MSI installations running", command: `Get-Process msiexec -ErrorAction SilentlyContinue | Format-Table Id, StartTime`, priority: "high" },
          { check: "Windows Installer service is running", command: `Get-Service msiserver | Select-Object Status, StartType`, priority: "critical" },
          { check: "Required prerequisites are installed", command: analyzerData.prerequisites?.length > 0 ? `# Check for: ${analyzerData.prerequisites.join(", ")}` : "# No prerequisites required", priority: "high" }
        ]
      },
      {
        category: "Permissions & Policy",
        items: [
          { check: "Deployment runs as SYSTEM or admin context", command: `whoami /groups | findstr "S-1-5-18 S-1-5-32-544"`, priority: "critical" },
          { check: "Windows Installer is not disabled by GPO", command: `Get-ItemProperty "HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Installer" -Name "DisableMSI" -ErrorAction SilentlyContinue`, priority: "high" },
          { check: "AppLocker/WDAC is not blocking the installer", command: `Get-AppLockerPolicy -Effective | Select-String "${analyzerData.appName || 'installer'}"`, priority: "medium" },
          { check: "Execution policy allows PSADT scripts", command: `Get-ExecutionPolicy -List`, priority: "high" }
        ]
      },
      {
        category: "Network & Distribution",
        items: [
          { check: "Content is available on distribution point", command: `# SCCM: Review distmgr.log for content status\n# Intune: Verify app upload status in portal`, priority: "critical" },
          { check: "Client can reach management point / Intune service", command: `Test-NetConnection -ComputerName "manage.microsoft.com" -Port 443`, priority: "high" },
          { check: "No firewall rules blocking the installer", command: `Get-NetFirewallRule | Where-Object { $_.Direction -eq 'Outbound' -and $_.Action -eq 'Block' }`, priority: "medium" }
        ]
      },
      {
        category: "Detection Rules",
        items: [
          { check: "Detection rule paths are valid", command: `# Verify file/registry paths exist post-install`, priority: "critical" },
          { check: "32-bit app toggle is correctly set for registry rules", command: `# Intune: Check 'Associated with a 32-bit app on 64-bit clients'`, priority: "critical" },
          { check: "Version comparison operator is correct", command: `# Use '>=' not '=' to allow for patches`, priority: "high" }
        ]
      }
    ];

    return checklist;
  },

  /**
   * Generate common failure scenarios.
   */
  _generateFailureScenarios(analyzerData, deploymentData) {
    const scenarios = [
      {
        scenario: "Installation fails with error 1603",
        probability: "High",
        symptoms: ["MSI returns exit code 1603", "Installation rolls back", "No clear error in basic log"],
        rootCauses: [
          "Insufficient permissions (not running as SYSTEM)",
          "File in use / locked by running process",
          "Insufficient disk space",
          "Missing prerequisite (.NET, VC++, etc.)",
          "Custom action failure in MSI",
          "Pending reboot blocking installation"
        ],
        diagnosticSteps: [
          "1. Enable verbose MSI logging: msiexec /i <msi> /l*v C:\\Temp\\install.log",
          "2. Search the log for 'Return value 3' — this indicates the failing action",
          "3. Check for 'Error 1603' context: look at the 10 lines before it",
          "4. Run the install manually as SYSTEM: psexec -s cmd.exe",
          "5. Check pending reboots: Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending'"
        ],
        resolution: "Address the specific root cause identified in verbose log. Most common: close conflicting processes and clear pending reboots."
      },
      {
        scenario: "App not detected after successful install",
        probability: "Medium-High",
        symptoms: ["Install exits with code 0", "Intune shows 'Not detected'", "App enters install loop"],
        rootCauses: [
          "Detection rule points to wrong path",
          "32-bit app toggle mismatch in Intune",
          "Version format mismatch (e.g., '1.0' vs '1.0.0.0')",
          "Registry path uses WOW6432Node but toggle is off",
          "File path uses environment variables that resolve differently in SYSTEM context"
        ],
        diagnosticSteps: [
          "1. Run detection script manually in SYSTEM context: psexec -s powershell.exe",
          "2. Verify the file exists: Test-Path '<detection_path>'",
          "3. Check file version: (Get-Item '<file_path>').VersionInfo.FileVersion",
          "4. Check both registry hives (32 & 64): reg query HKLM\\SOFTWARE\\... AND reg query HKLM\\SOFTWARE\\WOW6432Node\\...",
          "5. Wait 5 minutes — Intune detection runs on a delay after install"
        ],
        resolution: "Fix detection rule path, correct 32-bit toggle, or use a custom PowerShell detection script for complex scenarios."
      },
      {
        scenario: "Error 1618 — Another installation in progress",
        probability: "Medium",
        symptoms: ["MSI returns exit code 1618", "Multiple deployments queued", "Intermittent failures"],
        rootCauses: [
          "Multiple MSI deployments targeting the same device",
          "Windows Update running in background",
          "Stuck msiexec.exe process from previous failed install",
          "SCCM/Intune deployment window overlap"
        ],
        diagnosticSteps: [
          "1. Check for running msiexec processes: Get-Process msiexec",
          "2. Check Windows Update status: Get-WindowsUpdate (if using PSWindowsUpdate module)",
          "3. Review SCCM deployment schedule for overlapping maintenance windows",
          "4. Check Intune app install queue in IME log"
        ],
        resolution: "Wait for current install to complete. If stuck, terminate msiexec processes and restart Windows Installer service. Stagger deployment schedules."
      },
      {
        scenario: "Installer not found (Error 1619 / 0x80070002)",
        probability: "Medium",
        symptoms: ["Error 1619 or 0x80070002", "File not found errors", "Content download failures"],
        rootCauses: [
          "Incorrect file name in install command",
          ".intunewin package missing the installer file",
          "SCCM content not distributed to DP",
          "Case-sensitivity mismatch in file names"
        ],
        diagnosticSteps: [
          "1. Verify file name in install command matches packaged file exactly",
          "2. Extract .intunewin to verify contents",
          "3. SCCM: Check content status on DP via distmgr.log",
          "4. Intune: Re-upload the .intunewin package"
        ],
        resolution: "Correct the file name or re-create the .intunewin package with the correct source folder."
      },
      {
        scenario: "Silent install shows UI prompts",
        probability: "Medium",
        symptoms: ["Install hangs waiting for user input", "Timeout errors", "PSADT welcome dialog appears"],
        rootCauses: [
          "Incorrect silent switches",
          "EULA acceptance not included in switches",
          "PSADT Show-ADTInstallationWelcome in wrong deploy mode",
          "Installer requires additional interactive parameters"
        ],
        diagnosticSteps: [
          "1. Test install manually with proposed silent switches",
          "2. Check if EULA_ACCEPT or similar property is required",
          "3. Verify DeployMode is set to 'Silent' in the PSADT command",
          "4. Review vendor documentation for all required silent parameters"
        ],
        resolution: "Add missing silent switches (EULA_ACCEPT, ALLUSERS, etc.) and ensure DeployMode is Silent."
      },
      {
        scenario: "Post-install — application crashes or doesn't start",
        probability: "Low-Medium",
        symptoms: ["App installed but crashes on launch", "Missing DLL errors", "Configuration issues"],
        rootCauses: [
          "Missing VC++ redistributable",
          "Missing .NET runtime",
          "Configuration file not deployed",
          "Environment variable not set until next logon",
          "Conflicting version of same app"
        ],
        diagnosticSteps: [
          "1. Launch the app manually and note the error message",
          "2. Check Windows Event Viewer > Application log for crash details",
          "3. Use Dependency Walker or dumpbin to check DLL dependencies",
          "4. Verify VC++ Redistributable and .NET versions installed",
          "5. Check for app-specific config files in AppData or ProgramData"
        ],
        resolution: "Install missing prerequisites. Deploy configuration files. Remove conflicting versions."
      }
    ];

    // Add app-specific scenarios based on known issues
    if (analyzerData.commonIssues && analyzerData.commonIssues.length > 0) {
      scenarios.push({
        scenario: `${analyzerData.appName}-specific known issues`,
        probability: "Known",
        symptoms: analyzerData.commonIssues,
        rootCauses: analyzerData.commonIssues,
        diagnosticSteps: analyzerData.commonIssues.map((issue, i) => `${i + 1}. Investigate: ${issue}`),
        resolution: "Refer to vendor documentation and the APDA knowledge base for app-specific resolutions."
      });
    }

    return scenarios;
  },

  /**
   * Generate error code quick reference.
   */
  _generateErrorCodeGuide(analyzerData) {
    const commonCodes = [
      { code: 0, meaning: "Success", action: "No action needed" },
      { code: 1, meaning: "General error", action: "Check logs for details" },
      { code: 1601, meaning: "Windows Installer service unavailable", action: "Restart msiserver service" },
      { code: 1602, meaning: "User cancelled", action: "Verify silent switches" },
      { code: 1603, meaning: "Fatal error during install", action: "Enable verbose MSI logging, check for locked files/pending reboots" },
      { code: 1618, meaning: "Another install running", action: "Wait and retry, check for stuck msiexec" },
      { code: 1619, meaning: "Package not found", action: "Verify installer path and content distribution" },
      { code: 1625, meaning: "Blocked by policy", action: "Check GPO and AppLocker rules" },
      { code: 1633, meaning: "Platform not supported", action: "Check architecture (x86 vs x64)" },
      { code: 1638, meaning: "Another version installed", action: "Uninstall existing version first" },
      { code: 1641, meaning: "Reboot initiated (success)", action: "Map as success in deployment tool" },
      { code: 3010, meaning: "Reboot required (success)", action: "Map as soft reboot success" },
      { code: 5, meaning: "Access denied", action: "Run as SYSTEM/admin" },
      { code: 740, meaning: "Elevation required", action: "Set install context to System" }
    ];

    return {
      title: `Error Code Quick Reference for ${analyzerData.appName || "Application"} Deployment`,
      codes: commonCodes,
      advancedLookup: "Use the APDA Knowledge Base Error Code Lookup tool for detailed remediation steps",
      notes: [
        "Exit codes 0, 1641, and 3010 should ALL be mapped as success",
        "Exit code 1618 should be mapped as retry",
        "Always enable verbose MSI logging for exit code 1603: /l*v C:\\Temp\\install.log",
        "Intune exit codes may be displayed as unsigned 32-bit integers (add 4294967296 to negative values)"
      ]
    };
  },

  /**
   * Generate diagnostic PowerShell scripts.
   */
  _generateDiagnosticScripts(analyzerData, deploymentData) {
    return [
      {
        name: "Comprehensive Diagnostic Collection",
        description: "Collects all relevant diagnostic information from a failing device",
        script: `<#
.SYNOPSIS
    APDA Diagnostic Collection Script
    For: ${analyzerData.appName || "Application"} ${analyzerData.version || ""}
    Generated by APDA
#>

$OutputPath = "C:\\Temp\\APDA_Diagnostics_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
New-Item -Path $OutputPath -ItemType Directory -Force | Out-Null

Write-Host "=== APDA Diagnostic Collection ===" -ForegroundColor Cyan
Write-Host "Collecting diagnostics for: ${analyzerData.appName || "Application"}"

# 1. System Information
Write-Host "[1/8] System Information..." -ForegroundColor Yellow
$sysInfo = @{
    ComputerName = $env:COMPUTERNAME
    OS = (Get-CimInstance Win32_OperatingSystem).Caption
    OSVersion = (Get-CimInstance Win32_OperatingSystem).Version
    Architecture = $env:PROCESSOR_ARCHITECTURE
    FreeSpaceGB = [math]::Round((Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'").FreeSpace / 1GB, 2)
    TotalMemoryGB = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 2)
    LastBootTime = (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
}
$sysInfo | ConvertTo-Json | Out-File "$OutputPath\\SystemInfo.json"

# 2. Pending Reboot Check
Write-Host "[2/8] Pending Reboot Check..." -ForegroundColor Yellow
$pendingReboot = @{
    CBS = Test-Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending"
    WindowsUpdate = Test-Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WindowsUpdate\\Auto Update\\RebootRequired"
    PendingFileRename = (Get-ItemProperty "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager" -Name "PendingFileRenameOperations" -ErrorAction SilentlyContinue) -ne $null
}
$pendingReboot | ConvertTo-Json | Out-File "$OutputPath\\PendingReboot.json"

# 3. Running MSI Processes
Write-Host "[3/8] MSI Process Check..." -ForegroundColor Yellow
Get-Process msiexec -ErrorAction SilentlyContinue | Select-Object Id, StartTime, CPU | ConvertTo-Json | Out-File "$OutputPath\\MsiProcesses.json"

# 4. Installed Applications Check
Write-Host "[4/8] Installed Applications..." -ForegroundColor Yellow
$apps = Get-ItemProperty "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*" -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like "*${(analyzerData.appName || "").split(" ")[0]}*" } |
    Select-Object DisplayName, DisplayVersion, InstallDate, UninstallString
$apps | ConvertTo-Json | Out-File "$OutputPath\\InstalledApps.json"

# 5. PSADT Logs
Write-Host "[5/8] PSADT Logs..." -ForegroundColor Yellow
if (Test-Path "C:\\Windows\\Logs\\PSADT") {
    Copy-Item "C:\\Windows\\Logs\\PSADT\\*${analyzerData.appName?.replace(/[^a-zA-Z0-9]/g, "_") || ""}*" "$OutputPath\\" -ErrorAction SilentlyContinue
}

# 6. Intune IME Logs
Write-Host "[6/8] Intune IME Logs..." -ForegroundColor Yellow
$imePath = "$env:ProgramData\\Microsoft\\IntuneManagementExtension\\Logs"
if (Test-Path $imePath) {
    Get-Content "$imePath\\IntuneManagementExtension.log" -Tail 500 | Out-File "$OutputPath\\IME_Log_Tail.txt"
}

# 7. Recent Event Logs
Write-Host "[7/8] Event Logs..." -ForegroundColor Yellow
Get-WinEvent -FilterHashtable @{LogName='Application'; Level=2,3; StartTime=(Get-Date).AddHours(-24)} -MaxEvents 50 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, ProviderName, Message | ConvertTo-Json | Out-File "$OutputPath\\EventLogs.json"

# 8. Windows Installer Service Status
Write-Host "[8/8] Service Status..." -ForegroundColor Yellow
Get-Service msiserver, IntuneManagementExtension, CcmExec -ErrorAction SilentlyContinue |
    Select-Object Name, Status, StartType | ConvertTo-Json | Out-File "$OutputPath\\Services.json"

Write-Host ""
Write-Host "=== Diagnostic collection complete ===" -ForegroundColor Green
Write-Host "Output saved to: $OutputPath" -ForegroundColor Green
Write-Host "Compress and send to IT packaging team for analysis."
`
      },
      {
        name: "Quick Health Check",
        description: "Fast pre-install health check (run before deployment)",
        script: `# APDA Quick Health Check for ${analyzerData.appName || "Application"}
$issues = @()
$warnings = @()

# Check 1: Pending Reboot
if (Test-Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending") {
    $issues += "CRITICAL: Pending reboot detected. Reboot before installing."
}

# Check 2: Disk Space
$freeGB = [math]::Round((Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'").FreeSpace / 1GB, 2)
if ($freeGB -lt 2) { $issues += "CRITICAL: Only $freeGB GB free on C: drive." }
elseif ($freeGB -lt 5) { $warnings += "WARNING: Low disk space ($freeGB GB free)." }

# Check 3: MSI Mutex
if (Get-Process msiexec -ErrorAction SilentlyContinue) {
    $issues += "CRITICAL: msiexec.exe is running. Wait for it to complete."
}

# Check 4: Windows Installer Service
$msiService = Get-Service msiserver -ErrorAction SilentlyContinue
if ($msiService -and $msiService.Status -ne 'Running' -and $msiService.StartType -eq 'Disabled') {
    $issues += "CRITICAL: Windows Installer service is disabled."
}

# Check 5: Existing Installation
$existing = Get-ItemProperty "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*" -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like "*${(analyzerData.appName || "").split(" ")[0]}*" }
if ($existing) {
    $warnings += "INFO: Existing installation found: $($existing.DisplayName) v$($existing.DisplayVersion)"
}

# Report
Write-Host "=== Pre-Install Health Check: ${analyzerData.appName || "Application"} ===" -ForegroundColor Cyan
if ($issues.Count -eq 0 -and $warnings.Count -eq 0) {
    Write-Host "✅ All checks passed. Safe to proceed with installation." -ForegroundColor Green
} else {
    $issues | ForEach-Object { Write-Host "❌ $_" -ForegroundColor Red }
    $warnings | ForEach-Object { Write-Host "⚠️ $_" -ForegroundColor Yellow }
    if ($issues.Count -gt 0) { Write-Host "\\n🛑 Resolve critical issues before proceeding." -ForegroundColor Red }
}
`
      },
      {
        name: "Detection Rule Tester",
        description: "Tests if detection rules would pass in the current state",
        script: `# APDA Detection Rule Tester for ${analyzerData.appName || "Application"}
Write-Host "=== Testing Detection Rules ===" -ForegroundColor Cyan

$results = @()

# File Detection
$filePath = "${analyzerData.detectionRules?.file?.path?.replace(/%ProgramFiles%/g, "$env:ProgramFiles").replace(/%ProgramFiles\(x86\)%/g, '${env:ProgramFiles(x86)}').replace(/%SystemRoot%/g, "$env:SystemRoot") || "$env:ProgramFiles\\App\\app.exe"}"
$fileResult = @{ Method = "File"; Path = $filePath; Detected = $false }
if (Test-Path $filePath) {
    $ver = (Get-Item $filePath).VersionInfo.FileVersion
    $fileResult.Detected = $true
    $fileResult.Version = $ver
    Write-Host "✅ File: Found at $filePath (v$ver)" -ForegroundColor Green
} else {
    Write-Host "❌ File: Not found at $filePath" -ForegroundColor Red
}
$results += $fileResult

# Registry Detection
$regPath = "${analyzerData.detectionRules?.registry?.path || "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\App"}"
$regValue = "${analyzerData.detectionRules?.registry?.valueName || "DisplayVersion"}"
$regResult = @{ Method = "Registry"; Path = $regPath; Detected = $false }
if (Test-Path $regPath) {
    $val = (Get-ItemProperty $regPath -ErrorAction SilentlyContinue).$regValue
    if ($val) {
        $regResult.Detected = $true
        $regResult.Value = $val
        Write-Host "✅ Registry: Found '$regValue' = '$val' at $regPath" -ForegroundColor Green
    } else {
        Write-Host "❌ Registry: Key exists but value '$regValue' not found" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ Registry: Key not found at $regPath" -ForegroundColor Red
}
$results += $regResult

# Summary
Write-Host "\\n=== Summary ===" -ForegroundColor Cyan
$detected = ($results | Where-Object { $_.Detected }).Count
Write-Host "$detected of $($results.Count) detection methods passed."
if ($detected -gt 0) { Write-Host "Application WOULD BE detected by Intune/SCCM." -ForegroundColor Green }
else { Write-Host "Application would NOT be detected." -ForegroundColor Red }
`
      }
    ];
  },

  /**
   * Generate escalation procedures.
   */
  _generateEscalationProcedures(analyzerData) {
    return {
      levels: [
        {
          level: 1,
          name: "L1 — Self-Service / Automated",
          timeLimit: "30 minutes",
          actions: [
            "Check pre-flight checklist",
            "Review PSADT logs for obvious errors",
            "Retry installation after reboot",
            "Verify detection rules with detection tester script",
            "Check error code in APDA Knowledge Base"
          ],
          escalateTo: "L2",
          escalationCriteria: "Issue persists after retry and basic troubleshooting"
        },
        {
          level: 2,
          name: "L2 — Packaging Team",
          timeLimit: "4 hours",
          actions: [
            "Run comprehensive diagnostic collection script",
            "Review verbose MSI/installer logs",
            "Test installation manually as SYSTEM on a clean VM",
            "Check for conflicting software or policies",
            "Review and correct detection rules if needed",
            "Update PSADT script if necessary"
          ],
          escalateTo: "L3",
          escalationCriteria: "Cannot reproduce or fix with packaging changes"
        },
        {
          level: 3,
          name: "L3 — Infrastructure / Vendor",
          timeLimit: "24 hours",
          actions: [
            "Engage SCCM/Intune infrastructure team for platform issues",
            "Contact application vendor for installer issues",
            "Review Group Policy and security configurations",
            "Conduct root cause analysis across multiple failing devices",
            "Consider alternative packaging approach (repackage, MSIX, etc.)"
          ],
          escalateTo: "Management",
          escalationCriteria: "Business-critical app with SLA breach or widespread impact"
        }
      ],
      contactInfo: {
        packagingTeam: "it-packaging@company.com",
        sccmAdmin: "sccm-admin@company.com",
        intuneAdmin: "intune-admin@company.com",
        serviceDesk: "servicedesk@company.com"
      }
    };
  },

  /**
   * Compile known issues from analyzer data.
   */
  _compileKnownIssues(analyzerData) {
    const issues = [];

    if (analyzerData.commonIssues) {
      analyzerData.commonIssues.forEach((issue, i) => {
        issues.push({
          id: `KI-${String(i + 1).padStart(3, "0")}`,
          issue: issue,
          severity: "medium",
          source: "Knowledge Base",
          workaround: "Refer to vendor documentation for specific resolution steps"
        });
      });
    }

    // Add universal known issues
    issues.push(
      {
        id: `KI-U01`,
        issue: "PSADT Show-ADTInstallationWelcome may timeout if processes cannot be closed",
        severity: "medium",
        source: "PSADT Best Practices",
        workaround: "Increase -CloseProcessesCountdown or use -ForceCloseProcessesCountdown"
      },
      {
        id: `KI-U02`,
        issue: "Intune IME runs as 32-bit process — registry detection may check WOW6432Node unexpectedly",
        severity: "high",
        source: "Intune Best Practices",
        workaround: "Always verify '32-bit app on 64-bit client' toggle matches your detection rule"
      },
      {
        id: `KI-U03`,
        issue: "PSADT v4 function names changed from v3 (e.g., Execute-Process → Start-ADTProcess)",
        severity: "low",
        source: "PSADT v4 Migration",
        workaround: "Backward compatibility layer exists but use v4 ADT-prefixed functions for new scripts"
      }
    );

    return issues;
  },

  /**
   * Assess deployment risk.
   */
  _assessDeploymentRisk(analyzerData, deploymentData) {
    let riskScore = 0;
    const factors = [];

    // Installer type risk
    if (analyzerData.installerType === "EXE") {
      riskScore += 15;
      factors.push({ factor: "EXE installer (less predictable than MSI)", impact: 15 });
    }

    // Prerequisites
    if (analyzerData.prerequisites && analyzerData.prerequisites.length > 0) {
      riskScore += 10 * analyzerData.prerequisites.length;
      factors.push({ factor: `${analyzerData.prerequisites.length} prerequisite(s) required`, impact: 10 * analyzerData.prerequisites.length });
    }

    // Common issues count
    if (analyzerData.commonIssues && analyzerData.commonIssues.length > 2) {
      riskScore += 10;
      factors.push({ factor: `${analyzerData.commonIssues.length} known issues documented`, impact: 10 });
    }

    // Large installer
    const sizeStr = (analyzerData.estimatedSize || "").toLowerCase();
    if (sizeStr.includes("gb") || (sizeStr.includes("mb") && parseInt(sizeStr) > 500)) {
      riskScore += 10;
      factors.push({ factor: `Large installer (${analyzerData.estimatedSize})`, impact: 10 });
    }

    // Auto-update concerns
    if (analyzerData.autoUpdateBehavior && !analyzerData.autoUpdateBehavior.includes("No auto-update")) {
      riskScore += 5;
      factors.push({ factor: "Application has auto-update behavior to manage", impact: 5 });
    }

    // Confidence from analyzer
    const confidence = analyzerData.confidence || 0.7;
    if (confidence < 0.8) {
      riskScore += 20;
      factors.push({ factor: "Low analyzer confidence (app not in knowledge base)", impact: 20 });
    }

    // Determine level
    let level, recommendation;
    if (riskScore <= 15) {
      level = "Low";
      recommendation = "Standard deployment procedure. Deploy to pilot group, then production.";
    } else if (riskScore <= 35) {
      level = "Medium";
      recommendation = "Extended pilot testing recommended. Monitor closely for first 24 hours.";
    } else if (riskScore <= 55) {
      level = "High";
      recommendation = "Thorough testing on isolated VMs required. Deploy to pilot group for 1 week before production.";
    } else {
      level = "Critical";
      recommendation = "Manual review required. Test extensively in lab environment. Consider repackaging or alternative deployment method.";
    }

    return {
      overallRisk: level,
      riskScore: Math.min(riskScore, 100),
      recommendation: recommendation,
      factors: factors
    };
  },

  _simulateProcessing(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};

window.TroubleshootingAgent = TroubleshootingAgent;
