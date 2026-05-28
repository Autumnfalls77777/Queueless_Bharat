#Requires -Version 5.1
<#
.SYNOPSIS
    QueueLess BHARAT - One-Click Startup Script (PowerShell)

.DESCRIPTION
    Launches all four QueueLess Bharat services in separate windows:
      1. Python ML Service       → http://localhost:8001
      2. Python FastAPI Backend  → http://localhost:8000
      3. Node.js Backend         → http://localhost:5001
      4. React Frontend          → http://localhost:5173
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = "Continue"

# ── Root directory (location of this script) ─────────────────
$Root = $PSScriptRoot

# ── Helper: write colored text ───────────────────────────────
function Write-Color {
    param(
        [string]$Text,
        [ConsoleColor]$FG = [ConsoleColor]::White,
        [switch]$NoNewLine
    )
    $prev = [Console]::ForegroundColor
    [Console]::ForegroundColor = $FG
    if ($NoNewLine) { Write-Host $Text -NoNewline } else { Write-Host $Text }
    [Console]::ForegroundColor = $prev
}

function Write-Banner {
    Write-Host ""
    Write-Color "  =====================================================" Cyan
    Write-Host  ""
    Write-Color "    ██████╗ ██╗   ██╗███████╗██╗   ██╗███████╗" Cyan
    Write-Color "   ██╔═══██╗██║   ██║██╔════╝██║   ██║██╔════╝" Cyan
    Write-Color "   ██║   ██║██║   ██║█████╗  ██║   ██║█████╗  " Cyan
    Write-Color "   ██║▄▄ ██║██║   ██║██╔══╝  ██║   ██║██╔══╝  " Cyan
    Write-Color "   ╚██████╔╝╚██████╔╝███████╗╚██████╔╝███████╗" Cyan
    Write-Color "    ╚══▀▀═╝  ╚═════╝ ╚══════╝ ╚═════╝ ╚══════╝" Cyan
    Write-Host  ""
    Write-Color "   ██╗     ███████╗███████╗███████╗" Cyan
    Write-Color "   ██║     ██╔════╝██╔════╝██╔════╝" Cyan
    Write-Color "   ██║     █████╗  ███████╗███████╗" Cyan
    Write-Color "   ██║     ██╔══╝  ╚════██║╚════██║" Cyan
    Write-Color "   ███████╗███████╗███████║███████║" Cyan
    Write-Color "   ╚══════╝╚══════╝╚══════╝╚══════╝" Cyan
    Write-Host  ""
    Write-Color "    ██████╗ ██╗  ██╗ █████╗ ██████╗  █████╗ ████████╗" Cyan
    Write-Color "   ██╔══██╗██║  ██║██╔══██╗██╔══██╗██╔══██╗╚══██╔══╝" Cyan
    Write-Color "   ██████╔╝███████║███████║██████╔╝███████║   ██║   " Cyan
    Write-Color "   ██╔══██╗██╔══██║██╔══██║██╔══██╗██╔══██║   ██║   " Cyan
    Write-Color "   ██████╔╝██║  ██║██║  ██║██║  ██║██║  ██║   ██║   " Cyan
    Write-Color "   ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝   " Cyan
    Write-Host  ""
    Write-Color "  =====================================================" Cyan
    Write-Host  ""
}

function Test-Command {
    param([string]$Cmd)
    return [bool](Get-Command $Cmd -ErrorAction SilentlyContinue)
}

function Start-ServiceWindow {
    param(
        [string]$Title,
        [string]$WorkingDir,
        [string]$Command,
        [string]$FallbackCommand = ""
    )

    # Build the cmd command that will run inside the new window
    $innerCmd = "title $Title && echo. && echo ============================================ && echo  $Title && echo ============================================ && echo. && cd /d `"$WorkingDir`" && ($Command)"
    if ($FallbackCommand -ne "") {
        $innerCmd = "title $Title && echo. && echo ============================================ && echo  $Title && echo ============================================ && echo. && cd /d `"$WorkingDir`" && ($Command || $FallbackCommand)"
    }

    Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/k", $innerCmd `
        -WindowStyle Normal
}

# ═══════════════════════════════════════════════════════════════
#  MAIN
# ═══════════════════════════════════════════════════════════════

# Show banner
Write-Banner

