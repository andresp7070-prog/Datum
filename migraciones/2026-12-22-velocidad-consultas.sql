-- ============================================================
-- Consultas más rápidas con mucho volumen (2026-12-22)
-- ============================================================
-- Qué hace (todo en la base de datos, sin tocar ningún dato guardado):
--   1. Apaga el "JIT" de Postgres para la API. El JIT compila cada consulta antes de
--      correrla; en las consultas largas de la app (Historial de Ventas, Devoluciones)
--      compilar tardaba ~1 segundo para una consulta que corre en ~20 milisegundos.
--   2. Un índice para las promociones (ventas_items por promoción): sin él, ver el detalle
--      de UNA promoción recorría todas las líneas de venta de todas las empresas.
--   3. Tres vistas reescritas con EXACTAMENTE las mismas columnas y los mismos resultados:
--        · vista_calificacion_clientes (estrellas del directorio del CRM): ya no calcula por
--          dentro el producto más barato/caro/comprado, que nunca usaba. ~3 veces más rápida.
--        · vista_perfil_cliente (ficha de un cliente): ahora el filtro por cliente baja hasta
--          las ventas de ESE cliente, en vez de calcular el perfil de todos y filtrar al final.
--          Además, cuando dos productos empatan (mismo precio o mismas unidades), siempre sale
--          el primero por orden alfabético; antes salía uno al azar.
--        · vista_efectividad_promociones (detalle de una promoción): compara las fechas de la
--          campaña contra la hora de cada venta usando el índice, no día por día.
--   4. Dos funciones nuevas para la pantalla de Resumen: resumen_ventas() (ventas de hoy,
--      del mes y promedio diario) y utilidad_neta_mes(). Suman en la base de datos, así el
--      Resumen ya no baja TODAS las ventas de la empresa (Supabase corta en 1.000 filas sin
--      avisar, y el Resumen quedaba con cifras de un pedazo de las ventas).
--   5. Avisa a la API de Supabase para que vea las funciones nuevas.
--
-- Se puede correr dos veces sin problema. Correr primero en Datum-test-first y después en
-- Datum (producción). Al final hay una consulta de comprobación (solo lectura).
-- El código de la aplicación que usa las dos funciones nuevas se sube DESPUÉS de confirmar
-- que esto corrió en las dos bases.

-- ------------------------------------------------------------
-- 1. JIT apagado para los roles que usa la API
-- ------------------------------------------------------------
do $$
declare
  rol text;
begin
  foreach rol in array array['authenticator', 'authenticated', 'anon'] loop
    begin
      execute format('alter role %I set jit = off', rol);
    exception when others then
      raise notice 'No se pudo apagar el JIT para el rol %: %', rol, sqlerrm;
    end;
  end loop;
end $$;

-- ------------------------------------------------------------
-- 2. Índice de promociones (parcial: solo las líneas que usaron una promoción)
-- ------------------------------------------------------------
create index if not exists ventas_items_promocion_id_idx
  on ventas_items (promocion_id)
  where promocion_id is not null;

