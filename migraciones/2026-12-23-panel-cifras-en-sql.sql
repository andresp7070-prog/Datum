-- ============================================================
-- Panel de control: las cifras se suman en la base de datos (2026-12-23)
-- ============================================================
-- Por qué: Supabase corta en 1.000 filas por consulta SIN avisar. El Panel de control bajaba a la
-- pantalla todas las líneas de venta (con cualquier filtro), todas las ventas para la gráfica por
-- hora, las ventas con cliente y los detalles de nómina, y sumaba allá: con más de 1.000 filas las
-- cifras salían cortadas (en el banco de pruebas, enero mostraba $2,3 M cuando lo real fue $143,9 M).
--
-- Qué hace (solo agrega funciones de lectura; no toca ningún dato guardado):
--   1. panel_ventas()            -- ventas con cualquier filtro (período, día de la semana, producto,
--                                   categoría, hora, punto de venta): por día, por mes, por hora,
--                                   los 10 mejores productos / márgenes / categorías y los totales,
--                                   del período y del anterior (para la comparación).
--   2. panel_ventas_por_hora()   -- la gráfica por hora cuando NO hay ningún filtro (suma el monto
--                                   de cada venta, igual que antes).
--   3. panel_resumen_ventas()    -- ticket medio y promedio de productos por día (ventas, dinero,
--                                   unidades y días con venta de un período).
--   4. panel_clientes()          -- clientes del período, unidades y gasto, y cuántos son nuevos
--                                   y cuántos recurrentes (CRM en modo ventas).
--   5. panel_nomina()            -- sueldos, aportes y prestaciones por mes y por tipo, del período
--                                   y del anterior.
--   Las cinco hacen las MISMAS cuentas que hacía la pantalla (mismo criterio de ventas anuladas,
--   hora de Colombia, costo congelado en cada venta, nómina solo 'pagado'); lo único que cambia es
--   dónde se suman.
--   Solo pueden llamarlas quienes iniciaron sesión, y corren con los permisos de esa persona: cada
--   empresa ve solo lo suyo (igual que total_vendido_periodo() y resumen_ventas()).
--   Avisa a la API de Supabase para que vea las funciones nuevas.
--
-- Se puede correr dos veces sin problema. Correr primero en Datum-test-first y después en Datum
-- (producción). Al final hay una consulta de comprobación (solo lectura).
-- El código de la aplicación que usa las funciones se sube a main DESPUÉS de confirmar que esto
-- corrió en las dos bases.