# ── Dependency Checks ─────────────────────────────────────────
do {
    $depsOk = $true
    Write-Color "[CHECK] Verifying required tools..." Yellow
    Write-Host ""

    if (Test-Command "python") {
        $pyVer = & python --version 2>&1
        Write-Color "  [OK] $pyVer" Green
    } else {
        Write-Color "  [MISSING] Python is not installed or not in PATH" Red
        $depsOk = $false
    }

    if (Test-Command "node") {
        $nodeVer = & node --version 2>&1
        Write-Color "  [OK] Node.js $nodeVer" Green
    } else {
        Write-Color "  [MISSING] Node.js is not installed or not in PATH" Red
        $depsOk = $false
    }

    if (Test-Command "npm") {
        $npmVer = & npm --version 2>&1
        Write-Color "  [OK] npm v$npmVer" Green
    } else {
        Write-Color "  [MISSING] npm is not installed or not in PATH" Red
        $depsOk = $false
    }

    if (Test-Command "uvicorn") {
        Write-Color "  [OK] uvicorn found" Green
    } else {
        Write-Color "  [WARN] uvicorn not found in PATH (may still work inside a virtualenv)" Yellow
    }

    Write-Host ""

    if (-not $depsOk) {
        Write-Color "[ERROR] One or more required tools are missing. Please install them and re-run." Red
        Write-Host ""
        $choice = Read-Host "Would you like to retry the check? (y/n)"
        if ($choice -ne "y") {
            exit 1
        }
        Clear-Host
    }
} while (-not $depsOk)

Write-Color "[CHECK] All core dependencies found!" Green
Write-Host ""

# ── Service URLs ──────────────────────────────────────────────
Write-Color "  +-----------------------------------------------------+" Cyan
Write-Color "  |                    SERVICE URLS                     |" Cyan
Write-Color "  +-----------------------------------------------------+" Cyan
Write-Color "  |  React Frontend      :  http://localhost:5173       |" Cyan
Write-Color "  |  Python FastAPI       :  http://localhost:8000       |" Cyan
Write-Color "  |  Python ML Service   :  http://localhost:8001       |" Cyan
Write-Color "  |  Node.js Backend     :  http://localhost:5001       |" Cyan
Write-Color "  +-----------------------------------------------------+" Cyan
Write-Host ""

# ── Launch Services ───────────────────────────────────────────
Write-Color "[LAUNCH] Starting all services in separate windows..." Magenta
Write-Host ""

# ── 1. Python ML Service ──────────────────────────────────────
Write-Color "  [1/4] Starting Python ML Service (port 8001)..." Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "title QueueLess ^| ML Service ^:8001 && echo. && echo ============================================ && echo  QueueLess BHARAT - Python ML Service && echo  URL: http://localhost:8001 && echo ============================================ && echo. && cd /d `"$Root\py_ml`" && python main.py --mode api" -WindowStyle Normal
Start-Sleep -Seconds 3

# ── 2. Python FastAPI Backend ─────────────────────────────────
Write-Color "  [2/4] Starting Python FastAPI Backend (port 8000)..." Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "title QueueLess ^| FastAPI Backend ^:8000 && echo. && echo ============================================ && echo  QueueLess BHARAT - Python FastAPI Backend && echo  URL: http://localhost:8000 && echo ============================================ && echo. && cd /d `"$Root\backend\backend`" && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload" -WindowStyle Normal
Start-Sleep -Seconds 3

# ── 3. Node.js Backend ────────────────────────────────────────
Write-Color "  [3/4] Starting Node.js Backend (port 5001)..." Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "title QueueLess ^| Node.js Backend ^:5001 && echo. && echo ============================================ && echo  QueueLess BHARAT - Node.js Backend && echo  URL: http://localhost:5001 && echo ============================================ && echo. && cd /d `"$Root\backend`" && (npm run dev 2>nul || node server.js)" -WindowStyle Normal
Start-Sleep -Seconds 3

# ── 4. React Frontend ─────────────────────────────────────────
Write-Color "  [4/4] Starting React Frontend (port 5173)..." Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "title QueueLess ^| React Frontend ^:5173 && echo. && echo ============================================ && echo  QueueLess BHARAT - React Frontend && echo  URL: http://localhost:5173 && echo ============================================ && echo. && cd /d `"$Root`" && npm run dev" -WindowStyle Normal
Start-Sleep -Seconds 3

# ── Done ──────────────────────────────────────────────────────
Write-Host ""
Write-Color "  [SUCCESS] All 4 services launched successfully!" Green
Write-Host ""
Write-Color "  Services summary:" Cyan
Write-Color "    - React Frontend   -> http://localhost:5173" Green
Write-Color "    - FastAPI Backend  -> http://localhost:8000" Green
Write-Color "    - ML Service       -> http://localhost:8001" Green
Write-Color "    - Node.js Backend  -> http://localhost:5001" Green
Write-Host ""
Write-Color "  Tip: Close individual service windows to stop them." Yellow
Write-Color "  Tip: Press Enter here to close this launcher window." Yellow
Write-Host ""
Read-Host "Press Enter to exit"
