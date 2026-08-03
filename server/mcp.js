/**
 * APDA — Central MCP (Model Context Protocol) Server
 * ══════════════════════════════════════════════════════
 * Enterprise orchestration engine for AI Packaging & Deployment Automation.
 *
 * Responsibilities:
 * - Workflow orchestration with state machines
 * - Agent coordination and health monitoring
 * - Event bus for real-time inter-agent communication
 * - Job queue with priority scheduling
 * - Comprehensive audit logging
 * - Session management and concurrent pipeline tracking
 */

const MCPServer = (() => {
  "use strict";

  /* ═══════════════════════════════════════════════════════
     CONFIGURATION
     ═══════════════════════════════════════════════════════ */

  const CONFIG = {
    maxConcurrentJobs: 5,
    jobTimeoutMs: 120000,
    agentHeartbeatIntervalMs: 5000,
    maxAuditLogEntries: 500,
    maxEventLogEntries: 200,
    retryAttempts: 3,
    retryBackoffMs: 2000,
    circuitBreakerThreshold: 3,
    circuitBreakerResetMs: 30000,
    version: "2.0.0",
    serverName: "MCP-APDA-Enterprise"
  };

  /* ═══════════════════════════════════════════════════════
     STATE
     ═══════════════════════════════════════════════════════ */

  const state = {
    status: "online",
    startedAt: new Date().toISOString(),
    agents: {},
    jobQueue: [],
    activeJobs: new Map(),
    completedJobs: [],
    auditLog: JSON.parse(localStorage.getItem("mcp_audit_log") || "[]"),
    eventLog: [],
    sessions: new Map(),
    metrics: {
      totalJobsProcessed: 0,
      totalJobsFailed: 0,
      totalJobsSucceeded: 0,
      averageProcessingTimeMs: 0,
      uptime: 0,
      agentInvocations: {},
      eventsEmitted: 0,
      peakConcurrency: 0
    },
    circuitBreakers: {}
  };

  /* ═══════════════════════════════════════════════════════
     EVENT BUS — Pub/Sub System
     ═══════════════════════════════════════════════════════ */

  const _eventListeners = {};

  function on(event, callback) {
    if (!_eventListeners[event]) _eventListeners[event] = [];
    _eventListeners[event].push(callback);
    return () => off(event, callback);
  }

  function off(event, callback) {
    if (!_eventListeners[event]) return;
    _eventListeners[event] = _eventListeners[event].filter(cb => cb !== callback);
  }

  function emit(event, payload) {
    state.metrics.eventsEmitted++;
    const entry = {
      id: _generateId(),
      event,
      payload,
      timestamp: new Date().toISOString()
    };
    state.eventLog.unshift(entry);
    if (state.eventLog.length > CONFIG.maxEventLogEntries) state.eventLog.pop();

    if (_eventListeners[event]) {
      _eventListeners[event].forEach(cb => {
        try { cb(payload); } catch (e) { console.error(`[MCP] Event handler error for '${event}':`, e); }
      });
    }
    // Wildcard listeners
    if (_eventListeners["*"]) {
      _eventListeners["*"].forEach(cb => {
        try { cb({ event, ...payload }); } catch (e) { /* silent */ }
      });
    }
  }

  /* ═══════════════════════════════════════════════════════
     AGENT REGISTRY & HEALTH
     ═══════════════════════════════════════════════════════ */

  const AGENT_DEFINITIONS = [
    { key: "analyzer", name: "Analyzer", icon: "🔍", description: "Inspects applications and extracts metadata" },
    { key: "context_decision", name: "Context Decision", icon: "⚡", description: "Determines deployment context (System/User/Hybrid)" },
    { key: "packaging", name: "Packaging", icon: "📦", description: "Generates PSADT scripts and package structure" },
    { key: "deployment", name: "Deployment", icon: "🚀", description: "Creates Intune/SCCM deployment configurations" },
    { key: "monitoring", name: "Monitoring", icon: "📊", description: "Defines KPIs, alerting, and compliance policies" },
    { key: "troubleshooter", name: "Troubleshooter", icon: "🔧", description: "Diagnoses failures and generates runbooks" },
    { key: "remediation", name: "Auto-Remediation", icon: "🛡️", description: "Detects failures and executes automated fixes" }
  ];

  function _initializeAgents() {
    AGENT_DEFINITIONS.forEach(def => {
      state.agents[def.key] = {
        ...def,
        status: "idle",
        health: "healthy",
        lastActive: null,
        jobsProcessed: 0,
        jobsFailed: 0,
        averageTimeMs: 0,
        totalTimeMs: 0,
        registeredAt: new Date().toISOString()
      };
      state.circuitBreakers[def.key] = {
        failures: 0,
        state: "closed",
        lastFailure: null,
        resetAt: null
      };
    });
  }

  function getAgentStatus(agentKey) {
    return state.agents[agentKey] || null;
  }

  function getAllAgentStatuses() {
    return Object.values(state.agents);
  }

  function _updateAgentStatus(agentKey, status, additionalData = {}) {
    if (!state.agents[agentKey]) return;
    Object.assign(state.agents[agentKey], {
      status,
      lastActive: new Date().toISOString(),
      ...additionalData
    });
    emit("agent:status_changed", { agentKey, status, ...additionalData });
  }

  /* ═══════════════════════════════════════════════════════
     CIRCUIT BREAKER
     ═══════════════════════════════════════════════════════ */

  function _checkCircuitBreaker(agentKey) {
    const cb = state.circuitBreakers[agentKey];
    if (!cb) return true;

    if (cb.state === "open") {
      if (Date.now() > new Date(cb.resetAt).getTime()) {
        cb.state = "half-open";
        cb.failures = 0;
        emit("circuit_breaker:half_open", { agentKey });
        return true;
      }
      return false;
    }
    return true;
  }

  function _recordCircuitBreakerSuccess(agentKey) {
    const cb = state.circuitBreakers[agentKey];
    if (!cb) return;
    if (cb.state === "half-open") {
      cb.state = "closed";
      emit("circuit_breaker:closed", { agentKey });
    }
    cb.failures = 0;
  }

  function _recordCircuitBreakerFailure(agentKey) {
    const cb = state.circuitBreakers[agentKey];
    if (!cb) return;
    cb.failures++;
    cb.lastFailure = new Date().toISOString();
    if (cb.failures >= CONFIG.circuitBreakerThreshold) {
      cb.state = "open";
      cb.resetAt = new Date(Date.now() + CONFIG.circuitBreakerResetMs).toISOString();
      _updateAgentStatus(agentKey, "circuit_open", { health: "degraded" });
      emit("circuit_breaker:open", { agentKey, failures: cb.failures });
    }
  }

  /* ═══════════════════════════════════════════════════════
     JOB QUEUE & EXECUTION
     ═══════════════════════════════════════════════════════ */

  function _generateId() {
    return `mcp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Submit a new pipeline job.
   * @param {Object} input - Pipeline input data
   * @param {Object} options - Job options (priority, requestedBy, etc.)
   * @returns {Object} Job descriptor
   */
  function submitJob(input, options = {}) {
    const session = window.RBACEngine?.getCurrentSession?.();
    const job = {
      id: _generateId(),
      input,
      priority: options.priority || "normal",
      requestedBy: session?.user?.displayName || options.requestedBy || "System",
      requestedByRole: session?.user?.role || "admin",
      status: "queued",
      createdAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
      currentAgent: null,
      currentStep: -1,
      totalSteps: AGENT_DEFINITIONS.length,
      results: {},
      errors: [],
      retryCount: 0,
      maxRetries: options.maxRetries || CONFIG.retryAttempts
    };

    state.jobQueue.push(job);
    emit("job:queued", { jobId: job.id, input, priority: job.priority });
    audit("JOB_SUBMITTED", `Pipeline job submitted for ${input.appName || "Unknown App"}`, {
      jobId: job.id,
      appName: input.appName,
      priority: job.priority
    });

    _processQueue();
    return job;
  }

  async function _processQueue() {
    if (state.activeJobs.size >= CONFIG.maxConcurrentJobs) return;

    // Sort by priority
    const priorityOrder = { critical: 0, high: 1, normal: 2, low: 3 };
    state.jobQueue.sort((a, b) => (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2));

    const nextJob = state.jobQueue.shift();
    if (!nextJob) return;

    state.activeJobs.set(nextJob.id, nextJob);
    if (state.activeJobs.size > state.metrics.peakConcurrency) {
      state.metrics.peakConcurrency = state.activeJobs.size;
    }

    await _executeJob(nextJob);
  }

  async function _executeJob(job) {
    job.status = "running";
    job.startedAt = new Date().toISOString();
    emit("job:started", { jobId: job.id, appName: job.input.appName });

    const pipeline = [
      { key: "analyzer", run: (input) => window.AnalyzerAgent?.analyze(input) },
      { key: "packaging", run: (input) => window.PackagingAgent?.package(input) },
      { key: "deployment", run: (input) => window.DeploymentAgent?.deploy(input) },
      { key: "monitoring", run: (input) => window.MonitoringAgent?.monitor(input) },
      { key: "troubleshooter", run: (input) => window.TroubleshootingAgent?.troubleshoot(input) },
      { key: "remediation", run: (input) => window.RemediationAgent?.remediate(input) }
    ];

    let currentInput = job.input;

    for (let i = 0; i < pipeline.length; i++) {
      const step = pipeline[i];
      job.currentStep = i;
      job.currentAgent = step.key;
      _updateAgentStatus(step.key, "processing");
      emit("job:step_started", { jobId: job.id, step: step.key, stepIndex: i });

      // Circuit breaker check
      if (!_checkCircuitBreaker(step.key)) {
        const msg = `Agent '${step.key}' circuit breaker is open — skipping`;
        job.errors.push({ step: step.key, error: msg, timestamp: new Date().toISOString() });
        _updateAgentStatus(step.key, "circuit_open");
        emit("job:step_skipped", { jobId: job.id, step: step.key, reason: "circuit_breaker_open" });
        continue;
      }

      const stepStart = Date.now();
      try {
        let result;
        if (step.key === "troubleshooter") {
          result = await step.run({ analyzerResult: job.results.analyzer, packagingResult: job.results.packaging, deploymentResult: job.results.deployment });
        } else if (step.key === "remediation") {
          result = await step.run({ pipelineResults: job.results, input: job.input });
        } else {
          result = await step.run(currentInput);
        }

        const durationMs = Date.now() - stepStart;
        job.results[step.key] = result;

        _recordAgentMetrics(step.key, durationMs, true);
        _recordCircuitBreakerSuccess(step.key);
        _updateAgentStatus(step.key, "idle", { lastDurationMs: durationMs });

        emit("job:step_completed", { jobId: job.id, step: step.key, durationMs, result });

      } catch (err) {
        const durationMs = Date.now() - stepStart;
        const errorMsg = err.message || String(err);

        _recordAgentMetrics(step.key, durationMs, false);
        _recordCircuitBreakerFailure(step.key);
        _updateAgentStatus(step.key, "error", { lastError: errorMsg });

        job.errors.push({ step: step.key, error: errorMsg, timestamp: new Date().toISOString() });
        emit("job:step_failed", { jobId: job.id, step: step.key, error: errorMsg, durationMs });

        audit("AGENT_ERROR", `Agent '${step.key}' failed during job ${job.id}`, { jobId: job.id, step: step.key, error: errorMsg });
      }
    }

    job.completedAt = new Date().toISOString();
    job.status = job.errors.length > 0 ? "completed_with_warnings" : "completed";
    job.totalTime = new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime();

    state.activeJobs.delete(job.id);
    state.completedJobs.unshift(job);
    if (state.completedJobs.length > 50) state.completedJobs.pop();

    state.metrics.totalJobsProcessed++;
    if (job.errors.length === 0) {
      state.metrics.totalJobsSucceeded++;
    } else {
      state.metrics.totalJobsFailed++;
    }

    // Update avg time
    const prevTotal = state.metrics.averageProcessingTimeMs * (state.metrics.totalJobsProcessed - 1);
    state.metrics.averageProcessingTimeMs = Math.round((prevTotal + job.totalTime) / state.metrics.totalJobsProcessed);

    // Save history
    window.AppDatabase?.savePipelineRun?.({
      id: job.id,
      timestamp: job.completedAt,
      appName: job.input.appName || "Unknown App",
      status: job.errors.length === 0 ? "complete" : "warning",
      totalTime: job.totalTime,
      analyzer: job.results.analyzer,
      packaging: job.results.packaging,
      deployment: job.results.deployment,
      monitoring: job.results.monitoring,
      troubleshooter: job.results.troubleshooter,
      remediation: job.results.remediation
    });

    emit("job:completed", job);
    audit("JOB_COMPLETED", `Pipeline job ${job.id} completed for ${job.input.appName || "App"} (${job.totalTime}ms)`, {
      jobId: job.id,
      status: job.status,
      errorsCount: job.errors.length,
      totalTimeMs: job.totalTime
    });

    // Check if more jobs queued
    _processQueue();
  }

  function _recordAgentMetrics(agentKey, durationMs, success) {
    const agent = state.agents[agentKey];
    if (!agent) return;

    if (success) {
      agent.jobsProcessed++;
    } else {
      agent.jobsFailed++;
    }
    agent.totalTimeMs += durationMs;
    agent.averageTimeMs = Math.round(agent.totalTimeMs / (agent.jobsProcessed + agent.jobsFailed));

    if (!state.metrics.agentInvocations[agentKey]) {
      state.metrics.agentInvocations[agentKey] = { calls: 0, failures: 0, totalMs: 0 };
    }
    state.metrics.agentInvocations[agentKey].calls++;
    if (!success) state.metrics.agentInvocations[agentKey].failures++;
    state.metrics.agentInvocations[agentKey].totalMs += durationMs;
  }

  function getJob(jobId) {
    if (state.activeJobs.has(jobId)) return state.activeJobs.get(jobId);
    return state.completedJobs.find(j => j.id === jobId) || state.jobQueue.find(j => j.id === jobId) || null;
  }

  function getActiveJobs() {
    return Array.from(state.activeJobs.values());
  }

  function getCompletedJobs() {
    return state.completedJobs;
  }

  function getJobQueue() {
    return state.jobQueue;
  }

  /* ═══════════════════════════════════════════════════════
     AUDIT LOGGING ENGINE
     ═══════════════════════════════════════════════════════ */

  function audit(action, description, details = {}) {
    const session = window.RBACEngine?.getCurrentSession?.();
    const entry = {
      id: _generateId(),
      timestamp: new Date().toISOString(),
      action,
      description,
      user: session?.user?.displayName || "System",
      userRole: session?.user?.role || "admin",
      userEmail: session?.user?.email || "system@apda.internal",
      details
    };

    state.auditLog.unshift(entry);
    if (state.auditLog.length > CONFIG.maxAuditLogEntries) {
      state.auditLog.pop();
    }

    _persistAuditLog();
    emit("audit:logged", entry);
    return entry;
  }

  function getAuditLog(filters = {}) {
    let logs = [...state.auditLog];

    if (filters.action) {
      logs = logs.filter(l => l.action.toLowerCase().includes(filters.action.toLowerCase()));
    }
    if (filters.user) {
      logs = logs.filter(l => l.user.toLowerCase().includes(filters.user.toLowerCase()));
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      logs = logs.filter(l =>
        l.action.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.user.toLowerCase().includes(q)
      );
    }
    if (filters.limit) {
      logs = logs.slice(0, filters.limit);
    }

    return logs;
  }

  function clearAuditLog() {
    state.auditLog = [];
    localStorage.removeItem("mcp_audit_log");
    audit("AUDIT_LOG_CLEARED", "Audit log was cleared by administrator");
  }

  function _persistAuditLog() {
    try {
      localStorage.setItem("mcp_audit_log", JSON.stringify(state.auditLog.slice(0, 200)));
    } catch (e) {
      console.warn("Failed to persist MCP audit log to localStorage:", e);
    }
  }

  function getEventLog(limit = 50) {
    return state.eventLog.slice(0, limit);
  }

  /* ═══════════════════════════════════════════════════════
     METRICS & SYSTEM HEALTH
     ═══════════════════════════════════════════════════════ */

  function getMetrics() {
    const startTime = new Date(state.startedAt).getTime();
    state.metrics.uptime = Math.floor((Date.now() - startTime) / 1000);

    return {
      ...state.metrics,
      activeJobsCount: state.activeJobs.size,
      queuedJobsCount: state.jobQueue.length,
      completedJobsCount: state.completedJobs.length,
      status: state.status,
      agentsCount: Object.keys(state.agents).length
    };
  }

  function getSystemHealth() {
    const agentHealths = Object.values(state.agents).map(a => a.health);
    const hasError = agentHealths.includes("error") || agentHealths.includes("failed");
    const hasDegraded = agentHealths.includes("degraded") || agentHealths.includes("circuit_open");

    let overall = "healthy";
    if (hasError) overall = "critical";
    else if (hasDegraded) overall = "degraded";

    return {
      status: overall,
      server: CONFIG.serverName,
      version: CONFIG.version,
      uptime: Math.floor((Date.now() - new Date(state.startedAt).getTime()) / 1000),
      activeJobs: state.activeJobs.size,
      queuedJobs: state.jobQueue.length,
      agents: Object.values(state.agents).map(a => ({
        key: a.key,
        name: a.name,
        health: a.health,
        status: a.status,
        circuitBreakerState: state.circuitBreakers[a.key]?.state || "closed"
      }))
    };
  }

  /* ═══════════════════════════════════════════════════════
     NOTIFICATION SYSTEM
     ═══════════════════════════════════════════════════════ */

  const notifications = {
    items: JSON.parse(localStorage.getItem("mcp_notifications") || "[]"),

    add(type, title, message, details = {}) {
      const item = {
        id: _generateId(),
        type, // info, success, warning, error
        title,
        message,
        details,
        read: false,
        timestamp: new Date().toISOString()
      };
      this.items.unshift(item);
      if (this.items.length > 100) this.items.pop();
      this._persist();
      emit("notification:new", item);
      return item;
    },

    markRead(id) {
      const item = this.items.find(n => n.id === id);
      if (item) {
        item.read = true;
        this._persist();
      }
    },

    markAllRead() {
      this.items.forEach(n => n.read = true);
      this._persist();
    },

    getUnreadCount() {
      return this.items.filter(n => !n.read).length;
    },

    getAll() {
      return this.items;
    },

    clear() {
      this.items = [];
      this._persist();
    },

    _persist() {
      try {
        localStorage.setItem("mcp_notifications", JSON.stringify(this.items.slice(0, 50)));
      } catch (e) { /* silent */ }
    }
  };

  /* ═══════════════════════════════════════════════════════
     INITIALIZATION
     ═══════════════════════════════════════════════════════ */

  function initialize() {
    _initializeAgents();
    audit("SYSTEM_START", `MCP Server ${CONFIG.version} initialized`, { version: CONFIG.version });
    emit("mcp:initialized", { version: CONFIG.version, agents: AGENT_DEFINITIONS.length });

    // Set up auto-notification for key events
    on("job:completed", (data) => {
      const type = data.errors?.length > 0 ? "warning" : "success";
      notifications.add(type, "Pipeline Complete",
        `${data.appName || "App"} pipeline ${data.status} (${data.totalTime}ms)`,
        { jobId: data.jobId }
      );
    });

    on("job:step_failed", (data) => {
      notifications.add("error", "Agent Failure",
        `${data.step} agent failed: ${data.error}`,
        { jobId: data.jobId, step: data.step }
      );
    });

    on("circuit_breaker:open", (data) => {
      notifications.add("error", "Circuit Breaker Tripped",
        `Agent '${data.agentKey}' has been circuit-broken after ${data.failures} consecutive failures`,
        { agentKey: data.agentKey }
      );
    });

    console.log(`%c[MCP] Server ${CONFIG.version} initialized with ${AGENT_DEFINITIONS.length} agents`, "color: #3b82f6; font-weight: bold;");
  }

  /* ═══════════════════════════════════════════════════════
     PUBLIC API
     ═══════════════════════════════════════════════════════ */

  return {
    // Core
    initialize,
    CONFIG,
    AGENT_DEFINITIONS,

    // Jobs
    submitJob,
    getJob,
    getActiveJobs,
    getCompletedJobs,
    getJobQueue,

    // Agents
    getAgentStatus,
    getAllAgentStatuses,

    // Events
    on,
    off,
    emit,
    getEventLog,

    // Audit
    audit,
    getAuditLog,
    clearAuditLog,

    // Metrics & Health
    getMetrics,
    getSystemHealth,

    // Notifications
    notifications,

    // State access
    getState: () => ({ ...state, activeJobs: Array.from(state.activeJobs.values()) })
  };
})();

// Expose globally
window.MCPServer = MCPServer;