-- ------------------------------------------------------------
-- 1. Ventas con filtros (todo el Panel de Ventas e Inventario)
-- ------------------------------------------------------------
-- p_desde / p_hasta: el período actual, en días de Colombia, ambos incluidos (null = sin límite).
-- p_desde_anterior / p_hasta_anterior: el período anterior, para la comparación (null = sin comparar).
-- p_dia_semana: 'Lunes' … 'Domingo'.  p_categoria: 'Sin categoría' = sin categoría (o sin producto
-- del catálogo).  p_hora: 0 a 23, hora de Colombia.  p_punto_venta_id = null suma todos los puntos.
-- Devuelve UN solo valor json (así el tope de 1.000 filas de la API no aplica).
drop function if exists panel_ventas(uuid, date, date, date, date, text, uuid, text, integer, uuid);
create or replace function panel_ventas(
  p_empresa_id uuid,
  p_desde date default null,
  p_hasta date default null,
  p_desde_anterior date default null,
  p_hasta_anterior date default null,
  p_dia_semana text default null,
  p_item_id uuid default null,
  p_categoria text default null,
  p_hora integer default null,
  p_punto_venta_id uuid default null
)
returns jsonb
language sql stable
as $$
  with ventas_base as (
    -- Las ventas (no anuladas) del rango que hace falta leer, con su día, su hora y su día de la
    -- semana en hora de Colombia, calculados UNA vez por venta (no por cada línea).
    select
      v.id as venta_id,
      l.dia,
      l.hora,
      case extract(dow from l.dia)::int
        when 0 then 'Domingo' when 1 then 'Lunes' when 2 then 'Martes'
        when 3 then 'Miércoles' when 4 then 'Jueves' when 5 then 'Viernes'
        when 6 then 'Sábado'
      end as dia_semana
    from ventas v
    cross join lateral (select v.fecha at time zone 'America/Bogota' as hora_local) t
    cross join lateral (select t.hora_local::date as dia, extract(hour from t.hora_local)::int as hora) l
    where v.empresa_id = p_empresa_id
      and not v.anulada
      and v.fecha >= coalesce(coalesce(p_desde_anterior, p_desde)::timestamp at time zone 'America/Bogota', '-infinity'::timestamptz)
      and v.fecha < coalesce((p_hasta + 1)::timestamp at time zone 'America/Bogota', 'infinity'::timestamptz)
      and (p_punto_venta_id is null or v.punto_venta_id = p_punto_venta_id)
  ),
  filtradas as (
    -- Una fila por línea de venta de esas ventas, con los filtros de hora, día de la semana,
    -- producto y categoría ya aplicados.
    select
      b.dia, b.dia_semana, b.hora,
      vi.item_id,
      i.nombre,
      i.categoria,
      vi.cantidad * vi.precio_unitario as ingresos,
      vi.cantidad * coalesce(vi.costo_unitario, 0) as costos
    from ventas_base b
    join ventas_items vi on vi.venta_id = b.venta_id
    left join inventario_items i on i.id = vi.item_id
    where (p_hora is null or b.hora = p_hora)
      and (p_dia_semana is null or b.dia_semana = p_dia_semana)
      and (p_item_id is null or vi.item_id = p_item_id)
      and (p_categoria is null or coalesce(i.categoria, 'Sin categoría') = p_categoria)
  ),
  actual as (
    select * from filtradas f
    where (p_desde is null or f.dia >= p_desde) and (p_hasta is null or f.dia <= p_hasta)
  ),
  anterior as (
    select * from filtradas f
    where p_desde_anterior is not null and p_hasta_anterior is not null
      and f.dia >= p_desde_anterior and f.dia <= p_hasta_anterior
  ),
  por_dia as (
    select a.dia, a.dia_semana,
           exists (select 1 from festivos fe where fe.fecha = a.dia) as es_festivo,
           sum(a.ingresos) as total
    from actual a
    group by a.dia, a.dia_semana
  ),
  por_mes as (
    select date_trunc('month', a.dia::timestamp)::date as mes,
           sum(a.ingresos) as ingresos,
           sum(a.ingresos - a.costos) as utilidad
    from actual a
    group by 1
  ),
  por_hora as (
    select a.hora, sum(a.ingresos) as total from actual a group by a.hora
  ),
  -- Solo las líneas que son de un producto del catálogo (las escritas a mano no entran aquí,
  -- igual que en la vista de utilidad por producto).
  productos as (
    select a.item_id, a.nombre, a.categoria,
           sum(a.ingresos) as ingresos,
           sum(a.ingresos - a.costos) as utilidad
    from actual a
    where a.item_id is not null
    group by a.item_id, a.nombre, a.categoria
  ),
  productos_m as (
    select p.*,
           case when p.ingresos > 0 then round(100.0 * p.utilidad / p.ingresos, 1) else 0 end as margen
    from productos p
  )
  select jsonb_build_object(
    'por_dia', coalesce((
      select jsonb_agg(jsonb_build_object(
        'dia', to_char(d.dia, 'YYYY-MM-DD'), 'dia_semana', d.dia_semana, 'es_festivo', d.es_festivo,
        'total', d.total) order by d.dia)
      from por_dia d), '[]'::jsonb),
    'por_mes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'mes', to_char(m.mes, 'YYYY-MM-DD'), 'ingresos', m.ingresos, 'utilidad', m.utilidad) order by m.mes)
      from por_mes m), '[]'::jsonb),
    'por_hora', (
      select jsonb_agg(coalesce(t.total, 0) order by h.h)
      from generate_series(0, 23) as h(h) left join por_hora t on t.hora = h.h),
    'top_ventas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', p.item_id, 'nombre', p.nombre, 'ingresos', p.ingresos, 'utilidad', p.utilidad,
        'margen', p.margen) order by p.ingresos desc, p.nombre)
      from (select * from productos_m where ingresos > 0 order by ingresos desc, nombre limit 10) p), '[]'::jsonb),
    'top_margen', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', p.item_id, 'nombre', p.nombre, 'ingresos', p.ingresos, 'utilidad', p.utilidad,
        'margen', p.margen) order by p.margen desc, p.nombre)
      from (select * from productos_m where ingresos > 0 order by margen desc, nombre limit 10) p), '[]'::jsonb),
    'top_categorias', coalesce((
      select jsonb_agg(jsonb_build_object('categoria', c.categoria, 'ingresos', c.ingresos) order by c.ingresos desc, c.categoria)
      from (
        select coalesce(p.categoria, 'Sin categoría') as categoria, sum(p.ingresos) as ingresos
        from productos p
        group by 1
        having sum(p.ingresos) > 0
        order by sum(p.ingresos) desc, 1
        limit 10) c), '[]'::jsonb),
    'actual', jsonb_build_object(
      'ingresos', coalesce((select sum(ingresos) from actual), 0),
      'utilidad', coalesce((select sum(ingresos - costos) from actual), 0),
      'ingresos_productos', coalesce((select sum(ingresos) from productos), 0),
      'utilidad_productos', coalesce((select sum(utilidad) from productos), 0)),
    'anterior', jsonb_build_object(
      'ingresos', coalesce((select sum(ingresos) from anterior), 0),
      'utilidad', coalesce((select sum(ingresos - costos) from anterior), 0),
      'ingresos_productos', coalesce((select sum(ingresos) from anterior where item_id is not null), 0),
      'utilidad_productos', coalesce((select sum(ingresos - costos) from anterior where item_id is not null), 0))
  );
