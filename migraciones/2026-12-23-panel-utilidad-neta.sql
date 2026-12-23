-- ⚠️ NOTA POSTERIOR (2026-12-23): este script ya se corrió en las dos bases, pero la función que crea
-- (panel_utilidad_neta) quedó SIN USO: el mismo día Andrés decidió que el Panel de control no muestra
-- utilidad neta (la tarjeta pasó a «Total ventas»; la utilidad neta se ve en Estado de P y G). Pendiente
-- de borrar con el próximo SQL: drop function if exists panel_utilidad_neta(uuid, date, date, uuid);
-- (ver docs/modulos/panel-de-control/pendientes.md). Lo que sigue es lo que se corrió, sin cambios.
-- ============================================================
-- Panel de control: «Utilidad neta del período» siempre es la utilidad NETA (2026-12-23)
-- ============================================================
-- Por qué: la tarjeta «Utilidad neta del período» y las barras de utilidad de «Rendimiento por mes» del
-- Panel mostraban la utilidad NETA (con gastos) cuando no había ningún filtro, pero solo el margen bruto
-- (ventas menos el costo de lo vendido, SIN gastos) en cuanto había cualquier filtro, y las dos se llamaban
-- igual. Decidido por Andrés (2026-12-23): debe ser siempre la utilidad neta del período elegido.
--
-- Qué hace (solo agrega UNA función de lectura; no toca ningún dato guardado ni las cinco funciones
-- panel_* del script anterior):
--   panel_utilidad_neta(empresa, desde, hasta, punto) -- por cada mes del rango: ventas, costo de lo
--                                   vendido, otros ingresos, gastos y la utilidad neta. Es la MISMA cuenta
--                                   de vista_estado_resultados (Estado de P y G) y de utilidad_neta_mes()
--                                   (Resumen): ventas (no anuladas) - costo + otros ingresos - gastos; solo
--                                   que sobre un rango de días de Colombia (ambos incluidos) en vez de meses
--                                   completos. Un mes que el rango toma a medias solo cuenta los días del
--                                   rango. desde / hasta en null = sin límite de ese lado. punto = null suma
--                                   todos los puntos de venta; con un punto, solo sus ventas y sus
--                                   movimientos (los gastos generales sin punto no entran, igual que en la vista).
--   Solo pueden llamarla quienes iniciaron sesión, y corre con los permisos de esa persona: cada empresa
--   ve solo lo suyo (igual que las otras funciones del Panel).
--   Avisa a la API de Supabase para que vea la función nueva.
--
-- Se puede correr dos veces sin problema. Correr primero en Datum-test-first y después en Datum
-- (producción). Al final hay una consulta de comprobación (solo lectura).
-- El código de la aplicación que usa la función se sube a main DESPUÉS de confirmar que esto corrió en
-- las dos bases.

drop function if exists panel_utilidad_neta(uuid, date, date, uuid);
create or replace function panel_utilidad_neta(
  p_empresa_id uuid,
  p_desde date default null,
  p_hasta date default null,
  p_punto_venta_id uuid default null
)
returns table (
  mes date,
  ventas numeric,
  costo numeric,
  otros_ingresos numeric,
  gastos numeric,
  utilidad numeric
)
language sql stable
as $$
  with ventas_rango as (
    -- Las ventas (no anuladas) del rango, con su mes en hora de Colombia.
    select v.id, v.monto,
           date_trunc('month', v.fecha at time zone 'America/Bogota')::date as mes
    from ventas v
    where v.empresa_id = p_empresa_id
      and not v.anulada
      and (p_punto_venta_id is null or v.punto_venta_id = p_punto_venta_id)
      and (p_desde is null or v.fecha >= (p_desde::timestamp at time zone 'America/Bogota'))
      and (p_hasta is null or v.fecha < ((p_hasta + 1)::timestamp at time zone 'America/Bogota'))
  ),
  ventas_por_mes as (
    select mes, sum(monto) as ventas from ventas_rango group by mes
  ),
  costo_por_mes as (
    -- Costo congelado en cada línea al vender (igual que la vista de Estado de P y G).
    select r.mes, sum(vi.cantidad * coalesce(vi.costo_unitario, 0)) as costo
    from ventas_rango r
    join ventas_items vi on vi.venta_id = r.id
    group by r.mes
  ),
  movimientos_por_mes as (
    -- Otros ingresos y gastos del negocio (finanzas_movimientos), por el día en que ocurrieron.
    select date_trunc('month', f.fecha::timestamp)::date as mes,
           sum(case when f.tipo = 'ingreso' then f.monto else 0 end) as otros_ingresos,
           sum(case when f.tipo = 'gasto' then f.monto else 0 end) as gastos
    from finanzas_movimientos f
    where f.empresa_id = p_empresa_id
      and f.fecha is not null
      and (p_punto_venta_id is null or f.punto_venta_id = p_punto_venta_id)
      and (p_desde is null or f.fecha >= p_desde)
      and (p_hasta is null or f.fecha <= p_hasta)
    group by 1
  ),
  meses as (
    select mes from ventas_por_mes
    union
    select mes from movimientos_por_mes
  )
  select m.mes,
         coalesce(vm.ventas, 0),
         coalesce(cm.costo, 0),
         coalesce(mv.otros_ingresos, 0),
         coalesce(mv.gastos, 0),
         coalesce(vm.ventas, 0) - coalesce(cm.costo, 0) + coalesce(mv.otros_ingresos, 0) - coalesce(mv.gastos, 0)
  from meses m
  left join ventas_por_mes vm on vm.mes = m.mes
  left join costo_por_mes cm on cm.mes = m.mes
  left join movimientos_por_mes mv on mv.mes = m.mes
  order by m.mes;
$$;

-- Solo para quien inició sesión (igual que las tablas, que ya exigen sesión).
revoke execute on function panel_utilidad_neta(uuid, date, date, uuid) from public, anon;
grant execute on function panel_utilidad_neta(uuid, date, date, uuid) to authenticated;

-- Que la API de Supabase vea la función nueva.
notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- Comprobación final (solo lectura). Debe dar:
--    funciones = 1 | authenticated_puede = 1 | anon_puede = 0 | prueba_vacia = 0
-- ------------------------------------------------------------
select
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_utilidad_neta') as funciones,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_utilidad_neta'
      and has_function_privilege('authenticated', oid, 'execute')) as authenticated_puede,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_utilidad_neta'
      and has_function_privilege('anon', oid, 'execute')) as anon_puede,
  (select count(*) from panel_utilidad_neta('00000000-0000-0000-0000-000000000000'::uuid)) as prueba_vacia;
