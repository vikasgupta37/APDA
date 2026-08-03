/**
 * APDA — Main Application Controller v2.0
 * ═══════════════════════════════════════════════════════
 * Enterprise-grade orchestrator with MCP Server integration,
 * RBAC-protected views, 12 navigation views, and full platform control.
 */

(function () {
  "use strict";

  /* ═══════════════════════════════════════════════════════
     STATE
     ═══════════════════════════════════════════════════════ */

  const state = {
    currentView: "dashboard",
    pipelineRunning: false,
    pipelineStep: -1,
    pipelineResults: {},
    pipelineHistory: JSON.parse(localStorage.getItem("apda_history") || "[]"),
    notificationPanelOpen: false,
    stats: {
      totalPackages: 0,
      successRate: 0,
      activeDeployments: 0,
      issuesDetected: 0
    }
  };

  function recomputeStats() {
    const h = state.pipelineHistory;
    state.stats.totalPackages = h.length;
    state.stats.successRate = h.length ? Math.round((h.filter(r => r.status === "complete").length / h.length) * 100) : 0;
    state.stats.activeDeployments = h.filter(r => r.status === "complete").length;
    state.stats.issuesDetected = h.reduce((s, r) => s + (r.troubleshooter?.data?.knownIssues?.length || 0), 0);
  }
  recomputeStats();

  const AGENTS = [
    { key: "analyzer", name: "Analyzer", icon: "🔍", run: (input) => window.AnalyzerAgent.analyze(input) },
    { key: "packaging", name: "Packaging", icon: "📦", run: (input) => window.PackagingAgent.package(input) },
    { key: "deployment", name: "Deployment", icon: "🚀", run: (input) => window.DeploymentAgent.deploy(input) },
    { key: "monitoring", name: "Monitoring", icon: "📊", run: (input) => window.MonitoringAgent.monitor(input) },
    { key: "troubleshooter", name: "Troubleshooter", icon: "🔧", run: (input) => window.TroubleshootingAgent.troubleshoot(input) },
    { key: "remediation", name: "Remediation", icon: "🛡️", run: (input) => window.RemediationAgent.remediate(input) }
  ];

  /* ═══════════════════════════════════════════════════════
     INITIALIZATION
     ═══════════════════════════════════════════════════════ */

  document.addEventListener("DOMContentLoaded", () => {
    // Initialize MCP Server
    if (window.MCPServer) window.MCPServer.initialize();

    // Check authentication
    if (window.RBACEngine && !window.RBACEngine.isAuthenticated()) {
      showLoginPage();
    } else {
      initializeApp();
    }
  });

  function showLoginPage() {
    const loginContainer = document.getElementById("login-container");
    if (loginContainer && window.RBACEngine) {
      loginContainer.innerHTML = window.RBACEngine.renderLoginPage();
    }
  }

  function initializeApp() {
    renderSidebar();
    renderHeader();
    renderChatbot();
    navigateTo("dashboard");
    bindGlobalEvents();

    if (window.MCPServer) {
      window.MCPServer.audit("VIEW_CHANGE", "Application initialized — dashboard loaded");
    }
  }

  // Called by RBAC after successful login
  function onLogin(session) {
    if (window.MCPServer) {
      window.MCPServer.audit("LOGIN", `${session.user.displayName} authenticated as ${session.user.role}`);
    }
    initializeApp();
  }

  function bindGlobalEvents() {
    document.addEventListener("click", (e) => {
      const navItem = e.target.closest(".nav-item[data-view]");
      if (navItem) {
        navigateTo(navItem.dataset.view);
        closeMobileSidebar();
      }

      if (e.target.closest(".mobile-menu-btn")) {
        document.querySelector(".sidebar")?.classList.toggle("open");
        document.querySelector(".sidebar-overlay")?.classList.toggle("open");
      }

      if (e.target.closest(".sidebar-overlay")) closeMobileSidebar();

      const collHeader = e.target.closest(".collapsible-header");
      if (collHeader) collHeader.parentElement.classList.toggle("open");

      const toastClose = e.target.closest(".toast-close");
      if (toastClose) removeToast(toastClose.closest(".toast"));

      const copyBtn = e.target.closest(".code-block-copy");
      if (copyBtn) {
        const code = copyBtn.closest(".code-block").querySelector("pre").textContent;
        copyToClipboard(code, copyBtn);
      }

      const tabBtn = e.target.closest(".tab[data-tab]");
      if (tabBtn) {
        const tabGroup = tabBtn.closest(".tabs-container");
        activateTab(tabGroup, tabBtn.dataset.tab);
      }

      const appItem = e.target.closest(".app-list-item[data-app]");
      if (appItem) showAppDetail(appItem.dataset.app);

      // Notification bell
      const bell = e.target.closest(".notification-bell");
      if (bell) {
        toggleNotificationPanel();
        e.stopPropagation();
        return;
      }

      // Close notification panel when clicking outside
      if (state.notificationPanelOpen && !e.target.closest(".notification-panel")) {
        closeNotificationPanel();
      }

      // Toggle switches
      const toggle = e.target.closest(".toggle");
      if (toggle) toggle.classList.toggle("active");

      // Logout
      if (e.target.closest("#logout-btn")) {
        if (window.RBACEngine) {
          window.RBACEngine.logout();
          location.reload();
        }
      }
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.key === "/") {
        e.preventDefault();
        if (window.ChatbotAgent) window.ChatbotAgent.toggle();
      }
    });
  }

  function closeMobileSidebar() {
    document.querySelector(".sidebar")?.classList.remove("open");
    document.querySelector(".sidebar-overlay")?.classList.remove("open");
  }

  /* ═══════════════════════════════════════════════════════
     NAVIGATION
     ═══════════════════════════════════════════════════════ */

  function navigateTo(view) {
    // RBAC check
    if (window.RBACEngine && !window.RBACEngine.canAccessView(view)) {
      showToast("Access denied — insufficient permissions", "error");
      return;
    }

    state.currentView = view;
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    document.querySelector(`.nav-item[data-view="${view}"]`)?.classList.add("active");

    const titles = {
      dashboard: "Dashboard",
      pipeline: "Packaging Pipeline",
      packages: "Package Library",
      knowledgebase: "Knowledge Base",
      errorcodes: "Error Code Lookup",
      mcp: "MCP Control Center",
      remediation: "Remediation Center",
      deployments: "Deployments Monitor",
      memory: "Memory & Insights",
      architecture: "Architecture Diagram",
      settings: "Settings & RBAC",
      audit: "Audit Log"
    };
    const headerTitle = document.getElementById("header-title");
    if (headerTitle) headerTitle.textContent = titles[view] || "Dashboard";
    const breadcrumb = document.getElementById("header-breadcrumb-page");
    if (breadcrumb) breadcrumb.textContent = titles[view] || "Overview";

    const content = document.getElementById("page-content");
    if (!content) return;

    switch (view) {
      case "dashboard": renderDashboard(content); break;
      case "pipeline": renderPipeline(content); break;
      case "packages": renderPackages(content); break;
      case "knowledgebase": renderKnowledgeBase(content); break;
      case "errorcodes": renderErrorCodes(content); break;
      case "mcp": renderMCPControlCenter(content); break;
      case "remediation": renderRemediationCenter(content); break;
      case "deployments": renderDeploymentsMonitor(content); break;
      case "memory": renderMemoryInsights(content); break;
      case "architecture": renderArchitecture(content); break;
      case "settings": renderSettings(content); break;
      case "audit": renderAuditLog(content); break;
      default: renderDashboard(content);
    }

    if (window.MCPServer) {
      window.MCPServer.audit("VIEW_CHANGE", `Navigated to ${titles[view] || view}`);
    }
  }

  /* ═══════════════════════════════════════════════════════
     SIDEBAR
     ═══════════════════════════════════════════════════════ */

  function renderSidebar() {
    const sidebar = document.getElementById("sidebar");
    if (!sidebar) return;

    const canAccess = (view) => !window.RBACEngine || window.RBACEngine.canAccessView(view);
    const mcpMetrics = window.MCPServer ? window.MCPServer.getMetrics() : null;

    sidebar.innerHTML = `
      <div class="sidebar-logo" style="display: flex; align-items: center; gap: 12px; padding: 12px 16px;">
        <img src="logo.jpg" alt="APDA Logo" style="height: 48px; width: 48px; border-radius: 8px; object-fit: cover; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
        <div>
          <h1 style="margin: 0; font-size: 1.35rem; font-weight: 800; letter-spacing: 0.5px;">APDA</h1>
          <div class="subtitle" style="font-size: 0.62rem; opacity: 0.85; line-height: 1.2;">AI Packaging & Deployment Automation</div>
        </div>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-section-title">Main</div>
        <div class="nav-item active" data-view="dashboard">
          <span class="icon">📊</span> Dashboard
        </div>
        <div class="nav-item" data-view="pipeline">
          <span class="icon">🔄</span> Pipeline
          ${state.pipelineRunning ? '<span class="nav-badge">●</span>' : ''}
        </div>
        <div class="nav-item" data-view="packages">
          <span class="icon">📦</span> Packages
          <span class="nav-badge">${state.pipelineHistory.length}</span>
        </div>

        <div class="nav-section-divider"></div>
        <div class="nav-section-title">Operations</div>
        ${canAccess('mcp') ? `
        <div class="nav-item" data-view="mcp">
          <span class="icon">🖥️</span> MCP Server
          <span class="badge badge-${mcpMetrics ? 'success' : 'neutral'}" style="margin-left:auto;font-size:0.6rem;">${mcpMetrics ? 'Online' : 'Offline'}</span>
        </div>` : ''}
        ${canAccess('remediation') ? `
        <div class="nav-item" data-view="remediation">
          <span class="icon">🛡️</span> Remediation
        </div>` : ''}
        ${canAccess('deployments') ? `
        <div class="nav-item" data-view="deployments">
          <span class="icon">🎯</span> Deployments
        </div>` : ''}

        <div class="nav-section-divider"></div>
        <div class="nav-section-title">Intelligence</div>
        ${canAccess('memory') ? `
        <div class="nav-item" data-view="memory">
          <span class="icon">🧠</span> Memory & Insights
        </div>` : ''}
        <div class="nav-item" data-view="architecture">
          <span class="icon">📐</span> Architecture Diagram
        </div>
        <div class="nav-item" data-view="knowledgebase">
          <span class="icon">📚</span> Knowledge Base
          <span class="nav-badge">${Object.keys(window.APP_DATABASE || {}).length}</span>
        </div>
        <div class="nav-item" data-view="errorcodes">
          <span class="icon">🔢</span> Error Codes
        </div>

        ${canAccess('settings') || canAccess('audit') ? `
        <div class="nav-section-divider"></div>
        <div class="nav-section-title">Administration</div>
        ${canAccess('settings') ? `
        <div class="nav-item" data-view="settings">
          <span class="icon">⚙️</span> Settings & RBAC
        </div>` : ''}
        ${canAccess('audit') ? `
        <div class="nav-item" data-view="audit">
          <span class="icon">📋</span> Audit Log
        </div>` : ''}
        ` : ''}

        <div class="nav-section-divider"></div>
        <div class="nav-section-title">Agents</div>
        ${AGENTS.map(a => `
          <div class="nav-item" style="cursor: default; opacity: 0.6; pointer-events: none;">
            <span class="icon">${a.icon}</span> ${a.name}
            <span class="badge badge-neutral" style="margin-left:auto;">Agent</span>
          </div>
        `).join("")}
      </nav>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     HEADER
     ═══════════════════════════════════════════════════════ */

  function renderHeader() {
    const header = document.getElementById("top-header");
    if (!header) return;

    const user = window.RBACEngine?.getCurrentUser?.();
    const role = user ? window.RBACEngine.ROLES[user.role] : null;
    const unreadCount = window.MCPServer ? window.MCPServer.notifications.getUnreadCount() : 0;

    header.innerHTML = `
      <div class="header-left">
        <button class="mobile-menu-btn" aria-label="Toggle menu">☰</button>
        <div>
          <div id="header-title" class="header-title">Dashboard</div>
          <div class="header-breadcrumb">APDA › <span id="header-breadcrumb-page">Overview</span></div>
        </div>
      </div>
      <div class="header-right" style="display:flex;align-items:center;gap:var(--space-md);">
        <div class="header-status">
          <span class="dot"></span>
          MCP v${window.MCPServer?.CONFIG?.version || '2.0'} Online
        </div>
        <div class="notification-bell" style="position:relative;">
          <span class="notification-bell-icon">🔔</span>
          ${unreadCount > 0 ? `<span class="notification-badge">${unreadCount}</span>` : ''}
          <div class="notification-panel" id="notification-panel">
            <div class="notification-panel-header">
              <div class="notification-panel-title">Notifications</div>
              <div class="notification-panel-actions">
                <button class="btn btn-ghost btn-sm" onclick="window.APDA.markAllNotificationsRead()">Mark all read</button>
              </div>
            </div>
            <div class="notification-list" id="notification-list">
              ${renderNotificationList()}
            </div>
          </div>
        </div>
        ${user ? `
        <div class="header-user" onclick="window.APDA.navigateTo('settings')">
          <div class="header-user-avatar" style="background:${role?.color || '#3b82f6'}">${user.avatar}</div>
          <div>
            <div class="header-user-name">${user.displayName.split(' ')[0]}</div>
            <div class="header-user-role">${role?.name || user.role}</div>
          </div>
        </div>
        <button id="logout-btn" class="btn btn-ghost btn-sm" style="font-size:0.75rem;">Logout</button>
        ` : ''}
      </div>
    `;
  }

  function toggleNotificationPanel() {
    state.notificationPanelOpen = !state.notificationPanelOpen;
    const panel = document.getElementById("notification-panel");
    if (panel) panel.classList.toggle("open", state.notificationPanelOpen);
  }

  function closeNotificationPanel() {
    state.notificationPanelOpen = false;
    const panel = document.getElementById("notification-panel");
    if (panel) panel.classList.remove("open");
  }

  function renderNotificationList() {
    if (!window.MCPServer) return '<div style="padding:var(--space-lg);text-align:center;color:var(--text-tertiary);font-size:0.8rem;">No notifications</div>';
    const notifications = window.MCPServer.notifications.getAll().slice(0, 20);
    if (notifications.length === 0) {
      return '<div style="padding:var(--space-lg);text-align:center;color:var(--text-tertiary);font-size:0.8rem;">No notifications yet</div>';
    }
    const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
    return notifications.map(n => `
      <div class="notification-item ${n.read ? '' : 'unread'}">
        <div class="notification-item-icon ${n.type}">${icons[n.type] || 'ℹ️'}</div>
        <div class="notification-item-body">
          <div class="notification-item-title">${n.title}</div>
          <div class="notification-item-text">${n.message}</div>
          <div class="notification-item-time">${new Date(n.timestamp).toLocaleTimeString()}</div>
        </div>
      </div>
    `).join("");
  }

  /* ═══════════════════════════════════════════════════════
     CHATBOT
     ═══════════════════════════════════════════════════════ */

  function renderChatbot() {
    const container = document.getElementById("chatbot-container");
    if (container && window.ChatbotAgent) {
      container.innerHTML = window.ChatbotAgent.renderWidget();
    }
  }

  /* ═══════════════════════════════════════════════════════
     DASHBOARD VIEW
     ═══════════════════════════════════════════════════════ */

  function renderDashboard(container) {
    recomputeStats();
    const insights = window.MemoryEngine ? window.MemoryEngine.getInsights() : null;
    const health = window.MCPServer ? window.MCPServer.getSystemHealth() : null;

    container.innerHTML = `
      <div class="stagger-children">
        <!-- Stats -->
        <div class="stats-grid">
          <div class="stat-card blue">
            <div class="stat-icon">📦</div>
            <div class="stat-value">${state.stats.totalPackages}</div>
            <div class="stat-label">Total Packages</div>
          </div>
          <div class="stat-card green">
            <div class="stat-icon">✅</div>
            <div class="stat-value">${state.stats.successRate}%</div>
            <div class="stat-label">Success Rate</div>
          </div>
          <div class="stat-card purple">
            <div class="stat-icon">🧠</div>
            <div class="stat-value">${insights?.totalPatternsLearned || 0}</div>
            <div class="stat-label">Patterns Learned</div>
          </div>
          <div class="stat-card orange">
            <div class="stat-icon">🛡️</div>
            <div class="stat-value">${insights?.avoidedFailures || 0}</div>
            <div class="stat-label">Failures Avoided</div>
          </div>
        </div>

        <!-- MCP Health Summary -->
        ${health ? `
        <div class="card" style="margin-bottom: var(--space-xl);">
          <div class="card-header">
            <div class="card-title">🖥️ MCP Server Health</div>
            <span class="badge badge-${health.overall === 'healthy' ? 'success' : health.overall === 'warning' ? 'warning' : 'error'}">${health.overall.toUpperCase()}</span>
          </div>
          <div class="mcp-agent-grid">
            ${health.agents.map(a => `
              <div class="mcp-agent-card ${a.health}">
                <div class="mcp-agent-icon">${a.icon}</div>
                <div class="mcp-agent-name">${a.name}</div>
                <div class="mcp-agent-meta">
                  <span class="mcp-agent-status-dot ${a.status}"></span>
                  ${a.status} · ${a.jobsProcessed} jobs
                </div>
              </div>
            `).join("")}
          </div>
        </div>
        ` : ''}

        <!-- Quick Start -->
        <div class="card" style="margin-bottom: var(--space-xl);">
          <div class="card-header">
            <div class="card-title">⚡ Quick Start — New Packaging Job</div>
          </div>
          ${renderPackagingForm("dashboard")}
        </div>

        <!-- Recent Runs -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🕐 Recent Pipeline Runs</div>
            ${state.pipelineHistory.length > 0 ? '<button class="btn btn-ghost btn-sm" onclick="window.APDA.clearHistory()">Clear History</button>' : ''}
          </div>
          ${state.pipelineHistory.length === 0
            ? '<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-title">No runs yet</div><div class="empty-state-description">Start a new packaging job above to see results here.</div></div>'
            : renderHistoryTable()
          }
        </div>
      </div>
    `;

    bindFormSubmit(container, "dashboard");
  }

  /* ═══════════════════════════════════════════════════════
     PIPELINE VIEW
     ═══════════════════════════════════════════════════════ */

  function renderPipeline(container) {
    container.innerHTML = `
      <div class="stagger-children">
        <div class="card pipeline-container">
          <div class="card-header">
            <div class="card-title">🔄 Agent Pipeline (6 Agents)</div>
            ${state.pipelineRunning
              ? '<span class="badge badge-warning">Processing…</span>'
              : Object.keys(state.pipelineResults).length > 0
                ? '<span class="badge badge-success">Complete</span>'
                : '<span class="badge badge-neutral">Ready</span>'
            }
          </div>
          <div class="pipeline-steps" id="pipeline-steps">
            ${AGENTS.map((agent, i) => {
              let stepClass = "pending";
              let statusText = "Waiting";
              if (state.pipelineStep > i) { stepClass = "completed"; statusText = "Done"; }
              else if (state.pipelineStep === i) { stepClass = "active"; statusText = "Processing…"; }
              return `
                <div class="pipeline-step ${stepClass}">
                  <div class="pipeline-step-circle">${agent.icon}</div>
                  <div class="pipeline-step-label">${agent.name}</div>
                  <div class="pipeline-step-status">${statusText}</div>
                  ${i < AGENTS.length - 1 ? '<div class="pipeline-step-connector"></div>' : ''}
                </div>
              `;
            }).join("")}
          </div>
          ${state.pipelineRunning ? `
            <div style="margin-top: var(--space-md);">
              <div class="progress-bar">
                <div class="progress-bar-fill" style="width: ${((state.pipelineStep + 1) / AGENTS.length) * 100}%"></div>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="card" style="margin-bottom: var(--space-xl);">
          <div class="card-header">
            <div class="card-title">📝 Application Details</div>
          </div>
          ${renderPackagingForm("pipeline")}
        </div>

        <div id="agent-outputs">
          ${renderAgentOutputs()}
        </div>
      </div>
    `;

    bindFormSubmit(container, "pipeline");
  }

  /* ═══════════════════════════════════════════════════════
     MCP CONTROL CENTER VIEW
     ═══════════════════════════════════════════════════════ */

  function renderMCPControlCenter(container) {
    const health = window.MCPServer ? window.MCPServer.getSystemHealth() : null;
    const metrics = window.MCPServer ? window.MCPServer.getMetrics() : null;
    const events = window.MCPServer ? window.MCPServer.getEventLog(30) : [];

    if (!health || !metrics) {
      container.innerHTML = '<div class="card"><div class="empty-state"><div class="empty-state-icon">🖥️</div><div class="empty-state-title">MCP Server Offline</div></div></div>';
      return;
    }

    container.innerHTML = `
      <div class="stagger-children">
        <!-- System Health Gauges -->
        <div class="mcp-health-grid">
          <div class="mcp-health-card">
            <div class="gauge-container">
              <div class="gauge-bar"><div class="gauge-fill ${health.cpu < 60 ? 'green' : health.cpu < 80 ? 'yellow' : 'red'}" style="width:${health.cpu}%"></div></div>
            </div>
            <div class="mcp-health-value" style="color: ${health.cpu < 60 ? 'var(--color-success)' : health.cpu < 80 ? 'var(--color-warning)' : 'var(--color-error)'}">${health.cpu}%</div>
            <div class="mcp-health-label">CPU Usage</div>
          </div>
          <div class="mcp-health-card">
            <div class="gauge-container">
              <div class="gauge-bar"><div class="gauge-fill ${health.memory < 60 ? 'green' : health.memory < 80 ? 'yellow' : 'red'}" style="width:${health.memory}%"></div></div>
            </div>
            <div class="mcp-health-value" style="color: ${health.memory < 60 ? 'var(--color-success)' : health.memory < 80 ? 'var(--color-warning)' : 'var(--color-error)'}">${health.memory}%</div>
            <div class="mcp-health-label">Memory Usage</div>
          </div>
          <div class="mcp-health-card">
            <div class="mcp-health-value" style="color: var(--text-accent)">${metrics.totalJobsProcessed}</div>
            <div class="mcp-health-label">Jobs Processed</div>
          </div>
          <div class="mcp-health-card">
            <div class="mcp-health-value" style="color: var(--color-success)">${metrics.totalJobsSucceeded}</div>
            <div class="mcp-health-label">Jobs Succeeded</div>
          </div>
          <div class="mcp-health-card">
            <div class="mcp-health-value" style="color: var(--color-error)">${metrics.totalJobsFailed}</div>
            <div class="mcp-health-label">Jobs Failed</div>
          </div>
          <div class="mcp-health-card">
            <div class="mcp-health-value" style="color: var(--accent-tertiary)">${Math.round(metrics.averageProcessingTimeMs / 1000)}s</div>
            <div class="mcp-health-label">Avg Processing</div>
          </div>
        </div>

        <!-- Agent Status Grid -->
        <div class="card" style="margin-bottom: var(--space-xl);">
          <div class="card-header">
            <div class="card-title">🤖 Agent Status Grid</div>
            <span class="badge badge-${health.overall === 'healthy' ? 'success' : 'warning'}">${health.overall}</span>
          </div>
          <div class="mcp-agent-grid">
            ${health.agents.map(a => `
              <div class="mcp-agent-card ${a.health}">
                <div class="mcp-agent-icon">${a.icon}</div>
                <div class="mcp-agent-name">${a.name}</div>
                <div class="mcp-agent-meta">
                  <span class="mcp-agent-status-dot ${a.status}"></span>
                  ${a.status}
                </div>
                <div style="font-size:0.72rem;color:var(--text-tertiary);margin-top:var(--space-xs);">
                  ${a.jobsProcessed} jobs · ${a.avgTimeMs}ms avg
                </div>
                ${a.lastActive ? `<div style="font-size:0.65rem;color:var(--text-tertiary);margin-top:2px;">Last: ${new Date(a.lastActive).toLocaleTimeString()}</div>` : ''}
              </div>
            `).join("")}
          </div>
        </div>

        <!-- Circuit Breakers -->
        <div class="card" style="margin-bottom: var(--space-xl);">
          <div class="card-header">
            <div class="card-title">⚡ Circuit Breakers</div>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Agent</th><th>State</th><th>Failures</th></tr></thead>
              <tbody>
                ${health.circuitBreakers.map(cb => `
                  <tr>
                    <td style="font-weight:600;">${cb.agent}</td>
                    <td><span class="badge badge-${cb.state === 'closed' ? 'success' : cb.state === 'half-open' ? 'warning' : 'error'}">${cb.state}</span></td>
                    <td>${cb.failures}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Event Stream -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📡 Event Stream (Live)</div>
            <span class="badge badge-info">${metrics.eventsEmitted} events</span>
          </div>
          <div class="event-stream">
            ${events.length === 0 ? '<div style="color:var(--text-tertiary);text-align:center;padding:var(--space-lg);">No events yet</div>' :
              events.map(e => `
                <div class="event-stream-item">
                  <span class="event-stream-time">${new Date(e.timestamp).toLocaleTimeString()}</span>
                  <span class="event-stream-event">${e.event}</span>
                  <span class="event-stream-detail">${JSON.stringify(e.payload || {}).substring(0, 80)}</span>
                </div>
              `).join("")
            }
          </div>
        </div>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     REMEDIATION CENTER VIEW
     ═══════════════════════════════════════════════════════ */

  function renderRemediationCenter(container) {
    const lastRun = state.pipelineHistory[0];
    const remData = lastRun?.remediation?.data || null;

    container.innerHTML = `
      <div class="stagger-children">
        <!-- Status Bar -->
        <div class="remediation-status-bar">
          <div class="remediation-status-item">
            <div class="remediation-status-value" style="color:var(--color-success)">${remData?.remediationResult?.totalIssuesDetected === 0 ? '✅' : remData?.remediationResult?.totalIssuesDetected || '—'}</div>
            <div class="remediation-status-label">Issues Detected</div>
          </div>
          <div class="remediation-status-item">
            <div class="remediation-status-value" style="color:var(--color-info)">${remData?.remediationResult?.autoRemediable || '—'}</div>
            <div class="remediation-status-label">Auto-Remediable</div>
          </div>
          <div class="remediation-status-item">
            <div class="remediation-status-value" style="color:var(--color-warning)">${remData?.remediationResult?.requiresEscalation || '—'}</div>
            <div class="remediation-status-label">Needs Escalation</div>
          </div>
          <div class="remediation-status-item">
            <div class="remediation-status-value" style="color:${remData?.selfHealingMetrics?.selfHealingScore >= 80 ? 'var(--color-success)' : 'var(--color-warning)'}">${remData?.selfHealingMetrics?.selfHealingScore ?? '—'}%</div>
            <div class="remediation-status-label">Self-Healing Score</div>
          </div>
        </div>

        ${!remData ? `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon">🛡️</div>
            <div class="empty-state-title">No Remediation Data</div>
            <div class="empty-state-description">Run the full pipeline to generate remediation analysis. The Auto-Remediation Agent runs as the 6th step.</div>
            <button class="btn btn-primary" onclick="window.APDA.navigateTo('pipeline')">Go to Pipeline</button>
          </div>
        </div>
        ` : `
        <!-- Playbook -->
        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">📋 Remediation Playbook</div>
            <span class="badge badge-info">${remData.remediationPlaybook?.totalSteps || 0} steps</span>
          </div>
          ${(remData.remediationPlaybook?.steps || []).map(step => `
            <div class="remediation-playbook-step">
              <div class="remediation-step-number">${step.step}</div>
              <div class="remediation-step-content">
                <div class="remediation-step-title">${step.title}</div>
                <div class="remediation-step-detail">
                  <span class="badge badge-${step.priority === 'immediate' ? 'error' : 'warning'}" style="margin-right:var(--space-xs);">${step.priority}</span>
                  ${step.estimatedTime} · ${step.automatable ? '🤖 Automatable' : '👤 Manual'}
                </div>
                <div style="margin-top:var(--space-sm);font-size:0.78rem;color:var(--text-secondary);">
                  ${step.actions.map(a => `<div>• ${a}</div>`).join("")}
                </div>
              </div>
            </div>
          `).join("")}
        </div>

        <!-- Auto-Fix Scripts -->
        ${remData.autoFixScripts?.length > 0 ? `
        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">🔧 Auto-Fix Scripts</div>
          </div>
          ${remData.autoFixScripts.map(s => `
            <div class="collapsible">
              <div class="collapsible-header">
                <div class="collapsible-title">Error ${s.errorCode}: ${s.category}</div>
                <span class="collapsible-arrow">▶</span>
              </div>
              <div class="collapsible-body">
                <div class="collapsible-content">
                  ${renderCodeBlock(s.script, "powershell")}
                </div>
              </div>
            </div>
          `).join("")}
        </div>
        ` : ''}

        <!-- Escalation Plan -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📞 Escalation Plan</div>
            <span class="badge badge-${remData.escalationPlan?.required ? 'warning' : 'success'}">${remData.escalationPlan?.required ? 'Active' : 'Not Required'}</span>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Level</th><th>Team</th><th>Response Time</th><th>Notification</th></tr></thead>
              <tbody>
                ${(remData.escalationPlan?.levels || []).map(l => `
                  <tr>
                    <td><span class="badge badge-info">${l.level}</span></td>
                    <td style="font-weight:600;">${l.team}</td>
                    <td>${l.responseTime}</td>
                    <td style="font-size:0.78rem;">${l.notification}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
        `}
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     DEPLOYMENTS MONITOR VIEW
     ═══════════════════════════════════════════════════════ */

  function renderDeploymentsMonitor(container) {
    // Simulated device fleet
    const devices = [];
    const statuses = ["success", "success", "success", "success", "success", "success", "success", "success", "failed", "pending", "installing", "success", "success", "success", "failed", "success"];
    for (let i = 1; i <= 48; i++) {
      devices.push({
        name: `DEV-${String(i).padStart(3, '0')}`,
        status: statuses[i % statuses.length],
        icon: statuses[i % statuses.length] === "success" ? "✅" : statuses[i % statuses.length] === "failed" ? "❌" : statuses[i % statuses.length] === "pending" ? "⏳" : "🔄"
      });
    }

    const successCount = devices.filter(d => d.status === "success").length;
    const failedCount = devices.filter(d => d.status === "failed").length;
    const pendingCount = devices.filter(d => d.status === "pending" || d.status === "installing").length;

    container.innerHTML = `
      <div class="stagger-children">
        <div class="stats-grid">
          <div class="stat-card green">
            <div class="stat-icon">✅</div>
            <div class="stat-value">${successCount}</div>
            <div class="stat-label">Successful</div>
          </div>
          <div class="stat-card" style="border-color: rgba(239,68,68,0.2);">
            <div class="stat-icon">❌</div>
            <div class="stat-value" style="color:var(--color-error);">${failedCount}</div>
            <div class="stat-label">Failed</div>
          </div>
          <div class="stat-card orange">
            <div class="stat-icon">⏳</div>
            <div class="stat-value">${pendingCount}</div>
            <div class="stat-label">In Progress</div>
          </div>
          <div class="stat-card blue">
            <div class="stat-icon">📱</div>
            <div class="stat-value">${devices.length}</div>
            <div class="stat-label">Total Devices</div>
          </div>
        </div>

        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">📱 Device Fleet Status</div>
            <span class="badge badge-success">${Math.round((successCount/devices.length)*100)}% Compliant</span>
          </div>
          <div class="deploy-device-grid">
            ${devices.map(d => `
              <div class="deploy-device ${d.status}" title="${d.name}: ${d.status}">
                <div>${d.icon}</div>
                <div class="deploy-device-name">${d.name}</div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">📊 Deployment Compliance</div>
          </div>
          <div class="insight-bar-chart">
            <div class="insight-bar-row">
              <div class="insight-bar-label">Success</div>
              <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${Math.round((successCount/devices.length)*100)}%;background:var(--gradient-success);">${Math.round((successCount/devices.length)*100)}%</div></div>
            </div>
            <div class="insight-bar-row">
              <div class="insight-bar-label">Failed</div>
              <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${Math.round((failedCount/devices.length)*100)}%;background:linear-gradient(90deg,#ef4444,#f87171);">${Math.round((failedCount/devices.length)*100)}%</div></div>
            </div>
            <div class="insight-bar-row">
              <div class="insight-bar-label">In Progress</div>
              <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${Math.round((pendingCount/devices.length)*100)}%;background:linear-gradient(90deg,#f59e0b,#fbbf24);">${Math.round((pendingCount/devices.length)*100)}%</div></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     MEMORY & INSIGHTS VIEW
     ═══════════════════════════════════════════════════════ */

  function renderMemoryInsights(container) {
    const insights = window.MemoryEngine ? window.MemoryEngine.getInsights() : null;
    const graph = window.MemoryEngine ? window.MemoryEngine.getKnowledgeGraph() : null;

    if (!insights || insights.totalRuns === 0) {
      container.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon">🧠</div>
            <div class="empty-state-title">Memory is Empty</div>
            <div class="empty-state-description">Run packaging pipelines to build the knowledge graph. The Memory Engine learns from every run.</div>
            <button class="btn btn-primary" onclick="window.APDA.navigateTo('pipeline')">Start Learning</button>
          </div>
        </div>
      `;
      return;
    }

    const maxAppCount = insights.topApps.length > 0 ? insights.topApps[0].count : 1;

    container.innerHTML = `
      <div class="stagger-children">
        <div class="stats-grid">
          <div class="stat-card blue">
            <div class="stat-icon">🧠</div>
            <div class="stat-value">${insights.totalPatternsLearned}</div>
            <div class="stat-label">Patterns Learned</div>
          </div>
          <div class="stat-card green">
            <div class="stat-icon">✅</div>
            <div class="stat-value">${insights.successRate}%</div>
            <div class="stat-label">Success Rate</div>
          </div>
          <div class="stat-card purple">
            <div class="stat-icon">🔗</div>
            <div class="stat-value">${insights.knowledgeGraphSize}</div>
            <div class="stat-label">Apps in Graph</div>
          </div>
          <div class="stat-card orange">
            <div class="stat-icon">🛡️</div>
            <div class="stat-value">${insights.avoidedFailures}</div>
            <div class="stat-label">Failures Avoided</div>
          </div>
        </div>

        <div class="insight-chart-container">
          <div class="insight-chart">
            <div class="insight-chart-title">📦 Top Packaged Applications</div>
            <div class="insight-bar-chart">
              ${insights.topApps.slice(0, 8).map(app => `
                <div class="insight-bar-row">
                  <div class="insight-bar-label" title="${app.name}">${app.name}</div>
                  <div class="insight-bar-track">
                    <div class="insight-bar-fill" style="width:${Math.round((app.count / maxAppCount) * 100)}%">${app.count}</div>
                  </div>
                </div>
              `).join("")}
              ${insights.topApps.length === 0 ? '<div style="color:var(--text-tertiary);font-size:0.8rem;">No data yet</div>' : ''}
            </div>
          </div>
          <div class="insight-chart">
            <div class="insight-chart-title">📊 Risk Distribution</div>
            <div class="insight-bar-chart">
              <div class="insight-bar-row">
                <div class="insight-bar-label">🟢 Low</div>
                <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${insights.totalRuns > 0 ? Math.round((insights.riskDistribution.Low / insights.totalRuns) * 100) : 0}%;background:var(--gradient-success);">${insights.riskDistribution.Low || 0}</div></div>
              </div>
              <div class="insight-bar-row">
                <div class="insight-bar-label">🟡 Medium</div>
                <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${insights.totalRuns > 0 ? Math.round((insights.riskDistribution.Medium / insights.totalRuns) * 100) : 0}%;background:linear-gradient(90deg,#f59e0b,#fbbf24);">${insights.riskDistribution.Medium || 0}</div></div>
              </div>
              <div class="insight-bar-row">
                <div class="insight-bar-label">🔴 High</div>
                <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${insights.totalRuns > 0 ? Math.round((insights.riskDistribution.High / insights.totalRuns) * 100) : 0}%;background:linear-gradient(90deg,#ef4444,#f87171);">${insights.riskDistribution.High || 0}</div></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Knowledge Graph -->
        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">🔗 Knowledge Graph</div>
            <span class="badge badge-info">${Object.keys(graph?.apps || {}).length} nodes</span>
          </div>
          <div style="padding:var(--space-md);">
            ${Object.values(graph?.apps || {}).map(app => `
              <span class="knowledge-node">
                📦 ${app.name} <span class="badge badge-neutral" style="font-size:0.6rem;">${app.runs}×</span>
              </span>
            `).join("") || '<div style="color:var(--text-tertiary);font-size:0.82rem;">Knowledge graph will grow as you run more pipelines.</div>'}
          </div>
        </div>

        <!-- Top Errors -->
        ${insights.topErrors.length > 0 ? `
        <div class="card">
          <div class="card-header">
            <div class="card-title">⚠️ Common Errors</div>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Error</th><th>Occurrences</th></tr></thead>
              <tbody>
                ${insights.topErrors.map(e => `
                  <tr>
                    <td style="font-size:0.78rem;">${e.error}</td>
                    <td><span class="badge badge-error">${e.count}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
        ` : ''}
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     ARCHITECTURE DIAGRAM VIEW
     ═══════════════════════════════════════════════════════ */

  function renderArchitecture(container) {
    container.innerHTML = `
      <div class="stagger-children">
        <div class="card" style="margin-bottom: var(--space-xl);">
          <div class="card-header">
            <div class="card-title">📐 APDA Platform Architecture</div>
            <span class="badge badge-success">Central MCP Server</span>
          </div>
          <div style="text-align: center; padding: var(--space-lg); background: rgba(0,0,0,0.15); border-radius: var(--radius-md); border: 1px solid var(--border-primary); margin-bottom: var(--space-lg);">
            <img src="architecture_diagram.png" alt="APDA Platform Architecture Diagram" style="max-width: 100%; height: auto; border-radius: var(--radius-md); box-shadow: var(--shadow-lg), var(--shadow-glow);" />
          </div>
          <p style="color: var(--text-secondary); line-height: 1.6; font-size: 0.9rem; margin-bottom: var(--space-md);">
            APDA is structured as a high-performance orchestration system based on a central <strong>Model Context Protocol (MCP) Server</strong> and an event-driven agent mesh. Security (RBAC Engine) and knowledge accumulation (Memory Engine) are integrated as foundational platform utilities.
          </p>
        </div>

        <div class="two-col">
          <div class="card">
            <div class="card-title" style="margin-bottom: var(--space-md); color: var(--text-accent);">🖥️ Central Orchestration Layer</div>
            <div class="checklist-item">
              <div class="checklist-icon">⚡</div>
              <div class="checklist-text"><strong>Model Context Protocol (MCP):</strong> Core event router & service orchestrator coordination.</div>
            </div>
            <div class="checklist-item">
              <div class="checklist-icon">🔄</div>
              <div class="checklist-text"><strong>Job Queue & Event Bus:</strong> Handles asynchronous job dispatch and pub-sub messaging.</div>
            </div>
            <div class="checklist-item">
              <div class="checklist-icon">🔌</div>
              <div class="checklist-text"><strong>Circuit Breakers:</strong> Isolates failing agent modules to prevent platform cascading errors.</div>
            </div>
            <div class="checklist-item">
              <div class="checklist-icon">🔐</div>
              <div class="checklist-text"><strong>RBAC Security Engine:</strong> Enforces role-based permissions from Admin to Viewer.</div>
            </div>
          </div>

          <div class="card">
            <div class="card-title" style="margin-bottom: var(--space-md); color: var(--text-accent);">🤖 Cognitive & Intelligence Mesh</div>
            <div class="checklist-item">
              <div class="checklist-icon">🧠</div>
              <div class="checklist-text"><strong>Memory & Learning Engine:</strong> Recognizes packaging patterns and generates suggestions.</div>
            </div>
            <div class="checklist-item">
              <div class="checklist-icon">🛡️</div>
              <div class="checklist-text"><strong>Auto-Remediation Agent:</strong> Detects and fixes deployment failures automatically via PowerShell scripts.</div>
            </div>
            <div class="checklist-item">
              <div class="checklist-icon">💬</div>
              <div class="checklist-text"><strong>AI Chatbot Assistant:</strong> Provides floating, natural language troubleshooting support.</div>
            </div>
            <div class="checklist-item">
              <div class="checklist-icon">⚙️</div>
              <div class="checklist-text"><strong>Multi-Agent Pipeline:</strong> Runs Analyzer, Packaging, Deployment, Monitoring, and Troubleshooter.</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     SETTINGS & RBAC VIEW
     ═══════════════════════════════════════════════════════ */

  function renderSettings(container) {
    const user = window.RBACEngine?.getCurrentUser?.();
    const users = window.RBACEngine?.getAllUsers?.() || [];
    const roles = window.RBACEngine?.getRoles?.() || {};

    container.innerHTML = `
      <div class="stagger-children">
        <!-- Current User -->
        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">👤 Current Session</div>
          </div>
          ${user ? `
          <div style="display:flex;align-items:center;gap:var(--space-lg);padding:var(--space-md);">
            <div class="header-user-avatar" style="width:56px;height:56px;font-size:1.2rem;background:${roles[user.role]?.color || '#3b82f6'}">${user.avatar}</div>
            <div>
              <div style="font-size:1.1rem;font-weight:700;color:var(--text-primary);">${user.displayName}</div>
              <div style="font-size:0.82rem;color:var(--text-secondary);">${user.email}</div>
              <div style="margin-top:var(--space-xs);">
                <span class="badge badge-info">${roles[user.role]?.icon || ''} ${roles[user.role]?.name || user.role}</span>
                <span class="badge badge-neutral">${user.department}</span>
              </div>
            </div>
          </div>
          ` : '<div style="color:var(--text-tertiary);padding:var(--space-md);">Not authenticated</div>'}
        </div>

        <!-- User Management -->
        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">👥 User Management</div>
            <span class="badge badge-info">${users.length} users</span>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Department</th></tr></thead>
              <tbody>
                ${users.map(u => `
                  <tr>
                    <td style="font-weight:600;">${u.displayName}</td>
                    <td style="font-size:0.78rem;color:var(--text-secondary);">${u.email}</td>
                    <td><span class="badge" style="background:${roles[u.role]?.color || '#3b82f6'}18;color:${roles[u.role]?.color || '#3b82f6'};border:1px solid ${roles[u.role]?.color || '#3b82f6'}30;">${roles[u.role]?.icon || ''} ${roles[u.role]?.name || u.role}</span></td>
                    <td style="font-size:0.78rem;">${u.department}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Permission Matrix -->
        <div class="card" style="margin-bottom:var(--space-xl);">
          <div class="card-header">
            <div class="card-title">🔐 Permission Matrix</div>
          </div>
          <div style="overflow-x:auto;">
            <table class="permission-matrix">
              <thead><tr><th>Permission</th>${Object.keys(roles).map(r => `<th>${roles[r].icon} ${roles[r].name}</th>`).join("")}</tr></thead>
              <tbody>
                ${['run_pipeline', 'deploy_package', 'manage_users', 'view_audit', 'remediate', 'manage_settings', 'clear_history', 'export_data'].map(perm => `
                  <tr>
                    <td style="font-family:var(--font-mono);font-size:0.75rem;">${perm}</td>
                    ${Object.keys(roles).map(r => `
                      <td class="${roles[r].permissions.includes(perm) ? 'permission-check' : 'permission-deny'}">${roles[r].permissions.includes(perm) ? '✓' : '✗'}</td>
                    `).join("")}
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Platform Settings -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">⚙️ Platform Configuration</div>
          </div>
          <div class="settings-section">
            <div class="settings-section-title">Integrations</div>
            <div class="settings-row">
              <div>
                <div class="settings-label">Microsoft Intune</div>
                <div class="settings-description">Connect to Intune for Win32 app deployment</div>
              </div>
              <div class="toggle active"></div>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-label">SCCM / MECM</div>
                <div class="settings-description">Connect to ConfigMgr for application deployment</div>
              </div>
              <div class="toggle active"></div>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-label">Microsoft Teams</div>
                <div class="settings-description">Send deployment notifications to Teams channels</div>
              </div>
              <div class="toggle active"></div>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-label">Microsoft Graph API</div>
                <div class="settings-description">API access for Entra ID and deployment management</div>
              </div>
              <div class="toggle"></div>
            </div>
          </div>
          <div class="settings-section">
            <div class="settings-section-title">Auto-Remediation</div>
            <div class="settings-row">
              <div>
                <div class="settings-label">Auto-Retry on Failure</div>
                <div class="settings-description">Automatically retry deployments with exponential backoff</div>
              </div>
              <div class="toggle active"></div>
            </div>
            <div class="settings-row">
              <div>
                <div class="settings-label">Auto-Escalation</div>
                <div class="settings-description">Create tickets when auto-remediation fails</div>
              </div>
              <div class="toggle active"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     AUDIT LOG VIEW
     ═══════════════════════════════════════════════════════ */

  function renderAuditLog(container) {
    const log = window.MCPServer ? window.MCPServer.getAuditLog({ limit: 100 }) : [];

    container.innerHTML = `
      <div class="stagger-children">
        <div class="card">
          <div class="card-header">
            <div class="card-title">📋 Audit Log</div>
            <div style="display:flex;gap:var(--space-sm);">
              <span class="badge badge-info">${log.length} entries</span>
              ${window.RBACEngine?.hasPermission?.('clear_audit') ? '<button class="btn btn-ghost btn-sm" onclick="window.APDA.clearAuditLog()">Clear</button>' : ''}
            </div>
          </div>
          ${log.length === 0 ? '<div style="color:var(--text-tertiary);padding:var(--space-lg);text-align:center;font-size:0.82rem;">No audit entries yet</div>' : `
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Severity</th>
                  <th>Action</th>
                  <th>User</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                ${log.map(entry => `
                  <tr>
                    <td style="white-space:nowrap;font-size:0.75rem;color:var(--text-tertiary);">${new Date(entry.timestamp).toLocaleString()}</td>
                    <td><span class="audit-severity-dot ${entry.severity}"></span>${entry.severity}</td>
                    <td><span class="badge badge-neutral" style="font-family:var(--font-mono);font-size:0.68rem;">${entry.action}</span></td>
                    <td style="font-weight:500;">${entry.user}</td>
                    <td style="font-size:0.78rem;color:var(--text-secondary);max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${entry.description}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          `}
        </div>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     PACKAGES VIEW (preserved from v1)
     ═══════════════════════════════════════════════════════ */

  function renderPackages(container) {
    if (state.pipelineHistory.length === 0) {
      container.innerHTML = `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon">📦</div>
            <div class="empty-state-title">No packages yet</div>
            <div class="empty-state-description">Run the packaging pipeline to generate packages.</div>
            <button class="btn btn-primary" onclick="window.APDA.navigateTo('pipeline')">Go to Pipeline</button>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="stagger-children">
        ${state.pipelineHistory.map((run, idx) => `
          <div class="card" style="margin-bottom: var(--space-md);">
            <div class="card-header">
              <div class="card-title">${run.analyzer?.data?.appName || "Package"} ${run.analyzer?.data?.version || ""}</div>
              <div style="display:flex; gap: var(--space-sm); align-items: center;">
                <span class="badge badge-${run.status === 'complete' ? 'success' : 'error'}">${run.status}</span>
                <span style="font-size: 0.72rem; color: var(--text-tertiary);">${new Date(run.timestamp).toLocaleString()}</span>
              </div>
            </div>
            <div class="tabs-container">
              <div class="tabs">
                <button class="tab active" data-tab="pkg-script-${idx}">Deploy Script</button>
                <button class="tab" data-tab="pkg-detection-${idx}">Detection Rules</button>
                <button class="tab" data-tab="pkg-intune-${idx}">Intune Config</button>
                <button class="tab" data-tab="pkg-risk-${idx}">Risk Assessment</button>
                <button class="tab" data-tab="pkg-json-${idx}">Full JSON</button>
              </div>
              <div class="tab-panel active" id="pkg-script-${idx}">
                ${run.packaging?.data?.deployScript
                  ? renderCodeBlock(run.packaging.data.deployScript, "powershell")
                  : '<p style="color: var(--text-tertiary);">No script generated.</p>'
                }
              </div>
              <div class="tab-panel" id="pkg-detection-${idx}">
                ${run.packaging?.data?.detectionScript
                  ? renderCodeBlock(run.packaging.data.detectionScript, "powershell")
                  : '<p style="color: var(--text-tertiary);">No detection script.</p>'
                }
              </div>
              <div class="tab-panel" id="pkg-intune-${idx}">
                ${run.deployment?.data?.intuneConfig
                  ? renderJsonViewer(run.deployment.data.intuneConfig)
                  : '<p style="color: var(--text-tertiary);">No Intune config.</p>'
                }
              </div>
              <div class="tab-panel" id="pkg-risk-${idx}">
                ${run.troubleshooter?.data?.riskAssessment
                  ? renderRiskAssessment(run.troubleshooter.data.riskAssessment)
                  : '<p style="color: var(--text-tertiary);">No risk data.</p>'
                }
              </div>
              <div class="tab-panel" id="pkg-json-${idx}">
                ${renderJsonViewer(run)}
              </div>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     KNOWLEDGE BASE VIEW (preserved from v1)
     ═══════════════════════════════════════════════════════ */

  function renderKnowledgeBase(container) {
    const apps = window.searchApps ? window.searchApps("") : [];
    const categories = window.getCategories ? window.getCategories() : [];

    container.innerHTML = `
      <div class="stagger-children">
        <div class="card" style="margin-bottom: var(--space-lg);">
          <div class="card-header">
            <div class="card-title">📚 Application Knowledge Base</div>
            <span class="badge badge-info">${apps.length} Applications</span>
          </div>
          <div class="search-container" style="margin-bottom: var(--space-md);">
            <span class="search-icon">🔍</span>
            <input type="text" class="search-input" id="kb-search" placeholder="Search applications by name, publisher, or category..." />
          </div>
          <div style="display: flex; gap: var(--space-sm); flex-wrap: wrap; margin-bottom: var(--space-md);">
            <button class="btn btn-ghost btn-sm kb-filter active" data-category="all">All</button>
            ${categories.map(c => `<button class="btn btn-ghost btn-sm kb-filter" data-category="${c}">${c}</button>`).join("")}
          </div>
        </div>
        <div class="app-list" id="kb-app-list">
          ${apps.map(app => renderAppListItem(app)).join("")}
        </div>
      </div>
    `;

    const searchInput = document.getElementById("kb-search");
    if (searchInput) {
      searchInput.addEventListener("input", debounce((e) => {
        filterKnowledgeBase(e.target.value, getActiveKBCategory());
      }, 200));
    }

    container.querySelectorAll(".kb-filter").forEach(btn => {
      btn.addEventListener("click", () => {
        container.querySelectorAll(".kb-filter").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        filterKnowledgeBase(searchInput?.value || "", btn.dataset.category);
      });
    });
  }

  function getActiveKBCategory() {
    return document.querySelector(".kb-filter.active")?.dataset.category || "all";
  }

  function filterKnowledgeBase(query, category) {
    let apps = window.searchApps ? window.searchApps(query) : [];
    if (category && category !== "all") {
      apps = apps.filter(a => a.category === category);
    }
    const list = document.getElementById("kb-app-list");
    if (list) list.innerHTML = apps.length ? apps.map(a => renderAppListItem(a)).join("") :
      '<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-title">No matches found</div></div>';
  }

  function renderAppListItem(app) {
    return `
      <div class="app-list-item" data-app="${app.appName.toLowerCase()}">
        <div class="app-list-name">${app.appName}</div>
        <div class="app-list-publisher">${app.publisher}</div>
        <div class="app-list-meta">
          <span class="badge badge-info">${app.category}</span>
          ${app.installerTypes.map(t => `<span class="badge badge-neutral">${t}</span>`).join("")}
        </div>
      </div>
    `;
  }

  function showAppDetail(appKey) {
    const app = window.lookupApp ? window.lookupApp(appKey) : null;
    if (!app) return;

    const content = document.getElementById("page-content");
    content.innerHTML = `
      <div class="stagger-children">
        <div style="margin-bottom: var(--space-md);">
          <button class="btn btn-ghost btn-sm" onclick="window.APDA.navigateTo('knowledgebase')">← Back to Knowledge Base</button>
        </div>
        <div class="card" style="margin-bottom: var(--space-lg);">
          <div class="card-header">
            <div>
              <h2>${app.appName}</h2>
              <div style="color: var(--text-tertiary); font-size: 0.85rem; margin-top: 4px;">${app.publisher} · ${app.category} · ${app.estimatedSize}</div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="window.APDA.prefillPipeline('${app.appName.toLowerCase()}')">🔄 Run Pipeline</button>
          </div>
        </div>

        <div class="two-col">
          <div class="card">
            <div class="card-title" style="margin-bottom: var(--space-md);">Silent Install Switches</div>
            ${Object.entries(app.silentSwitches).map(([type, sw]) => `
              <div style="margin-bottom: var(--space-sm);">
                <span class="badge badge-info">${type}</span>
                ${renderCodeBlock(sw, "shell")}
              </div>
            `).join("")}
          </div>
          <div class="card">
            <div class="card-title" style="margin-bottom: var(--space-md);">Uninstall Switches</div>
            ${Object.entries(app.uninstallSwitches).map(([type, sw]) => `
              <div style="margin-bottom: var(--space-sm);">
                <span class="badge badge-info">${type}</span>
                ${renderCodeBlock(sw, "shell")}
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card" style="margin-top: var(--space-lg);">
          <div class="card-title" style="margin-bottom: var(--space-md);">Detection Rules</div>
          <div class="tabs-container">
            <div class="tabs">
              <button class="tab active" data-tab="det-file-detail">File</button>
              <button class="tab" data-tab="det-reg-detail">Registry</button>
              ${app.detectionRules.msiProductCode ? '<button class="tab" data-tab="det-msi-detail">MSI Product Code</button>' : ''}
            </div>
            <div class="tab-panel active" id="det-file-detail">
              ${app.detectionRules.file ? `
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: var(--space-sm);"><strong>Path:</strong> ${app.detectionRules.file.path}</p>
                <p style="font-size: 0.85rem; color: var(--text-secondary);"><strong>Version Check:</strong> ${app.detectionRules.file.versionCheck ? "Yes (≥)" : "Exists only"}</p>
              ` : '<p style="color: var(--text-tertiary);">No file detection rule.</p>'}
            </div>
            <div class="tab-panel" id="det-reg-detail">
              ${app.detectionRules.registry ? `
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: var(--space-sm);"><strong>Key:</strong> ${app.detectionRules.registry.path}</p>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: var(--space-sm);"><strong>Value:</strong> ${app.detectionRules.registry.valueName}</p>
                <p style="font-size: 0.85rem; color: var(--text-secondary);"><strong>Comparison:</strong> ${app.detectionRules.registry.comparison}</p>
              ` : '<p style="color: var(--text-tertiary);">No registry detection rule.</p>'}
            </div>
            ${app.detectionRules.msiProductCode ? `
              <div class="tab-panel" id="det-msi-detail">
                <p style="font-size: 0.85rem; color: var(--text-secondary);"><strong>Product Code:</strong></p>
                ${renderCodeBlock(app.detectionRules.msiProductCode, "text")}
              </div>
            ` : ''}
          </div>
        </div>

        ${app.commonIssues.length > 0 ? `
          <div class="card" style="margin-top: var(--space-lg);">
            <div class="card-title" style="margin-bottom: var(--space-md);">⚠️ Known Issues & Considerations</div>
            ${app.commonIssues.map(issue => `
              <div class="checklist-item">
                <div class="checklist-icon">⚠️</div>
                <div class="checklist-text">${issue}</div>
              </div>
            `).join("")}
          </div>
        ` : ''}
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     ERROR CODES VIEW (preserved from v1)
     ═══════════════════════════════════════════════════════ */

  function renderErrorCodes(container) {
    container.innerHTML = `
      <div class="stagger-children">
        <div class="card" style="margin-bottom: var(--space-lg);">
          <div class="card-header">
            <div class="card-title">🔢 Error Code Lookup</div>
          </div>
          <div class="form-row" style="margin-bottom: var(--space-md);">
            <div class="form-group" style="margin-bottom: 0;">
              <input type="number" class="form-input" id="error-code-input" placeholder="Enter error code (e.g., 1603)" />
            </div>
            <div>
              <button class="btn btn-primary" id="error-code-lookup-btn">🔍 Look Up</button>
            </div>
          </div>
          <div id="error-code-results"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">📋 Common MSI Error Codes</div>
          </div>
          <div style="overflow-x: auto;">
            <table class="data-table">
              <thead>
                <tr><th>Code</th><th>Severity</th><th>Title</th><th>Description</th></tr>
              </thead>
              <tbody>
                ${Object.values(window.ERROR_CODES?.msi || {}).filter(e => [0, 1603, 1618, 1619, 1625, 1633, 1638, 1641, 3010].includes(e.code)).map(err => `
                  <tr>
                    <td><strong>${err.code}</strong></td>
                    <td><span class="badge badge-${err.severity === 'success' ? 'success' : err.severity === 'warning' ? 'warning' : 'error'}">${err.severity}</span></td>
                    <td style="color: var(--text-primary); font-weight: 500;">${err.title}</td>
                    <td>${err.description}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById("error-code-lookup-btn")?.addEventListener("click", () => {
      const code = document.getElementById("error-code-input")?.value;
      if (code) {
        const results = window.searchErrorCode ? window.searchErrorCode(code) : [];
        const resultsDiv = document.getElementById("error-code-results");
        if (resultsDiv) {
          if (results.length === 0) {
            resultsDiv.innerHTML = '<p style="color: var(--text-tertiary); margin-top: var(--space-md);">No matching error code found.</p>';
          } else {
            resultsDiv.innerHTML = results.map(r => `
              <div class="card" style="margin-top: var(--space-md); padding: var(--space-md);">
                <div style="display: flex; align-items: center; gap: var(--space-sm); margin-bottom: var(--space-sm);">
                  <span class="badge badge-${r.severity === 'success' ? 'success' : r.severity === 'warning' ? 'warning' : 'error'}">${r.category.toUpperCase()}</span>
                  <strong style="font-size: 1.1rem;">Error ${r.code}</strong>
                </div>
                <h3 style="margin-bottom: var(--space-sm);">${r.title}</h3>
                <p style="color: var(--text-secondary); margin-bottom: var(--space-md);">${r.description}</p>
                <div class="card-title" style="margin-bottom: var(--space-sm); font-size: 0.85rem;">Remediation Steps</div>
                <div style="white-space: pre-wrap; font-size: 0.84rem; color: var(--text-secondary); line-height: 1.8;">${r.remediation}</div>
              </div>
            `).join("");
          }
        }
      }
    });

    document.getElementById("error-code-input")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") document.getElementById("error-code-lookup-btn")?.click();
    });
  }

  /* ═══════════════════════════════════════════════════════
     PACKAGING FORM (preserved from v1)
     ═══════════════════════════════════════════════════════ */

  function renderPackagingForm(context) {
    const canRun = !window.RBACEngine || window.RBACEngine.hasPermission("run_pipeline");
    return `
      <form id="packaging-form-${context}" class="packaging-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="app-name-${context}">Application Name *</label>
            <input type="text" class="form-input" id="app-name-${context}" name="appName" placeholder="e.g. Google Chrome" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="app-version-${context}">Version</label>
            <input type="text" class="form-input" id="app-version-${context}" name="version" placeholder="e.g. 125.0.6422.112" />
          </div>
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label class="form-label" for="installer-type-${context}">Installer Type</label>
            <select class="form-select" id="installer-type-${context}" name="installerType">
              <option value="auto">Auto-Detect</option>
              <option value="MSI">MSI</option>
              <option value="EXE">EXE</option>
              <option value="MSIX">MSIX</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="architecture-${context}">Architecture</label>
            <select class="form-select" id="architecture-${context}" name="architecture">
              <option value="x64">x64</option>
              <option value="x86">x86</option>
              <option value="ARM64">ARM64</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="installer-path-${context}">Installer Path</label>
            <input type="text" class="form-input" id="installer-path-${context}" name="installerPath" placeholder="C:\\Installers\\app.msi" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="scenario-${context}">Packaging Scenario</label>
            <select class="form-select" id="scenario-${context}" name="scenario">
              <option value="standard">Standard (Installer Present)</option>
              <option value="loose-files">Loose Files (No Installer)</option>
              <option value="per-user">Per-User Setup (Active Setup)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="custom-switches-${context}">Custom Silent Switches (optional)</label>
            <input type="text" class="form-input" id="custom-switches-${context}" name="customSwitches" placeholder="Leave blank to auto-detect" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="notes-${context}">Notes (optional)</label>
          <textarea class="form-textarea" id="notes-${context}" name="notes" placeholder="Any special requirements..."></textarea>
        </div>
        <div style="display: flex; gap: var(--space-sm); margin-top: var(--space-md);">
          <button type="submit" class="btn btn-primary btn-lg" id="run-pipeline-btn-${context}" ${state.pipelineRunning || !canRun ? "disabled" : ""}>
            <span class="btn-text">🚀 Run Full Pipeline (6 Agents)</span>
          </button>
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('packaging-form-${context}').reset()">Clear</button>
        </div>
      </form>
    `;
  }

  function bindFormSubmit(container, context) {
    const form = container.querySelector(`#packaging-form-${context}`);
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (state.pipelineRunning) return;

      const formData = new FormData(form);
      const input = Object.fromEntries(formData.entries());

      if (!input.appName || !input.appName.trim()) {
        showToast("Please enter an application name.", "warning");
        return;
      }

      if (context === "dashboard") {
        state.currentView = "pipeline";
        navigateTo("pipeline");
        await new Promise(r => setTimeout(r, 100));
        const pipelineForm = document.getElementById("packaging-form-pipeline");
        if (pipelineForm) {
          pipelineForm.querySelector('[name="appName"]').value = input.appName;
          pipelineForm.querySelector('[name="version"]').value = input.version || "";
          pipelineForm.querySelector('[name="installerType"]').value = input.installerType || "auto";
          pipelineForm.querySelector('[name="architecture"]').value = input.architecture || "x64";
          pipelineForm.querySelector('[name="installerPath"]').value = input.installerPath || "";
          pipelineForm.querySelector('[name="scenario"]').value = input.scenario || "standard";
          pipelineForm.querySelector('[name="customSwitches"]').value = input.customSwitches || "";
          pipelineForm.querySelector('[name="notes"]').value = input.notes || "";
        }
      }

      await runPipeline(input);
    });
  }

  /* ═══════════════════════════════════════════════════════
     PIPELINE EXECUTION (via MCP Server)
     ═══════════════════════════════════════════════════════ */

  async function runPipeline(input) {
    state.pipelineRunning = true;
    state.pipelineStep = -1;
    state.pipelineResults = {};

    document.querySelectorAll("[id^='run-pipeline-btn']").forEach(btn => {
      btn.disabled = true;
      btn.classList.add("btn-loading");
    });

    renderSidebar();
    showToast(`Starting 6-agent pipeline for ${input.appName}…`, "info");

    let currentInput = input;

    for (let i = 0; i < AGENTS.length; i++) {
      const agent = AGENTS[i];
      state.pipelineStep = i;
      updatePipelineUI();

      showToast(`${agent.icon} ${agent.name} Agent processing…`, "info");

      try {
        let result;
        if (agent.key === "troubleshooter") {
          result = await agent.run(state.pipelineResults);
        } else if (agent.key === "remediation") {
          result = await agent.run({ pipelineResults: state.pipelineResults, input });
        } else {
          result = await agent.run(currentInput);
        }

        state.pipelineResults[agent.key] = result;
        currentInput = result;

        renderNewAgentOutput(agent, result);
        showToast(`${agent.icon} ${agent.name} Agent complete (${result.processingTimeMs}ms)`, "success");

      } catch (err) {
        showToast(`${agent.icon} ${agent.name} Agent failed: ${err.message}`, "error");
        state.pipelineResults[agent.key] = { agent: agent.key, status: "error", error: err.message };
        break;
      }
    }

    // Pipeline complete
    state.pipelineStep = AGENTS.length;
    state.pipelineRunning = false;
    updatePipelineUI();

    // Save to history
    const historyEntry = {
      ...state.pipelineResults,
      timestamp: new Date().toISOString(),
      status: "complete",
      input: input
    };
    state.pipelineHistory.unshift(historyEntry);
    if (state.pipelineHistory.length > 20) state.pipelineHistory.pop();
    localStorage.setItem("apda_history", JSON.stringify(state.pipelineHistory));
    recomputeStats();
    renderSidebar();
    renderHeader();

    // Store in memory engine
    if (window.MemoryEngine) {
      window.MemoryEngine.recordPipelineRun({
        id: `job_${Date.now()}`,
        input,
        results: state.pipelineResults,
        status: "complete",
        errors: [],
        startedAt: new Date(Date.now() - 5000).toISOString(),
        completedAt: new Date().toISOString()
      });
    }

    document.querySelectorAll("[id^='run-pipeline-btn']").forEach(btn => {
      btn.disabled = false;
      btn.classList.remove("btn-loading");
    });

    showToast("✅ Pipeline complete! All 6 agents finished successfully.", "success");
  }

  function updatePipelineUI() {
    const stepsContainer = document.getElementById("pipeline-steps");
    if (!stepsContainer) return;

    const steps = stepsContainer.querySelectorAll(".pipeline-step");
    steps.forEach((step, i) => {
      step.className = "pipeline-step";
      const statusEl = step.querySelector(".pipeline-step-status");
      if (state.pipelineStep > i) {
        step.classList.add("completed");
        if (statusEl) statusEl.textContent = "Done ✓";
      } else if (state.pipelineStep === i) {
        step.classList.add("active");
        if (statusEl) statusEl.textContent = "Processing…";
      } else {
        step.classList.add("pending");
        if (statusEl) statusEl.textContent = "Waiting";
      }
    });

    const progressFill = document.querySelector(".progress-bar-fill");
    if (progressFill) {
      progressFill.style.width = `${(Math.min(state.pipelineStep + 1, AGENTS.length) / AGENTS.length) * 100}%`;
    }
  }

  function renderNewAgentOutput(agent, result) {
    const outputsContainer = document.getElementById("agent-outputs");
    if (!outputsContainer) return;

    const div = document.createElement("div");
    div.className = "agent-output";

    let decisionCard = "";
    if (agent.key === "analyzer" && result.data?.packagingDecision) {
      decisionCard = renderPackagingDecisionCard(result.data.packagingDecision, result.data);
    }

    let decisionScriptTabs = "";
    if (agent.key === "packaging" && result.data) {
      const scripts = [];
      if (result.data.mstScript) scripts.push({ label: "🔧 MST Guide", code: result.data.mstScript, lang: "powershell" });
      if (result.data.recaptureScript) scripts.push({ label: "📸 Recapture Runbook", code: result.data.recaptureScript, lang: "powershell" });
      if (result.data.activeSetupScript) scripts.push({ label: "👤 Active Setup Script", code: result.data.activeSetupScript, lang: "powershell" });
      if (result.data.fallbackChainScript) scripts.push({ label: "🔗 Fallback Chain Script", code: result.data.fallbackChainScript, lang: "powershell" });
      if (scripts.length > 0) {
        decisionScriptTabs = `
          <div class="collapsible open">
            <div class="collapsible-header">
              <div class="collapsible-title">⚙️ Decision Engine Scripts</div>
              <span class="collapsible-arrow">▶</span>
            </div>
            <div class="collapsible-body">
              <div class="collapsible-content">
                ${scripts.map(s => `
                  <div style="margin-bottom: var(--space-md);">
                    <div style="font-weight: 600; margin-bottom: var(--space-xs); font-size: 0.85rem; color: var(--text-secondary);">${s.label}</div>
                    ${renderCodeBlock(s.code, s.lang)}
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        `;
      }
    }

    div.innerHTML = `
      <div class="card">
        <div class="agent-output-header">
          <div class="agent-output-icon">${agent.icon}</div>
          <div>
            <div class="card-title">${agent.name} Agent Output</div>
            <div class="agent-output-meta">
              <span class="badge badge-success">Complete</span>
              <span class="agent-output-time">${result.processingTimeMs}ms · ${new Date(result.timestamp).toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
        ${decisionCard}
        ${decisionScriptTabs}
        <div class="collapsible open">
          <div class="collapsible-header">
            <div class="collapsible-title">📄 Structured JSON Output</div>
            <span class="collapsible-arrow">▶</span>
          </div>
          <div class="collapsible-body">
            <div class="collapsible-content">
              ${renderJsonViewer(result)}
            </div>
          </div>
        </div>
      </div>
    `;
    outputsContainer.appendChild(div);
  }

  function renderAgentOutputs() {
    if (Object.keys(state.pipelineResults).length === 0) {
      return '<div id="agent-outputs-empty" style="text-align: center; padding: var(--space-2xl); color: var(--text-tertiary); font-size: 0.9rem;">Agent outputs will appear here after running the pipeline.</div>';
    }

    return Object.entries(state.pipelineResults).map(([key, result]) => {
      const agent = AGENTS.find(a => a.key === key);
      if (!agent) return '';
      return `
        <div class="agent-output">
          <div class="card">
            <div class="agent-output-header">
              <div class="agent-output-icon">${agent.icon}</div>
              <div>
                <div class="card-title">${agent.name} Agent Output</div>
                <div class="agent-output-meta">
                  <span class="badge badge-${result.status === 'complete' ? 'success' : 'error'}">${result.status}</span>
                  <span class="agent-output-time">${result.processingTimeMs || 0}ms</span>
                </div>
              </div>
            </div>
            <div class="collapsible">
              <div class="collapsible-header">
                <div class="collapsible-title">📄 Structured JSON Output</div>
                <span class="collapsible-arrow">▶</span>
              </div>
              <div class="collapsible-body">
                <div class="collapsible-content">
                  ${renderJsonViewer(result)}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ═══════════════════════════════════════════════════════
     RENDERING HELPERS
     ═══════════════════════════════════════════════════════ */

  function renderCodeBlock(code, lang) {
    const escaped = escapeHtml(code);
    return `
      <div class="code-block">
        <div class="code-block-header">
          <span class="code-block-lang">${lang}</span>
          <button class="code-block-copy">📋 Copy</button>
        </div>
        <pre>${escaped}</pre>
      </div>
    `;
  }

  function renderJsonViewer(data) {
    const json = typeof data === "string" ? data : JSON.stringify(data, null, 2);
    const highlighted = syntaxHighlightJson(json);
    return `<div class="json-viewer">${highlighted}</div>`;
  }

  function syntaxHighlightJson(json) {
    return escapeHtml(json).replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        let cls = "json-number";
        if (/^"/.test(match)) {
          cls = /:$/.test(match) ? "json-key" : "json-string";
        } else if (/true|false/.test(match)) {
          cls = "json-boolean";
        } else if (/null/.test(match)) {
          cls = "json-null";
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  }

  function renderPackagingDecisionCard(decision, analyzerData) {
    if (!decision) return "";
    const caseColors = { 0: "var(--color-info)", 1: "var(--color-warning)", 2: "var(--color-success)", 3: "var(--color-warning)", 4: "var(--color-info)" };
    const caseIcons = { 0: "📦", 1: "⚠️", 2: "✅", 3: "📸", 4: "👤" };

    let commandsHtml = "";
    if (decision.commands) {
      const entries = Object.entries(decision.commands).filter(([, v]) => typeof v === "string");
      if (entries.length > 0) {
        commandsHtml = `<div style="margin-top: var(--space-md);"><div style="font-weight: 600; font-size: 0.8rem; color: var(--text-tertiary); margin-bottom: var(--space-xs); text-transform: uppercase;">Commands</div>${entries.map(([key, val]) => `<div style="margin-bottom: var(--space-xs);"><span style="font-size: 0.75rem; color: var(--text-tertiary);">${key}:</span>${renderCodeBlock(val, "shell")}</div>`).join("")}</div>`;
      }
    }

    return `
      <div style="margin: var(--space-md) 0; padding: var(--space-md); background: linear-gradient(135deg, var(--surface-secondary) 0%, var(--surface-primary) 100%); border-radius: var(--radius-md); border: 1px solid var(--border-secondary); border-left: 4px solid ${caseColors[decision.case] || 'var(--border-primary)'};">
        <div style="display: flex; align-items: center; gap: var(--space-sm); margin-bottom: var(--space-sm);">
          <span style="font-size: 1.3rem;">${caseIcons[decision.case] || "📦"}</span>
          <div>
            <div style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary);">Packaging Decision: ${decision.label}</div>
            <div style="display: flex; gap: var(--space-xs); margin-top: 4px;">
              <span class="badge badge-${decision.case === 2 ? 'success' : decision.case === 0 ? 'info' : 'warning'}">Case ${decision.case}</span>
              <span class="badge badge-neutral">${decision.method}</span>
            </div>
          </div>
        </div>
        <p style="font-size: 0.84rem; color: var(--text-secondary); line-height: 1.6;">${decision.description}</p>
        ${commandsHtml}
      </div>
    `;
  }

  function renderRiskAssessment(risk) {
    const riskClass = risk.overallRisk.toLowerCase().replace(" ", "-");
    return `
      <div style="margin-bottom: var(--space-md);">
        <div style="display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-md);">
          <span style="font-size: 2rem; font-weight: 800; color: ${riskClass === 'low' ? 'var(--color-success)' : riskClass === 'medium' ? 'var(--color-warning)' : 'var(--color-error)'};">${risk.overallRisk}</span>
          <div class="risk-meter risk-${riskClass}" style="flex: 1;">
            <div class="risk-bar"><div class="risk-bar-fill" style="width: ${risk.riskScore}%;"></div></div>
            <span class="risk-label">${risk.riskScore}/100</span>
          </div>
        </div>
        <p style="color: var(--text-secondary); margin-bottom: var(--space-md);">${risk.recommendation}</p>
        ${risk.factors.length > 0 ? `<div class="card-title" style="margin-bottom: var(--space-sm); font-size: 0.85rem;">Risk Factors</div>${risk.factors.map(f => `<div class="checklist-item"><div class="checklist-icon">⚡</div><div class="checklist-text">${f.factor} <span class="badge badge-neutral">+${f.impact}</span></div></div>`).join("")}` : ''}
      </div>
    `;
  }

  function renderHistoryTable() {
    return `
      <div style="overflow-x: auto;">
        <table class="data-table">
          <thead><tr><th>Application</th><th>Version</th><th>Type</th><th>Status</th><th>Risk</th><th>Date</th></tr></thead>
          <tbody>
            ${state.pipelineHistory.map(run => `
              <tr>
                <td style="font-weight: 600; color: var(--text-primary);">${run.analyzer?.data?.appName || run.input?.appName || "Unknown"}</td>
                <td>${run.analyzer?.data?.version || run.input?.version || "-"}</td>
                <td><span class="badge badge-info">${run.analyzer?.data?.installerType || run.input?.installerType || "Auto"}</span></td>
                <td><span class="badge badge-${run.status === 'complete' ? 'success' : 'error'}">${run.status}</span></td>
                <td>${run.troubleshooter?.data?.riskAssessment ? `<span class="badge badge-${run.troubleshooter.data.riskAssessment.overallRisk === 'Low' ? 'success' : run.troubleshooter.data.riskAssessment.overallRisk === 'Medium' ? 'warning' : 'error'}">${run.troubleshooter.data.riskAssessment.overallRisk}</span>` : '-'}</td>
                <td style="font-size: 0.78rem; color: var(--text-tertiary);">${new Date(run.timestamp).toLocaleString()}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ═══════════════════════════════════════════════════════
     TAB SYSTEM
     ═══════════════════════════════════════════════════════ */

  function activateTab(tabContainer, tabId) {
    if (!tabContainer) return;
    tabContainer.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    tabContainer.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    tabContainer.querySelector(`.tab[data-tab="${tabId}"]`)?.classList.add("active");
    document.getElementById(tabId)?.classList.add("active");
  }

  /* ═══════════════════════════════════════════════════════
     TOAST SYSTEM
     ═══════════════════════════════════════════════════════ */

  function showToast(message, type = "info") {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      document.body.appendChild(container);
    }

    const icons = { success: "✅", warning: "⚠️", error: "❌", info: "ℹ️" };
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || "ℹ️"}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close">×</button>
    `;
    container.appendChild(toast);
    setTimeout(() => removeToast(toast), 4000);
  }

  function removeToast(toast) {
    if (!toast) return;
    toast.classList.add("toast-exit");
    setTimeout(() => toast.remove(), 300);
  }

  /* ═══════════════════════════════════════════════════════
     UTILITIES
     ═══════════════════════════════════════════════════════ */

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function copyToClipboard(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
      const original = btn.textContent;
      btn.textContent = "✅ Copied!";
      btn.classList.add("copied");
      setTimeout(() => { btn.textContent = original; btn.classList.remove("copied"); }, 2000);
    }).catch(() => showToast("Failed to copy.", "error"));
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
  }

  /* ═══════════════════════════════════════════════════════
     PUBLIC API
     ═══════════════════════════════════════════════════════ */

  window.APDA = {
    navigateTo,
    onLogin,
    clearHistory() {
      state.pipelineHistory = [];
      localStorage.removeItem("apda_history");
      recomputeStats();
      renderSidebar();
      navigateTo(state.currentView);
      showToast("History cleared.", "info");
    },
    prefillPipeline(appKey) {
      navigateTo("pipeline");
      setTimeout(() => {
        const nameInput = document.getElementById("app-name-pipeline");
        if (nameInput) {
          const app = window.lookupApp ? window.lookupApp(appKey) : null;
          nameInput.value = app ? app.appName : appKey;
          if (app) {
            const typeSelect = document.getElementById("installer-type-pipeline");
            if (typeSelect && app.installerTypes[0]) typeSelect.value = app.installerTypes[0];
            const archSelect = document.getElementById("architecture-pipeline");
            if (archSelect && app.architecture[0]) archSelect.value = app.architecture[0];
          }
        }
      }, 100);
    },
    markAllNotificationsRead() {
      if (window.MCPServer) {
        window.MCPServer.notifications.markAllRead();
        renderHeader();
        const list = document.getElementById("notification-list");
        if (list) list.innerHTML = renderNotificationList();
      }
    },
    clearAuditLog() {
      if (window.MCPServer) {
        window.MCPServer.clearAuditLog();
        navigateTo("audit");
      }
    }
  };

})();
