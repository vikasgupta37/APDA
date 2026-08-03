/**
 * APDA — RBAC (Role-Based Access Control) Engine
 * ══════════════════════════════════════════════════════
 * Enterprise security layer with Azure AD / Entra ID styled authentication.
 *
 * Roles: Admin, Packager, Viewer
 * Features: Login simulation, session tokens, permission guards, audit integration
 */

const RBACEngine = (() => {
  "use strict";

  /* ═══════════════════════════════════════════════════════
     ROLE DEFINITIONS
     ═══════════════════════════════════════════════════════ */

  const ROLES = {
    admin: {
      name: "Admin",
      displayName: "Administrator",
      icon: "🛡️",
      color: "#ef4444",
      description: "Full platform access — manage users, configure settings, execute all operations",
      permissions: [
        "view_dashboard", "view_pipeline", "view_packages", "view_knowledgebase",
        "view_errorcodes", "view_mcp", "view_remediation", "view_deployments",
        "view_memory", "view_settings", "view_audit",
        "create_package", "run_pipeline", "deploy_package", "approve_deployment",
        "manage_users", "manage_roles", "manage_settings", "manage_agents",
        "view_chatbot", "clear_history", "export_data", "clear_audit",
        "remediate", "escalate", "configure_integrations"
      ]
    },
    packager: {
      name: "Packager",
      displayName: "Application Packager",
      icon: "📦",
      color: "#3b82f6",
      description: "Create and deploy packages — run pipelines, manage packages, monitor deployments",
      permissions: [
        "view_dashboard", "view_pipeline", "view_packages", "view_knowledgebase",
        "view_errorcodes", "view_mcp", "view_remediation", "view_deployments",
        "view_memory",
        "create_package", "run_pipeline", "deploy_package",
        "view_chatbot", "export_data", "remediate"
      ]
    },
    viewer: {
      name: "Viewer",
      displayName: "Read-Only Viewer",
      icon: "👁️",
      color: "#10b981",
      description: "View-only access — monitor dashboards, review packages, read audit logs",
      permissions: [
        "view_dashboard", "view_pipeline", "view_packages", "view_knowledgebase",
        "view_errorcodes", "view_mcp", "view_deployments", "view_memory",
        "view_chatbot", "view_audit"
      ]
    }
  };

  /* ═══════════════════════════════════════════════════════
     SIMULATED USERS
     ═══════════════════════════════════════════════════════ */

  const USERS = [
    { id: "usr_001", displayName: "Vikas Gupta", email: "vikas.gupta@enterprise.com", role: "admin", avatar: "VG", department: "IT Operations", title: "Lead Packaging Engineer" },
    { id: "usr_002", displayName: "Sarah Mitchell", email: "sarah.mitchell@enterprise.com", role: "packager", avatar: "SM", department: "Application Packaging", title: "Senior Packager" },
    { id: "usr_003", displayName: "James Anderson", email: "james.anderson@enterprise.com", role: "packager", avatar: "JA", department: "Application Packaging", title: "Packaging Engineer" },
    { id: "usr_004", displayName: "Emily Chen", email: "emily.chen@enterprise.com", role: "viewer", avatar: "EC", department: "Service Desk", title: "IT Analyst" },
    { id: "usr_005", displayName: "Michael Torres", email: "michael.torres@enterprise.com", role: "admin", avatar: "MT", department: "IT Security", title: "Security Analyst" }
  ];

  /* ═══════════════════════════════════════════════════════
     SESSION STATE
     ═══════════════════════════════════════════════════════ */

  let currentSession = JSON.parse(localStorage.getItem("rbac_session") || "null");

  /* ═══════════════════════════════════════════════════════
     AUTHENTICATION
     ═══════════════════════════════════════════════════════ */

  function login(userId) {
    const user = USERS.find(u => u.id === userId);
    if (!user) return { success: false, error: "User not found" };

    const session = {
      token: `mcp_${Date.now()}_${Math.random().toString(36).substr(2, 12)}`,
      user: { ...user },
      permissions: ROLES[user.role]?.permissions || [],
      loginAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString()
    };

    currentSession = session;
    localStorage.setItem("rbac_session", JSON.stringify(session));

    const server = window.MCPServer;
    if (server) {
      server.audit("LOGIN", `User '${user.displayName}' logged in as ${ROLES[user.role]?.displayName}`, {
        userId: user.id,
        role: user.role,
        email: user.email
      });
    }

    return { success: true, session };
  }

  function loginQuick(role) {
    const user = USERS.find(u => u.role === role);
    if (!user) return { success: false, error: `No user with role '${role}'` };
    return login(user.id);
  }

  function logout() {
    const userName = currentSession?.user?.displayName || "Unknown";
    const server = window.MCPServer;
    if (server) {
      server.audit("LOGOUT", `User '${userName}' logged out`);
    }
    currentSession = null;
    localStorage.removeItem("rbac_session");
    return { success: true };
  }

  function isAuthenticated() {
    if (!currentSession) return false;
    if (new Date(currentSession.expiresAt) < new Date()) {
      logout();
      return false;
    }
    return true;
  }

  function getCurrentSession() {
    return currentSession;
  }

  function getCurrentUser() {
    return currentSession?.user || null;
  }

  /* ═══════════════════════════════════════════════════════
     PERMISSION CHECKS
     ═══════════════════════════════════════════════════════ */

  function hasPermission(permission) {
    if (!currentSession) return false;
    return currentSession.permissions.includes(permission);
  }

  function requirePermission(permission) {
    if (!hasPermission(permission)) {
      const server = window.MCPServer;
      if (server) {
        server.audit("PERMISSION_DENIED", `Permission '${permission}' denied for ${currentSession?.user?.displayName || "Unknown"}`, {
          permission,
          role: currentSession?.user?.role
        });
      }
      return false;
    }
    return true;
  }

  function canAccessView(viewName) {
    const viewPermissionMap = {
      dashboard: "view_dashboard",
      pipeline: "view_pipeline",
      packages: "view_packages",
      knowledgebase: "view_knowledgebase",
      errorcodes: "view_errorcodes",
      mcp: "view_mcp",
      remediation: "view_remediation",
      deployments: "view_deployments",
      memory: "view_memory",
      settings: "view_settings",
      audit: "view_audit",
      architecture: "view_dashboard"
    };
    return hasPermission(viewPermissionMap[viewName] || "view_dashboard");
  }

  /* ═══════════════════════════════════════════════════════
     USER MANAGEMENT (Simulated)
     ═══════════════════════════════════════════════════════ */

  function getAllUsers() {
    return USERS.map(u => ({
      ...u,
      roleInfo: ROLES[u.role]
    }));
  }

  function getUserById(userId) {
    return USERS.find(u => u.id === userId) || null;
  }

  function getRoles() {
    return ROLES;
  }

  function getPermissionsForRole(role) {
    return ROLES[role]?.permissions || [];
  }

  /* ═══════════════════════════════════════════════════════
     LOGIN PAGE RENDERER
     ═══════════════════════════════════════════════════════ */

  function renderLoginPage() {
    return `
      <div class="login-overlay" id="login-overlay">
        <div class="login-container">
          <div class="login-card">
            <div class="login-header">
              <img src="logo.jpg" alt="APDA Logo" style="height: 80px; width: 80px; border-radius: 14px; object-fit: cover; margin-bottom: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.1);">
              <h1 class="login-title">APDA</h1>
              <p class="login-subtitle">AI Packaging & Deployment Automation</p>
              <div class="login-provider">
                <div class="login-provider-icon">
                  <svg width="18" height="18" viewBox="0 0 21 21" fill="none"><path d="M10 0H0v10h10V0z" fill="#f25022"/><path d="M21 0H11v10h10V0z" fill="#7fba00"/><path d="M10 11H0v10h10V11z" fill="#00a4ef"/><path d="M21 11H11v10h10V11z" fill="#ffb900"/></svg>
                </div>
                <span>Sign in with Microsoft Entra ID</span>
              </div>
            </div>
            <div class="login-body">
              <div class="login-section-title">Select your identity to continue</div>
              <div class="login-users">
                ${USERS.map(user => `
                  <button class="login-user-card" data-user-id="${user.id}" onclick="window.RBACEngine.handleLogin('${user.id}')">
                    <div class="login-user-avatar" style="background: ${ROLES[user.role]?.color || '#3b82f6'}20; color: ${ROLES[user.role]?.color || '#3b82f6'}">
                      ${user.avatar}
                    </div>
                    <div class="login-user-info">
                      <div class="login-user-name">${user.displayName}</div>
                      <div class="login-user-email">${user.email}</div>
                    </div>
                    <div class="login-user-role">
                      <span class="login-role-badge" style="background: ${ROLES[user.role]?.color || '#3b82f6'}18; color: ${ROLES[user.role]?.color || '#3b82f6'}; border: 1px solid ${ROLES[user.role]?.color || '#3b82f6'}30">
                        ${ROLES[user.role]?.icon || '👤'} ${ROLES[user.role]?.name || user.role}
                      </span>
                    </div>
                  </button>
                `).join("")}
              </div>
              <div class="login-divider"><span>or sign in as</span></div>
              <div class="login-quick-roles">
                ${Object.entries(ROLES).map(([key, role]) => `
                  <button class="login-quick-btn" onclick="window.RBACEngine.handleQuickLogin('${key}')" style="border-color: ${role.color}30">
                    <span>${role.icon}</span>
                    <span>${role.name}</span>
                  </button>
                `).join("")}
              </div>
            </div>
            <div class="login-footer">
              <div class="login-footer-text">Enterprise Application Packaging Platform v2.0</div>
              <div class="login-footer-text">Secured by MCP (Model Context Protocol) Server Architecture</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function handleLogin(userId) {
    const result = login(userId);
    if (result.success) {
      const overlay = document.getElementById("login-overlay");
      if (overlay) {
        overlay.classList.add("login-exit");
        setTimeout(() => {
          overlay.remove();
          if (window.APDA?.onLogin) window.APDA.onLogin(result.session);
        }, 400);
      }
    }
  }

  function handleQuickLogin(role) {
    const result = loginQuick(role);
    if (result.success) {
      const overlay = document.getElementById("login-overlay");
      if (overlay) {
        overlay.classList.add("login-exit");
        setTimeout(() => {
          overlay.remove();
          if (window.APDA?.onLogin) window.APDA.onLogin(result.session);
        }, 400);
      }
    }
  }

  /* ═══════════════════════════════════════════════════════
     PUBLIC API
     ═══════════════════════════════════════════════════════ */

  return {
    // Auth
    login,
    loginQuick,
    logout,
    isAuthenticated,
    getCurrentSession,
    getCurrentUser,
    handleLogin,
    handleQuickLogin,

    // Permissions
    hasPermission,
    requirePermission,
    canAccessView,

    // Users & Roles
    getAllUsers,
    getUserById,
    getRoles,
    getPermissionsForRole,
    ROLES,
    USERS,

    // UI
    renderLoginPage
  };
})();

window.RBACEngine = RBACEngine;
