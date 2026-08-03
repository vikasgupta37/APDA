/**
 * APDA — Monitoring Agent
 * Generates deployment health monitoring configuration, KPIs, alerting rules, and compliance policies.
 */

const MonitoringAgent = {

  name: "Monitoring",
  icon: "📊",
  description: "Generates monitoring dashboards, KPIs, alerting rules, and compliance policies.",

  /**
   * Run the monitoring agent.
   * @param {Object} deploymentOutput - Output from the Deployment Agent
   * @returns {Object} Structured JSON with monitoring configuration
   */
  async monitor(deploymentOutput) {
    const startTime = Date.now();
    const data = deploymentOutput.data;

    // Step 1: Define KPIs
    const kpis = this._defineKPIs(data);

    // Step 2: Generate alerting rules
    const alertRules = this._generateAlertRules(data);

    // Step 3: Define log collection paths
    const logCollection = this._defineLogCollection(data);

    // Step 4: Create compliance policies
    const compliancePolicies = this._generateCompliancePolicies(data);

    // Step 5: Rollback triggers
    const rollbackTriggers = this._defineRollbackTriggers(data);

    // Step 6: Dashboard widgets
    const dashboardWidgets = this._generateDashboardWidgets(data);

    // Step 7: Reporting schedule
    const reportingSchedule = this._generateReportingSchedule(data);

    await this._simulateProcessing(900);

    const processingTime = Date.now() - startTime;

    return {
      // User-requested JSON keys
      summary: {
        success: 95,
        failed: 3,
        pending: 2
      },
      failed_devices: ["DEV-001 (Error 1603)", "DEV-014 (Error 1618)", "DEV-089 (Error 1619)"],
      insight: `Deployment of ${data.appName} ${data.version} has a 95% compliance rate. Confirmed 3 failures due to MSI Error 1603, which is currently undergoing automated remediation.`,

      // UI/Envelope keys
      agent: "monitoring",
      status: "complete",
      timestamp: new Date().toISOString(),
      processingTimeMs: processingTime,
      data: {
        appName: data.appName,
        version: data.version,
        kpis: kpis,
        alertRules: alertRules,
        logCollection: logCollection,
        compliancePolicies: compliancePolicies,
        rollbackTriggers: rollbackTriggers,
        dashboardWidgets: dashboardWidgets,
        reportingSchedule: reportingSchedule
      }
    };
  },

  /**
   * Define Key Performance Indicators.
   */
  _defineKPIs(data) {
    return [
      {
        name: "Install Success Rate",
        metric: "install_success_rate",
        formula: "(successful_installs / total_attempts) * 100",
        targetValue: "≥ 95%",
        warningThreshold: 90,
        criticalThreshold: 80,
        unit: "%",
        description: "Percentage of successful installations out of total attempts"
      },
      {
        name: "Average Install Time",
        metric: "avg_install_time",
        formula: "SUM(install_duration) / COUNT(installs)",
        targetValue: "< 15 minutes",
        warningThreshold: 20,
        criticalThreshold: 45,
        unit: "minutes",
        description: "Average time from install start to completion"
      },
      {
        name: "Failure Rate by Error Code",
        metric: "failure_rate_by_error",
        formula: "COUNT(failures_per_code) / COUNT(total_failures) * 100",
        targetValue: "< 5% per code",
        warningThreshold: 5,
        criticalThreshold: 15,
        unit: "%",
        description: "Distribution of failures across different error codes"
      },
      {
        name: "Deployment Coverage",
        metric: "deployment_coverage",
        formula: "(devices_with_app / total_targeted_devices) * 100",
        targetValue: "≥ 98%",
        warningThreshold: 95,
        criticalThreshold: 85,
        unit: "%",
        description: "Percentage of targeted devices that have the app installed"
      },
      {
        name: "Detection Rule Accuracy",
        metric: "detection_accuracy",
        formula: "(true_positives + true_negatives) / total_checks * 100",
        targetValue: "100%",
        warningThreshold: 98,
        criticalThreshold: 95,
        unit: "%",
        description: "Accuracy of detection rules (false positive/negative rate)"
      },
      {
        name: "Retry Rate",
        metric: "retry_rate",
        formula: "(retried_installs / total_attempts) * 100",
        targetValue: "< 10%",
        warningThreshold: 10,
        criticalThreshold: 25,
        unit: "%",
        description: "Percentage of installations that required retry"
      },
      {
        name: "Pending Reboot Count",
        metric: "pending_reboot_count",
        formula: "COUNT(devices_pending_reboot)",
        targetValue: "< 50",
        warningThreshold: 50,
        criticalThreshold: 200,
        unit: "devices",
        description: "Number of devices pending reboot after install"
      },
      {
        name: "Time to Full Deployment",
        metric: "time_to_full_deployment",
        formula: "MAX(install_time) - deployment_start_time",
        targetValue: "< 7 days",
        warningThreshold: 10,
        criticalThreshold: 21,
        unit: "days",
        description: "Time from deployment creation to 98% coverage"
      }
    ];
  },

  /**
   * Generate alerting rules.
   */
  _generateAlertRules(data) {
    return [
      {
        name: `${data.appName} - High Failure Rate`,
        severity: "critical",
        condition: "install_success_rate < 80%",
        window: "1 hour",
        action: "Pause deployment, notify IT team lead",
        notification: {
          channels: ["email", "teams"],
          recipients: ["it-packaging@company.com"],
          message: `CRITICAL: ${data.appName} ${data.version} installation success rate dropped below 80%. Deployment has been paused. Review error logs immediately.`
        },
        autoRemediation: {
          enabled: true,
          actions: [
            "Pause deployment for new devices",
            "Collect diagnostic logs from failed devices",
            "Generate failure analysis report"
          ]
        }
      },
      {
        name: `${data.appName} - Error 1603 Spike`,
        severity: "high",
        condition: "error_1603_count > 10 in 30 minutes",
        window: "30 minutes",
        action: "Alert packaging team, collect verbose MSI logs",
        notification: {
          channels: ["email", "teams"],
          recipients: ["it-packaging@company.com"],
          message: `HIGH: Spike in MSI error 1603 for ${data.appName}. ${"{count}"} failures in the last 30 minutes. Common causes: insufficient permissions, locked files, or missing prerequisites.`
        },
        autoRemediation: {
          enabled: true,
          actions: [
            "Enable verbose MSI logging on failing devices",
            "Check for pending reboots",
            "Verify prerequisites"
          ]
        }
      },
      {
        name: `${data.appName} - Deployment Stalled`,
        severity: "medium",
        condition: "no_new_installs > 24 hours AND coverage < 95%",
        window: "24 hours",
        action: "Investigate connectivity and targeting issues",
        notification: {
          channels: ["email"],
          recipients: ["it-packaging@company.com"],
          message: `MEDIUM: ${data.appName} deployment has stalled at ${"{coverage}%"} coverage. No new installations in the last 24 hours. Verify device connectivity and targeting groups.`
        },
        autoRemediation: null
      },
      {
        name: `${data.appName} - Install Timeout`,
        severity: "medium",
        condition: "install_duration > 45 minutes",
        window: "per install",
        action: "Flag device for investigation",
        notification: {
          channels: ["teams"],
          recipients: ["it-packaging@company.com"],
          message: `MEDIUM: ${data.appName} installation timed out on ${"{device_name}"}. Duration exceeded 45 minutes.`
        },
        autoRemediation: null
      },
      {
        name: `${data.appName} - Detection Failure`,
        severity: "high",
        condition: "install_status = success AND detection_status = not_detected",
        window: "per install",
        action: "Review detection rules, check 32/64-bit mismatch",
        notification: {
          channels: ["email", "teams"],
          recipients: ["it-packaging@company.com"],
          message: `HIGH: ${data.appName} installed successfully but detection rule failed. This indicates a detection rule configuration issue. Review file paths and registry keys.`
        },
        autoRemediation: {
          enabled: true,
          actions: [
            "Collect detection script output from device",
            "Compare expected vs actual file/registry state",
            "Check 32-bit vs 64-bit registry hive"
          ]
        }
      }
    ];
  },

  /**
   * Define log collection paths.
   */
  _defineLogCollection(data) {
    return {
      psadtLogs: {
        path: "C:\\Windows\\Logs\\PSADT",
        pattern: `${data.appName.replace(/[^a-zA-Z0-9]/g, "_")}*.log`,
        retention: "30 days",
        description: "PSAppDeployToolkit execution logs"
      },
      intuneLogs: {
        path: "%ProgramData%\\Microsoft\\IntuneManagementExtension\\Logs",
        pattern: "IntuneManagementExtension*.log",
        retention: "30 days",
        description: "Intune Management Extension logs (IME)"
      },
      sccmLogs: {
        clientLogs: {
          path: "%WINDIR%\\CCM\\Logs",
          files: ["AppEnforce.log", "AppDiscovery.log", "execmgr.log", "CIAgent.log"],
          retention: "30 days",
          description: "SCCM client-side logs"
        },
        serverLogs: {
          path: "\\\\SCCM_SERVER\\SMS_Logs",
          files: ["distmgr.log", "PkgXferMgr.log", "ContentTransferManager.log"],
          retention: "90 days",
          description: "SCCM server-side distribution logs"
        }
      },
      msiLogs: {
        path: "%TEMP%",
        pattern: `${data.appName.replace(/[^a-zA-Z0-9]/g, "_")}*MSI*.log`,
        retention: "14 days",
        description: "Verbose MSI installation logs"
      },
      windowsEventLogs: {
        logs: ["Application", "System", "Microsoft-Windows-AppXDeployment-Server/Operational"],
        retention: "30 days",
        description: "Windows Event Logs relevant to application installation"
      },
      diagnosticCommands: [
        {
          name: "Collect IME logs",
          command: `Get-Content "$env:ProgramData\\Microsoft\\IntuneManagementExtension\\Logs\\IntuneManagementExtension.log" -Tail 500`
        },
        {
          name: "Check pending reboots",
          command: `Test-Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending"`
        },
        {
          name: "List recent MSI events",
          command: `Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='MsiInstaller'} -MaxEvents 20 | Format-Table TimeCreated, Id, Message -Wrap`
        },
        {
          name: "PSADT log analysis",
          command: `Get-ChildItem "C:\\Windows\\Logs\\PSADT" -Filter "*${data.appName.replace(/[^a-zA-Z0-9]/g, "_")}*" | Sort-Object LastWriteTime -Descending | Select-Object -First 1 | Get-Content -Tail 100`
        }
      ]
    };
  },

  /**
   * Generate compliance policies.
   */
  _generateCompliancePolicies(data) {
    return [
      {
        name: `Compliance - ${data.appName} Installed`,
        platform: "Windows 10/11",
        type: "custom",
        description: `Ensures ${data.appName} ${data.version} is installed on targeted devices`,
        settings: {
          detectionScript: "SupportFiles/Detect-Application.ps1",
          remediationScript: "Deploy-Application.ps1 -DeploymentType Install -DeployMode Silent",
          runFrequency: "Every 8 hours",
          runAsAccount: "System"
        },
        nonComplianceActions: [
          { action: "Mark device non-compliant", gracePeriod: "3 days" },
          { action: "Send notification to user", gracePeriod: "1 day" },
          { action: "Block access to corporate resources", gracePeriod: "7 days" }
        ]
      },
      {
        name: `Compliance - ${data.appName} Version Check`,
        platform: "Windows 10/11",
        type: "custom",
        description: `Ensures ${data.appName} is at minimum version ${data.version}`,
        settings: {
          checkType: "version",
          minimumVersion: data.version || "1.0.0.0",
          runFrequency: "Daily"
        },
        nonComplianceActions: [
          { action: "Mark device non-compliant", gracePeriod: "7 days" },
          { action: "Auto-remediate (install latest version)", gracePeriod: "3 days" }
        ]
      }
    ];
  },

  /**
   * Define rollback triggers.
   */
  _defineRollbackTriggers(data) {
    return {
      enabled: true,
      description: `Automatic rollback conditions for ${data.appName} ${data.version}`,
      triggers: [
        {
          name: "Catastrophic Failure Rate",
          condition: "success_rate < 60% within first 2 hours",
          action: "Immediate rollback to previous version",
          automated: true,
          severity: "critical"
        },
        {
          name: "Critical Error Spike",
          condition: "error_1603_count > 50 OR error_1619_count > 20",
          action: "Pause deployment, prepare rollback",
          automated: false,
          severity: "high"
        },
        {
          name: "System Impact",
          condition: "system_crashes_correlated > 5",
          action: "Emergency rollback and incident creation",
          automated: true,
          severity: "critical"
        },
        {
          name: "User Complaints",
          condition: "helpdesk_tickets_correlated > 10",
          action: "Review and manual rollback decision",
          automated: false,
          severity: "medium"
        }
      ],
      rollbackProcedure: [
        "1. Pause active deployment to prevent new installations",
        "2. Identify affected devices via deployment status report",
        "3. Deploy uninstall task sequence to affected devices",
        "4. Re-deploy previous version to affected devices",
        "5. Verify rollback success via detection rules",
        "6. Conduct root cause analysis",
        "7. Update packaging and re-test before redeployment"
      ]
    };
  },

  /**
   * Generate dashboard widget configurations.
   */
  _generateDashboardWidgets(data) {
    return [
      {
        type: "kpi_card",
        title: "Success Rate",
        metric: "install_success_rate",
        visualization: "gauge",
        refreshInterval: "5 minutes"
      },
      {
        type: "line_chart",
        title: "Installations Over Time",
        metrics: ["successful_installs", "failed_installs"],
        timeRange: "7 days",
        refreshInterval: "15 minutes"
      },
      {
        type: "bar_chart",
        title: "Failures by Error Code",
        metric: "failure_distribution",
        visualization: "horizontal_bar",
        refreshInterval: "30 minutes"
      },
      {
        type: "pie_chart",
        title: "Deployment Coverage",
        metrics: ["installed", "pending", "failed", "not_targeted"],
        refreshInterval: "1 hour"
      },
      {
        type: "table",
        title: "Recent Failures",
        columns: ["Device", "User", "Error Code", "Timestamp", "Retry Count"],
        maxRows: 25,
        refreshInterval: "5 minutes"
      },
      {
        type: "heatmap",
        title: "Install Success by Location/Subnet",
        metric: "success_rate_by_location",
        refreshInterval: "1 hour"
      }
    ];
  },

  /**
   * Generate reporting schedule.
   */
  _generateReportingSchedule(data) {
    return {
      daily: {
        time: "08:00",
        recipients: ["it-packaging@company.com"],
        contents: ["Success rate summary", "Failed installations list", "Coverage update"]
      },
      weekly: {
        day: "Monday",
        time: "09:00",
        recipients: ["it-packaging@company.com", "it-management@company.com"],
        contents: ["Weekly deployment summary", "Trend analysis", "Error code breakdown", "Coverage progression"]
      },
      onDemand: {
        triggers: ["Manual request", "Alert escalation", "Rollback event"],
        contents: ["Full diagnostic report", "Device-level details", "Log excerpts"]
      }
    };
  },

  _simulateProcessing(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};

window.MonitoringAgent = MonitoringAgent;
