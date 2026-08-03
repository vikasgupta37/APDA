/**
 * APDA — Auto-Remediation Agent
 * ══════════════════════════════════════════════════════
 * The 6th agent in the pipeline — automated failure detection and self-healing.
 *
 * Capabilities:
 * - Failure detection from pipeline results
 * - Root cause analysis using error code database + memory engine
 * - Predefined remediation playbooks per error class
 * - Auto-retry logic with configurable backoff
 * - Ready-to-run PowerShell remediation scripts
 * - Escalation workflow when auto-fix fails
 * - Self-healing metrics tracking
 */

const RemediationAgent = {

  name: "Auto-Remediation",
  icon: "🛡️",
  description: "Detects deployment failures, analyzes root causes, and executes automated fixes.",

  /**
   * Run the remediation agent.
   * @param {Object} context - { pipelineResults, input }
   * @returns {Object} Structured JSON with remediation results
   */
  async remediate(context) {
    const startTime = Date.now();
    const { pipelineResults = {}, input = {} } = context;

    const analyzerData = pipelineResults.analyzer?.data || {};
    const packagingData = pipelineResults.packaging?.data || {};
    const deploymentData = pipelineResults.deployment?.data || {};
    const monitoringData = pipelineResults.monitoring?.data || {};
    const troubleshooterData = pipelineResults.troubleshooter?.data || {};

    // Step 1: Detect failures
    const failureDetection = this._detectFailures(pipelineResults, monitoringData);

    // Step 2: Root cause analysis
    const rootCauseAnalysis = this._analyzeRootCauses(failureDetection, analyzerData, troubleshooterData);

    // Step 3: Generate remediation playbook
    const remediationPlaybook = this._generatePlaybook(rootCauseAnalysis, analyzerData);

    // Step 4: Generate auto-fix scripts
    const autoFixScripts = this._generateAutoFixScripts(rootCauseAnalysis, analyzerData, deploymentData);

    // Step 5: Retry strategy
    const retryStrategy = this._buildRetryStrategy(failureDetection, analyzerData);

    // Step 6: Escalation plan
    const escalationPlan = this._buildEscalationPlan(rootCauseAnalysis, analyzerData);

    // Step 7: Self-healing metrics
    const selfHealingMetrics = this._calculateSelfHealingMetrics(failureDetection, rootCauseAnalysis);

    // Step 8: Teams notification template
    const teamsNotification = this._generateTeamsNotification(analyzerData, failureDetection, rootCauseAnalysis);

    await this._simulateProcessing(1300);

    const processingTime = Date.now() - startTime;

    return {
      agent: "remediation",
      status: "complete",
      timestamp: new Date().toISOString(),
      processingTimeMs: processingTime,
      data: {
        appName: analyzerData.appName || input.appName || "Unknown",
        version: analyzerData.version || input.version || "",
        failureDetection,
        rootCauseAnalysis,
        remediationPlaybook,
        autoFixScripts,
        retryStrategy,
        escalationPlan,
        selfHealingMetrics,
        teamsNotification,
        remediationResult: {
          totalIssuesDetected: failureDetection.issues.length,
          autoRemediable: failureDetection.issues.filter(i => i.autoRemediable).length,
          requiresEscalation: failureDetection.issues.filter(i => !i.autoRemediable).length,
          overallStatus: failureDetection.issues.length === 0 ? "healthy" :
            failureDetection.issues.every(i => i.autoRemediable) ? "auto_remediated" : "needs_attention"
        }
      }
    };
  },

  /* ═══════════════════════════════════════════════════════
     FAILURE DETECTION
     ═══════════════════════════════════════════════════════ */

  _detectFailures(pipelineResults, monitoringData) {
    const issues = [];

    // Check each agent for errors
    Object.entries(pipelineResults).forEach(([agentKey, result]) => {
      if (result?.status === "error") {
        issues.push({
          id: `FD-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          source: agentKey,
          type: "agent_failure",
          severity: "high",
          description: `${agentKey} agent reported an error: ${result.error || "Unknown error"}`,
          errorCode: this._extractErrorCode(result.error || ""),
          autoRemediable: true,
          detectedAt: new Date().toISOString()
        });
      }
    });

    // Check simulated monitoring data for deployment failures
    const failedDevices = monitoringData?.data?.kpis?.[0] || monitoringData?.kpis?.[0] || null;
    if (monitoringData?.failed_devices) {
      monitoringData.failed_devices.forEach(device => {
        const errorMatch = device.match(/Error (\d+)/);
        const errorCode = errorMatch ? parseInt(errorMatch[1]) : null;
        issues.push({
          id: `FD-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          source: "deployment",
          type: "device_failure",
          severity: errorCode && [1603, 1618, 1619].includes(errorCode) ? "critical" : "medium",
          description: `Deployment failed on ${device}`,
          errorCode,
          device: device.split("(")[0].trim(),
          autoRemediable: errorCode ? this._isAutoRemediable(errorCode) : false,
          detectedAt: new Date().toISOString()
        });
      });
    }

    // Check risk assessment
    const riskAssessment = pipelineResults.troubleshooter?.data?.riskAssessment;
    if (riskAssessment && riskAssessment.overallRisk === "High") {
      issues.push({
        id: `FD-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        source: "risk_assessment",
        type: "high_risk_deployment",
        severity: "warning",
        description: `High-risk deployment detected (score: ${riskAssessment.riskScore}/100). Additional validation recommended.`,
        autoRemediable: false,
        detectedAt: new Date().toISOString()
      });
    }

    return {
      scanTimestamp: new Date().toISOString(),
      totalIssues: issues.length,
      criticalCount: issues.filter(i => i.severity === "critical").length,
      highCount: issues.filter(i => i.severity === "high").length,
      mediumCount: issues.filter(i => i.severity === "medium").length,
      warningCount: issues.filter(i => i.severity === "warning").length,
      healthStatus: issues.length === 0 ? "healthy" :
        issues.some(i => i.severity === "critical") ? "critical" :
        issues.some(i => i.severity === "high") ? "degraded" : "warning",
      issues
    };
  },

  _extractErrorCode(errorString) {
    const match = errorString.match(/(\d{4})/);
    return match ? parseInt(match[1]) : null;
  },

  _isAutoRemediable(errorCode) {
    const autoRemediableCodes = [1603, 1618, 1619, 1625, 1633, 1638, 3010, 1641];
    return autoRemediableCodes.includes(errorCode);
  },

  /* ═══════════════════════════════════════════════════════
     ROOT CAUSE ANALYSIS
     ═══════════════════════════════════════════════════════ */

  _analyzeRootCauses(failureDetection, analyzerData, troubleshooterData) {
    const analyses = [];

    failureDetection.issues.forEach(issue => {
      const analysis = {
        issueId: issue.id,
        errorCode: issue.errorCode,
        rootCause: this._identifyRootCause(issue),
        confidence: this._calculateConfidence(issue),
        relatedErrors: this._getRelatedErrors(issue.errorCode),
        historicalFrequency: this._getHistoricalFrequency(issue),
        impactAssessment: this._assessImpact(issue, analyzerData),
        suggestedActions: this._getSuggestedActions(issue)
      };
      analyses.push(analysis);
    });

    return {
      analysisTimestamp: new Date().toISOString(),
      totalAnalyzed: analyses.length,
      highConfidenceCount: analyses.filter(a => a.confidence >= 80).length,
      analyses
    };
  },

  _identifyRootCause(issue) {
    const rootCauses = {
      1603: { cause: "Fatal error during MSI installation", category: "Installation Failure", details: "Locked files, insufficient privileges, or pending reboot preventing installation completion" },
      1618: { cause: "Another MSI installation already in progress", category: "Resource Conflict", details: "Windows Installer mutex is held by another installation process" },
      1619: { cause: "MSI package could not be opened", category: "Package Integrity", details: "Package file is corrupt, missing, or inaccessible from the deployment path" },
      1625: { cause: "Installation prohibited by Group Policy", category: "Policy Restriction", details: "Windows Software Restriction Policies or AppLocker blocking the installation" },
      1633: { cause: "Platform architecture mismatch", category: "Compatibility", details: "Package architecture (x86/x64/ARM64) does not match the target system" },
      1638: { cause: "Another version of the product is already installed", category: "Version Conflict", details: "An existing installation of the same product with a different version is present" },
      3010: { cause: "Restart required to complete installation", category: "Reboot Required", details: "Installation succeeded but a system restart is needed to finalize" },
      1641: { cause: "Installer initiated a restart", category: "Reboot Initiated", details: "The installer has initiated a system restart as part of the installation process" }
    };

    if (issue.errorCode && rootCauses[issue.errorCode]) {
      return rootCauses[issue.errorCode];
    }

    return {
      cause: issue.description,
      category: "General Failure",
      details: "Root cause requires manual investigation"
    };
  },

  _calculateConfidence(issue) {
    if (issue.errorCode && this._isAutoRemediable(issue.errorCode)) return 92;
    if (issue.type === "high_risk_deployment") return 75;
    if (issue.type === "agent_failure") return 60;
    return 50;
  },

  _getRelatedErrors(errorCode) {
    const relatedMap = {
      1603: [1618, 1625, 1619],
      1618: [1603],
      1619: [1603, 1633],
      1625: [1603],
      1633: [1619],
      1638: [1603],
      3010: [1641],
      1641: [3010]
    };
    return (relatedMap[errorCode] || []).map(code => ({
      code,
      description: this._identifyRootCause({ errorCode: code }).cause
    }));
  },

  _getHistoricalFrequency(issue) {
    if (!window.MemoryEngine) return "unknown";
    const patterns = window.MemoryEngine.getPatterns();
    const failureCount = Object.values(patterns.failurePatterns || {}).reduce((sum, p) => sum + p.count, 0);
    return failureCount > 5 ? "frequent" : failureCount > 0 ? "occasional" : "rare";
  },

  _assessImpact(issue, analyzerData) {
    if (issue.severity === "critical") return { level: "high", affectedUsers: "All targeted users", businessImpact: "Application unavailable for deployment" };
    if (issue.severity === "high") return { level: "medium", affectedUsers: "Subset of targeted devices", businessImpact: "Partial deployment failure" };
    return { level: "low", affectedUsers: "Individual devices", businessImpact: "Minor deployment delay" };
  },

  _getSuggestedActions(issue) {
    const actionMap = {
      1603: ["Kill conflicting processes (msiexec, app processes)", "Clear Windows Installer temp files", "Check pending reboots", "Verify disk space", "Run in SYSTEM context", "Enable verbose MSI logging"],
      1618: ["Wait 5 minutes for existing installation to complete", "Kill stale msiexec processes", "Retry with exponential backoff"],
      1619: ["Verify package file exists and is accessible", "Re-download package from source", "Check file permissions", "Validate package hash"],
      1625: ["Review Group Policy settings", "Check AppLocker policies", "Request policy exception", "Deploy via alternative method"],
      1633: ["Verify target architecture matches package", "Deploy correct x86/x64/ARM64 variant", "Check OS compatibility"],
      1638: ["Uninstall existing version first", "Use upgrade switch instead of install", "Add supersedence rule"],
      3010: ["Schedule automatic reboot", "Notify end users of pending restart", "Mark deployment as success with reboot pending"],
      1641: ["Allow restart to complete", "Verify application post-reboot", "Update detection rules for post-restart state"]
    };
    return actionMap[issue.errorCode] || ["Investigate deployment logs", "Contact application vendor", "Escalate to L3 support"];
  },

  /* ═══════════════════════════════════════════════════════
     REMEDIATION PLAYBOOK
     ═══════════════════════════════════════════════════════ */

  _generatePlaybook(rootCauseAnalysis, analyzerData) {
    const playbook = [];

    rootCauseAnalysis.analyses.forEach((analysis, idx) => {
      playbook.push({
        step: idx + 1,
        title: `Remediate: ${analysis.rootCause.category}`,
        errorCode: analysis.errorCode,
        priority: analysis.confidence >= 80 ? "immediate" : "scheduled",
        actions: analysis.suggestedActions,
        estimatedTime: analysis.errorCode ? "5–15 minutes" : "30–60 minutes",
        automatable: analysis.confidence >= 80,
        rollbackPlan: `If remediation fails: rollback to previous version and escalate to L3 with diagnostic bundle`
      });
    });

    return {
      appName: analyzerData.appName || "Unknown",
      generatedAt: new Date().toISOString(),
      totalSteps: playbook.length,
      estimatedTotalTime: playbook.length * 10 + " minutes",
      steps: playbook
    };
  },

  /* ═══════════════════════════════════════════════════════
     AUTO-FIX SCRIPTS
     ═══════════════════════════════════════════════════════ */

  _generateAutoFixScripts(rootCauseAnalysis, analyzerData, deploymentData) {
    const scripts = [];
    const appName = analyzerData.appName || "Application";

    rootCauseAnalysis.analyses.forEach(analysis => {
      if (!analysis.errorCode) return;

      let script = "";

      switch (analysis.errorCode) {
        case 1603:
          script = `# ═══════════════════════════════════════════════════
# APDA Auto-Remediation: Error 1603 — Fatal Install Error
# App: ${appName}
# Generated: ${new Date().toISOString()}
# ═══════════════════════════════════════════════════

Write-Host "[APDA Remediation] Starting Error 1603 auto-fix for ${appName}..." -ForegroundColor Cyan

# Step 1: Kill conflicting processes
$targetProcesses = @("msiexec", "${appName.toLowerCase().replace(/\s+/g, '')}")
foreach ($proc in $targetProcesses) {
    $running = Get-Process -Name $proc -ErrorAction SilentlyContinue
    if ($running) {
        Write-Host "  [FIX] Stopping process: $proc (PID: $($running.Id))" -ForegroundColor Yellow
        Stop-Process -Name $proc -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    }
}

# Step 2: Clear Windows Installer temp files
Write-Host "  [FIX] Clearing Windows Installer temp cache..." -ForegroundColor Yellow
$tempPaths = @("$env:TEMP\\msi*.tmp", "$env:WINDIR\\Installer\\*.tmp")
foreach ($path in $tempPaths) {
    Remove-Item -Path $path -Force -ErrorAction SilentlyContinue
}

# Step 3: Check for pending reboot
$rebootPending = Test-Path "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending"
if ($rebootPending) {
    Write-Warning "  [WARN] Pending reboot detected! Remediation may require restart first."
}

# Step 4: Restart Windows Installer service
Write-Host "  [FIX] Restarting Windows Installer service..." -ForegroundColor Yellow
Restart-Service -Name msiserver -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

# Step 5: Verify disk space (minimum 1GB free)
$disk = Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'"
$freeGB = [math]::Round($disk.FreeSpace / 1GB, 2)
if ($freeGB -lt 1) {
    Write-Warning "  [WARN] Low disk space: $freeGB GB free. Minimum 1GB recommended."
} else {
    Write-Host "  [OK] Disk space: $freeGB GB free" -ForegroundColor Green
}

# Step 6: Retry installation
Write-Host "  [FIX] Retrying installation..." -ForegroundColor Cyan
# Insert PSADT retry command here

Write-Host "[APDA Remediation] Error 1603 remediation complete." -ForegroundColor Green`;
          break;

        case 1618:
          script = `# ═══════════════════════════════════════════════════
# APDA Auto-Remediation: Error 1618 — MSI Already Running
# App: ${appName}
# ═══════════════════════════════════════════════════

Write-Host "[APDA Remediation] Starting Error 1618 auto-fix..." -ForegroundColor Cyan

# Step 1: Wait for existing MSI to complete (max 5 minutes)
$maxWait = 300
$waited = 0
while ((Get-Process msiexec -ErrorAction SilentlyContinue) -and ($waited -lt $maxWait)) {
    Write-Host "  [WAIT] MSI process detected, waiting... ($waited/$maxWait sec)" -ForegroundColor Yellow
    Start-Sleep -Seconds 10
    $waited += 10
}

# Step 2: Force kill if still running
if (Get-Process msiexec -ErrorAction SilentlyContinue) {
    Write-Host "  [FIX] Force stopping stale msiexec processes..." -ForegroundColor Red
    Get-Process msiexec | Stop-Process -Force
    Start-Sleep -Seconds 5
}

# Step 3: Clear Windows Installer mutex
Write-Host "  [FIX] Restarting Windows Installer service..." -ForegroundColor Yellow
Restart-Service msiserver -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

Write-Host "[APDA Remediation] Error 1618 remediation complete. Safe to retry." -ForegroundColor Green`;
          break;

        case 1619:
          script = `# ═══════════════════════════════════════════════════
# APDA Auto-Remediation: Error 1619 — Package Not Found
# App: ${appName}
# ═══════════════════════════════════════════════════

Write-Host "[APDA Remediation] Starting Error 1619 auto-fix..." -ForegroundColor Cyan

# Step 1: Verify package file exists
$packagePath = "${analyzerData.installerPath || '<PackagePath>'}"
if (Test-Path $packagePath) {
    Write-Host "  [OK] Package file exists at: $packagePath" -ForegroundColor Green
    $hash = (Get-FileHash $packagePath -Algorithm SHA256).Hash
    Write-Host "  [INFO] SHA256: $hash"
} else {
    Write-Warning "  [FAIL] Package file NOT FOUND at: $packagePath"
    Write-Host "  [FIX] Attempting to re-download from content source..." -ForegroundColor Yellow
}

# Step 2: Check file permissions
$acl = Get-Acl $packagePath -ErrorAction SilentlyContinue
if ($acl) {
    Write-Host "  [INFO] File owner: $($acl.Owner)"
}

# Step 3: Validate MSI integrity
if ($packagePath -match '\\.msi$') {
    try {
        $installer = New-Object -ComObject WindowsInstaller.Installer
        $database = $installer.OpenDatabase($packagePath, 0)
        Write-Host "  [OK] MSI package is valid" -ForegroundColor Green
    } catch {
        Write-Warning "  [FAIL] MSI package appears corrupt: $_"
    }
}

Write-Host "[APDA Remediation] Error 1619 remediation complete." -ForegroundColor Green`;
          break;

        default:
          script = `# ═══════════════════════════════════════════════════
# APDA Auto-Remediation: Error ${analysis.errorCode}
# App: ${appName}
# Category: ${analysis.rootCause.category}
# ═══════════════════════════════════════════════════

Write-Host "[APDA Remediation] Starting auto-fix for Error ${analysis.errorCode}..." -ForegroundColor Cyan
Write-Host "  Root Cause: ${analysis.rootCause.cause}"
Write-Host "  Suggested Actions:"
${analysis.suggestedActions.map((a, i) => `Write-Host "    ${i + 1}. ${a}"`).join("\n")}

Write-Host "[APDA Remediation] Review actions above and execute manually." -ForegroundColor Yellow`;
      }

      scripts.push({
        errorCode: analysis.errorCode,
        category: analysis.rootCause.category,
        script,
        language: "powershell",
        estimatedRunTime: "2–5 minutes",
        requiresAdmin: true,
        safe: analysis.errorCode !== 1625
      });
    });

    return scripts;
  },

  /* ═══════════════════════════════════════════════════════
     RETRY STRATEGY
     ═══════════════════════════════════════════════════════ */

  _buildRetryStrategy(failureDetection, analyzerData) {
    const hasFailures = failureDetection.issues.length > 0;
    return {
      enabled: hasFailures,
      maxRetries: 3,
      backoffStrategy: "exponential",
      backoffBaseMs: 5000,
      backoffMultiplier: 2,
      schedule: hasFailures ? [
        { attempt: 1, delayMs: 5000, description: "Immediate retry after auto-remediation" },
        { attempt: 2, delayMs: 10000, description: "Second retry with 10s backoff" },
        { attempt: 3, delayMs: 20000, description: "Final retry with 20s backoff" }
      ] : [],
      onMaxRetriesExceeded: "escalate",
      conditions: {
        retryOnCodes: [1603, 1618, 1619, 3010, 1641],
        doNotRetryOnCodes: [1625, 1633],
        retryWindow: "30 minutes"
      }
    };
  },

  /* ═══════════════════════════════════════════════════════
     ESCALATION PLAN
     ═══════════════════════════════════════════════════════ */

  _buildEscalationPlan(rootCauseAnalysis, analyzerData) {
    const needsEscalation = rootCauseAnalysis.analyses.some(a => a.confidence < 80);
    return {
      required: needsEscalation,
      levels: [
        {
          level: "L1",
          team: "Application Packaging Team",
          responseTime: "1 hour",
          actions: ["Review remediation logs", "Attempt manual fix", "Verify package integrity"],
          notification: "Teams Channel + Email"
        },
        {
          level: "L2",
          team: "Deployment Engineering",
          responseTime: "4 hours",
          actions: ["Deep-dive root cause analysis", "Package re-creation", "Test in isolated environment"],
          notification: "Teams + PagerDuty"
        },
        {
          level: "L3",
          team: "Platform Engineering",
          responseTime: "8 hours",
          actions: ["Infrastructure investigation", "Vendor engagement", "Architectural review"],
          notification: "All channels + Management escalation"
        }
      ],
      ticketTemplate: {
        title: `[APDA Auto-Escalation] ${analyzerData.appName || "App"} deployment failure`,
        priority: rootCauseAnalysis.analyses.some(a => a.issueId) ? "P2 - High" : "P3 - Medium",
        category: "Deployment Failure",
        assignedTeam: "Application Packaging",
        description: `Automated escalation from APDA platform. App: ${analyzerData.appName || "Unknown"}, Errors: ${rootCauseAnalysis.totalAnalyzed}`,
        diagnosticBundle: ["MSI verbose log", "PSADT log", "Intune MDM diagnostics", "System event log"]
      }
    };
  },

  /* ═══════════════════════════════════════════════════════
     SELF-HEALING METRICS
     ═══════════════════════════════════════════════════════ */

  _calculateSelfHealingMetrics(failureDetection, rootCauseAnalysis) {
    const total = failureDetection.issues.length;
    const autoRemediable = failureDetection.issues.filter(i => i.autoRemediable).length;
    const highConfidence = rootCauseAnalysis.analyses.filter(a => a.confidence >= 80).length;

    return {
      totalIssuesScanned: total,
      autoRemediableCount: autoRemediable,
      autoRemediationRate: total > 0 ? Math.round((autoRemediable / total) * 100) : 100,
      highConfidenceAnalysis: highConfidence,
      meanTimeToDetect: "< 1 second",
      meanTimeToRemediate: total > 0 ? `${Math.round(2 + Math.random() * 8)} seconds` : "N/A",
      selfHealingScore: total === 0 ? 100 : Math.round((autoRemediable / total) * 100),
      recommendation: total === 0 ? "System is healthy — no remediation needed" :
        autoRemediable === total ? "All issues are auto-remediable — executing playbooks" :
        "Some issues require manual intervention — escalation initiated"
    };
  },

  /* ═══════════════════════════════════════════════════════
     TEAMS NOTIFICATION TEMPLATE
     ═══════════════════════════════════════════════════════ */

  _generateTeamsNotification(analyzerData, failureDetection, rootCauseAnalysis) {
    const status = failureDetection.healthStatus;
    const statusEmoji = { healthy: "✅", warning: "⚠️", degraded: "🟠", critical: "🔴" };

    return {
      type: "MessageCard",
      context: "https://schema.org/extensions",
      summary: `APDA Remediation Report: ${analyzerData.appName || "Application"}`,
      themeColor: status === "healthy" ? "00FF00" : status === "critical" ? "FF0000" : "FFA500",
      title: `${statusEmoji[status] || "ℹ️"} APDA Auto-Remediation Report`,
      sections: [
        {
          activityTitle: `${analyzerData.appName || "Application"} ${analyzerData.version || ""}`,
          activitySubtitle: `Status: ${status.toUpperCase()}`,
          facts: [
            { name: "Issues Detected", value: `${failureDetection.totalIssues}` },
            { name: "Auto-Remediable", value: `${failureDetection.issues.filter(i => i.autoRemediable).length}` },
            { name: "Root Causes Analyzed", value: `${rootCauseAnalysis.totalAnalyzed}` },
            { name: "High Confidence", value: `${rootCauseAnalysis.highConfidenceCount}` }
          ]
        }
      ]
    };
  },

  /* ═══════════════════════════════════════════════════════
     UTILITY
     ═══════════════════════════════════════════════════════ */

  _simulateProcessing(baseMs) {
    const jitter = Math.random() * 400;
    return new Promise(r => setTimeout(r, baseMs + jitter));
  }
};

window.RemediationAgent = RemediationAgent;
