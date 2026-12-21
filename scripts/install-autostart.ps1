param(
  [int]$Port = 3000,
  [string]$ExternalUrl = ''
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$launcher = Join-Path $root 'scripts\start-background.ps1'
if (-not (Test-Path -LiteralPath $launcher)) {
  throw "Не найден $launcher"
}

$arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$launcher`" -Port $Port"
if ($ExternalUrl) { $arguments += " -ExternalUrl `"$ExternalUrl`"" }

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arguments -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -RestartCount 3 `
  -RestartInterval (New-TimeSpan -Minutes 1) `
  -ExecutionTimeLimit (New-TimeSpan -Days 0)

Register-ScheduledTask `
  -TaskName 'PingMe server' `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description 'PingMe: постоянный запуск сервера при входе в систему' `
  -Force | Out-Null

Write-Output "Готово: задача 'PingMe server' будет поднимать сервер при каждом входе в систему (порт $Port)."
Write-Output "Проверить: Get-ScheduledTask -TaskName 'PingMe server'"
Write-Output "Удалить:   Unregister-ScheduledTask -TaskName 'PingMe server' -Confirm:`$false"
