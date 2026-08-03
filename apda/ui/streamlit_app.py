"""
APDA Streamlit Enterprise Control Center & Web Application.
"""

import sys
import json
from pathlib import Path
import streamlit as st

# Add project root to sys.path
package_root = str(Path(__file__).parent.parent.parent)
if package_root not in sys.path:
    sys.path.insert(0, package_root)

from apda.agents.analyzer import analyzer_agent
from apda.agents.context_decision import context_decision_agent
from apda.agents.packaging import packaging_agent
from apda.agents.deployment import deployment_agent
from apda.agents.remediation import remediation_agent
from apda.agents.chatbot import chatbot_agent
from apda.data.app_database import get_all_apps
from apda.server.mcp_server import mcp_server
from apda.server.memory_engine import memory_engine
from apda.server.rbac_engine import rbac_engine

# Page Configuration
st.set_page_config(
    page_title="APDA — Enterprise AI Packaging Control Center",
    page_icon="⚡",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom Styling
st.markdown("""
<style>
    .stApp {
        background-color: #0b0f19;
        color: #f3f4f6;
    }
    .main-header {
        font-size: 2.2rem;
        font-weight: 800;
        background: linear-gradient(135deg, #60a5fa 0%, #a855f7 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        margin-bottom: 0.2rem;
    }
    .sub-header {
        color: #9ca3af;
        font-size: 0.95rem;
        margin-bottom: 1.5rem;
    }
    .metric-card {
        background: rgba(31, 41, 55, 0.6);
        border: 1px solid rgba(75, 85, 99, 0.4);
        border-radius: 12px;
        padding: 1rem;
        text-align: center;
    }
    .agent-card {
        background: rgba(17, 24, 39, 0.8);
        border: 1px solid rgba(55, 65, 81, 0.6);
        border-radius: 12px;
        padding: 1.25rem;
        margin-bottom: 1rem;
    }
</style>
""", unsafe_allow_html=True)

# Sidebar
logo_path = Path(__file__).parent.parent.parent / "logo.jpg"
if logo_path.exists():
    st.sidebar.image(str(logo_path), use_container_width=True)

st.sidebar.markdown("### ⚡ APDA Control Center")
st.sidebar.caption("AI Packaging & Deployment Automation v2.0.0")

# Entra ID Session Simulation
users = rbac_engine.get_users()
selected_user_name = st.sidebar.selectbox("Entra ID Identity", [u["displayName"] for u in users])
current_user = next(u for u in users if u["displayName"] == selected_user_name)
st.sidebar.info(f"Role: **{current_user['role'].upper()}**")

view = st.sidebar.radio(
    "Navigation",
    ["📊 Dashboard Overview", "🔄 Interactive Pipeline", "🧠 Memory & Self-Learning", "🖥️ MCP Server Telemetry", "🛡️ Remediation Center", "🤖 AI Chatbot Assistant"]
)

# Views
if view == "📊 Dashboard Overview":
    st.markdown('<div class="main-header">APDA Enterprise Dashboard</div>', unsafe_allow_html=True)
    st.markdown('<div class="sub-header">Central Multi-Agent Automation & Packaging Intelligence Engine</div>', unsafe_allow_html=True)

    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.metric("Total Agents Active", "8", "+2 online")
    with col2:
        st.metric("Packaging Success Rate", "98.4%", "+1.2%")
    with col3:
        st.metric("Circuit Breakers", "Healthy (Closed)", "0 tripped")
    with col4:
        st.metric("Memory Insights", "14 Learned", "Updated")

    st.markdown("---")
    st.subheader("⚡ Registered AI Agents")

    c1, c2, c3 = st.columns(3)
    with c1:
        st.markdown("""
        <div class="agent-card">
            <h4>🔍 Analyzer Agent</h4>
            <p style="color:#9ca3af;font-size:0.85rem;">Extracts installer framework, drivers, services, and hives.</p>
            <span style="color:#10b981;font-size:0.8rem;">● HEALTHY</span>
        </div>
        """, unsafe_allow_html=True)
        st.markdown("""
        <div class="agent-card">
            <h4>🚀 Deployment Agent</h4>
            <p style="color:#9ca3af;font-size:0.85rem;">Generates Intune Win32 App & SCCM XML configs.</p>
            <span style="color:#10b981;font-size:0.8rem;">● HEALTHY</span>
        </div>
        """, unsafe_allow_html=True)

    with c2:
        st.markdown("""
        <div class="agent-card">
            <h4>🎯 Context Decision Agent</h4>
            <p style="color:#9ca3af;font-size:0.85rem;">Classifies System, User, Hybrid, or Manual Review context.</p>
            <span style="color:#10b981;font-size:0.8rem;">● HEALTHY</span>
        </div>
        """, unsafe_allow_html=True)
        st.markdown("""
        <div class="agent-card">
            <h4>🛡️ Remediation Agent</h4>
            <p style="color:#9ca3af;font-size:0.85rem;">Auto-remediates MSI 1603, locked files, and pending reboots.</p>
            <span style="color:#10b981;font-size:0.8rem;">● HEALTHY</span>
        </div>
        """, unsafe_allow_html=True)

    with c3:
        st.markdown("""
        <div class="agent-card">
            <h4>📦 Packaging Agent</h4>
            <p style="color:#9ca3af;font-size:0.85rem;">Builds PSADT wrappers & silent command switches.</p>
            <span style="color:#10b981;font-size:0.8rem;">● HEALTHY</span>
        </div>
        """, unsafe_allow_html=True)
        st.markdown("""
        <div class="agent-card">
            <h4>🤖 Chatbot Agent</h4>
            <p style="color:#9ca3af;font-size:0.85rem;">Interactive natural language packaging advisor.</p>
            <span style="color:#10b981;font-size:0.8rem;">● HEALTHY</span>
        </div>
        """, unsafe_allow_html=True)

elif view == "🔄 Interactive Pipeline":
    st.markdown('<div class="main-header">Multi-Agent Packaging Pipeline</div>', unsafe_allow_html=True)
    st.markdown('<div class="sub-header">Execute automated end-to-end packaging workflows</div>', unsafe_allow_html=True)

    sample_apps = get_all_apps()
    selected_app = st.selectbox("Select Target Application Signature", [a["name"] for a in sample_apps])

    if st.button("🚀 Execute Pipeline", type="primary"):
        st.markdown("### ⚙️ Executing Agent Trajectory...")
        
        # Step 1: Analyzer
        st.info("Step 1/4: Analyzer Agent scanning binary...")
        analysis = analyzer_agent.run({"application_name": selected_app})
        st.json(analysis["metadata"])

        # Step 2: Context Decision
        st.info("Step 2/4: Context Decision Agent evaluating rules...")
        context_res = context_decision_agent.run(analysis)
        decision = context_res["decision"]
        st.success(f"Context: **{decision['context']}** (Confidence: {int(decision['confidence']*100)}%)")
        st.json(decision)

        # Step 3: Packaging
        st.info("Step 3/4: Packaging Agent generating PSADT wrapper...")
        pkg_res = packaging_agent.run(decision)
        st.code(pkg_res["package"]["psadt_script"], language="powershell")

        # Step 4: Deployment
        st.info("Step 4/4: Deployment Agent building Intune/SCCM manifest...")
        dep_res = deployment_agent.run(pkg_res)
        st.json(dep_res["deployment_config"])

        # Record run
        memory_engine.record_run({
            "app_name": selected_app,
            "status": "SUCCESS",
            "context": decision['context'],
            "confidence": decision['confidence'],
            "risk_level": decision.get("risk_level", "Low")
        })
        st.balloons()

elif view == "🧠 Memory & Self-Learning":
    st.markdown('<div class="main-header">Memory Engine & Insights</div>', unsafe_allow_html=True)
    st.markdown('<div class="sub-header">SQLite persistent audit trail and self-learning optimization insights</div>', unsafe_allow_html=True)

    insights = memory_engine.get_insights()
    st.metric("Historical Pipeline Success Rate", insights["success_rate_percentage"])
    
    st.subheader("💡 Self-Learning Optimization Insights")
    for ins in insights["insights"]:
        st.info(f"📌 {ins}")

    st.subheader("📋 Audit Log History")
    logs = memory_engine.get_audit_logs(limit=20)
    st.dataframe(logs)

elif view == "🖥️ MCP Server Telemetry":
    st.markdown('<div class="main-header">Central MCP Server Telemetry</div>', unsafe_allow_html=True)
    status = mcp_server.get_status()
    st.json(status)

elif view == "🛡️ Remediation Center":
    st.markdown('<div class="main-header">Auto-Remediation Workspace</div>', unsafe_allow_html=True)
    err = st.selectbox("Select Error Code to Simulate Remediation", ["1603", "1618", "1619", "3010", "0x87D1041C"])
    if st.button("Run Auto-Remediation"):
        res = remediation_agent.run({"error_code": err, "application_name": "Test Application"})
        st.success(f"Remediation Action: **{res['remediation']['action_taken']}**")
        st.json(res)

elif view == "🤖 AI Chatbot Assistant":
    st.markdown('<div class="main-header">APDA AI Assistant</div>', unsafe_allow_html=True)
    user_query = st.text_input("Ask APDA Assistant (e.g., 'What does error 1603 mean?', 'Explain Hybrid Context')", "What does error 1603 mean?")
    if st.button("Send Message"):
        ans = chatbot_agent.run({"message": user_query})
        st.markdown(ans["reply"])
