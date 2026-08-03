/**
 * APDA — AI Chatbot Assistant
 * ══════════════════════════════════════════════════════
 * In-dashboard AI assistant for packaging guidance and troubleshooting.
 *
 * Features:
 * - Floating chat widget with glassmorphism design
 * - Natural language query parsing
 * - Context-aware responses from knowledge base, error codes, and memory engine
 * - Conversation history persistence
 * - Suggested prompts and quick actions
 * - Typing animation
 */

const ChatbotAgent = (() => {
  "use strict";

  /* ═══════════════════════════════════════════════════════
     STATE
     ═══════════════════════════════════════════════════════ */

  const STORAGE_KEY = "apda_chatbot_history";
  let isOpen = false;
  let isTyping = false;
  let conversationHistory = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

  const SUGGESTED_PROMPTS = [
    { icon: "📦", text: "How do I package 7-Zip silently?" },
    { icon: "❌", text: "What does error 1603 mean?" },
    { icon: "📊", text: "Show deployment success rate" },
    { icon: "🔍", text: "What's the best way to deploy Chrome?" },
    { icon: "🛡️", text: "How does auto-remediation work?" },
    { icon: "⚡", text: "Show me my last pipeline run" }
  ];

  /* ═══════════════════════════════════════════════════════
     INTENT RECOGNITION & RESPONSE ENGINE
     ═══════════════════════════════════════════════════════ */

  function _processQuery(query) {
    const q = query.toLowerCase().trim();

    // Error code lookups
    const errorMatch = q.match(/error\s*(?:code\s*)?(\d{4})/i) || q.match(/^(\d{4})$/);
    if (errorMatch) {
      return _handleErrorCodeQuery(parseInt(errorMatch[1]));
    }

    // App packaging queries
    if (q.includes("package") || q.includes("silent") || q.includes("install switch") || q.includes("how do i")) {
      return _handlePackagingQuery(q);
    }

    // Deployment queries
    if (q.includes("deploy") || q.includes("intune") || q.includes("sccm") || q.includes("mecm")) {
      return _handleDeploymentQuery(q);
    }

    // Statistics / metrics
    if (q.includes("success rate") || q.includes("stats") || q.includes("metrics") || q.includes("how many")) {
      return _handleStatsQuery(q);
    }

    // Last pipeline run
    if (q.includes("last") && (q.includes("pipeline") || q.includes("run") || q.includes("package"))) {
      return _handleLastRunQuery();
    }

    // Remediation
    if (q.includes("remediat") || q.includes("auto-fix") || q.includes("self-heal") || q.includes("auto fix")) {
      return _handleRemediationQuery(q);
    }

    // PSADT
    if (q.includes("psadt") || q.includes("powershell app deploy")) {
      return _handlePSADTQuery(q);
    }

    // Detection rules
    if (q.includes("detection") || q.includes("detect")) {
      return _handleDetectionQuery(q);
    }

    // Help
    if (q.includes("help") || q.includes("what can you do") || q.includes("capabilities")) {
      return _handleHelpQuery();
    }

    // Greeting
    if (q.match(/^(hi|hello|hey|greetings|good\s)/i)) {
      return _handleGreeting();
    }

    // Fallback — try knowledge base search
    return _handleFallbackQuery(q);
  }

  function _handleErrorCodeQuery(code) {
    const results = window.searchErrorCode ? window.searchErrorCode(code) : [];
    if (results.length === 0) {
      return {
        text: `I couldn't find error code **${code}** in the database. Common MSI error codes range from 1601–1643. Would you like me to look up a different code?`,
        type: "info"
      };
    }
    const err = results[0];
    return {
      text: `## Error ${err.code}: ${err.title}\n\n**Severity:** ${err.severity} | **Category:** ${err.category}\n\n**Description:** ${err.description}\n\n**Remediation:**\n${err.remediation}\n\n💡 *Tip: The Auto-Remediation agent can automatically fix this error in most cases.*`,
      type: "info"
    };
  }

  function _handlePackagingQuery(q) {
    // Try to extract app name
    const appPatterns = [
      /package\s+(.+?)(?:\s+silently|\s+silent|\s+for\s|$)/i,
      /how\s+(?:do\s+i|to)\s+(?:package|install)\s+(.+?)(?:\s+silently|\?|$)/i,
      /silent\s+(?:switch|switches|install)\s+(?:for\s+)?(.+?)(?:\?|$)/i
    ];

    let appName = null;
    for (const pattern of appPatterns) {
      const match = q.match(pattern);
      if (match) { appName = match[1].trim().replace(/[?.!]$/, ""); break; }
    }

    if (appName) {
      const app = window.lookupApp ? window.lookupApp(appName) : null;
      if (app) {
        const switches = Object.entries(app.silentSwitches)
          .map(([type, sw]) => `- **${type}:** \`${sw}\``)
          .join("\n");
        const uninstallSwitches = Object.entries(app.uninstallSwitches)
          .map(([type, sw]) => `- **${type}:** \`${sw}\``)
          .join("\n");
        return {
          text: `## ${app.appName} — Packaging Guide\n\n**Publisher:** ${app.publisher} | **Category:** ${app.category}\n\n### Silent Install Switches\n${switches}\n\n### Uninstall Switches\n${uninstallSwitches}\n\n### Detection Rules\n- **File:** \`${app.detectionRules.file?.path || "N/A"}\`\n- **Registry:** \`${app.detectionRules.registry?.path || "N/A"}\`\n${app.detectionRules.msiProductCode ? `- **MSI Code:** \`${app.detectionRules.msiProductCode}\`` : ""}\n\n${app.commonIssues.length > 0 ? `### ⚠️ Known Issues\n${app.commonIssues.map(i => `- ${i}`).join("\n")}` : ""}`,
          type: "success"
        };
      }

      // Check memory engine
      const recommendations = window.MemoryEngine ? window.MemoryEngine.getRecommendations(appName) : [];
      if (recommendations.length > 0) {
        const recText = recommendations.map(r => `- **${r.title}** (${r.confidence}% confidence): ${r.description}`).join("\n");
        return {
          text: `I don't have **${appName}** in the knowledge base, but the Memory Engine found these insights:\n\n${recText}\n\n💡 *Try running the full pipeline — the Analyzer Agent will auto-detect the best packaging approach.*`,
          type: "info"
        };
      }

      return {
        text: `I don't have **${appName}** in my knowledge base yet. Here's what I recommend:\n\n1. **Run the Pipeline** — the Analyzer Agent will auto-detect installer type and silent switches\n2. **Check the installer** — right-click → Properties for embedded switch info\n3. **Common EXE switches:** \`/S\`, \`/silent\`, \`/quiet\`, \`--silent\`\n4. **Common MSI switches:** \`/qn /norestart\`\n\nWould you like me to start a pipeline run for ${appName}?`,
        type: "info"
      };
    }

    return {
      text: `I can help you package applications! Here's what I can do:\n\n- **Lookup silent switches** — Ask "How do I package [App Name] silently?"\n- **Generate PSADT scripts** — Run the full pipeline from the Pipeline view\n- **Detection rules** — Ask "What are the detection rules for [App]?"\n- **Error troubleshooting** — Ask "What does error 1603 mean?"\n\nTry asking about a specific application!`,
      type: "info"
    };
  }

  function _handleDeploymentQuery(q) {
    // Extract app name for specific deployment queries
    const appMatch = q.match(/deploy\s+(.+?)(?:\s+to|\s+via|\s+using|\?|$)/i);
    const appName = appMatch ? appMatch[1].trim() : null;

    if (appName) {
      const app = window.lookupApp ? window.lookupApp(appName) : null;
      if (app) {
        return {
          text: `## Deploying ${app.appName}\n\n### Intune (Win32 App)\n1. Package with PSADT → wrap as \`.intunewin\`\n2. **Install:** \`powershell.exe -ExecutionPolicy Bypass -File ".\\Deploy-Application.ps1" -DeploymentType "Install"\`\n3. **Uninstall:** \`powershell.exe -ExecutionPolicy Bypass -File ".\\Deploy-Application.ps1" -DeploymentType "Uninstall"\`\n4. **Detection:** File exists at \`${app.detectionRules.file?.path || "N/A"}\`\n\n### SCCM/MECM\n1. Create Application → Script deployment type\n2. Same install/uninstall commands\n3. Use MSI product code or custom detection script\n\n💡 *Run the full pipeline to auto-generate all deployment configs!*`,
          type: "success"
        };
      }
    }

    return {
      text: `## Deployment Options\n\nAPDA supports two primary deployment platforms:\n\n### Microsoft Intune\n- Win32 app packaging (\`.intunewin\`)\n- PowerShell detection rules\n- Assignment groups and deployment rings\n- Supersedence management\n\n### SCCM/MECM\n- Application deployment types\n- Task sequence integration\n- Compliance baselines\n- Device collections\n\nRun the **full pipeline** to auto-generate deployment configurations for both platforms.`,
      type: "info"
    };
  }

  function _handleStatsQuery(q) {
    const insights = window.MemoryEngine ? window.MemoryEngine.getInsights() : null;
    const metrics = window.MCPServer ? window.MCPServer.getMetrics() : null;

    if (!insights || insights.totalRuns === 0) {
      return {
        text: "No pipeline runs recorded yet. Start packaging an application to see statistics here!",
        type: "info"
      };
    }

    const topAppsText = insights.topApps.slice(0, 5).map(a => `- ${a.name}: ${a.count} run(s)`).join("\n") || "None yet";

    return {
      text: `## 📊 Platform Statistics\n\n| Metric | Value |\n|--------|-------|\n| Total Pipeline Runs | ${insights.totalRuns} |\n| Success Rate | ${insights.successRate}% |\n| Avg Processing Time | ${insights.avgProcessingTime}ms |\n| Patterns Learned | ${insights.totalPatternsLearned} |\n| Knowledge Graph Nodes | ${insights.knowledgeGraphSize} |\n| Failures Avoided | ${insights.avoidedFailures} |\n\n### Top Packaged Apps\n${topAppsText}\n\n### Risk Distribution\n- 🟢 Low: ${insights.riskDistribution.Low || 0}\n- 🟡 Medium: ${insights.riskDistribution.Medium || 0}\n- 🔴 High: ${insights.riskDistribution.High || 0}`,
      type: "success"
    };
  }

  function _handleLastRunQuery() {
    const runs = window.MemoryEngine ? window.MemoryEngine.getPipelineRuns(1) : [];
    if (runs.length === 0) {
      return { text: "No pipeline runs found. Start a new packaging job to see results here!", type: "info" };
    }

    const run = runs[0];
    return {
      text: `## Last Pipeline Run\n\n| Field | Value |\n|-------|-------|\n| App | ${run.appName} |\n| Version | ${run.version || "—"} |\n| Installer | ${run.installerType} |\n| Status | ${run.status} |\n| Risk Level | ${run.riskLevel} |\n| Processing Time | ${run.totalTimeMs}ms |\n| Timestamp | ${new Date(run.timestamp).toLocaleString()} |\n\n${run.errors.length > 0 ? `### ⚠️ Errors\n${run.errors.map(e => `- **${e.step}:** ${e.error}`).join("\n")}` : "✅ No errors detected"}`,
      type: run.status === "complete" ? "success" : "warning"
    };
  }

  function _handleRemediationQuery(q) {
    return {
      text: `## 🛡️ Auto-Remediation Engine\n\nThe Auto-Remediation Agent is the 6th agent in the APDA pipeline. It runs automatically after the Troubleshooter.\n\n### How It Works\n1. **Detect** — Scans pipeline results and monitoring data for failures\n2. **Analyze** — Maps error codes to root causes with confidence scoring\n3. **Remediate** — Generates ready-to-run PowerShell fix scripts\n4. **Retry** — Exponential backoff retry strategy (up to 3 attempts)\n5. **Escalate** — Auto-creates tickets if auto-fix fails\n\n### Supported Error Codes\n- **1603** — Fatal install error (kill processes, clear temp, restart MSI service)\n- **1618** — MSI already running (wait + force kill)\n- **1619** — Package not found (validate integrity, re-download)\n- **3010** — Reboot required (schedule restart)\n\n### Self-Healing Metrics\nThe engine tracks its own success rate and continuously improves remediation playbooks based on historical outcomes.`,
      type: "info"
    };
  }

  function _handlePSADTQuery(q) {
    return {
      text: `## PowerShell App Deployment Toolkit (PSADT)\n\nAPDA generates **PSADT v4** scripts automatically.\n\n### Generated Files\n- \`Deploy-Application.ps1\` — Main deployment script\n- \`Deploy-Application.ps1.config\` — Configuration\n- Detection scripts (PowerShell-based)\n- Uninstall scripts\n\n### Key PSADT v4 Features Used\n- \`Show-InstallationWelcome\` — Close running apps\n- \`Show-InstallationProgress\` — User-facing progress\n- \`Execute-MSI\` / \`Execute-Process\` — Install/uninstall\n- \`Set-ActiveSetup\` — Per-user configuration\n- \`Test-ServiceExists\` — Service checks\n\nRun the **pipeline** for any app and the Packaging Agent will generate the complete PSADT package automatically.`,
      type: "info"
    };
  }

  function _handleDetectionQuery(q) {
    const appMatch = q.match(/detection\s+(?:rules?\s+)?(?:for\s+)?(.+?)(?:\?|$)/i);
    if (appMatch) {
      const app = window.lookupApp ? window.lookupApp(appMatch[1].trim()) : null;
      if (app) {
        return {
          text: `## Detection Rules — ${app.appName}\n\n### File Detection\n- **Path:** \`${app.detectionRules.file?.path || "N/A"}\`\n- **Version Check:** ${app.detectionRules.file?.versionCheck ? "Yes (≥)" : "Exists only"}\n\n### Registry Detection\n- **Key:** \`${app.detectionRules.registry?.path || "N/A"}\`\n- **Value:** \`${app.detectionRules.registry?.valueName || "N/A"}\`\n- **Comparison:** ${app.detectionRules.registry?.comparison || "N/A"}\n\n${app.detectionRules.msiProductCode ? `### MSI Product Code\n\`${app.detectionRules.msiProductCode}\`` : ""}`,
          type: "success"
        };
      }
    }

    return {
      text: `Detection rules determine whether an application is already installed on a device.\n\n### Types of Detection\n1. **File Detection** — Check if a specific file exists (with optional version check)\n2. **Registry Detection** — Check for a registry key/value\n3. **MSI Product Code** — Match against Windows Installer product GUID\n4. **Custom Script** — PowerShell script that returns a detection result\n\nAsk about a specific app to see its detection rules!`,
      type: "info"
    };
  }

  function _handleHelpQuery() {
    return {
      text: `## 🤖 APDA AI Assistant — Capabilities\n\nI can help you with:\n\n| Command | Example |\n|---------|---------|\n| 📦 Package an app | "How do I package 7-Zip silently?" |\n| ❌ Error lookup | "What does error 1603 mean?" |\n| 🚀 Deployment guide | "How to deploy Chrome via Intune?" |\n| 📊 Statistics | "Show deployment success rate" |\n| 🕐 Last run | "Show me my last pipeline run" |\n| 🛡️ Remediation | "How does auto-remediation work?" |\n| 🔍 Detection rules | "Detection rules for Firefox" |\n| ⚡ PSADT | "Tell me about PSADT" |\n\nJust type your question naturally — I'll understand!`,
      type: "info"
    };
  }

  function _handleGreeting() {
    const user = window.RBACEngine?.getCurrentUser?.();
    const name = user?.displayName?.split(" ")[0] || "there";
    const insights = window.MemoryEngine?.getInsights();
    const statusText = insights && insights.totalRuns > 0
      ? `You've completed ${insights.totalRuns} pipeline runs with a ${insights.successRate}% success rate.`
      : "Start packaging an application to begin building your knowledge base.";

    return {
      text: `Hey ${name}! 👋 I'm your APDA AI Assistant.\n\n${statusText}\n\nHow can I help you today? Try asking me about:\n- Packaging an application silently\n- Error code troubleshooting\n- Deployment best practices\n- Platform statistics`,
      type: "info"
    };
  }

  function _handleFallbackQuery(q) {
    // Try knowledge base search
    const apps = window.searchApps ? window.searchApps(q) : [];
    if (apps.length > 0) {
      const appList = apps.slice(0, 5).map(a => `- **${a.appName}** (${a.publisher}) — ${a.installerTypes.join(", ")}`).join("\n");
      return {
        text: `I found these applications matching your query:\n\n${appList}\n\nAsk about a specific app for detailed packaging instructions!`,
        type: "info"
      };
    }

    return {
      text: `I'm not sure I understand that query. Here are some things I can help with:\n\n- 📦 "How do I package [App Name] silently?"\n- ❌ "What does error [code] mean?"\n- 🚀 "How to deploy [App] via Intune?"\n- 📊 "Show deployment success rate"\n- 🛡️ "How does auto-remediation work?"\n\nType **help** for a full list of capabilities.`,
      type: "info"
    };
  }

  /* ═══════════════════════════════════════════════════════
     CHAT WIDGET RENDERER
     ═══════════════════════════════════════════════════════ */

  function renderWidget() {
    return `
      <div class="chatbot-fab" id="chatbot-fab" onclick="ChatbotAgent.toggle()">
        <span class="chatbot-fab-icon">🤖</span>
        <span class="chatbot-fab-pulse"></span>
      </div>
      <div class="chatbot-panel" id="chatbot-panel">
        <div class="chatbot-header">
          <div class="chatbot-header-info">
            <div class="chatbot-avatar">🤖</div>
            <div>
              <div class="chatbot-title">APDA Assistant</div>
              <div class="chatbot-status">
                <span class="chatbot-status-dot"></span>
                Online
              </div>
            </div>
          </div>
          <div class="chatbot-header-actions">
            <button class="chatbot-header-btn" onclick="ChatbotAgent.clearHistory()" title="Clear chat">🗑️</button>
            <button class="chatbot-header-btn" onclick="ChatbotAgent.toggle()" title="Close">✕</button>
          </div>
        </div>
        <div class="chatbot-messages" id="chatbot-messages">
          ${_renderMessages()}
        </div>
        <div class="chatbot-suggestions" id="chatbot-suggestions">
          ${conversationHistory.length === 0 ? _renderSuggestions() : ""}
        </div>
        <div class="chatbot-input-area">
          <input type="text" class="chatbot-input" id="chatbot-input"
            placeholder="Ask about packaging, errors, deployments..."
            onkeydown="if(event.key==='Enter')ChatbotAgent.send()" />
          <button class="chatbot-send-btn" onclick="ChatbotAgent.send()">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  function _renderMessages() {
    if (conversationHistory.length === 0) {
      return `
        <div class="chatbot-welcome">
          <div class="chatbot-welcome-icon">🤖</div>
          <div class="chatbot-welcome-title">APDA AI Assistant</div>
          <div class="chatbot-welcome-text">I can help you with packaging, deployment, troubleshooting, and more. Ask me anything!</div>
        </div>
      `;
    }

    return conversationHistory.map(msg => `
      <div class="chatbot-message ${msg.role}">
        <div class="chatbot-message-bubble ${msg.type || ""}">
          ${msg.role === "assistant" ? _renderMarkdown(msg.text) : _escapeHtml(msg.text)}
        </div>
        <div class="chatbot-message-time">${new Date(msg.timestamp).toLocaleTimeString()}</div>
      </div>
    `).join("");
  }

  function _renderSuggestions() {
    return SUGGESTED_PROMPTS.map(p => `
      <button class="chatbot-suggestion" onclick="ChatbotAgent.sendSuggestion('${_escapeAttr(p.text)}')">
        <span>${p.icon}</span>
        <span>${p.text}</span>
      </button>
    `).join("");
  }

  function _renderMarkdown(text) {
    // Simple markdown rendering
    let html = _escapeHtml(text);
    // Headers
    html = html.replace(/^## (.+)$/gm, '<h3 class="chatbot-md-h2">$1</h3>');
    html = html.replace(/^### (.+)$/gm, '<h4 class="chatbot-md-h3">$1</h4>');
    // Bold
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Italic
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code class="chatbot-md-code">$1</code>');
    // Tables
    html = html.replace(/\|(.+)\|/g, (match) => {
      const cells = match.split("|").filter(c => c.trim());
      if (cells.every(c => c.trim().match(/^-+$/))) return '<tr class="chatbot-md-separator"></tr>';
      const tag = match.includes("---") ? "th" : "td";
      return `<tr>${cells.map(c => `<${tag}>${c.trim()}</${tag}>`).join("")}</tr>`;
    });
    // Lists
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul class="chatbot-md-list">$&</ul>');
    // Line breaks
    html = html.replace(/\n\n/g, '<br><br>');
    html = html.replace(/\n/g, '<br>');

    return html;
  }

  /* ═══════════════════════════════════════════════════════
     INTERACTION HANDLERS
     ═══════════════════════════════════════════════════════ */

  function toggle() {
    isOpen = !isOpen;
    const panel = document.getElementById("chatbot-panel");
    const fab = document.getElementById("chatbot-fab");
    if (panel) panel.classList.toggle("open", isOpen);
    if (fab) fab.classList.toggle("active", isOpen);
    if (isOpen) {
      setTimeout(() => {
        const input = document.getElementById("chatbot-input");
        if (input) input.focus();
        _scrollToBottom();
      }, 300);
    }
  }

  function send() {
    const input = document.getElementById("chatbot-input");
    if (!input || !input.value.trim()) return;
    const query = input.value.trim();
    input.value = "";

    // Add user message
    _addMessage("user", query);

    // Hide suggestions
    const suggestionsEl = document.getElementById("chatbot-suggestions");
    if (suggestionsEl) suggestionsEl.innerHTML = "";

    // Simulate typing delay
    _showTyping();
    const responseDelay = 600 + Math.random() * 800;
    setTimeout(() => {
      _hideTyping();
      const response = _processQuery(query);
      _addMessage("assistant", response.text, response.type);
    }, responseDelay);
  }

  function sendSuggestion(text) {
    const input = document.getElementById("chatbot-input");
    if (input) {
      input.value = text;
      send();
    }
  }

  function _addMessage(role, text, type = "") {
    const msg = {
      role,
      text,
      type,
      timestamp: new Date().toISOString()
    };
    conversationHistory.push(msg);
    _persistHistory();

    const messagesEl = document.getElementById("chatbot-messages");
    if (messagesEl) {
      // Remove welcome if present
      const welcome = messagesEl.querySelector(".chatbot-welcome");
      if (welcome) welcome.remove();

      const div = document.createElement("div");
      div.className = `chatbot-message ${role}`;
      div.innerHTML = `
        <div class="chatbot-message-bubble ${type}">
          ${role === "assistant" ? _renderMarkdown(text) : _escapeHtml(text)}
        </div>
        <div class="chatbot-message-time">${new Date(msg.timestamp).toLocaleTimeString()}</div>
      `;
      messagesEl.appendChild(div);
      _scrollToBottom();
    }
  }

  function _showTyping() {
    isTyping = true;
    const messagesEl = document.getElementById("chatbot-messages");
    if (messagesEl) {
      const typing = document.createElement("div");
      typing.className = "chatbot-typing";
      typing.id = "chatbot-typing-indicator";
      typing.innerHTML = `
        <div class="chatbot-typing-dots">
          <span></span><span></span><span></span>
        </div>
      `;
      messagesEl.appendChild(typing);
      _scrollToBottom();
    }
  }

  function _hideTyping() {
    isTyping = false;
    const typing = document.getElementById("chatbot-typing-indicator");
    if (typing) typing.remove();
  }

  function _scrollToBottom() {
    const messagesEl = document.getElementById("chatbot-messages");
    if (messagesEl) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  }

  function clearHistory() {
    conversationHistory = [];
    _persistHistory();
    const messagesEl = document.getElementById("chatbot-messages");
    if (messagesEl) {
      messagesEl.innerHTML = _renderMessages();
    }
    const suggestionsEl = document.getElementById("chatbot-suggestions");
    if (suggestionsEl) {
      suggestionsEl.innerHTML = _renderSuggestions();
    }
  }

  function _persistHistory() {
    try {
      // Keep last 50 messages
      const toSave = conversationHistory.slice(-50);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) { /* silent */ }
  }

  /* ═══════════════════════════════════════════════════════
     UTILITIES
     ═══════════════════════════════════════════════════════ */

  function _escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function _escapeAttr(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, "&quot;");
  }

  /* ═══════════════════════════════════════════════════════
     PUBLIC API
     ═══════════════════════════════════════════════════════ */

  return {
    renderWidget,
    toggle,
    send,
    sendSuggestion,
    clearHistory,
    isOpen: () => isOpen
  };
})();

window.ChatbotAgent = ChatbotAgent;
