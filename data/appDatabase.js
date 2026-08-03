/**
 * APDA — Enterprise Application Knowledge Base
 * Contains silent install switches, detection rules, prerequisites,
 * and common issues for 50+ enterprise applications.
 */

const APP_DATABASE = {
  /* ───────────────── Browsers ───────────────── */
  "google chrome": {
    appName: "Google Chrome",
    publisher: "Google LLC",
    category: "Browser",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart ALLUSERS=1",
      EXE: "--silent --system-level --force-install"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "--uninstall --system-level --force-uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Google Chrome", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" },
      msiProductCode: "{AFB4C498-D514-3E1A-8D0B-4E0AD2AE3789}"
    },
    prerequisites: [],
    commonIssues: ["Chrome update service may conflict with managed installs", "Enterprise policy must be deployed separately via ADMX"],
    estimatedSize: "95 MB",
    autoUpdateBehavior: "Chrome self-updates via GoogleUpdate.exe; consider disabling for managed environments",
    logPath: "%TEMP%\\chrome_installer.log"
  },

  "mozilla firefox": {
    appName: "Mozilla Firefox",
    publisher: "Mozilla Corporation",
    category: "Browser",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart",
      EXE: "-ms"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Mozilla Firefox\\firefox.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Mozilla Firefox", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Use policies.json or ADMX for enterprise configuration", "Disable auto-update for managed deployments"],
    estimatedSize: "80 MB",
    autoUpdateBehavior: "Firefox self-updates; use policies.json to disable",
    logPath: "%TEMP%\\firefox_installer.log"
  },

  "microsoft edge": {
    appName: "Microsoft Edge",
    publisher: "Microsoft Corporation",
    category: "Browser",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86", "ARM64"],
    silentSwitches: {
      MSI: "/qn /norestart DONOTCREATEDESKTOPSHORTCUT=true",
      EXE: "--msedge --channel=stable --system-level --verbose-logging"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "--uninstall --system-level --force-uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Microsoft Edge", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Built into Windows 10/11; use update ring policies", "Ensure ADMX templates are current"],
    estimatedSize: "120 MB",
    autoUpdateBehavior: "Managed via Microsoft Update; ADMX policies control update behavior",
    logPath: "%TEMP%\\MicrosoftEdgeUpdate.log"
  },

  /* ───────────────── Utilities ───────────────── */
  "7-zip": {
    appName: "7-Zip",
    publisher: "Igor Pavlov",
    category: "Utility",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart",
      EXE: "/S"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\7-Zip\\7z.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\7-Zip", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["File association conflicts with WinRAR or WinZip"],
    estimatedSize: "5 MB",
    autoUpdateBehavior: "No auto-update; manual deployment required",
    logPath: null
  },

  "notepad++": {
    appName: "Notepad++",
    publisher: "Don Ho",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/S"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Notepad++\\notepad++.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Notepad++", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Plugins may require additional deployment", "32-bit and 64-bit versions use different paths"],
    estimatedSize: "12 MB",
    autoUpdateBehavior: "Built-in updater; can be disabled via config",
    logPath: null
  },

  "vlc media player": {
    appName: "VLC Media Player",
    publisher: "VideoLAN",
    category: "Multimedia",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart",
      EXE: "/S /L=1033"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\VideoLAN\\VLC\\vlc.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\VLC media player", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["File association conflicts with Windows Media Player", "Codec conflicts with third-party codec packs"],
    estimatedSize: "45 MB",
    autoUpdateBehavior: "Update notification only; no silent auto-update",
    logPath: null
  },

  /* ───────────────── Productivity ───────────────── */
  "adobe acrobat reader": {
    appName: "Adobe Acrobat Reader DC",
    publisher: "Adobe Inc.",
    category: "Productivity",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart EULA_ACCEPT=YES SUPPRESS_APP_LAUNCH=YES DISABLE_CACHE=1",
      EXE: "/sAll /msi /norestart /qn EULA_ACCEPT=YES"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/sAll /msi /norestart /qn"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Adobe\\Acrobat DC\\Acrobat\\Acrobat.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{AC76BA86-7AD7-1033-7B44-AC0F074E4100}", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Adobe ARM auto-update service may conflict", "Use Adobe Customization Wizard for enterprise config", "Patching requires base + patch MSP deployment"],
    estimatedSize: "250 MB",
    autoUpdateBehavior: "Adobe ARM service; disable via registry DWORD HKLM:\\SOFTWARE\\Adobe\\Adobe ARM\\1\\{ProductId}\\Mode = 0",
    logPath: "%TEMP%\\AdobeReader_install.log"
  },

  "microsoft 365 apps": {
    appName: "Microsoft 365 Apps for Enterprise",
    publisher: "Microsoft Corporation",
    category: "Productivity",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/configure configuration.xml"
    },
    uninstallSwitches: {
      EXE: "/configure uninstall.xml"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Microsoft Office\\root\\Office16\\WINWORD.EXE", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Office\\ClickToRun\\Configuration", valueName: "VersionToReport", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Requires ODT (Office Deployment Tool)", "XML config must specify channels, products, and languages", "Cannot mix MSI and Click-to-Run versions"],
    estimatedSize: "2.5 GB",
    autoUpdateBehavior: "Click-to-Run auto-update; managed via update channel policies",
    logPath: "%TEMP%\\OfficeSetup.log"
  },

  "libreoffice": {
    appName: "LibreOffice",
    publisher: "The Document Foundation",
    category: "Productivity",
    installerTypes: ["MSI"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart ADDLOCAL=ALL REGISTER_ALL_MSO_TYPES=1 UI_LANGS=en_US ISCHECKFORPRODUCTUPDATES=0"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\LibreOffice\\program\\soffice.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{GUID}", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["File association conflicts with Microsoft Office", "Helppack and language packs are separate MSI installers"],
    estimatedSize: "350 MB",
    autoUpdateBehavior: "Built-in updater; disable via Tools > Options > Online Update",
    logPath: null
  },

  /* ───────────────── Communication ───────────────── */
  "microsoft teams": {
    appName: "Microsoft Teams",
    publisher: "Microsoft Corporation",
    category: "Communication",
    installerTypes: ["MSI", "EXE", "MSIX"],
    architecture: ["x64", "x86", "ARM64"],
    silentSwitches: {
      MSI: "/qn /norestart ALLUSER=1 ALLUSERS=1",
      EXE: "--silent",
      MSIX: "Add-AppxProvisionedPackage"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "--uninstall --silent",
      MSIX: "Remove-AppxProvisionedPackage"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\Teams Installer\\Teams.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Teams Machine-Wide Installer", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 4.5", "WebView2 Runtime"],
    commonIssues: ["New Teams (v2) uses MSIX; classic Teams uses EXE/MSI", "Per-user vs machine-wide install distinction is critical", "VDI environments require special optimization flags"],
    estimatedSize: "150 MB",
    autoUpdateBehavior: "Auto-updates via Teams Updater service",
    logPath: "%LOCALAPPDATA%\\Microsoft\\Teams\\SquirrelSetup.log"
  },

  "zoom workplace": {
    appName: "Zoom Workplace",
    publisher: "Zoom Video Communications, Inc.",
    category: "Communication",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart ZoomAutoUpdate=true ZNoDesktopShortCut=true",
      EXE: "/silent /install"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/silent /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Zoom\\bin\\Zoom.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{796AE498-7AFA-4C57-AF9F-C3B39B5E0C14}", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["User-level vs machine-level install confusion", "Auto-update may override managed versions", "SSO/SAML config requires additional registry keys"],
    estimatedSize: "120 MB",
    autoUpdateBehavior: "ZoomAutoUpdate MSI property controls; can be disabled centrally",
    logPath: "%TEMP%\\Zoom_install.log"
  },

  "slack": {
    appName: "Slack",
    publisher: "Slack Technologies, LLC",
    category: "Communication",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64"],
    silentSwitches: {
      MSI: "/qn /norestart",
      EXE: "--silent"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "--silent --uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Slack\\slack.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Slack", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Per-user install is default; machine-wide MSI must be used for enterprise", "Auto-update via Squirrel framework"],
    estimatedSize: "180 MB",
    autoUpdateBehavior: "Auto-updates via Squirrel; machine-wide MSI provides better control",
    logPath: null
  },

  "cisco webex": {
    appName: "Cisco Webex",
    publisher: "Cisco Systems, Inc.",
    category: "Communication",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart ALLUSERS=1 ACCEPT_EULA=TRUE",
      EXE: "/silent /install"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/silent /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Cisco Spark\\CiscoCollabHost.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Cisco Webex", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Webex Meetings and Webex App are separate products", "Legacy Meeting Center plugin must be removed first"],
    estimatedSize: "200 MB",
    autoUpdateBehavior: "Auto-updates controlled via admin portal policies",
    logPath: "%TEMP%\\WebexInstall.log"
  },

  /* ───────────────── Development Tools ───────────────── */
  "visual studio code": {
    appName: "Visual Studio Code",
    publisher: "Microsoft Corporation",
    category: "Development",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86", "ARM64"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART /MERGETASKS=!runcode,addcontextmenufiles,addcontextmenufolders,associatewithfiles,addtopath"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Microsoft VS Code\\Code.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{EA457B21-F73E-494C-ACAB-524FDE069978}_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["User vs System installer — always use System installer for enterprise", "Extensions must be deployed separately via policy or profile sync"],
    estimatedSize: "85 MB",
    autoUpdateBehavior: "Built-in auto-update; disable via settings.json: update.mode = none",
    logPath: "%TEMP%\\vscode_install.log"
  },

  "git for windows": {
    appName: "Git for Windows",
    publisher: "The Git Development Community",
    category: "Development",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART /NOCANCEL /SP- /CLOSEAPPLICATIONS /RESTARTAPPLICATIONS /COMPONENTS=\"icons,ext\\reg\\shellhere,assoc,assoc_sh\""
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Git\\cmd\\git.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Git_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["PATH variable may not update until next logon", "Credential manager selection impacts SSO"],
    estimatedSize: "55 MB",
    autoUpdateBehavior: "No auto-update mechanism",
    logPath: null
  },

  "python": {
    appName: "Python",
    publisher: "Python Software Foundation",
    category: "Development",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/quiet InstallAllUsers=1 PrependPath=1 Include_test=0 Include_pip=1"
    },
    uninstallSwitches: {
      EXE: "/quiet /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Python3*\\python.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Python\\PythonCore\\3.*\\InstallPath", valueName: "(Default)", comparison: "Exists" }
    },
    prerequisites: [],
    commonIssues: ["Multiple versions can coexist; version-specific paths required", "pip may need proxy configuration in enterprise networks"],
    estimatedSize: "100 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: "%TEMP%\\Python_install.log"
  },

  "nodejs": {
    appName: "Node.js",
    publisher: "OpenJS Foundation",
    category: "Development",
    installerTypes: ["MSI"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\nodejs\\node.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{NODE-GUID}", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["LTS vs Current version selection", "npm proxy configuration for enterprise networks", "Global modules path permissions"],
    estimatedSize: "35 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: null
  },

  /* ───────────────── Runtimes & Frameworks ───────────────── */
  "java runtime": {
    appName: "Java Runtime Environment (JRE)",
    publisher: "Oracle Corporation",
    category: "Runtime",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart",
      EXE: "/s INSTALL_SILENT=1 STATIC=0 AUTO_UPDATE=0 WEB_JAVA=1 WEB_JAVA_SECURITY_LEVEL=H WEB_ANALYTICS=0 EULA=0 REBOOT=0 NOSTARTMENU=1 SPONSORS=0"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/s"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Java\\jre*\\bin\\java.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\JavaSoft\\Java Runtime Environment", valueName: "CurrentVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Oracle licensing changed in 2019; consider Adoptium/Eclipse Temurin for enterprise", "Multiple JRE versions can cause conflicts", "Browser plugin is deprecated"],
    estimatedSize: "75 MB",
    autoUpdateBehavior: "Java Auto Update via jusched.exe; disable via deployment.properties",
    logPath: "%TEMP%\\java_install.log"
  },

  ".net framework": {
    appName: ".NET Framework",
    publisher: "Microsoft Corporation",
    category: "Runtime",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/q /norestart /ChainingPackage ADMINDEPLOYMENT"
    },
    uninstallSwitches: {
      EXE: "/q /norestart /uninstall"
    },
    detectionRules: {
      file: { path: "%SystemRoot%\\Microsoft.NET\\Framework64\\v4.0.30319\\clr.dll", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\NET Framework Setup\\NDP\\v4\\Full", valueName: "Release", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Version 4.8+ is included in Windows 10/11", "Side-by-side versions (2.0, 3.5, 4.x) require separate handling", "Reboot may be required"],
    estimatedSize: "65 MB",
    autoUpdateBehavior: "Delivered via Windows Update",
    logPath: "%TEMP%\\dd_NDP-install.log"
  },

  ".net runtime": {
    appName: ".NET Runtime",
    publisher: "Microsoft Corporation",
    category: "Runtime",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86", "ARM64"],
    silentSwitches: {
      EXE: "/install /quiet /norestart"
    },
    uninstallSwitches: {
      EXE: "/uninstall /quiet /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\dotnet\\dotnet.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\dotnet\\Setup\\InstalledVersions\\x64\\sharedhost", valueName: "Version", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Multiple runtime versions can coexist", "ASP.NET Core Runtime and Desktop Runtime are separate"],
    estimatedSize: "55 MB",
    autoUpdateBehavior: "No auto-update; managed via deployment",
    logPath: "%TEMP%\\dotnet_install.log"
  },

  "visual c++ redistributable": {
    appName: "Microsoft Visual C++ Redistributable",
    publisher: "Microsoft Corporation",
    category: "Runtime",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/install /quiet /norestart"
    },
    uninstallSwitches: {
      EXE: "/uninstall /quiet /norestart"
    },
    detectionRules: {
      file: { path: "%SystemRoot%\\System32\\vcruntime140.dll", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\VisualStudio\\14.0\\VC\\Runtimes\\X64", valueName: "Installed", comparison: "Equals" }
    },
    prerequisites: [],
    commonIssues: ["Multiple versions (2005–2022) may all be required", "x86 and x64 versions must be installed separately", "2015, 2017, 2019, 2022 are binary compatible"],
    estimatedSize: "25 MB",
    autoUpdateBehavior: "Delivered via Windows Update",
    logPath: "%TEMP%\\dd_vcredist_install.log"
  },

  "webview2 runtime": {
    appName: "Microsoft Edge WebView2 Runtime",
    publisher: "Microsoft Corporation",
    category: "Runtime",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86", "ARM64"],
    silentSwitches: {
      EXE: "/silent /install"
    },
    uninstallSwitches: {
      EXE: "/silent /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\Microsoft\\EdgeWebView\\Application\\*\\msedgewebview2.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}", valueName: "pv", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Required by many modern apps (Teams, Power BI Desktop, etc.)", "Evergreen vs Fixed version deployment"],
    estimatedSize: "130 MB",
    autoUpdateBehavior: "Auto-updates via Microsoft Edge Update service",
    logPath: null
  },

  /* ───────────────── Security ───────────────── */
  "crowdstrike falcon sensor": {
    appName: "CrowdStrike Falcon Sensor",
    publisher: "CrowdStrike, Inc.",
    category: "Security",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/install /quiet /norestart CID=<CID_VALUE>"
    },
    uninstallSwitches: {
      EXE: "/uninstall MAINTENANCE_TOKEN=<TOKEN> /quiet"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\CrowdStrike\\CSFalconService.exe", versionCheck: true },
      registry: { path: "HKLM:\\SYSTEM\\CurrentControlSet\\Services\\CSFalconService", valueName: "ImagePath", comparison: "Exists" }
    },
    prerequisites: [],
    commonIssues: ["CID must be obtained from Falcon console", "Maintenance token required for uninstall", "Kernel driver requires reboot"],
    estimatedSize: "85 MB",
    autoUpdateBehavior: "Managed via Falcon console sensor update policies",
    logPath: "%WINDIR%\\Temp\\CrowdStrike\\CSFalconInstall.log"
  },

  "cisco anyconnect": {
    appName: "Cisco AnyConnect Secure Mobility Client",
    publisher: "Cisco Systems, Inc.",
    category: "Security",
    installerTypes: ["MSI"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart PRE_DEPLOY_DISABLE_VPN=1"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\Cisco\\Cisco AnyConnect Secure Mobility Client\\vpnui.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\Cisco\\Cisco AnyConnect Secure Mobility Client", valueName: "Version", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Multiple modules (VPN, DART, Posture, ISE) are separate MSIs", "Profile XML must be pre-deployed to ProgramData", "Order of module installation matters"],
    estimatedSize: "75 MB",
    autoUpdateBehavior: "Controlled via ASA/ISE head-end",
    logPath: "%TEMP%\\anyconnect-install.log"
  },

  /* ───────────────── Remote Access ───────────────── */
  "beyondtrust remote support": {
    appName: "BeyondTrust Remote Support",
    publisher: "BeyondTrust Corporation",
    category: "Remote Access",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart KEY_INFO=<SITE_KEY>",
      EXE: "/silent /install"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/silent /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\BeyondTrust\\bomgar-scc.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\BeyondTrust", valueName: "Version", comparison: "Exists" }
    },
    prerequisites: [".NET Framework 4.5"],
    commonIssues: ["Jump Client requires unique key per site", "Pinned vs unpinned sessions"],
    estimatedSize: "35 MB",
    autoUpdateBehavior: "Managed via BeyondTrust appliance",
    logPath: null
  },

  /* ───────────────── Imaging / Design ───────────────── */
  "greenshot": {
    appName: "Greenshot",
    publisher: "Greenshot",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART /SUPPRESSMSGBOXES"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Greenshot\\Greenshot.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Greenshot_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 3.5"],
    commonIssues: ["Print Screen key conflict with Snipping Tool"],
    estimatedSize: "8 MB",
    autoUpdateBehavior: "Built-in update check; disable in preferences",
    logPath: null
  },

  "paint.net": {
    appName: "paint.net",
    publisher: "dotPDN LLC",
    category: "Multimedia",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64"],
    silentSwitches: {
      MSI: "/qn /norestart DESKTOPSHORTCUT=0",
      EXE: "/auto DESKTOPSHORTCUT=0"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/auto /unins"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\paint.net\\paintdotnet.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{GUID}", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Runtime 7.0+"],
    commonIssues: ["Requires .NET Desktop Runtime", "Store vs classic installer differences"],
    estimatedSize: "50 MB",
    autoUpdateBehavior: "Built-in updater; can be disabled",
    logPath: null
  },

  /* ───────────────── PDF / Document ───────────────── */
  "foxit pdf reader": {
    appName: "Foxit PDF Reader",
    publisher: "Foxit Software Inc.",
    category: "Productivity",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart ADDLOCAL=ALL DESKTOP_SHORTCUT=0",
      EXE: "/SP- /VERYSILENT /NORESTART"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Foxit Software\\Foxit PDF Reader\\FoxitPDFReader.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Foxit PDF Reader", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Browser plugin may conflict with Adobe Reader", "Update service should be disabled for managed environments"],
    estimatedSize: "160 MB",
    autoUpdateBehavior: "Foxit updater service; disable via GPO or MSI property",
    logPath: null
  },

  /* ───────────────── Compression ───────────────── */
  "winrar": {
    appName: "WinRAR",
    publisher: "win.rar GmbH",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/S"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\WinRAR\\WinRAR.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\WinRAR archiver", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["License key (rarreg.key) must be deployed to install directory", "File associations may conflict with 7-Zip"],
    estimatedSize: "4 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: null
  },

  /* ───────────────── Database ───────────────── */
  "sql server management studio": {
    appName: "SQL Server Management Studio (SSMS)",
    publisher: "Microsoft Corporation",
    category: "Development",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/install /quiet /norestart SSMSInstallRoot=\"%ProgramFiles(x86)%\\Microsoft SQL Server Management Studio 20\""
    },
    uninstallSwitches: {
      EXE: "/uninstall /quiet /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\Microsoft SQL Server Management Studio 20\\Common7\\IDE\\Ssms.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Microsoft SQL Server Management Studio\\20.0", valueName: "Version", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 4.7.2"],
    commonIssues: ["Large installer; can take 15+ minutes", "May require Azure Data Studio separately"],
    estimatedSize: "600 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: "%TEMP%\\SSMS-Setup.log"
  },

  /* ───────────────── Power BI ───────────────── */
  "power bi desktop": {
    appName: "Power BI Desktop",
    publisher: "Microsoft Corporation",
    category: "Business Intelligence",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64"],
    silentSwitches: {
      MSI: "/qn /norestart ACCEPT_EULA=1",
      EXE: "-q -norestart ACCEPT_EULA=1"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "-q -norestart -uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Microsoft Power BI Desktop\\bin\\PBIDesktop.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\PBIDesktop", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 4.6.2", "WebView2 Runtime"],
    commonIssues: ["Store version vs MSI version cannot coexist", "Proxy settings may affect data source connections"],
    estimatedSize: "400 MB",
    autoUpdateBehavior: "No auto-update for MSI version; Store version auto-updates",
    logPath: "%TEMP%\\PBIDesktop_install.log"
  },

  /* ───────────────── Endpoint Management ───────────────── */
  "sccm client": {
    appName: "Configuration Manager Client",
    publisher: "Microsoft Corporation",
    category: "Management",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/mp:<MP_FQDN> /logon SMSSITECODE=<SITECODE> /BITSPriority:FOREGROUND /source:<SOURCE_PATH>"
    },
    uninstallSwitches: {
      EXE: "/uninstall"
    },
    detectionRules: {
      file: { path: "%WINDIR%\\CCM\\CcmExec.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\SMS\\Mobile Client", valueName: "ProductVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Client push vs manual install considerations", "WMI repository corruption can prevent install", "Site code auto-assignment vs manual"],
    estimatedSize: "45 MB",
    autoUpdateBehavior: "Automatic client upgrade via site settings",
    logPath: "%WINDIR%\\ccmsetup\\Logs\\ccmsetup.log"
  },

  /* ───────────────── File Transfer ───────────────── */
  "winscp": {
    appName: "WinSCP",
    publisher: "Martin Prikryl",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART /ALLUSERS"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\WinSCP\\WinSCP.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\winscp3_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["PuTTY integration must be configured separately"],
    estimatedSize: "15 MB",
    autoUpdateBehavior: "Built-in update check; disable in preferences",
    logPath: null
  },

  "putty": {
    appName: "PuTTY",
    publisher: "Simon Tatham",
    category: "Utility",
    installerTypes: ["MSI"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\PuTTY\\putty.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\PuTTY", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Saved sessions stored per-user in registry"],
    estimatedSize: "4 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: null
  },

  "filezilla": {
    appName: "FileZilla",
    publisher: "Tim Kosse",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/S /user=all"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\FileZilla FTP Client\\filezilla.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\FileZilla Client", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Bundled adware in installer; use official download only"],
    estimatedSize: "15 MB",
    autoUpdateBehavior: "Built-in update check",
    logPath: null
  },

  /* ───────────────── Media ───────────────── */
  "audacity": {
    appName: "Audacity",
    publisher: "Audacity Team",
    category: "Multimedia",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART /SUPPRESSMSGBOXES"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Audacity\\Audacity.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Audacity_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["FFmpeg library must be installed separately for MP3 support"],
    estimatedSize: "35 MB",
    autoUpdateBehavior: "Built-in update check",
    logPath: null
  },

  /* ───────────────── Password Management ───────────────── */
  "keepass": {
    appName: "KeePass",
    publisher: "Dominik Reichl",
    category: "Security",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart",
      EXE: "/VERYSILENT /NORESTART"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\KeePass Password Safe 2\\KeePass.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\KeePassPasswordSafe2_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 4.0"],
    commonIssues: ["Plugins may require separate deployment", "Database file association and default database configuration"],
    estimatedSize: "4 MB",
    autoUpdateBehavior: "Built-in update check; disable via KeePass.config.xml",
    logPath: null
  },

  /* ───────────────── Monitoring ───────────────── */
  "wireshark": {
    appName: "Wireshark",
    publisher: "Wireshark Foundation",
    category: "Network",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/S /D=%ProgramFiles%\\Wireshark"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Wireshark\\Wireshark.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Wireshark", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: ["Npcap"],
    commonIssues: ["Npcap driver must be installed separately or bundled", "WinPcap is deprecated; use Npcap"],
    estimatedSize: "70 MB",
    autoUpdateBehavior: "Built-in update check",
    logPath: null
  },

  /* ───────────────── Virtualization ───────────────── */
  "vmware horizon client": {
    appName: "VMware Horizon Client",
    publisher: "Omnissa (formerly VMware)",
    category: "Virtualization",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/silent /install /norestart VDM_SERVER=<CS_FQDN> LOGINASCURRENTUSER_DEFAULT=1"
    },
    uninstallSwitches: {
      EXE: "/silent /uninstall /norestart"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\VMware\\VMware Horizon View Client\\vmware-view.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\VMware Horizon Client", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Multiple sub-installers (USB Redirection, RTAV, etc.)", "GPO ADMX templates required for full management"],
    estimatedSize: "250 MB",
    autoUpdateBehavior: "Managed via Connection Server",
    logPath: "%TEMP%\\VMware_Horizon_install.log"
  },

  "citrix workspace": {
    appName: "Citrix Workspace App",
    publisher: "Cloud Software Group",
    category: "Virtualization",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/silent /norestart /includeSSON /AutoUpdateCheck=disabled STORE0=\"StoreName;https://store.domain.com/Citrix/Store/discovery;On;Description\""
    },
    uninstallSwitches: {
      EXE: "/silent /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\Citrix\\ICA Client\\wfica32.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\Citrix\\Dazzle", valueName: "CurrentVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 4.6.2"],
    commonIssues: ["SSON (Single Sign-On) requires pass-through authentication setup", "LTSR vs CR version track selection", "Cleanup utility needed for failed installs"],
    estimatedSize: "300 MB",
    autoUpdateBehavior: "Auto-update via CWAC; can be disabled with /AutoUpdateCheck parameter",
    logPath: "%TEMP%\\CtxInstall-*.log"
  },

  /* ───────────────── Additional Common Apps ───────────────── */
  "adobe creative cloud": {
    appName: "Adobe Creative Cloud Desktop",
    publisher: "Adobe Inc.",
    category: "Productivity",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "--silent"
    },
    uninstallSwitches: {
      EXE: "--silent --uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Adobe\\Adobe Creative Cloud\\ACC\\Creative Cloud.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Adobe\\Creative Cloud", valueName: "Version", comparison: "Exists" }
    },
    prerequisites: [],
    commonIssues: ["Named User Licensing requires Adobe Admin Console", "Individual app installs managed via Creative Cloud Desktop", "CCDA (Creative Cloud Desktop App) must be deployed first"],
    estimatedSize: "500 MB",
    autoUpdateBehavior: "Managed via Adobe Admin Console",
    logPath: "%TEMP%\\AdobeCreativeCloud_install.log"
  },

  "postman": {
    appName: "Postman",
    publisher: "Postman, Inc.",
    category: "Development",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/S /D=%ProgramFiles%\\Postman"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%LOCALAPPDATA%\\Postman\\Postman.exe", versionCheck: true },
      registry: { path: "HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Postman", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Per-user install only by default", "No official machine-wide MSI available"],
    estimatedSize: "200 MB",
    autoUpdateBehavior: "Auto-updates via Squirrel framework",
    logPath: null
  },

  "snagit": {
    appName: "TechSmith Snagit",
    publisher: "TechSmith Corporation",
    category: "Utility",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64"],
    silentSwitches: {
      MSI: "/qn /norestart TSC_SOFTWARE_KEY=<LICENSE_KEY> TSC_REGISTRATION_SUPPRESS=1",
      EXE: "/quiet /norestart TSC_SOFTWARE_KEY=<LICENSE_KEY>"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/quiet /norestart /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\TechSmith\\Snagit 2024\\Snagit32.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\TechSmith\\Snagit\\24", valueName: "CurrentVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [".NET Framework 4.7.2"],
    commonIssues: ["License key must be deployed silently", "Multiple monitor DPI scaling issues"],
    estimatedSize: "350 MB",
    autoUpdateBehavior: "Built-in updater; disable via registry",
    logPath: "%TEMP%\\Snagit_install.log"
  },

  "bginfo": {
    appName: "BGInfo",
    publisher: "Microsoft (Sysinternals)",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "<CONFIG_FILE>.bgi /timer:0 /silent /nolicprompt"
    },
    uninstallSwitches: {
      EXE: "N/A (standalone executable)"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\BGInfo\\Bginfo64.exe", versionCheck: false },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run", valueName: "BgInfo", comparison: "Exists" }
    },
    prerequisites: [],
    commonIssues: ["Standalone EXE; no installer", "Must configure startup task/GPO for logon execution", "BGI config file must be pre-configured"],
    estimatedSize: "2 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: null
  },

  "treesizefree": {
    appName: "TreeSize Free",
    publisher: "JAM Software",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART /SUPPRESSMSGBOXES"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\JAM Software\\TreeSize Free\\TreeSizeFree.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\TreeSize Free_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Admin rights required for full disk scanning"],
    estimatedSize: "15 MB",
    autoUpdateBehavior: "Built-in update check",
    logPath: null
  },

  "everything search": {
    appName: "Everything",
    publisher: "voidtools",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/S /D=%ProgramFiles%\\Everything"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Everything\\Everything.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Everything", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Service installation recommended for multi-user machines", "NTFS USN Journal required"],
    estimatedSize: "3 MB",
    autoUpdateBehavior: "Built-in update check; disable in options",
    logPath: null
  },

  "irfanview": {
    appName: "IrfanView",
    publisher: "Irfan Skiljan",
    category: "Multimedia",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/silent /desktop=0 /thumbs=0 /group=1 /allusers=1 /assoc=1"
    },
    uninstallSwitches: {
      EXE: "/silent /uninstall"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\IrfanView\\i_view64.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\IrfanView64", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Plugins must be installed separately", "INI file must be deployed for enterprise config"],
    estimatedSize: "5 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: null
  },

  "teracopy": {
    appName: "TeraCopy",
    publisher: "Code Sector",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\TeraCopy\\TeraCopy.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\TeraCopy_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Shell integration conflicts with Explorer copy handler"],
    estimatedSize: "10 MB",
    autoUpdateBehavior: "Built-in update check",
    logPath: null
  },

  "obs studio": {
    appName: "OBS Studio",
    publisher: "OBS Project",
    category: "Multimedia",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "/S"
    },
    uninstallSwitches: {
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\obs-studio\\bin\\64bit\\obs64.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\OBS Studio", valueName: "(Default)", comparison: "Exists" }
    },
    prerequisites: ["Visual C++ Redistributable 2019+"],
    commonIssues: ["GPU driver compatibility", "Virtual camera driver requires separate registration"],
    estimatedSize: "200 MB",
    autoUpdateBehavior: "Built-in updater",
    logPath: null
  },

  "rufus": {
    appName: "Rufus",
    publisher: "Pete Batard",
    category: "Utility",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "N/A (portable application)"
    },
    uninstallSwitches: {
      EXE: "N/A (portable application)"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\Rufus\\rufus.exe", versionCheck: true },
      registry: null
    },
    prerequisites: [],
    commonIssues: ["Portable app; no installer needed", "Must be deployed as file copy"],
    estimatedSize: "1.5 MB",
    autoUpdateBehavior: "Built-in update check",
    logPath: null
  },

  "k-lite codec pack": {
    appName: "K-Lite Codec Pack",
    publisher: "Codec Guide",
    category: "Multimedia",
    installerTypes: ["EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    uninstallSwitches: {
      EXE: "/VERYSILENT /NORESTART"
    },
    detectionRules: {
      file: { path: "%ProgramFiles(x86)%\\K-Lite Codec Pack\\Tools\\CodecTweakTool.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\KLiteCodecPack_is1", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["May conflict with other codec packs", "Choose Basic or Standard variant for enterprise"],
    estimatedSize: "50 MB",
    autoUpdateBehavior: "No auto-update",
    logPath: null
  },

  "anydesk": {
    appName: "AnyDesk",
    publisher: "AnyDesk Software GmbH",
    category: "Remote Access",
    installerTypes: ["EXE"],
    architecture: ["x64"],
    silentSwitches: {
      EXE: "--install \"C:\\Program Files\\AnyDesk\" --start-with-win --silent"
    },
    uninstallSwitches: {
      EXE: "--uninstall --silent"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\AnyDesk\\AnyDesk.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\AnyDesk", valueName: "DisplayVersion", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["Custom client ID must be configured for managed deployments", "Unattended access password must be set via command line"],
    estimatedSize: "5 MB",
    autoUpdateBehavior: "Auto-updates; can be disabled via settings",
    logPath: null
  },

  "teamviewer": {
    appName: "TeamViewer",
    publisher: "TeamViewer GmbH",
    category: "Remote Access",
    installerTypes: ["MSI", "EXE"],
    architecture: ["x64", "x86"],
    silentSwitches: {
      MSI: "/qn /norestart CUSTOMCONFIGID=<CONFIG_ID> APITOKEN=<TOKEN>",
      EXE: "/S /norestart"
    },
    uninstallSwitches: {
      MSI: "/qn /norestart",
      EXE: "/S"
    },
    detectionRules: {
      file: { path: "%ProgramFiles%\\TeamViewer\\TeamViewer.exe", versionCheck: true },
      registry: { path: "HKLM:\\SOFTWARE\\TeamViewer", valueName: "Version", comparison: "GreaterThanOrEqual" }
    },
    prerequisites: [],
    commonIssues: ["License assignment via API token", "Custom configs from Management Console", "Host module vs full client"],
    estimatedSize: "50 MB",
    autoUpdateBehavior: "Auto-updates; controlled via Management Console",
    logPath: "%TEMP%\\TeamViewer_install.log"
  }
};

/**
 * Look up an application by name (case-insensitive fuzzy match).
 * Returns the best match or null.
 */
function lookupApp(query) {
  if (!query) return null;
  const q = query.toLowerCase().trim();

  // Exact match
  if (APP_DATABASE[q]) return APP_DATABASE[q];

  // Partial match
  const keys = Object.keys(APP_DATABASE);
  const match = keys.find(k => k.includes(q) || q.includes(k));
  if (match) return APP_DATABASE[match];

  // Word-level match
  const words = q.split(/\s+/);
  const wordMatch = keys.find(k => words.every(w => k.includes(w)));
  if (wordMatch) return APP_DATABASE[wordMatch];

  return null;
}

/**
 * Search the database and return all matching apps.
 */
function searchApps(query) {
  if (!query) return Object.values(APP_DATABASE);
  const q = query.toLowerCase().trim();
  return Object.entries(APP_DATABASE)
    .filter(([key, val]) =>
      key.includes(q) ||
      val.appName.toLowerCase().includes(q) ||
      val.publisher.toLowerCase().includes(q) ||
      val.category.toLowerCase().includes(q)
    )
    .map(([, val]) => val);
}

/**
 * Get all unique categories in the database.
 */
function getCategories() {
  const cats = new Set(Object.values(APP_DATABASE).map(a => a.category));
  return [...cats].sort();
}

// Export for use by other modules
window.APP_DATABASE = APP_DATABASE;
window.lookupApp = lookupApp;
window.searchApps = searchApps;
window.getCategories = getCategories;