$$;

-- ------------------------------------------------------------
-- 2. Ventas por hora del día, sin ningún filtro
-- ------------------------------------------------------------
-- Suma el monto de cada venta (no anulada) por hora de Colombia: igual que la gráfica de antes,
-- que bajaba todas las ventas para esto. A lo sumo 24 filas.
drop function if exists panel_ventas_por_hora(uuid);
create or replace function panel_ventas_por_hora(p_empresa_id uuid)
returns table (hora integer, total numeric)
language sql stable
as $$
  select extract(hour from v.fecha at time zone 'America/Bogota')::int, sum(v.monto)
  from ventas v
  where v.empresa_id = p_empresa_id
    and not v.anulada
  group by 1
  order by 1;
$$;

-- ------------------------------------------------------------
-- 3. Ticket medio y promedio de productos por día
-- ------------------------------------------------------------
-- De un período (días de Colombia, ambos incluidos; null = sin límite): cuántas ventas hubo, cuánto
-- dinero, cuántas unidades y en cuántos días distintos hubo ventas. La pantalla divide:
-- ticket medio = dinero / ventas; promedio por día = unidades / días. Usa vista_resumen_ventas (una
-- fila por venta no anulada), como antes.
drop function if exists panel_resumen_ventas(uuid, date, date);
create or replace function panel_resumen_ventas(
  p_empresa_id uuid,
  p_desde date default null,
  p_hasta date default null
)
returns table (ventas bigint, vendido numeric, unidades numeric, dias bigint)
language sql stable
as $$
  select
    count(*),
    coalesce(sum(r.monto), 0),
    coalesce(sum(r.unidades_totales), 0),
    count(distinct dia_colombia(r.fecha))
  from vista_resumen_ventas r
  where r.empresa_id = p_empresa_id
    and (p_desde is null or r.fecha >= (p_desde::timestamp at time zone 'America/Bogota'))
    and (p_hasta is null or r.fecha < ((p_hasta + 1)::timestamp at time zone 'America/Bogota'));
$$;

