param(
  [switch]$OpenBrowser
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

function Start-DevWindow {
  param(
    [string]$Title,
    [string]$Command
  )

  $startupCommand = @"
`$Host.UI.RawUI.WindowTitle = '$Title'
Set-Location -LiteralPath '$projectRoot'
$Command
"@

  Start-Process -FilePath "powershell.exe" -ArgumentList @(
    "-NoExit",
    "-ExecutionPolicy", "Bypass",
    "-Command", $startupCommand
  ) | Out-Null
}

Write-Host "Starting backend and frontend in two terminal windows..."

Start-DevWindow -Title "Fortune Tarot - Backend" -Command "`$env:AGENT_CONFIG_DB_PATH='backend/data/fortune-tarot.sqlite'; npm run dev:backend"
Start-Sleep -Seconds 1
Start-DevWindow -Title "Fortune Tarot - Frontend" -Command "npm run dev:frontend"

if ($OpenBrowser) {
  Start-Sleep -Seconds 2
  Start-Process "http://localhost:5173" | Out-Null
}

Write-Host "Done. Backend: http://localhost:3001 | Frontend: http://localhost:5173"
