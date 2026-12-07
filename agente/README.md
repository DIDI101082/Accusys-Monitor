# Accusys Monitor — Agente PowerShell

## Qué hace
- **Cada 5 minutos** reporta la aplicación activa (ventana en primer plano) y si el usuario está idle
- **Al iniciar sesión** envía un evento LOGIN
- **Al cerrar sesión** envía un evento LOGOUT

## Instalación

### Manual (una PC)
1. Editar `accusys-monitor.ps1` y configurar `$Config.ApiUrl` y `$Config.ApiSecret`
2. Ejecutar `instalar.ps1` como administrador

### Via GPO (todas las PCs)
1. Copiar la carpeta `agente` a un share accesible (ej: `\\dc01\netlogon\AccusysMonitor\`)
2. Editar `accusys-monitor.ps1` con la URL y clave correctas
3. Crear una GPO:
   - **Computer Configuration → Preferences → Scheduled Tasks**
   - Crear tarea "Accusys Monitor - Actividad":
     - Trigger: repetir cada 5 minutos
     - Action: `powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden -File "\\dc01\netlogon\AccusysMonitor\accusys-monitor.ps1"`
   - Crear tarea "Accusys Monitor - Login":
     - Trigger: at logon
     - Action: agregar `-Sesion Login` al comando
   - Crear tarea "Accusys Monitor - Logout":
     - Trigger: on event (Security log, Event ID 4647)
     - Action: agregar `-Sesion Logout` al comando

## Logs
Los logs se guardan en `C:\ProgramData\AccusysMonitor\monitor.log` (máx 5MB, se rota automáticamente).

## Requisitos
- PowerShell 5.1+ (incluido en Windows 10/11)
- Acceso HTTPS saliente hacia la URL de la API