-- ------------------------------------------------------------
-- 4. Clientes del período (CRM en modo ventas)
-- ------------------------------------------------------------
-- Clientes distintos con compras en el período, sus unidades y su gasto (solo ventas con cliente),
-- y cuántos son NUEVOS (su primera compra de siempre cae dentro del período) y cuántos
-- RECURRENTES (ya habían comprado antes). Antes la pantalla bajaba todas las ventas del período y
-- después pedía los perfiles de todos esos clientes en una sola dirección de internet (con unos
-- cientos de clientes la dirección se hacía demasiado larga y fallaba).
drop function if exists panel_clientes(uuid, date, date);
create or replace function panel_clientes(
  p_empresa_id uuid,
  p_desde date,
  p_hasta date
)
returns table (clientes bigint, unidades numeric, monto numeric, nuevos bigint, recurrentes bigint)
language sql stable
as $$
  with ventas_periodo as (
    select r.contacto_id, r.monto, r.unidades_totales
    from vista_resumen_ventas r
    where r.empresa_id = p_empresa_id
      and r.contacto_id is not null
      and r.fecha >= (p_desde::timestamp at time zone 'America/Bogota')
      and r.fecha < ((p_hasta + 1)::timestamp at time zone 'America/Bogota')
  ),
  del_periodo as (select distinct contacto_id from ventas_periodo),
  primera as (
    select v.contacto_id, min(v.fecha) as primera_compra
    from ventas v
    where v.empresa_id = p_empresa_id
      and not v.anulada
      and v.contacto_id in (select contacto_id from del_periodo)
    group by v.contacto_id
  )
  select
    (select count(*) from del_periodo),
    coalesce((select sum(unidades_totales) from ventas_periodo), 0),
    coalesce((select sum(monto) from ventas_periodo), 0),
    count(*) filter (where dia_colombia(primera_compra) >= p_desde),
    count(*) filter (where dia_colombia(primera_compra) < p_desde)
  from primera;
$$;

-- ------------------------------------------------------------
-- 5. Nómina del período
-- ------------------------------------------------------------
-- Solo períodos de nómina ya 'pagado' (criterio de caja, igual que marcar_nomina_pagada()), por fecha
-- de pago. p_desde / p_hasta: el período actual (null = todo); p_desde_anterior / p_hasta_anterior:
-- el anterior, solo para comparar. Devuelve un solo valor json: por mes (sueldos, aportes,
-- prestaciones = cesantías + intereses + prima), el desglose de aportes por tipo y los totales.
drop function if exists panel_nomina(uuid, date, date, date, date);
create or replace function panel_nomina(
  p_empresa_id uuid,
  p_desde date default null,
  p_hasta date default null,
  p_desde_anterior date default null,
  p_hasta_anterior date default null
)
returns jsonb
language sql stable
as $$
  with detalles as (
    select
      p.fecha_pago,
      coalesce(d.neto_pagado, 0) as sueldos,
      coalesce(d.total_aportes_patronales, 0) as aportes,
      coalesce(d.provision_cesantias, 0) + coalesce(d.provision_intereses_cesantias, 0) + coalesce(d.provision_prima, 0) as prestaciones,
      coalesce(d.aporte_pension_patronal, 0) as pension,
      coalesce(d.aporte_arl, 0) as arl,
      coalesce(d.aporte_caja_compensacion, 0) as caja,
      coalesce(d.aporte_salud_patronal, 0) as salud,
      coalesce(d.aporte_icbf, 0) + coalesce(d.aporte_sena, 0) as icbf_sena
    from nomina_periodos p
    join nomina_detalles d on d.periodo_id = p.id
    where p.empresa_id = p_empresa_id
      and p.estado = 'pagado'
  ),
  actual as (
    select * from detalles
    where (p_desde is null or fecha_pago >= p_desde) and (p_hasta is null or fecha_pago <= p_hasta)
  ),
  anterior as (
    select * from detalles
    where p_desde_anterior is not null and p_hasta_anterior is not null
      and fecha_pago >= p_desde_anterior and fecha_pago <= p_hasta_anterior
  )
  select jsonb_build_object(
    'por_mes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'mes', m.mes, 'sueldos', m.sueldos, 'aportes', m.aportes, 'prestaciones', m.prestaciones) order by m.mes)
      from (
        select to_char(a.fecha_pago, 'YYYY-MM') as mes,
               sum(a.sueldos) as sueldos, sum(a.aportes) as aportes, sum(a.prestaciones) as prestaciones
        from actual a
        group by 1) m), '[]'::jsonb),
    'tipos', jsonb_build_object(
      'pension', coalesce((select sum(pension) from actual), 0),
      'arl', coalesce((select sum(arl) from actual), 0),
      'caja', coalesce((select sum(caja) from actual), 0),
      'salud', coalesce((select sum(salud) from actual), 0),
      'icbf_sena', coalesce((select sum(icbf_sena) from actual), 0)),
    'actual', jsonb_build_object(
      'sueldos', coalesce((select sum(sueldos) from actual), 0),
      'aportes', coalesce((select sum(aportes) from actual), 0),
      'prestaciones', coalesce((select sum(prestaciones) from actual), 0)),
    'anterior', jsonb_build_object(
      'sueldos', coalesce((select sum(sueldos) from anterior), 0),
      'aportes', coalesce((select sum(aportes) from anterior), 0),
      'prestaciones', coalesce((select sum(prestaciones) from anterior), 0))
  );
