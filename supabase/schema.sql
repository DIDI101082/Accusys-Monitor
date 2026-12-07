-- =============================================================================
-- Accusys Monitor — Esquema de base de datos
-- Ejecutar en Supabase SQL Editor
-- =============================================================================

-- Usuarios sincronizados desde Active Directory
create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  sam_account_name text unique not null,          -- LOGIN de AD
  nombre text not null,
  email text,
  cargo text,                                      -- title en AD
  departamento text,                               -- department en AD
  oficina text,                                    -- physicalDeliveryOfficeName
  habilitado boolean default true,                 -- userAccountControl
  ultimo_logon timestamptz,                        -- lastLogon de AD
  dn text,                                         -- distinguishedName completo
  foto_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Sesiones de PC (login/logout reportados por el agente)
create table if not exists sesiones (
  id bigint generated always as identity primary key,
  usuario_id uuid references usuarios(id) on delete cascade,
  hostname text not null,                          -- nombre del equipo
  ip text,
  inicio timestamptz not null,
  fin timestamptz,
  duracion_min int generated always as (
    case when fin is not null then extract(epoch from (fin - inicio))::int / 60 end
  ) stored,
  created_at timestamptz default now()
);
create index if not exists idx_sesiones_usuario on sesiones(usuario_id, inicio desc);

-- Actividad de aplicaciones (ventana activa cada 5 min)
create table if not exists actividad_apps (
  id bigint generated always as identity primary key,
  usuario_id uuid references usuarios(id) on delete cascade,
  hostname text not null,
  proceso text not null,                           -- nombre del .exe
  titulo text,                                     -- título de la ventana
  categoria text,                                  -- Office, Navegador, Desarrollo, Otro...
  inicio timestamptz not null,
  duracion_min int default 5,
  idle boolean default false,                      -- si estaba inactivo (AFK)
  created_at timestamptz default now()
);
create index if not exists idx_actividad_usuario on actividad_apps(usuario_id, inicio desc);
create index if not exists idx_actividad_proceso on actividad_apps(proceso);

-- Navegación web (URLs visitadas, reportadas por el agente)
create table if not exists actividad_web (
  id bigint generated always as identity primary key,
  usuario_id uuid references usuarios(id) on delete cascade,
  hostname text not null,
  url text,
  dominio text not null,                           -- dominio extraído
  titulo text,
  inicio timestamptz not null,
  duracion_min int default 1,
  created_at timestamptz default now()
);
create index if not exists idx_web_usuario on actividad_web(usuario_id, inicio desc);
create index if not exists idx_web_dominio on actividad_web(dominio);

-- Eventos de Active Directory (bloqueos, logins fallidos, cambios)
create table if not exists eventos_ad (
  id bigint generated always as identity primary key,
  usuario_id uuid references usuarios(id) on delete set null,
  sam_account_name text,
  tipo text not null,                              -- LOGIN, LOGOUT, LOCKOUT, FAILED_LOGIN, PASSWORD_RESET, GROUP_CHANGE
  detalle text,                                    -- descripción extra
  origen text,                                     -- IP o equipo desde donde se originó
  event_id int,                                    -- Event ID de Windows (4624, 4625, 4740, etc.)
  timestamp timestamptz not null,
  created_at timestamptz default now()
);
create index if not exists idx_eventos_usuario on eventos_ad(usuario_id, timestamp desc);
create index if not exists idx_eventos_tipo on eventos_ad(tipo, timestamp desc);

-- Categorías de apps (para clasificar automáticamente)
create table if not exists categorias_apps (
  id int generated always as identity primary key,
  patron text not null,                            -- regex o nombre del proceso
  categoria text not null,                         -- Office, Navegador, Desarrollo, Comunicación, etc.
  descripcion text
);

-- Semilla de categorías
insert into categorias_apps (patron, categoria, descripcion) values
  ('WINWORD', 'Office', 'Microsoft Word'),
  ('EXCEL', 'Office', 'Microsoft Excel'),
  ('POWERPNT', 'Office', 'Microsoft PowerPoint'),
  ('OUTLOOK', 'Office', 'Microsoft Outlook'),
  ('ONENOTE', 'Office', 'Microsoft OneNote'),
  ('Teams', 'Comunicación', 'Microsoft Teams'),
  ('Slack', 'Comunicación', 'Slack'),
  ('chrome', 'Navegador', 'Google Chrome'),
  ('msedge', 'Navegador', 'Microsoft Edge'),
  ('firefox', 'Navegador', 'Mozilla Firefox'),
  ('Code', 'Desarrollo', 'Visual Studio Code'),
  ('devenv', 'Desarrollo', 'Visual Studio'),
  ('idea64', 'Desarrollo', 'IntelliJ IDEA'),
  ('WindowsTerminal', 'Desarrollo', 'Windows Terminal'),
  ('explorer', 'Sistema', 'Explorador de archivos'),
  ('mstsc', 'Remoto', 'Escritorio remoto (RDP)'),
  ('putty', 'Remoto', 'PuTTY SSH'),
  ('filezilla', 'Remoto', 'FileZilla FTP')
on conflict do nothing;

-- Vista: resumen diario por usuario
create or replace view resumen_diario as
select
  u.id as usuario_id,
  u.nombre,
  u.departamento,
  date(a.inicio at time zone 'America/Buenos_Aires') as fecha,
  count(distinct a.id) as registros,
  sum(a.duracion_min) filter (where not a.idle) as minutos_activos,
  sum(a.duracion_min) filter (where a.idle) as minutos_idle,
  count(distinct a.proceso) as apps_distintas
from usuarios u
join actividad_apps a on a.usuario_id = u.id
group by u.id, u.nombre, u.departamento, date(a.inicio at time zone 'America/Buenos_Aires');

-- Vista: horas por categoría por usuario
create or replace view horas_por_categoria as
select
  u.id as usuario_id,
  u.nombre,
  date(a.inicio at time zone 'America/Buenos_Aires') as fecha,
  coalesce(a.categoria, 'Otro') as categoria,
  round(sum(a.duracion_min) / 60.0, 1) as horas
from usuarios u
join actividad_apps a on a.usuario_id = u.id
where not a.idle
group by u.id, u.nombre, date(a.inicio at time zone 'America/Buenos_Aires'), a.categoria;

-- RLS
alter table usuarios enable row level security;
alter table sesiones enable row level security;
alter table actividad_apps enable row level security;
alter table actividad_web enable row level security;
alter table eventos_ad enable row level security;
alter table categorias_apps enable row level security;

-- Política: usuarios autenticados pueden ver todo (es una herramienta de gestión)
create policy "Lectura autenticados" on usuarios for select to authenticated using (true);
create policy "Lectura autenticados" on sesiones for select to authenticated using (true);
create policy "Lectura autenticados" on actividad_apps for select to authenticated using (true);
create policy "Lectura autenticados" on actividad_web for select to authenticated using (true);
create policy "Lectura autenticados" on eventos_ad for select to authenticated using (true);
create policy "Lectura autenticados" on categorias_apps for select to authenticated using (true);

-- El service role (usado por la API y el agente) puede insertar/actualizar
create policy "Escritura service" on usuarios for all to service_role using (true);
create policy "Escritura service" on sesiones for all to service_role using (true);
create policy "Escritura service" on actividad_apps for all to service_role using (true);
create policy "Escritura service" on actividad_web for all to service_role using (true);
create policy "Escritura service" on eventos_ad for all to service_role using (true);
create policy "Escritura service" on categorias_apps for all to service_role using (true);
