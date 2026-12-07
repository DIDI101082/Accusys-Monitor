<#
.SYNOPSIS
  Accusys Monitor — Agente de monitoreo de actividad
.DESCRIPTION
  Script que se ejecuta como tarea programada en cada PC.
  Cada 5 minutos reporta:
    - Aplicación activa (ventana en primer plano)
    - Tiempo idle (inactividad del teclado/mouse)
    - Estado de la sesión (login/logout)
  Los datos se envían a la API de Accusys Monitor.
.NOTES
  Desplegar via GPO como tarea programada.
  Requiere PowerShell 5.1+ (incluido en Windows 10/11).
#>

# ══════════════════════════════════════════════════════════════════════════════
# CONFIGURACIÓN — Ajustar según el entorno
# ══════════════════════════════════════════════════════════════════════════════
$Config = @{
    ApiUrl     = "https://monitor.accusys.com.ar/api/agente"   # URL de la API
    ApiSecret  = "CAMBIAR-POR-AGENT_SECRET"                     # Debe coincidir con AGENT_SECRET en Vercel
    Intervalo  = 300                                             # Segundos entre reportes (5 min)
    LogPath    = "$env:ProgramData\AccusysMonitor\monitor.log"
    MaxLogSize = 5MB
}

# ══════════════════════════════════════════════════════════════════════════════
# FUNCIONES AUXILIARES
# ══════════════════════════════════════════════════════════════════════════════

# Obtener tiempo idle (segundos sin actividad de teclado/mouse)
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class IdleTime {
    [StructLayout(LayoutKind.Sequential)]
    struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }

    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);
    [DllImport("kernel32.dll")] static extern uint GetTickCount();

    public static int GetIdleSeconds() {
        LASTINPUTINFO lii = new LASTINPUTINFO();
        lii.cbSize = (uint)Marshal.SizeOf(typeof(LASTINPUTINFO));
        GetLastInputInfo(ref lii);
        return (int)((GetTickCount() - lii.dwTime) / 1000);
    }
}
"@ -ErrorAction SilentlyContinue

# Obtener la ventana activa
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class ActiveWindow {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    public static string GetTitle() {
        IntPtr h = GetForegroundWindow();
        StringBuilder sb = new StringBuilder(256);
        GetWindowText(h, sb, 256);
        return sb.ToString();
    }
    public static uint GetProcessId() {
        IntPtr h = GetForegroundWindow();
        uint pid;
        GetWindowThreadProcessId(h, out pid);
        return pid;
    }
}
"@ -ErrorAction SilentlyContinue

function Write-Log {
    param([string]$Msg)
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$ts] $Msg"
    $dir = Split-Path $Config.LogPath
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    # Rotar log si supera el límite
    if ((Test-Path $Config.LogPath) -and (Get-Item $Config.LogPath).Length -gt $Config.MaxLogSize) {
        Move-Item $Config.LogPath "$($Config.LogPath).old" -Force
    }
    Add-Content -Path $Config.LogPath -Value $line -Encoding UTF8
}

function Get-AppActiva {
    try {
        $titulo = [ActiveWindow]::GetTitle()
        $pid = [ActiveWindow]::GetProcessId()
        $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
        $idle = [IdleTime]::GetIdleSeconds()

        return @{
            proceso = if ($proc) { $proc.ProcessName } else { "desconocido" }
            titulo  = if ($titulo) { $titulo.Substring(0, [Math]::Min($titulo.Length, 200)) } else { "" }
            idle    = ($idle -gt 300)  # Más de 5 min sin actividad = idle
            idle_s  = $idle
        }
    } catch {
        Write-Log "Error obteniendo app activa: $_"
        return @{ proceso = "error"; titulo = ""; idle = $true; idle_s = 0 }
    }
}

function Send-Reporte {
    param([hashtable]$Datos)
    try {
        $json = $Datos | ConvertTo-Json -Compress -Depth 5
        $headers = @{
            "Content-Type"  = "application/json"
            "Authorization" = "Bearer $($Config.ApiSecret)"
        }
        $response = Invoke-RestMethod -Uri $Config.ApiUrl -Method POST -Body $json -Headers $headers -TimeoutSec 15
        return $true
    } catch {
        Write-Log "Error enviando reporte: $_"
        return $false
    }
}

# ══════════════════════════════════════════════════════════════════════════════
# REPORTE PRINCIPAL
# ══════════════════════════════════════════════════════════════════════════════

function Invoke-Reporte {
    $app = Get-AppActiva
    $usuario = $env:USERNAME
    $hostname = $env:COMPUTERNAME
    $ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch "Loopback" -and $_.IPAddress -ne "127.0.0.1" } | Select-Object -First 1).IPAddress

    $datos = @{
        tipo     = "actividad"
        usuario  = $usuario
        hostname = $hostname
        ip       = $ip
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
        app      = @{
            proceso = $app.proceso
            titulo  = $app.titulo
            idle    = $app.idle
            idle_s  = $app.idle_s
        }
    }

    $ok = Send-Reporte -Datos $datos
    if ($ok) {
        Write-Log "OK: $usuario@$hostname — $($app.proceso) $(if($app.idle){'[IDLE]'}else{''}) — $($app.titulo)"
    }
}

function Send-EventoSesion {
    param([string]$Tipo) # LOGIN o LOGOUT
    $datos = @{
        tipo     = "sesion"
        evento   = $Tipo
        usuario  = $env:USERNAME
        hostname = $env:COMPUTERNAME
        ip       = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch "Loopback" -and $_.IPAddress -ne "127.0.0.1" } | Select-Object -First 1).IPAddress
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    }
    Send-Reporte -Datos $datos | Out-Null
    Write-Log "$Tipo — $($env:USERNAME)@$($env:COMPUTERNAME)"
}

# ══════════════════════════════════════════════════════════════════════════════
# EJECUCIÓN
# ══════════════════════════════════════════════════════════════════════════════

# Si se ejecuta con -Sesion Login o -Sesion Logout, reportar evento
param([string]$Sesion)

if ($Sesion -eq "Login") {
    Send-EventoSesion -Tipo "LOGIN"
    exit
}
if ($Sesion -eq "Logout") {
    Send-EventoSesion -Tipo "LOGOUT"
    exit
}

# Ejecución normal: reportar actividad actual
Write-Log "Iniciando reporte de actividad..."
Invoke-Reporte
Write-Log "Fin del reporte."
