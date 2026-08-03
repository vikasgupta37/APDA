/**
 * APDA — Memory & Learning Engine
 * ══════════════════════════════════════════════════════
 * AI-driven knowledge accumulation and pattern recognition layer.
 *
 * Features:
 * - Full-fidelity pipeline run storage
 * - Pattern recognition for packaging approaches
 * - Success pattern reuse and recommendation
 * - Failure avoidance through historical analysis
 * - Confidence scoring based on historical success rates
 * - Knowledge graph relationships
 */

const MemoryEngine = (() => {
  "use strict";

  /* ═══════════════════════════════════════════════════════
     STORAGE
     ═══════════════════════════════════════════════════════ */

  const STORAGE_KEY = "apda_memory_v2";
  const MAX_RECORDS = 200;

  let memory = _loadMemory();

  function _loadMemory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { console.warn("[MemoryEngine] Failed to load memory:", e); }
    return _createEmptyMemory();
  }

  function _createEmptyMemory() {
    return {
      version: 2,
      pipelineRuns: [],
      patterns: {
        installerTypes: {},
        silentSwitches: {},
        detectionMethods: {},
        failurePatterns: {},
        remediationSuccess: {},
        appCategories: {},
        deploymentMethods: {}
      },
      knowledgeGraph: {
        apps: {},
        switches: {},
        errors: {},
        remediations: {}
      },
      recommendations: [],
      learningMetrics: {
        totalLearnings: 0,
        successfulPatterns: 0,
        avoidedFailures: 0,
        lastLearningAt: null,
        confidenceGrowth: []
      }
    };
  }

  function _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    } catch (e) {
      // If quota exceeded, trim older records
      if (memory.pipelineRuns.length > 50) {
        memory.pipelineRuns = memory.pipelineRuns.slice(0, 50);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memory)); } catch (e2) { /* silent */ }
      }
    }
  }

  /* ═══════════════════════════════════════════════════════
     PIPELINE RUN RECORDING
     ═══════════════════════════════════════════════════════ */

  function recordPipelineRun(job) {
    const record = {
      id: job.id,
      timestamp: job.completedAt || new Date().toISOString(),
      appName: job.input?.appName || "Unknown",
      version: job.input?.version || "",
      installerType: job.results?.analyzer?.data?.installerType || job.input?.installerType || "auto",
      architecture: job.input?.architecture || "x64",
      scenario: job.input?.scenario || "standard",
      status: job.status,
      totalTimeMs: job.completedAt && job.startedAt ?
        new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime() : 0,
      errors: job.errors || [],
      // Key artifacts for reuse
      silentSwitches: job.results?.analyzer?.data?.silentSwitches || "",
      uninstallSwitches: job.results?.analyzer?.data?.uninstallSwitches || "",
      detectionRules: job.results?.analyzer?.data?.detectionRules || null,
      packagingDecision: job.results?.analyzer?.data?.packagingDecision || null,
      deployScript: job.results?.packaging?.data?.deployScript ? true : false,
      intuneConfig: job.results?.deployment?.data?.intuneConfig ? true : false,
      riskLevel: job.results?.troubleshooter?.data?.riskAssessment?.overallRisk || "Unknown",
      remediationResult: job.results?.remediation?.data?.remediationResult || null
    };

    memory.pipelineRuns.unshift(record);
    if (memory.pipelineRuns.length > MAX_RECORDS) memory.pipelineRuns.pop();

    // Learn from this run
    _learnFromRun(record, job);
    _persist();

    const server = window.MCPServer;
    if (server) {
      server.emit("memory:run_recorded", { appName: record.appName, status: record.status });
    }
  }

  /* ═══════════════════════════════════════════════════════
     PATTERN LEARNING
     ═══════════════════════════════════════════════════════ */

  function _learnFromRun(record, job) {
    memory.learningMetrics.totalLearnings++;
    memory.learningMetrics.lastLearningAt = new Date().toISOString();

    const isSuccess = record.status === "complete" || record.status === "completed_with_errors";

    // Learn installer type patterns
    if (record.installerType) {
      const key = record.installerType.toUpperCase();
      if (!memory.patterns.installerTypes[key]) {
        memory.patterns.installerTypes[key] = { count: 0, successes: 0, failures: 0, apps: [] };
      }
      memory.patterns.installerTypes[key].count++;
      if (isSuccess) memory.patterns.installerTypes[key].successes++;
      else memory.patterns.installerTypes[key].failures++;
      if (!memory.patterns.installerTypes[key].apps.includes(record.appName)) {
        memory.patterns.installerTypes[key].apps.push(record.appName);
      }
    }

    // Learn silent switch patterns
    if (record.silentSwitches) {
      const switchKey = `${record.installerType}::${record.silentSwitches}`;
      if (!memory.patterns.silentSwitches[switchKey]) {
        memory.patterns.silentSwitches[switchKey] = { count: 0, successes: 0, apps: [] };
      }
      memory.patterns.silentSwitches[switchKey].count++;
      if (isSuccess) memory.patterns.silentSwitches[switchKey].successes++;
      if (!memory.patterns.silentSwitches[switchKey].apps.includes(record.appName)) {
        memory.patterns.silentSwitches[switchKey].apps.push(record.appName);
      }
    }

    // Learn failure patterns
    if (!isSuccess && record.errors.length > 0) {
      record.errors.forEach(err => {
        const errKey = err.step || "unknown";
        if (!memory.patterns.failurePatterns[errKey]) {
          memory.patterns.failurePatterns[errKey] = { count: 0, errors: [], apps: [] };
        }
        memory.patterns.failurePatterns[errKey].count++;
        if (!memory.patterns.failurePatterns[errKey].apps.includes(record.appName)) {
          memory.patterns.failurePatterns[errKey].apps.push(record.appName);
        }
        const errMsg = err.error || "Unknown error";
        if (!memory.patterns.failurePatterns[errKey].errors.includes(errMsg)) {
          memory.patterns.failurePatterns[errKey].errors.push(errMsg);
        }
      });
    }

    // Learn deployment methods
    const decision = record.packagingDecision;
    if (decision?.method) {
      if (!memory.patterns.deploymentMethods[decision.method]) {
        memory.patterns.deploymentMethods[decision.method] = { count: 0, successes: 0, apps: [] };
      }
      memory.patterns.deploymentMethods[decision.method].count++;
      if (isSuccess) memory.patterns.deploymentMethods[decision.method].successes++;
      if (!memory.patterns.deploymentMethods[decision.method].apps.includes(record.appName)) {
        memory.patterns.deploymentMethods[decision.method].apps.push(record.appName);
      }
    }

    // Build knowledge graph
    _updateKnowledgeGraph(record, job);

    // Track confidence growth
    if (isSuccess) {
      memory.learningMetrics.successfulPatterns++;
    }
    const totalRuns = memory.pipelineRuns.length;
    const successRuns = memory.pipelineRuns.filter(r => r.status === "complete" || r.status === "completed_with_errors").length;
    const confidence = totalRuns > 0 ? Math.round((successRuns / totalRuns) * 100) : 0;
    memory.learningMetrics.confidenceGrowth.push({
      timestamp: new Date().toISOString(),
      confidence,
      totalRuns
    });
    if (memory.learningMetrics.confidenceGrowth.length > 50) {
      memory.learningMetrics.confidenceGrowth.shift();
    }
  }

  function _updateKnowledgeGraph(record, job) {
    const appKey = record.appName.toLowerCase();

    // App node
    if (!memory.knowledgeGraph.apps[appKey]) {
      memory.knowledgeGraph.apps[appKey] = {
        name: record.appName,
        runs: 0,
        successes: 0,
        installerTypes: [],
        switches: [],
        errors: [],
        lastRun: null
      };
    }
    const appNode = memory.knowledgeGraph.apps[appKey];
    appNode.runs++;
    if (record.status === "complete") appNode.successes++;
    appNode.lastRun = record.timestamp;
    if (record.installerType && !appNode.installerTypes.includes(record.installerType)) {
      appNode.installerTypes.push(record.installerType);
    }
    if (record.silentSwitches && !appNode.switches.includes(record.silentSwitches)) {
      appNode.switches.push(record.silentSwitches);
    }

    // Error nodes
    if (record.errors.length > 0) {
      record.errors.forEach(err => {
        const errKey = `${err.step}_${(err.error || "").substring(0, 50)}`;
        if (!memory.knowledgeGraph.errors[errKey]) {
          memory.knowledgeGraph.errors[errKey] = {
            step: err.step,
            error: err.error,
            count: 0,
            apps: []
          };
        }
        memory.knowledgeGraph.errors[errKey].count++;
        if (!memory.knowledgeGraph.errors[errKey].apps.includes(record.appName)) {
          memory.knowledgeGraph.errors[errKey].apps.push(record.appName);
        }
      });
    }
  }

  /* ═══════════════════════════════════════════════════════
     RECOMMENDATIONS ENGINE
     ═══════════════════════════════════════════════════════ */

  function getRecommendations(appName, installerType) {
    const recommendations = [];
    const appKey = appName?.toLowerCase() || "";

    // 1. Check if we've packaged this app before
    const previousRuns = memory.pipelineRuns.filter(r =>
      r.appName.toLowerCase() === appKey || r.appName.toLowerCase().includes(appKey)
    );

    if (previousRuns.length > 0) {
      const successRuns = previousRuns.filter(r => r.status === "complete");
      if (successRuns.length > 0) {
        const latest = successRuns[0];
        recommendations.push({
          type: "reuse",
          confidence: Math.min(95, 70 + (successRuns.length * 5)),
          title: "Previously Successful Configuration Found",
          description: `This app was packaged successfully ${successRuns.length} time(s). Last: ${new Date(latest.timestamp).toLocaleDateString()}`,
          data: {
            silentSwitches: latest.silentSwitches,
            installerType: latest.installerType,
            riskLevel: latest.riskLevel
          }
        });
      }

      const failedRuns = previousRuns.filter(r => r.status !== "complete");
      if (failedRuns.length > 0) {
        recommendations.push({
          type: "warning",
          confidence: 85,
          title: "Previous Failures Detected",
          description: `This app had ${failedRuns.length} previous failure(s). Review errors before proceeding.`,
          data: {
            errors: failedRuns.flatMap(r => r.errors).slice(0, 5)
          }
        });
        memory.learningMetrics.avoidedFailures++;
      }
    }

    // 2. Recommend best installer type based on patterns
    if (installerType === "auto" || !installerType) {
      const typeStats = Object.entries(memory.patterns.installerTypes)
        .map(([type, stats]) => ({
          type,
          successRate: stats.count > 0 ? (stats.successes / stats.count) * 100 : 0,
          count: stats.count
        }))
        .sort((a, b) => b.successRate - a.successRate);

      if (typeStats.length > 0 && typeStats[0].count >= 2) {
        recommendations.push({
          type: "suggestion",
          confidence: Math.min(90, 50 + typeStats[0].count * 5),
          title: `Recommended Installer Type: ${typeStats[0].type}`,
          description: `${typeStats[0].type} has ${Math.round(typeStats[0].successRate)}% success rate across ${typeStats[0].count} packages`,
          data: { installerType: typeStats[0].type }
        });
      }
    }

    // 3. Deployment method recommendation
    const methodStats = Object.entries(memory.patterns.deploymentMethods)
      .map(([method, stats]) => ({
        method,
        successRate: stats.count > 0 ? (stats.successes / stats.count) * 100 : 0,
        count: stats.count
      }))
      .sort((a, b) => b.successRate - a.successRate);

    if (methodStats.length > 0) {
      recommendations.push({
        type: "insight",
        confidence: Math.min(85, 40 + methodStats[0].count * 8),
        title: `Best Deployment Method: ${methodStats[0].method}`,
        description: `${methodStats[0].method} shows ${Math.round(methodStats[0].successRate)}% success rate based on ${methodStats[0].count} deployments`,
        data: { method: methodStats[0].method }
      });
    }

    return recommendations;
  }

  /* ═══════════════════════════════════════════════════════
     ANALYTICS & INSIGHTS
     ═══════════════════════════════════════════════════════ */

  function getInsights() {
    const runs = memory.pipelineRuns;
    if (runs.length === 0) return _getEmptyInsights();

    const totalRuns = runs.length;
    const successRuns = runs.filter(r => r.status === "complete" || r.status === "completed_with_errors").length;
    const failedRuns = totalRuns - successRuns;
    const avgTime = runs.reduce((sum, r) => sum + (r.totalTimeMs || 0), 0) / totalRuns;

    // Most packaged apps
    const appCounts = {};
    runs.forEach(r => {
      appCounts[r.appName] = (appCounts[r.appName] || 0) + 1;
    });
    const topApps = Object.entries(appCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));

    // Most common installer types
    const typeCounts = {};
    runs.forEach(r => {
      if (r.installerType) typeCounts[r.installerType] = (typeCounts[r.installerType] || 0) + 1;
    });
    const topTypes = Object.entries(typeCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count, percentage: Math.round((count / totalRuns) * 100) }));

    // Most common errors
    const errorCounts = {};
    runs.forEach(r => {
      (r.errors || []).forEach(err => {
        const key = `${err.step}: ${(err.error || "").substring(0, 60)}`;
        errorCounts[key] = (errorCounts[key] || 0) + 1;
      });
    });
    const topErrors = Object.entries(errorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([error, count]) => ({ error, count }));

    // Risk distribution
    const riskDist = { Low: 0, Medium: 0, High: 0, Unknown: 0 };
    runs.forEach(r => {
      const risk = r.riskLevel || "Unknown";
      riskDist[risk] = (riskDist[risk] || 0) + 1;
    });

    // Trend (last 7 entries)
    const recentRuns = runs.slice(0, 7);
    const trend = recentRuns.map(r => ({
      date: r.timestamp,
      success: r.status === "complete" || r.status === "completed_with_errors",
      timeMs: r.totalTimeMs || 0
    }));

    return {
      totalRuns,
      successRuns,
      failedRuns,
      successRate: Math.round((successRuns / totalRuns) * 100),
      avgProcessingTime: Math.round(avgTime),
      topApps,
      topTypes,
      topErrors,
      riskDistribution: riskDist,
      trend,
      knowledgeGraphSize: Object.keys(memory.knowledgeGraph.apps).length,
      totalPatternsLearned: memory.learningMetrics.totalLearnings,
      confidenceGrowth: memory.learningMetrics.confidenceGrowth,
      avoidedFailures: memory.learningMetrics.avoidedFailures
    };
  }

  function _getEmptyInsights() {
    return {
      totalRuns: 0, successRuns: 0, failedRuns: 0, successRate: 0,
      avgProcessingTime: 0, topApps: [], topTypes: [], topErrors: [],
      riskDistribution: { Low: 0, Medium: 0, High: 0 }, trend: [],
      knowledgeGraphSize: 0, totalPatternsLearned: 0,
      confidenceGrowth: [], avoidedFailures: 0
    };
  }

  function getKnowledgeGraph() {
    return memory.knowledgeGraph;
  }

  function getPatterns() {
    return memory.patterns;
  }

  function getLearningMetrics() {
    return memory.learningMetrics;
  }

  function getPipelineRuns(limit = 20) {
    return memory.pipelineRuns.slice(0, limit);
  }

  /* ═══════════════════════════════════════════════════════
     EXPORT / IMPORT / RESET
     ═══════════════════════════════════════════════════════ */

  function exportMemory() {
    return JSON.stringify(memory, null, 2);
  }

  function importMemory(jsonString) {
    try {
      const imported = JSON.parse(jsonString);
      if (imported.version) {
        memory = imported;
        _persist();
        return { success: true, records: memory.pipelineRuns.length };
      }
      return { success: false, error: "Invalid memory format" };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  function resetMemory() {
    memory = _createEmptyMemory();
    _persist();
    const server = window.MCPServer;
    if (server) {
      server.audit("MEMORY_RESET", "Memory engine was reset by administrator");
    }
  }

  /* ═══════════════════════════════════════════════════════
     PUBLIC API
     ═══════════════════════════════════════════════════════ */

  return {
    recordPipelineRun,
    getRecommendations,
    getInsights,
    getKnowledgeGraph,
    getPatterns,
    getLearningMetrics,
    getPipelineRuns,
    exportMemory,
    importMemory,
    resetMemory
  };
})();

window.MemoryEngine = MemoryEngine;
