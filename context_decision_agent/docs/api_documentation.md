# APDA Context Decision Agent — API Documentation

The Context Decision Agent exposes a REST API via FastAPI for seamless integration into enterprise packaging pipelines and microservices architecture.

---

## Base URL

`http://localhost:8000/api/v1`

---

## Endpoints

### 1. Determine Deployment Context

- **URL**: `/context-decision`
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Query Parameters**:
  - `user` (optional, string): Name of user or process making request. Default: `System`.

#### Request Body Example

```json
{
  "application_name": "GlobalProtect VPN",
  "installer_type": "MSI",
  "publisher": "Palo Alto Networks",
  "installation_location": "C:\\Program Files\\Palo Alto Networks\\GlobalProtect",
  "requires_administrator": true,
  "hklm_changes": true,
  "hkcu_changes": false,
  "appdata_changes": false,
  "drivers": ["gpdrv.sys"],
  "services": ["gpa"],
  "active_setup_detected": false
}
```

#### Response Body Example (200 OK)

```json
{
  "application_name": "GlobalProtect VPN",
  "deployment_context": "System",
  "confidence_score": 0.98,
  "confidence_percentage": "98%",
  "risk_level": "High",
  "reason": "SELECTED CONTEXT: SYSTEM\nCONFIDENCE SCORE: 98%\nRISK LEVEL: HIGH\nPRIMARY TRIGGER RULES: Driver Presence Rule.\nKEY INDICATORS EVALUATED: [Kernel Drivers Installed, Windows Services Registered, HKLM Machine Registry Writes, Administrator Privileges Required, Program Files Directory Installation].\n\nWHY SELECTED: The application makes machine-wide modifications (HKLM registry, Program Files, Services, or Drivers) or requires administrative privileges. System Context guarantees elevated silent execution for all machine users.\nPOTENTIAL RISKS: High complexity installer. Ensure drivers are WHQL signed, reboot suppression switches (/norestart) are applied, and pre-deployment testing is performed under non-admin standard user sessions.",
  "packaging_strategy": "ALLUSERS=1",
  "deployment_recommendation": "Deploy via Intune / SCCM as Required Device Assignment under SYSTEM account.",
  "detection_method": "Program Files Directory & HKLM Uninstall Key Detection",
  "assignment_recommendation": "Device Assignment (Machine Context)",
  "active_setup_required": false,
  "administrator_required": true,
  "recommended_registry_detection": "HKLM\\SOFTWARE\\Palo Alto Networks\\GlobalProtect",
  "recommended_file_detection": "C:\\Program Files\\Palo Alto Networks\\GlobalProtect",
  "timestamp": "2026-08-03T23:59:00Z"
}
```

---

### 2. Query Memory Engine Audit Logs

- **URL**: `/context-decision/logs`
- **Method**: `GET`
- **Query Parameters**:
  - `limit` (optional, integer): Max records (1-500). Default: `50`.
  - `app_name` (optional, string): Filter by application name.

#### Response Body Example (200 OK)

```json
[
  {
    "id": 1,
    "application": "GlobalProtect VPN",
    "timestamp": "2026-08-03T23:59:00Z",
    "decision": "System",
    "reason": "SELECTED CONTEXT: SYSTEM...",
    "confidence": 0.98,
    "risk": "High",
    "agent_name": "ContextDecisionAgent",
    "user": "System",
    "metadata_json": "{\"appName\": \"GlobalProtect VPN\", ...}"
  }
]
```

---

### 3. Microservice Health Check

- **URL**: `/health`
- **Method**: `GET`

#### Response Body Example (200 OK)

```json
{
  "status": "healthy",
  "agent": "ContextDecisionAgent",
  "version": "1.0.0"
}
```