-- ------------------------------------------------------------
-- 3. Vistas (mismas columnas, mismos tipos, mismos resultados)
-- OJO: 'create or replace view' borra las opciones de la vista — por eso cada una
-- vuelve a ponerse su 'security_invoker' justo debajo.
-- ------------------------------------------------------------
create or replace view vista_perfil_cliente as
with agregados as (
  select
    c.id as contacto_id,
    c.empresa_id,
    count(v.id) as total_compras,
    sum(v.monto) as inversion_total,
    round(avg(v.monto), 0) as ticket_medio,
    min(v.fecha) as primera_compra,
    max(v.fecha) as ultima_compra,
    case
      when count(v.id) > 1
      then round(extract(epoch from (max(v.fecha) - min(v.fecha))) / 86400.0 / (count(v.id) - 1), 1)
      else null
    end as dias_promedio_entre_compras
  from crm_contactos c
  join ventas v on v.contacto_id = c.id
  where not v.anulada
  group by c.id, c.empresa_id
),
-- "not materialized": que el filtro por cliente (contacto_id = ...) baje hasta aquí
-- adentro, en vez de calcular los productos de TODOS los clientes y filtrar al final.
items_cliente as not materialized (
  select
    v.contacto_id,
    vi.precio_unitario,
    i.nombre as producto_nombre,
    row_number() over (partition by v.contacto_id order by vi.precio_unitario asc, i.nombre asc) as rn_barato,
    row_number() over (partition by v.contacto_id order by vi.precio_unitario desc, i.nombre asc) as rn_caro
  from ventas v
  join ventas_items vi on vi.venta_id = v.id
  join inventario_items i on i.id = vi.item_id
  where v.contacto_id is not null and not v.anulada
),
items_frecuentes as not materialized (
  select
    contacto_id,
    producto_nombre,
    unidades,
    row_number() over (partition by contacto_id order by unidades desc, producto_nombre asc) as rn_frecuente
  from (
    select v.contacto_id, i.nombre as producto_nombre, sum(vi.cantidad) as unidades
    from ventas v
    join ventas_items vi on vi.venta_id = v.id
    join inventario_items i on i.id = vi.item_id
    where v.contacto_id is not null and not v.anulada
    group by v.contacto_id, i.nombre
  ) sub
),
-- Total de unidades compradas (todos los productos, no solo el más comprado).
unidades_totales as not materialized (
  select v.contacto_id, sum(vi.cantidad) as unidades_totales
  from ventas v
  join ventas_items vi on vi.venta_id = v.id
  where v.contacto_id is not null and not v.anulada
  group by v.contacto_id
)
select
  a.contacto_id,
  a.empresa_id,
  a.total_compras,
  a.inversion_total,
  a.ticket_medio,
  a.primera_compra,
  a.ultima_compra,
  a.dias_promedio_entre_compras,
  barato.producto_nombre as producto_mas_economico,
  barato.precio_unitario as precio_mas_economico,
  caro.producto_nombre as producto_mas_costoso,
  caro.precio_unitario as precio_mas_costoso,
  frecuente.producto_nombre as producto_mas_comprado,
  frecuente.unidades as unidades_producto_mas_comprado,
  coalesce(ut.unidades_totales, 0) as unidades_totales
from agregados a
left join (select * from items_cliente where rn_barato = 1) barato on barato.contacto_id = a.contacto_id
left join (select * from items_cliente where rn_caro = 1) caro on caro.contacto_id = a.contacto_id
left join (select * from items_frecuentes where rn_frecuente = 1) frecuente on frecuente.contacto_id = a.contacto_id
left join unidades_totales ut on ut.contacto_id = a.contacto_id;
alter view vista_perfil_cliente set (security_invoker = true);

-- Calificación automática: solo necesita cuánto compró cada cliente (valor y unidades).
-- Antes leía vista_perfil_cliente completa, que además ordena las 90.000 líneas de venta
-- dos veces para sacar el producto más barato y el más caro (que aquí no se usan).
create or replace view vista_calificacion_clientes as
with unidades_por_venta as (
  select vi.venta_id, sum(vi.cantidad) as unidades
  from ventas_items vi
  group by vi.venta_id
),
base as (
  select
    c.id as contacto_id,
    c.empresa_id,
    sum(v.monto) as inversion_total,
    coalesce(sum(u.unidades), 0) as unidades_totales
  from crm_contactos c
  join ventas v on v.contacto_id = c.id
  left join unidades_por_venta u on u.venta_id = v.id
  where not v.anulada
  group by c.id, c.empresa_id
),
promedios as (
  select
    empresa_id,
    avg(inversion_total) as promedio_valor,
    avg(unidades_totales) as promedio_unidades
  from base
  group by empresa_id
),
porcentajes as (
  select
    b.contacto_id,
    b.empresa_id,
    case when p.promedio_valor > 0
      then 100.0 * (b.inversion_total - p.promedio_valor) / p.promedio_valor
      else 0
    end as pct_valor,
    case when p.promedio_unidades > 0
      then 100.0 * (b.unidades_totales - p.promedio_unidades) / p.promedio_unidades
      else 0
    end as pct_unidades
  from base b
  join promedios p on p.empresa_id = b.empresa_id
)
select
  contacto_id,
  empresa_id,
  round(pct_valor, 1) as pct_valor,
  round(pct_unidades, 1) as pct_unidades,
  round((pct_valor + pct_unidades) / 2, 1) as pct_mixto,
  case
    when (pct_valor + pct_unidades) / 2 >= 90 then 5
    when (pct_valor + pct_unidades) / 2 >= 70 then 4
    when (pct_valor + pct_unidades) / 2 >= 50 then 3
    when (pct_valor + pct_unidades) / 2 >= 30 then 2
    when (pct_valor + pct_unidades) / 2 >= 10 then 1
    else 0
  end as calificacion_automatica
