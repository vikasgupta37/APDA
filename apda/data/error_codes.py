"""
APDA Error Codes Repository.
Database of Windows Installer (MSI), Intune, SCCM, PSADT, and Windows system errors.
"""

from typing import Dict, Any, Optional

ERROR_CODES_DB: Dict[str, Dict[str, Any]] = {
    "1603": {
        "code": "1603",
        "hex": "0x80070643",
        "category": "MSI Fatal Error",
        "title": "Fatal error during installation",
        "description": "General fatal error returned by Windows Installer. Typically caused by locked files, pending reboots, insufficient permissions, or custom action failures.",
        "root_causes": [
            "File in use by an active process during copy operation.",
            "Installer directory permission restriction.",
            "Pending system reboot blocking MSI service.",
            "Custom Action DLL returned failure code."
        ],
        "remediation": [
            "Terminate active application processes before install.",
            "Execute installer under SYSTEM context.",
            "Clear pending reboot registry keys (PendingFileRenameOperations).",
            "Pass REBOOT=ReallySuppress property."
        ]
    },
    "1618": {
        "code": "1618",
        "hex": "0x80070652",
        "category": "MSI Mutex Error",
        "title": "Another installation is already in progress",
        "description": "Windows Installer service _MSIExecute mutex is currently held by another installation process.",
        "root_causes": [
            "Background msiexec.exe process running Windows Update or another app install."
        ],
        "remediation": [
            "Wait for running installer to complete.",
            "Terminate orphan msiexec.exe processes.",
            "Retry installation with retry-interval logic."
        ]
    },
    "1619": {
        "code": "1619",
        "hex": "0x80070653",
        "category": "MSI Source Error",
        "title": "Installation package could not be opened",
        "description": "MSI file cannot be accessed or is corrupted/untrusted.",
        "root_causes": [
            "Path contains invalid characters or exceeds 260 chars.",
            "Network share access denied.",
            "Corrupted installer file download."
        ],
        "remediation": [
            "Verify file checksum / hash.",
            "Copy installer to local %TEMP% path before execution."
        ]
    },
    "3010": {
        "code": "3010",
        "hex": "0x80070BC2",
        "category": "Success (Reboot Required)",
        "title": "Installation succeeded; reboot required",
        "description": "The installation completed successfully, but a system restart is required to complete file replacements.",
        "root_causes": [
            "System driver or locked DLL updated."
        ],
        "remediation": [
            "Treat exit code 3010 as Success in Intune / SCCM return code mapping.",
            "Schedule soft reboot requirement."
        ]
    },
    "1602": {
        "code": "1602",
        "hex": "0x80070642",
        "category": "User Cancelled",
        "title": "User cancelled installation",
        "description": "Interactive user cancelled the setup wizard.",
        "root_causes": [
            "User closed installation window."
        ],
        "remediation": [
            "Enforce silent installation flags (/qn or /verysilent)."
        ]
    },
    "0x87D1041C": {
        "code": "0x87D1041C",
        "hex": "0x87D1041C",
        "category": "Intune Management Extension",
        "title": "Application detection failed after installation",
        "description": "Intune IME executed the install command successfully (exit code 0), but the detection rule evaluated to False.",
        "root_causes": [
            "Incorrect ProductCode GUID in detection rule.",
            "File detection path mismatched x86 vs x64 Program Files path.",
            "Registry detection key typo."
        ],
        "remediation": [
            "Verify ProductCode via Get-WmiObject Win32_Product.",
            "Use standard %ProgramFiles% path detection."
        ]
    },
    "0x80070005": {
        "code": "0x80070005",
        "hex": "0x80070005",
        "category": "Access Denied",
        "title": "Access is denied",
        "description": "Execution failed due to insufficient NTFS permissions or missing administrative elevation.",
        "root_causes": [
            "User context installation attempting HKLM / Program Files writes."
        ],
        "remediation": [
            "Deploy application in System Context.",
            "Elevate installation privileges."
        ]
    }
}

def lookup_error(code: str) -> Optional[Dict[str, Any]]:
    """Look up error code information by number or hex string."""
    clean_code = str(code).strip()
    return ERROR_CODES_DB.get(clean_code)
