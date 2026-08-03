/**
 * APDA — Analyzer Agent
 * Inspects application details and extracts metadata for the packaging pipeline.
 * Input: User-provided app details (name, version, type, path, notes)
 * Output: Structured JSON with installer analysis, silent switches, prerequisites,
 *         and enterprise packaging decision (ISS/INF/MST/Recapture/Active Setup)
 */

const AnalyzerAgent = {

  name: "Analyzer",
  icon: "🔍",
  description: "Inspects the application and extracts metadata, silent switches, and prerequisites.",

  /**
   * Run the analyzer agent on user input.
   * @param {Object} input - User form data
   * @param {string} input.appName - Application name
   * @param {string} input.version - Application version
   * @param {string} input.installerType - MSI, EXE, or MSIX
   * @param {string} input.installerPath - Path to installer file
   * @param {string} input.architecture - x64, x86, or ARM64
   * @param {string} input.customSwitches - User-provided custom switches (optional)
   * @param {string} input.notes - Additional notes (optional)
   * @returns {Object} Structured JSON analysis result
   */
  async analyze(input) {
    const startTime = Date.now();

    // Step 0: Check if a similar application was previously packaged successfully in history
    let previousSuccess = null;
    let reusedFromHistory = false;
    try {
      const history = JSON.parse(localStorage.getItem("apda_history") || "[]");
      previousSuccess = history.find(run => {
        if (run.status !== "complete") return false;
        const prevName = (run.analyzer?.data?.appName || "").toLowerCase();
        const currName = (input.appName || "").toLowerCase();
        return prevName === currName || (prevName && currName && (prevName.includes(currName) || currName.includes(prevName)));
      });
      if (previousSuccess) {
        reusedFromHistory = true;
      }
    } catch (e) {
      console.warn("Failed to check packaging history:", e);
    }

    // Step 1: Look up in the knowledge base
    const knownApp = window.lookupApp ? window.lookupApp(input.appName) : null;

    // Step 2: Determine installer type
    const installerType = this._resolveInstallerType(input.installerType, input.installerPath, knownApp);

    // Step 3: Get silent switches
    let silentSwitches = "";
    if (reusedFromHistory && previousSuccess.analyzer?.data?.silentSwitches && (!input.customSwitches || !input.customSwitches.trim())) {
      silentSwitches = previousSuccess.analyzer.data.silentSwitches;
    } else {
      silentSwitches = this._resolveSilentSwitches(input, installerType, knownApp);
    }

    // Step 4: Get uninstall switches
    let uninstallSwitches = "";
    if (reusedFromHistory && previousSuccess.analyzer?.data?.uninstallSwitches) {
      uninstallSwitches = previousSuccess.analyzer.data.uninstallSwitches;
    } else {
      uninstallSwitches = this._resolveUninstallSwitches(installerType, knownApp);
    }

    // Step 5: Get detection rules
    let detectionRules = null;
    if (reusedFromHistory && previousSuccess.analyzer?.data?.detectionRules) {
      detectionRules = previousSuccess.analyzer.data.detectionRules;
    } else {
      detectionRules = this._resolveDetectionRules(input, installerType, knownApp);
    }

    // Step 6: Get prerequisites
    const prerequisites = knownApp ? knownApp.prerequisites : this._inferPrerequisites(input);

    // Step 7: Get common issues and incorporate previous failure scenarios to avoid them
    const commonIssues = knownApp ? [...knownApp.commonIssues] : this._inferCommonIssues(installerType);
    if (reusedFromHistory && previousSuccess.troubleshooter?.data?.knownIssues) {
      previousSuccess.troubleshooter.data.knownIssues.forEach(issue => {
        const issueStr = `Previous deployment issue avoided: ${issue.issue} (Mitigation: ${issue.workaround})`;
        if (!commonIssues.some(i => i.includes(issue.issue))) {
          commonIssues.push(issueStr);
        }
      });
    }

    // Step 8: Build publisher info
    const publisher = knownApp ? knownApp.publisher : (input.publisher || (reusedFromHistory ? previousSuccess.analyzer?.data?.publisher : null) || "Unknown Publisher");

    // Step 9: Estimate size
    const estimatedSize = knownApp ? knownApp.estimatedSize : (input.estimatedSize || (reusedFromHistory ? previousSuccess.analyzer?.data?.estimatedSize : null) || "Unknown");

    // Step 10: Architecture
    const architecture = input.architecture || (knownApp && knownApp.architecture ? knownApp.architecture[0] : (reusedFromHistory ? previousSuccess.analyzer?.data?.architecture : null) || "x64");

    // Step 11: Category
    const category = knownApp ? knownApp.category : (reusedFromHistory ? previousSuccess.analyzer?.data?.category : null) || "General";

    // Step 12: Detect installer technology (Inno, NSIS, InstallShield, etc.)
    const installerTechnology = this._detectInstallerTechnology(input, installerType, knownApp);

    // Step 13: Enterprise Packaging Decision Engine
    // Applies rules: Case 1 (EXE fallback), Case 2 (MSI→MST), Case 3 (loose files→recapture), Case 4 (per-user→Active Setup)
    const packagingDecision = this._determinePackagingMethod({
      installerType,
      installerTechnology,
      silentSwitches,
      installerPath: input.installerPath || "",
      notes: input.notes || "",
      scenario: input.scenario || "standard",
      knownApp
    });

    // Simulate processing time for realistic UX
    await this._simulateProcessing(800);

    const processingTime = Date.now() - startTime;

    return {
      // User-requested JSON keys
      installer_type: installerType,
      technology: installerTechnology || "Unknown",
      app_name: knownApp ? knownApp.appName : (reusedFromHistory ? previousSuccess.analyzer?.data?.appName : null) || input.appName,
      version: input.version || (reusedFromHistory ? previousSuccess.analyzer?.data?.version : null) || "Latest",
      publisher: publisher,
      product_code: detectionRules?.msiProductCode || "",
      architecture: architecture,

      // UI/Envelope keys
      agent: "analyzer",
      status: "complete",
      timestamp: new Date().toISOString(),
      processingTimeMs: processingTime,
      confidence: knownApp ? 0.95 : (reusedFromHistory ? 0.85 : 0.70),
      source: knownApp ? "knowledge_base" : (reusedFromHistory ? "history_reuse" : "heuristic_analysis"),
      data: {
        appName: knownApp ? knownApp.appName : (reusedFromHistory ? previousSuccess.analyzer?.data?.appName : null) || input.appName,
        version: input.version || (reusedFromHistory ? previousSuccess.analyzer?.data?.version : null) || "Latest",
        installerType: installerType,
        installerTechnology: installerTechnology,
        architecture: architecture,
        category: category,
        publisher: publisher,
        estimatedSize: estimatedSize,
        silentSwitches: silentSwitches,
        uninstallSwitches: uninstallSwitches,
        detectionRules: detectionRules,
        prerequisites: prerequisites,
        commonIssues: commonIssues,
        packagingDecision: packagingDecision,
        detectedLanguage: "en-US",
        autoUpdateBehavior: knownApp ? knownApp.autoUpdateBehavior : (reusedFromHistory ? previousSuccess.analyzer?.data?.autoUpdateBehavior : null) || "Unknown — review vendor documentation",
        logPath: knownApp ? knownApp.logPath : this._inferLogPath(input.appName, installerType),
        installerPath: input.installerPath || "",
        notes: input.notes || "",
        reusedFromHistory: reusedFromHistory,
        previousRunTimestamp: reusedFromHistory ? previousSuccess.timestamp : null
      }
    };
  },

  /**
   * Resolve the installer type from user input or heuristics.
   * Also detects "LOOSE" when user selects loose-files scenario or path is a directory.
   */
  _resolveInstallerType(userType, path, knownApp) {
    if (userType && userType !== "auto") return userType.toUpperCase();
    if (path) {
      const ext = path.split(".").pop().toLowerCase();
      if (ext === "msi") return "MSI";
      if (ext === "msix" || ext === "appx") return "MSIX";
      if (ext === "exe") return "EXE";
      // If the path looks like a folder (no extension or trailing backslash), treat as loose files
      if (!ext || ext === path || path.endsWith("\\") || path.endsWith("/")) return "LOOSE";
    }
    if (knownApp && knownApp.installerTypes.length > 0) {
      return knownApp.installerTypes[0]; // Prefer first listed type
    }
    return "EXE";
  },

  /**
   * Resolve silent installation switches.
   */
  _resolveSilentSwitches(input, installerType, knownApp) {
    // User override takes priority
    if (input.customSwitches && input.customSwitches.trim()) {
      return input.customSwitches.trim();
    }

    // Knowledge base
    if (knownApp && knownApp.silentSwitches[installerType]) {
      return knownApp.silentSwitches[installerType];
    }

    // Heuristic defaults
    const defaults = {
      MSI: "/qn /norestart ALLUSERS=1",
      EXE: "/S /silent",
      MSIX: "Add-AppxProvisionedPackage -Online -PackagePath <path> -SkipLicense"
    };
    return defaults[installerType] || "/S";
  },

  /**
   * Resolve uninstall switches.
   */
  _resolveUninstallSwitches(installerType, knownApp) {
    if (knownApp && knownApp.uninstallSwitches[installerType]) {
      return knownApp.uninstallSwitches[installerType];
    }

    const defaults = {
      MSI: "/qn /norestart",
      EXE: "/S /uninstall",
      MSIX: "Remove-AppxProvisionedPackage"
    };
    return defaults[installerType] || "/S";
  },

  /**
   * Resolve detection rules.
   */
  _resolveDetectionRules(input, installerType, knownApp) {
    if (knownApp && knownApp.detectionRules) {
      return knownApp.detectionRules;
    }

    // Generate heuristic detection rules
    const appNameClean = input.appName.replace(/[^a-zA-Z0-9\s]/g, "").trim();
    return {
      file: {
        path: `%ProgramFiles%\\${appNameClean}\\${appNameClean.replace(/\s/g, "")}.exe`,
        versionCheck: true
      },
      registry: {
        path: `HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${appNameClean}`,
        valueName: "DisplayVersion",
        comparison: "GreaterThanOrEqual"
      },
      msiProductCode: installerType === "MSI" ? "{PRODUCT-CODE-HERE}" : null
    };
  },

  /**
   * Infer prerequisites based on app details.
   */
  _inferPrerequisites(input) {
    const prereqs = [];
    const name = (input.appName || "").toLowerCase();
    const notes = (input.notes || "").toLowerCase();

    if (name.includes(".net") || notes.includes(".net")) prereqs.push(".NET Runtime");
    if (name.includes("java") || notes.includes("java")) prereqs.push("Java Runtime Environment");
    if (notes.includes("webview2") || notes.includes("webview")) prereqs.push("WebView2 Runtime");
    if (notes.includes("vc++") || notes.includes("visual c++") || notes.includes("vcredist")) {
      prereqs.push("Visual C++ Redistributable");
    }

    return prereqs;
  },

  /**
   * Infer common issues based on installer type.
   */
  _inferCommonIssues(installerType) {
    const issues = [];
    if (installerType === "MSI") {
      issues.push("Ensure no other MSI installations are running (error 1618)");
      issues.push("Check for pending reboots before deployment");
    }
    if (installerType === "EXE") {
      issues.push("Silent switch may vary — verify with vendor documentation");
      issues.push("EXE installers may wrap an internal MSI — check for embedded MSI");
    }
    if (installerType === "MSIX") {
      issues.push("MSIX requires Windows 10 1709+ or Windows 11");
      issues.push("Sideloading must be enabled for non-Store MSIX packages");
    }
    return issues;
  },

  /**
   * Infer log path from app name and installer type.
   */
  _inferLogPath(appName, installerType) {
    const safeName = (appName || "App").replace(/[^a-zA-Z0-9]/g, "_");
    if (installerType === "MSI") return `%TEMP%\\${safeName}_MSI_Install.log`;
    return `%TEMP%\\${safeName}_Install.log`;
  },

  /**
   * Detect installer technology for EXE-based installers.
   * Determines if EXE uses Inno Setup, NSIS, InstallShield, WiX Burn, or is Unknown.
   */
  _detectInstallerTechnology(input, installerType, knownApp) {
    if (installerType !== "EXE") return null;

    const path = (input.installerPath || "").toLowerCase();
    const notes = (input.notes || "").toLowerCase();
    const name = (input.appName || "").toLowerCase();

    // Check knowledge base for known technology hints
    if (knownApp) {
      const switches = (knownApp.silentSwitches?.EXE || "").toLowerCase();
      if (switches.includes("/verysilent")) return "InnoSetup";
      if (switches.includes("--silent") || switches.includes("/silent")) return "Custom";
      if (switches.includes("/s ") || switches === "/s") return "NSIS";
      if (switches.includes("/configure")) return "ClickToRun";
      if (switches.includes("/quiet") || switches.includes("/q")) return "Custom";
    }

    // Heuristic from notes or path
    if (notes.includes("inno") || notes.includes("innosetup")) return "InnoSetup";
    if (notes.includes("nsis") || notes.includes("nullsoft")) return "NSIS";
    if (notes.includes("installshield") || notes.includes("iss")) return "InstallShield";
    if (notes.includes("wix") || notes.includes("burn")) return "WiXBurn";
    if (notes.includes("wise")) return "WiseInstaller";
    if (notes.includes("installaware")) return "InstallAware";
    if (notes.includes("advanced installer")) return "AdvancedInstaller";

    // Heuristic from silent switch patterns
    const switches = (input.customSwitches || "").toLowerCase();
    if (switches.includes("/verysilent")) return "InnoSetup";
    if (switches.includes("/s")) return "NSIS";

    return "Unknown";
  },

  /**
   * Enterprise Packaging Decision Engine.
   * Applies four rules to determine the optimal packaging method:
   *   Case 1: EXE with no known silent switch → try ISS, INF, then recapture
   *   Case 2: MSI exists → do NOT repackage, generate MST transform
   *   Case 3: Loose files (no installer) → recapture with file + registry monitoring
   *   Case 4: Per-user setup required → implement Active Setup for per-user provisioning
   */
  _determinePackagingMethod(context) {
    const {
      installerType,
      installerTechnology,
      silentSwitches,
      installerPath,
      notes,
      scenario,
      knownApp
    } = context;

    const notesLower = (notes || "").toLowerCase();

    // ──────── Case 4: Per-user setup ────────
    // If the user explicitly flagged per-user, or notes mention per-user/active-setup
    if (
      scenario === "per-user" ||
      notesLower.includes("per-user") ||
      notesLower.includes("per user") ||
      notesLower.includes("active setup") ||
      notesLower.includes("user context") ||
      notesLower.includes("hkcu")
    ) {
      return {
        case: 4,
        method: "ActiveSetup",
        label: "Active Setup (Per-User Provisioning)",
        description: "Application requires per-user configuration. Active Setup will run once per user at logon to provision user-level settings, registry keys, or file copies.",
        deploymentApproach: "active_setup",
        commands: {
          registryKey: 'HKLM:\\SOFTWARE\\Microsoft\\Active Setup\\Installed Components\\{CUSTOM-GUID}',
          stubPath: '"C:\\Program Files\\<AppName>\\setup.exe" /configure-user',
          version: '1,0,0,0',
          isInstalled: 1
        },
        psadtNote: "Use Set-ADTActiveSetup cmdlet in PSADT v4 to configure Active Setup automatically.",
        risks: [
          "Active Setup runs synchronously at user logon — keep execution time under 60 seconds",
          "Each user sees a brief 'Configuring components' message during first logon",
          "Must increment Version string to re-trigger for updates"
        ]
      };
    }

    // ──────── Case 3: Loose files (no installer) ────────
    if (
      installerType === "LOOSE" ||
      scenario === "loose-files" ||
      notesLower.includes("loose files") ||
      notesLower.includes("no installer") ||
      notesLower.includes("xcopy") ||
      notesLower.includes("portable") ||
      notesLower.includes("copy files")
    ) {
      return {
        case: 3,
        method: "Recapture",
        label: "Recapture (Loose Files Packaging)",
        description: "No traditional installer detected. The application will be packaged using the recapture method: monitoring file system and registry changes during a manual install to produce a deployable package.",
        deploymentApproach: "recapture",
        commands: {
          captureStart: 'Start-ProcessMonitor -MonitorFiles -MonitorRegistry -BaselinePath "C:\\Capture\\Baseline"',
          captureStop: 'Stop-ProcessMonitor -OutputPath "C:\\Capture\\Delta"',
          packageBuild: 'New-AppPackage -SourcePath "C:\\Capture\\Delta" -OutputPath "C:\\Packages\\<AppName>.intunewin"'
        },
        psadtNote: "In PSADT, use Copy-ADTFile and Set-ADTRegistryKey to replicate captured file + registry deltas.",
        risks: [
          "Recapture accuracy depends on clean baseline snapshot",
          "Use a clean VM or snapshot before capture",
          "Registry changes may include machine-specific GUIDs — review delta carefully"
        ]
      };
    }

    // ──────── Case 2: MSI exists ────────
    if (installerType === "MSI") {
      return {
        case: 2,
        method: "MST",
        label: "MSI + MST Transform (No Repackaging)",
        description: "MSI installer detected. Do NOT repackage. Generate an MST (transform) file to apply enterprise customizations on top of the vendor MSI.",
        deploymentApproach: "msi_mst",
        commands: {
          install: `msiexec /i "<installer.msi>" TRANSFORMS="<AppName>.mst" ${silentSwitches}`,
          generateMST: 'Use Orca.exe or InstEd to create the MST transform file',
          applyCustomizations: [
            'Suppress desktop shortcuts (DESKTOPSHORTCUT=0)',
            'Enforce per-machine install (ALLUSERS=1)',
            'Disable auto-update properties',
            'Set custom install directory if required'
          ]
        },
        mstProperties: {
          ALLUSERS: "1",
          ARPNOMODIFY: "1",
          ARPNOREMOVE: "0",
          REBOOT: "ReallySuppress",
          MSIINSTALLPERUSER: "0"
        },
        psadtNote: "In PSADT, pass -AddParameters 'TRANSFORMS=<AppName>.mst' to Start-ADTMsiProcess.",
        risks: [
          "MST must be re-validated when the vendor updates the base MSI",
          "Property table changes in new MSI versions can invalidate MST",
          "Always test MST against the exact MSI version being deployed"
        ]
      };
    }

    // ──────── Case 1: EXE with unknown/no silent switch ────────
    if (installerType === "EXE") {
      const hasKnownSwitch = knownApp && knownApp.silentSwitches?.EXE;
      const isGenericSwitch = !hasKnownSwitch && (silentSwitches === "/S /silent" || silentSwitches === "/S");

      if (hasKnownSwitch && !isGenericSwitch) {
        // Known EXE with verified silent switch — standard packaging
        return {
          case: 1,
          method: "Standard",
          label: "Standard EXE Silent Install",
          description: `Known silent switch for this EXE installer (technology: ${installerTechnology || 'auto-detected'}). Standard deployment approach will be used.`,
          deploymentApproach: "standard_exe",
          installerTechnology: installerTechnology,
          commands: {
            install: `"<installer.exe>" ${silentSwitches}`
          },
          risks: []
        };
      }

      // EXE with no known silent switch — apply ISS → INF → Recapture fallback
      const fallbackChain = [];

      // Try 1: InstallShield ISS response file method
      if (installerTechnology === "InstallShield" || installerTechnology === "Unknown") {
        fallbackChain.push({
          priority: 1,
          method: "ISS",
          label: "InstallShield Response File (ISS)",
          description: "Record an ISS response file by running the installer with /r, then replay silently with /s /f1.",
          commands: {
            record: '"<installer.exe>" /r /f1"C:\\Temp\\setup.iss"',
            replay: '"<installer.exe>" /s /f1"C:\\Temp\\setup.iss" /f2"C:\\Temp\\setup.log"'
          }
        });
      }

      // Try 2: INF-based silent install
      fallbackChain.push({
        priority: 2,
        method: "INF",
        label: "INF-Based Silent Install",
        description: "Some legacy EXE installers support INF-driven silent installation via SETUPAPI or AdvancedINF.",
        commands: {
          install: 'rundll32.exe advpack.dll,LaunchINFSection "<app>.inf",DefaultInstall,1,',
          alternative: 'rundll32.exe setupapi.dll,InstallHinfSection DefaultInstall 132 "<app>.inf"'
        }
      });

      // Try 3: Recapture as last resort
      fallbackChain.push({
        priority: 3,
        method: "Recapture",
        label: "Recapture (Snapshot Packaging)",
        description: "If ISS and INF methods fail, use snapshot-based recapture: take a clean VM baseline, install manually, capture delta.",
        commands: {
          captureStart: 'Start-ProcessMonitor -MonitorFiles -MonitorRegistry -BaselinePath "C:\\Capture\\Baseline"',
          manualInstall: '# Run the installer manually and complete the wizard',
          captureStop: 'Stop-ProcessMonitor -OutputPath "C:\\Capture\\Delta"',
          packageBuild: 'New-AppPackage -SourcePath "C:\\Capture\\Delta" -OutputPath "C:\\Packages\\<AppName>.intunewin"'
        }
      });

      return {
        case: 1,
        method: "FallbackChain",
        label: "EXE Silent Switch Fallback (ISS → INF → Recapture)",
        description: `No verified silent switch found for this EXE (technology: ${installerTechnology || 'Unknown'}). Applying enterprise fallback chain: try InstallShield ISS recording, then INF method, then full recapture.`,
        deploymentApproach: "exe_fallback",
        installerTechnology: installerTechnology,
        fallbackChain: fallbackChain,
        commands: {
          install: `"<installer.exe>" ${silentSwitches}  # Unverified — may not work silently`
        },
        risks: [
          "Generic /S switch is unverified and may launch the installer GUI",
          "Always test silent install in a VM before deploying to production",
          "ISS method only works with InstallShield-based EXEs",
          "Recapture should be the last resort — it is the most labor-intensive"
        ]
      };
    }

    // Default: MSIX or other — standard approach
    return {
      case: 0,
      method: "Standard",
      label: "Standard Deployment",
      description: `Standard deployment for ${installerType} package.`,
      deploymentApproach: "standard",
      commands: { install: silentSwitches },
      risks: []
    };
  },

  /**
   * Simulate processing delay for realistic agent UX.
   */
  _simulateProcessing(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};

window.AnalyzerAgent = AnalyzerAgent;