from porcentajes;
alter view vista_calificacion_clientes set (security_invoker = true);

-- Efectividad de promociones: el rango de la campaña se compara contra la hora de cada
-- venta (así sirve el índice por empresa y fecha). Equivale exactamente a pasar cada
-- venta a "día de Colombia" y ver si cae entre la fecha de inicio y la de fin.
-- NOTA 2026-12-24: esta vista se corrigió después (las unidades y el dinero regalado ya no cuentan
-- las ventas anuladas): ver migraciones/2026-12-24-efectividad-promociones-sin-anuladas.sql. Este
-- archivo ya corrió y es solo historia; si alguna vez se vuelve a correr entero, correr después ese.
create or replace view vista_efectividad_promociones as
with ventas_con_promo as (
  select distinct v.id as venta_id, v.monto, vi.promocion_id
  from ventas v
  join ventas_items vi on vi.venta_id = v.id
  where vi.promocion_id is not null and not v.anulada
)
select
  p.id as promocion_id,
  p.empresa_id,
  p.nombre,
  p.tipo_promocion,
  p.codigo,
  p.fecha_inicio,
  p.fecha_fin,
  count(distinct vc.venta_id) as ventas_con_este_descuento,
  coalesce(sum(vc.monto), 0) as ingresos_de_esas_ventas,
  case when count(distinct vc.venta_id) > 0
    then round(coalesce(sum(vc.monto), 0) / count(distinct vc.venta_id), 0)
    else 0
  end as ticket_promedio,
  (select coalesce(sum(vi2.cantidad), 0) from ventas_items vi2 where vi2.promocion_id = p.id) as unidades_con_descuento,
  (select coalesce(sum(vi2.descuento_aplicado), 0) from ventas_items vi2 where vi2.promocion_id = p.id) as descuento_total_otorgado,
  (select coalesce(sum(v2.monto), 0) from ventas v2
     where v2.empresa_id = p.empresa_id
       and v2.fecha >= (p.fecha_inicio::timestamp at time zone 'America/Bogota')
       and v2.fecha <  ((p.fecha_fin + 1)::timestamp at time zone 'America/Bogota')
       and not v2.anulada) as ventas_totales_del_periodo
from promociones p
left join ventas_con_promo vc on vc.promocion_id = p.id
group by p.id, p.empresa_id, p.nombre, p.tipo_promocion, p.codigo, p.fecha_inicio, p.fecha_fin;
alter view vista_efectividad_promociones set (security_invoker = true);

-- ------------------------------------------------------------
-- 4. Funciones del Resumen. Corren con los permisos de quien las llama (igual que una
-- consulta normal): las reglas de seguridad por empresa aplican como siempre.
-- ------------------------------------------------------------
-- Ventas de hoy, ventas del mes y promedio diario de los días anteriores, en hora de
-- Colombia. p_punto_venta_id = null suma todos los puntos; p_hoy = null usa el día de hoy.
-- Mismas cuentas que hacía la pantalla de Resumen con todas las ventas en la mano:
-- ventas anuladas no cuentan; el promedio es el de los días con ventas distintos de hoy.
drop function if exists resumen_ventas(uuid, uuid, date);
create or replace function resumen_ventas(
  p_empresa_id uuid,
  p_punto_venta_id uuid default null,
  p_hoy date default null
)
returns table (ventas_hoy bigint, vendido_hoy numeric, ventas_mes bigint, vendido_mes numeric, promedio_diario numeric)
language sql stable
as $$
  with param as (select coalesce(p_hoy, hoy_colombia()) as hoy),
  dias as (
    select dia_colombia(v.fecha) as dia, count(*) as n, sum(v.monto) as total
    from ventas v
    where v.empresa_id = p_empresa_id
      and not v.anulada
      and (p_punto_venta_id is null or v.punto_venta_id = p_punto_venta_id)
    group by 1
  )
  select
    coalesce(sum(d.n) filter (where d.dia = pa.hoy), 0)::bigint,
    coalesce(sum(d.total) filter (where d.dia = pa.hoy), 0),
    coalesce(sum(d.n) filter (where to_char(d.dia, 'YYYY-MM') = to_char(pa.hoy, 'YYYY-MM')), 0)::bigint,
    coalesce(sum(d.total) filter (where to_char(d.dia, 'YYYY-MM') = to_char(pa.hoy, 'YYYY-MM')), 0),
    avg(d.total) filter (where d.dia <> pa.hoy)
  from param pa
  left join dias d on true
  group by pa.hoy;
