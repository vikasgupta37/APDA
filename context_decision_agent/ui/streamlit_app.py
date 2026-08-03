import streamlit as st
import json
import sys
from pathlib import Path

# Add package root to sys.path for direct streamlit execution
package_root = str(Path(__file__).parent.parent.parent)
if package_root not in sys.path:
    sys.path.insert(0, package_root)

from context_decision_agent.agent.context_decision_agent import ContextDecisionAgent
from context_decision_agent.models.input_metadata import ApplicationMetadata

st.set_page_config(
    page_title="APDA - Context Decision Agent Dashboard",
    page_icon="⚡",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom Enterprise CSS
st.markdown("""
<style>
    .main-header {
        font-family: 'Inter', sans-serif;
        font-size: 2.2rem;
        font-weight: 700;
        background: linear-gradient(90deg, #3B82F6 0%, #8B5CF6 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        margin-bottom: 0.5rem;
    }
    .sub-header {
        font-size: 1.0rem;
        color: #94A3B8;
        margin-bottom: 2rem;
    }
    .dashboard-card {
        background: rgba(30, 41, 59, 0.7);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 24px;
        backdrop-filter: blur(10px);
        margin-bottom: 20px;
    }
    .badge-system {
        background-color: #1E3A8A;
        color: #60A5FA;
        border: 1px solid #3B82F6;
        padding: 6px 14px;
        border-radius: 20px;
        font-weight: 700;
        font-size: 0.95rem;
    }
    .badge-user {
        background-color: #064E3B;
        color: #34D399;
        border: 1px solid #10B981;
        padding: 6px 14px;
        border-radius: 20px;
        font-weight: 700;
        font-size: 0.95rem;
    }
    .badge-hybrid {
        background-color: #78350F;
        color: #FBBF24;
        border: 1px solid #F59E0B;
        padding: 6px 14px;
        border-radius: 20px;
        font-weight: 700;
        font-size: 0.95rem;
    }
    .risk-low { color: #34D399; font-weight: 600; }
    .risk-medium { color: #FBBF24; font-weight: 600; }
    .risk-high { color: #F87171; font-weight: 600; }
    .risk-critical { color: #EF4444; font-weight: 800; }
    .metric-value {
        font-size: 1.8rem;
        font-weight: 700;
        color: #F8FAFC;
    }
</style>
""", unsafe_allow_html=True)

@st.cache_resource
def get_agent():
    return ContextDecisionAgent()

agent = get_agent()

st.markdown('<div class="main-header">AI Packaging & Deployment Automation (APDA)</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">Context Decision Agent — Deployment Classification & Strategy Intelligence</div>', unsafe_allow_html=True)

# Preset Scenarios
st.sidebar.image(str(Path(__file__).parent.parent / "logo.jpg"), use_container_width=True)
st.sidebar.header("🎯 Preset Scenarios")
scenario = st.sidebar.selectbox(
    "Load Example Preset",
    ["Custom Input", "Enterprise VPN Driver App (System)", "Slack User Profile App (User)", "AutoCAD Enterprise Suite (Hybrid)"]
)

preset_defaults = {
    "Custom Input": {
        "appName": "Custom Enterprise App",
        "installerType": "MSI",
        "publisher": "Acme Corp",
        "installationLocation": "C:\\Program Files\\AcmeApp",
        "requiresAdmin": True,
        "hklmChanges": True,
        "hkcuChanges": False,
        "appDataChanges": False,
        "drivers": False,
        "services": False,
        "activeSetup": False
    },
    "Enterprise VPN Driver App (System)": {
        "appName": "GlobalProtect VPN",
        "installerType": "MSI",
        "publisher": "Palo Alto Networks",
        "installationLocation": "C:\\Program Files\\Palo Alto Networks\\GlobalProtect",
        "requiresAdmin": True,
        "hklmChanges": True,
        "hkcuChanges": False,
        "appDataChanges": False,
        "drivers": True,
        "services": True,
        "activeSetup": False
    },
    "Slack User Profile App (User)": {
        "appName": "Slack Desktop (User)",
        "installerType": "EXE",
        "publisher": "Slack Technologies",
        "installationLocation": "C:\\Users\\StandardUser\\AppData\\Local\\slack",
        "requiresAdmin": False,
        "hklmChanges": False,
        "hkcuChanges": True,
        "appDataChanges": True,
        "drivers": False,
        "services": False,
        "activeSetup": False
    },
    "AutoCAD Enterprise Suite (Hybrid)": {
        "appName": "AutoCAD 2026",
        "installerType": "MSI",
        "publisher": "Autodesk",
        "installationLocation": "C:\\Program Files\\Autodesk\\AutoCAD 2026",
        "requiresAdmin": True,
        "hklmChanges": True,
        "hkcuChanges": True,
        "appDataChanges": True,
        "drivers": False,
        "services": True,
        "activeSetup": True
    }
}

active_preset = preset_defaults[scenario]

# Form Inputs
with st.sidebar.form("input_form"):
    st.subheader("📋 Application Metadata")
    app_name = st.text_input("Application Name", value=active_preset["appName"])
    installer_type = st.selectbox("Installer Type", ["MSI", "EXE", "MSIX"], index=["MSI", "EXE", "MSIX"].index(active_preset["installerType"]))
    publisher = st.text_input("Publisher", value=active_preset["publisher"])
    install_loc = st.text_input("Installation Directory", value=active_preset["installationLocation"])
    
    st.markdown("---")
    st.caption("Installer Indicators")
    req_admin = st.checkbox("Requires Administrator Privileges", value=active_preset["requiresAdmin"])
    hklm_changes = st.checkbox("HKLM Machine Registry Writes", value=active_preset["hklmChanges"])
    hkcu_changes = st.checkbox("HKCU User Registry Writes", value=active_preset["hkcuChanges"])
    appdata_changes = st.checkbox("AppData Directory Writes", value=active_preset["appDataChanges"])
    has_drivers = st.checkbox("Installs Kernel/Hardware Drivers", value=active_preset["drivers"])
    has_services = st.checkbox("Creates Windows Services", value=active_preset["services"])
    active_setup = st.checkbox("Active Setup Required/Detected", value=active_preset["activeSetup"])
    
    submit_btn = st.form_submit_button("⚡ Evaluate Context")

metadata_input = ApplicationMetadata(
    appName=app_name,
    installerType=installer_type,
    publisher=publisher,
    installationLocation=install_loc,
    requiresAdmin=req_admin,
    hklmChanges=hklm_changes,
    hkcuChanges=hkcu_changes,
    appDataChanges=appdata_changes,
    drivers=has_drivers,
    services=has_services,
    activeSetupDetected=active_setup,
    fileLocations=[install_loc] if install_loc else []
)

decision_output = agent.process(metadata_input, user="Streamlit Dashboard User")

# MAIN DISPLAY - Enterprise Dashboard Card
st.markdown("### 💳 Enterprise Context Decision Card")

ctx = decision_output.deploymentContext
badge_class = "badge-system" if ctx == "System" else ("badge-user" if ctx == "User" else "badge-hybrid")
risk_cls = f"risk-{decision_output.riskLevel.lower()}"

col1, col2, col3, col4 = st.columns(4)

with col1:
    st.markdown(f"**Application Name**\n### {decision_output.applicationName}")
with col2:
    st.markdown(f"**Deployment Context**\n\n<span class='{badge_class}'>{ctx.upper()} CONTEXT</span>", unsafe_allow_html=True)
with col3:
    st.metric(label="Confidence Score", value=decision_output.confidencePercentage)
with col4:
    st.markdown(f"**Risk Level**\n\n<span class='{risk_cls}'>{decision_output.riskLevel.upper()}</span>", unsafe_allow_html=True)

st.markdown("---")

tab1, tab2, tab3 = st.tabs(["🤖 AI Explanation & Strategy", "⚙️ Technical Recommendations", "📜 APDA Audit Logs"])

with tab1:
    st.markdown("#### 💡 Decision Rationale & AI Explanation")
    st.code(decision_output.reason, language="text")

with tab2:
    st.markdown("#### 🛠️ Enterprise Packaging & Detection Matrix")
    rec_col1, rec_col2 = st.columns(2)
    
    with rec_col1:
        st.markdown(f"**📦 Recommended Packaging Strategy:**")
        st.info(decision_output.packagingStrategy)
        
        st.markdown(f"**🚀 Recommended Deployment Method:**")
        st.success(decision_output.deploymentRecommendation)
        
        st.markdown(f"**🎯 Recommended Assignment:**")
        st.warning(decision_output.assignmentRecommendation)

    with rec_col2:
        st.markdown(f"**🔍 Recommended Registry Detection:**")
        st.code(decision_output.recommendedRegistryDetection, language="text")
        
        st.markdown(f"**📁 Recommended File Detection:**")
        st.code(decision_output.recommendedFileDetection, language="text")
        
        st.markdown(f"**⚙️ Active Setup Required:** `{decision_output.activeSetupRequired}`")
        st.markdown(f"**🛡️ Administrator Required:** `{decision_output.administratorRequired}`")

with tab3:
    st.markdown("#### 💾 Memory Engine SQLite Audit Logs")
    logs = agent.service.memory_repository.get_recent_decisions(limit=20)
    if logs:
        st.dataframe(logs, use_container_width=True)
    else:
        st.info("No logs currently recorded in memory engine.")
