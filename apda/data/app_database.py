"""
APDA Application Database Repository.
Curated database of enterprise application packaging metadata signatures.
"""

from typing import Dict, Any, List

APP_DATABASE: Dict[str, Dict[str, Any]] = {
    "7-zip": {
        "name": "7-Zip 23.01 (x64)",
        "publisher": "Igor Pavlov",
        "version": "23.01",
        "installer_type": "MSI",
        "architecture": "x64",
        "silent_switches": "/qn /norestart ALLUSERS=1",
        "detection_type": "MSI ProductCode",
        "product_code": "{23170F69-4011-2000-0000-016000000000}",
        "installation_location": "C:\\Program Files\\7-Zip",
        "context": "System",
        "psadt_switches": "Execute-MSI -Action 'Install' -Path '7z2301-x64.msi' -Parameters '/qn /norestart ALLUSERS=1'"
    },
    "chrome": {
        "name": "Google Chrome Enterprise",
        "publisher": "Google LLC",
        "version": "122.0.6261.95",
        "installer_type": "MSI",
        "architecture": "x64",
        "silent_switches": "/qn /norestart ALLUSERS=1",
        "detection_type": "Registry",
        "registry_detection": "HKLM\\SOFTWARE\\Google\\Chrome\\BLBeacon",
        "product_code": "{7B29837F-E2B4-3F25-A1E4-D4DF278508F8}",
        "installation_location": "C:\\Program Files\\Google\\Chrome\\Application",
        "context": "System",
        "psadt_switches": "Execute-MSI -Action 'Install' -Path 'GoogleChromeStandaloneEnterprise64.msi' -Parameters '/qn /norestart'"
    },
    "adobe_reader": {
        "name": "Adobe Acrobat Reader DC",
        "publisher": "Adobe Inc.",
        "version": "23.008.20358",
        "installer_type": "EXE",
        "architecture": "x64",
        "silent_switches": "/sAll /rs /msi EULA_ACCEPT=YES",
        "detection_type": "Registry",
        "registry_detection": "HKLM\\SOFTWARE\\Adobe\\Acrobat Reader\\DC",
        "installation_location": "C:\\Program Files\\Adobe\\Acrobat Reader DC",
        "context": "System",
        "psadt_switches": "Execute-Process -Path 'AcroRdrDC.exe' -Parameters '/sAll /rs /msi EULA_ACCEPT=YES'"
    },
    "vscode": {
        "name": "Visual Studio Code",
        "publisher": "Microsoft Corporation",
        "version": "1.87.0",
        "installer_type": "EXE",
        "architecture": "x64",
        "silent_switches": "/VERYSILENT /NORESTART /MERGETASKS=!runcode",
        "detection_type": "File",
        "file_detection": "%ProgramFiles%\\Microsoft VS Code\\Code.exe",
        "installation_location": "C:\\Program Files\\Microsoft VS Code",
        "context": "System",
        "psadt_switches": "Execute-Process -Path 'VSCodeSetup-x64.exe' -Parameters '/VERYSILENT /NORESTART'"
    },
    "slack": {
        "name": "Slack User Profile App",
        "publisher": "Slack Technologies",
        "version": "4.36.136",
        "installer_type": "EXE",
        "architecture": "x64",
        "silent_switches": "--silent",
        "detection_type": "File",
        "file_detection": "%LocalAppData%\\slack\\slack.exe",
        "installation_location": "%LocalAppData%\\slack",
        "context": "User",
        "psadt_switches": "Execute-Process -Path 'SlackSetup.exe' -Parameters '--silent'"
    },
    "autocad": {
        "name": "AutoCAD Enterprise Suite",
        "publisher": "Autodesk Inc.",
        "version": "2024",
        "installer_type": "EXE",
        "architecture": "x64",
        "silent_switches": "-q -i --setup",
        "detection_type": "Registry",
        "registry_detection": "HKLM\\SOFTWARE\\Autodesk\\AutoCAD\\R24.3",
        "installation_location": "C:\\Program Files\\Autodesk\\AutoCAD 2024",
        "context": "Hybrid",
        "active_setup_required": True,
        "psadt_switches": "Execute-Process -Path 'Setup.exe' -Parameters '-q'"
    }
}

def get_all_apps() -> List[Dict[str, Any]]:
    """Get list of sample application signatures."""
    return list(APP_DATABASE.values())

def get_app_by_key(key: str) -> Dict[str, Any]:
    """Retrieve app metadata by key."""
    return APP_DATABASE.get(key.lower(), APP_DATABASE["7-zip"])