$$;

-- Utilidad neta del mes (el mes de p_hoy, en hora de Colombia): ventas - costo de lo
-- vendido + otros ingresos - gastos. Es la misma cuenta de vista_estado_resultados, pero
-- mirando solo ese mes en vez de recorrer todo el historial.
drop function if exists utilidad_neta_mes(uuid, uuid, date);
create or replace function utilidad_neta_mes(
  p_empresa_id uuid,
  p_punto_venta_id uuid default null,
  p_hoy date default null
)
returns numeric
language sql stable
as $$
  with mes as (
    select date_trunc('month', coalesce(p_hoy, hoy_colombia()))::date as primero,
           (date_trunc('month', coalesce(p_hoy, hoy_colombia())) + interval '1 month')::date as siguiente
  ),
  ventas_mes as (
    select v.id, v.monto
    from ventas v, mes m
    where v.empresa_id = p_empresa_id
      and not v.anulada
      and (p_punto_venta_id is null or v.punto_venta_id = p_punto_venta_id)
      and v.fecha >= inicio_mes_colombia(m.primero)
      and v.fecha < inicio_mes_colombia(m.siguiente)
  ),
  costo as (
    select coalesce(sum(vi.cantidad * coalesce(vi.costo_unitario, 0)), 0) as total
    from ventas_items vi
    where vi.venta_id in (select id from ventas_mes)
  ),
  otros as (
    select coalesce(sum(case when f.tipo = 'ingreso' then f.monto else 0 end), 0) as ingresos,
           coalesce(sum(case when f.tipo = 'gasto' then f.monto else 0 end), 0) as gastos
    from finanzas_movimientos f, mes m
    where f.empresa_id = p_empresa_id
      and (p_punto_venta_id is null or f.punto_venta_id = p_punto_venta_id)
      and f.fecha >= m.primero and f.fecha < m.siguiente
  )
  select coalesce((select sum(monto) from ventas_mes), 0) - (select total from costo)
         + (select ingresos from otros) - (select gastos from otros);
$$;

-- Solo quien inició sesión puede llamarlas (igual que las tablas, que ya exigen sesión).
revoke execute on function resumen_ventas(uuid, uuid, date), utilidad_neta_mes(uuid, uuid, date) from public, anon;
grant execute on function resumen_ventas(uuid, uuid, date), utilidad_neta_mes(uuid, uuid, date) to authenticated;

-- ------------------------------------------------------------
-- 5. Que la API de Supabase vea las funciones nuevas y la configuración nueva
-- ------------------------------------------------------------
notify pgrst, 'reload schema';
notify pgrst, 'reload config';

-- ------------------------------------------------------------
-- 6. Comprobación final (solo lectura). Debe dar:
--    vistas_sin_security_invoker = 0 | indice = true | funciones = 2 | jit por rol: jit=off en los tres
-- ------------------------------------------------------------
select
  (select count(*) from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
      and not coalesce('security_invoker=true' = any (c.reloptions), false)) as vistas_sin_security_invoker,
  exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'ventas_items_promocion_id_idx') as indice,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname in ('resumen_ventas', 'utilidad_neta_mes')) as funciones,
  (select string_agg(rolname || ': ' || coalesce(array_to_string(rolconfig, ', '), '(sin configuración)'), ' | ' order by rolname)
     from pg_roles where rolname in ('anon', 'authenticated', 'authenticator')) as jit_por_rol;