$$;

-- ------------------------------------------------------------
-- 6. Solo para quien inició sesión (igual que las tablas, que ya exigen sesión)
-- ------------------------------------------------------------
revoke execute on function panel_ventas(uuid, date, date, date, date, text, uuid, text, integer, uuid) from public, anon;
grant execute on function panel_ventas(uuid, date, date, date, date, text, uuid, text, integer, uuid) to authenticated;
revoke execute on function panel_ventas_por_hora(uuid) from public, anon;
grant execute on function panel_ventas_por_hora(uuid) to authenticated;
revoke execute on function panel_resumen_ventas(uuid, date, date) from public, anon;
grant execute on function panel_resumen_ventas(uuid, date, date) to authenticated;
revoke execute on function panel_clientes(uuid, date, date) from public, anon;
grant execute on function panel_clientes(uuid, date, date) to authenticated;
revoke execute on function panel_nomina(uuid, date, date, date, date) from public, anon;
grant execute on function panel_nomina(uuid, date, date, date, date) to authenticated;

-- ------------------------------------------------------------
-- 7. Que la API de Supabase vea las funciones nuevas
-- ------------------------------------------------------------
notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- 8. Comprobación final (solo lectura). Debe dar:
--    funciones = 5 | authenticated_puede = 5 | anon_puede = 0 | prueba_vacia = 0|0|0|0|0
-- ------------------------------------------------------------
select
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('panel_ventas', 'panel_ventas_por_hora', 'panel_resumen_ventas', 'panel_clientes', 'panel_nomina')) as funciones,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('panel_ventas', 'panel_ventas_por_hora', 'panel_resumen_ventas', 'panel_clientes', 'panel_nomina')
      and has_function_privilege('authenticated', oid, 'execute')) as authenticated_puede,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('panel_ventas', 'panel_ventas_por_hora', 'panel_resumen_ventas', 'panel_clientes', 'panel_nomina')
      and has_function_privilege('anon', oid, 'execute')) as anon_puede,
  (select (panel_ventas('00000000-0000-0000-0000-000000000000'::uuid) -> 'actual' ->> 'ingresos')
          || '|' || (select count(*) from panel_ventas_por_hora('00000000-0000-0000-0000-000000000000'::uuid))
          || '|' || (select ventas from panel_resumen_ventas('00000000-0000-0000-0000-000000000000'::uuid))
          || '|' || (select clientes from panel_clientes('00000000-0000-0000-0000-000000000000'::uuid, current_date, current_date))
          || '|' || (panel_nomina('00000000-0000-0000-0000-000000000000'::uuid) -> 'actual' ->> 'sueldos')) as prueba_vacia;
