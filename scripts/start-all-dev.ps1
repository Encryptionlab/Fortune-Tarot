param(
  [switch]$OpenBrowser
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

function Start-DevWindow {
  param(
    [string]$Title,
    [string]$WorkingDirectory,
    [string]$Command
  )

  $startupCommand = @"
`$Host.UI.RawUI.WindowTitle = '$Title'
Set-Location -LiteralPath '$WorkingDirectory'
$Command
"@

  Start-Process -FilePath "powershell.exe" -ArgumentList @(
    "-NoExit",
    "-ExecutionPolicy", "Bypass",
    "-Command", $startupCommand
  ) | Out-Null
}

Write-Host "Starting Fortune Tarot (integrated Web3)..."

Start-DevWindow -Title "Fortune Tarot - Backend" -WorkingDirectory $projectRoot -Command "`$env:AGENT_CONFIG_DB_PATH='backend/data/fortune-tarot.sqlite'; npm run dev:backend"
Start-Sleep -Seconds 1
Start-DevWindow -Title "Fortune Tarot - Frontend" -WorkingDirectory $projectRoot -Command "npm run dev:frontend"

if ($OpenBrowser) {
  Start-Sleep -Seconds 3
  Start-Process "http://localhost:5173" | Out-Null
}

Write-Host "Done."
Write-Host "Fortune Tarot: backend http://localhost:3001 | frontend http://localhost:5173"
Write-Host "Web3 entry is integrated at: http://localhost:5173/web3"
