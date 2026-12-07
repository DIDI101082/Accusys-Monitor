<#
.SYNOPSIS
  Instala Accusys Monitor como tarea programada en la PC
.DESCRIPTION
  Crea tres tareas programadas:
    1. Reporte cada 5 minutos (actividad de apps)
    2. Evento de login (al iniciar sesión)
    3. Evento de logout (al cerrar sesión)
  Ejecutar como administrador o desplegar via GPO.
#>

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScriptPath = Join-Path $ScriptDir "accusys-monitor.ps1"
$InstallDir = "$env:ProgramData\AccusysMonitor"

# Copiar script al directorio de instalación
if (-not (Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}
Copy-Item $ScriptPath -Destination "$InstallDir\accusys-monitor.ps1" -Force

$ps = "powershell.exe"
$baseArgs = "-ExecutionPolicy Bypass -WindowStyle Hidden -File `"$InstallDir\accusys-monitor.ps1`""

# ── Tarea 1: Actividad cada 5 minutos ──
$action = New-ScheduledTaskAction -Execute $ps -Argument $baseArgs
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 2)
$principal = New-ScheduledTaskPrincipal -UserId "BUILTIN\Users" -RunLevel Limited

Register-ScheduledTask -TaskName "Accusys Monitor - Actividad" -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force
Write-Host "✓ Tarea 'Accusys Monitor - Actividad' registrada (cada 5 min)" -ForegroundColor Green

# ── Tarea 2: Login ──
$actionLogin = New-ScheduledTaskAction -Execute $ps -Argument "$baseArgs -Sesion Login"
$triggerLogin = New-ScheduledTaskTrigger -AtLogOn
Register-ScheduledTask -TaskName "Accusys Monitor - Login" -Action $actionLogin -Trigger $triggerLogin -Settings $settings -Principal $principal -Force
Write-Host "✓ Tarea 'Accusys Monitor - Login' registrada (al iniciar sesión)" -ForegroundColor Green

# ── Tarea 3: Logout ──
# Nota: Windows no tiene un trigger nativo de logout en ScheduledTask.
# Se usa un evento del Event Viewer (Event ID 4647 = Logoff iniciado por usuario)
$xml = @"
<QueryList>
  <Query Id="0" Path="Security">
    <Select Path="Security">*[System[(EventID=4647)]]</Select>
  </Query>
</QueryList>
"@
$triggerLogout = New-ScheduledTaskTrigger -AtStartup # placeholder, se reemplaza abajo
$actionLogout = New-ScheduledTaskAction -Execute $ps -Argument "$baseArgs -Sesion Logout"

# Crear la tarea con trigger de evento
$taskDef = @"
<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <Triggers>
    <EventTrigger>
      <Subscription>&lt;QueryList&gt;&lt;Query Id="0" Path="Security"&gt;&lt;Select Path="Security"&gt;*[System[(EventID=4647)]]&lt;/Select&gt;&lt;/Query&gt;&lt;/QueryList&gt;</Subscription>
    </EventTrigger>
  </Triggers>
  <Actions>
    <Exec>
      <Command>$ps</Command>
      <Arguments>$baseArgs -Sesion Logout</Arguments>
    </Exec>
  </Actions>
  <Settings>
    <AllowStartIfOnBatteries>true</AllowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
  </Settings>
</Task>
"@

try {
    Register-ScheduledTask -TaskName "Accusys Monitor - Logout" -Xml $taskDef -Force
    Write-Host "✓ Tarea 'Accusys Monitor - Logout' registrada (al cerrar sesión)" -ForegroundColor Green
} catch {
    Write-Host "⚠ No se pudo registrar el trigger de logout automático. Se puede configurar manualmente." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  Accusys Monitor instalado correctamente" -ForegroundColor Cyan
Write-Host "  Logs en: $InstallDir\monitor.log" -ForegroundColor Gray
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
