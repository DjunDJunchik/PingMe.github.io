param(
  [int]$Port = 3000,
  [string]$ExternalUrl = ''
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$entry = Join-Path $root 'keepalive-runner.js'
$logDir = Join-Path $root '.data'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$outLog = Join-Path $logDir 'server.log'
$errLog = Join-Path $logDir 'server.err.log'

$node = (Get-Command node -ErrorAction Stop).Source

$env:PORT = "$Port"
if ($ExternalUrl) { $env:KEEPALIVE_URL = $ExternalUrl }

Start-Process -FilePath $node `
  -ArgumentList @($entry) `
  -WorkingDirectory $root `
  -RedirectStandardOutput $outLog `
  -RedirectStandardError $errLog `
  -WindowStyle Hidden

Write-Output "PingMe запущен в фоне на порту $Port (процесс не закроется вместе с сессией)."
Write-Output "Лог:        $outLog"
Write-Output "Ошибки:     $errLog"
