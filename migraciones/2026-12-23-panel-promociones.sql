-- ============================================================
-- Panel de control: gráfica «Promociones: con y sin promoción» (2026-12-23)
-- ============================================================
-- Por qué: Andrés pidió una gráfica de promociones en el Panel de control con dos barras por promoción:
-- lo vendido de los productos de la promoción mientras estuvo vigente, y lo vendido de esos mismos
-- productos SIN promoción. Eligió comparar contra el período anterior de la misma duración.
--
-- Qué hace (agrega UNA función de lectura y borra una función que ya no se usa; no toca ningún dato
-- guardado ni las cinco funciones panel_* de los scripts anteriores):
--   panel_promociones(empresa, desde, hasta, punto, limite)
--       Una fila por promoción (las más recientes primero, hasta «limite», 12 si no se dice). Entran las
--       promociones que YA empezaron, que coinciden con el período del Panel (desde / hasta en null = sin
--       límite) y que están activas (o que alguna venta ya usó). Con un punto de venta: las de ese punto y las
--       de todos los puntos, y solo se suman las ventas de ese punto. Una promoción que es de un punto solo
--       cuenta las ventas de ese punto.
--         · ventas_con = lo vendido (cantidad × precio de la línea, en dinero) de los productos a los que
--           aplica la promoción, en los días que estuvo vigente (de fecha_inicio a fecha_fin; si todavía
--           sigue vigente, hasta hoy), se haya aplicado o no la promoción en la caja. NO se suman solo las
--           líneas marcadas con la promoción porque en 2x1, «lleve X gratis» y fidelidad solo se marca la
--           unidad regalada (que vale $0): lo que el cliente pagó queda como una venta normal.
--         · ventas_sin = lo vendido de esos mismos productos en el período anterior de la misma duración
--           (días justo antes del inicio). Si la promoción duró menos de una semana se compara con los
--           mismos días de la semana anterior (un fin de semana contra el fin de semana anterior).
--         · antes_desde / antes_hasta = los días del período anterior con los que se comparó (para poder revisarlo
--           a mano en Ventas).
--         · hay_datos_antes = false si el período anterior empieza antes de la primera venta guardada de la
--           empresa (no hay con qué comparar: no se debe dibujar como una barra en cero).
--         · antes_con_promocion = true si en el período anterior también se vendió alguno de esos productos
--           con una promoción (la comparación no es limpia).
--       A qué productos aplica una promoción (las mismas reglas de Agregar venta): los productos elegidos
--       (promocion_items); si no hay, la categoría; si tampoco, todo el catálogo; en fidelidad, el producto
--       que se cuenta y se regala. Las líneas sin producto del catálogo no cuentan; las ventas anuladas tampoco.
--       Los días son los de Colombia. Corre con los permisos de quien la llama (cada empresa ve solo lo suyo)
--       y solo pueden llamarla quienes iniciaron sesión.
--   Borra panel_utilidad_neta(): quedó sin uso desde que el Panel dejó de mostrar la utilidad neta
--       (Andrés, 2026-12-23; la utilidad neta se ve en Estado de P y G). Ninguna pantalla la llama.
--   Avisa a la API de Supabase para que vea los cambios.
--
-- Se puede correr dos veces sin problema. Correr primero en Datum-test-first y después en Datum
-- (producción). Al final hay una consulta de comprobación (solo lectura).
-- El código de la aplicación que usa la función se sube a main DESPUÉS de confirmar que esto corrió en
-- las dos bases.

-- Ya no se usa (ver arriba).
drop function if exists panel_utilidad_neta(uuid, date, date, uuid);

drop function if exists panel_promociones(uuid, date, date, uuid, integer);
create or replace function panel_promociones(
  p_empresa_id uuid,
  p_desde date default null,
  p_hasta date default null,
  p_punto_venta_id uuid default null,
  p_limite integer default 12
)
returns table (
  promocion_id uuid,
  nombre text,
  tipo_promocion text,
  fecha_inicio date,
  fecha_fin date,
  dias integer,
  vigente boolean,
  antes_desde date,
  antes_hasta date,
  ventas_con numeric,
  ventas_sin numeric,
  hay_datos_antes boolean,
  antes_con_promocion boolean
)
language sql stable
as $$
  with usadas as materialized (
    -- De las promociones DESACTIVADAS, las que alguna venta ya usó (una desactivada que se usó sí cuenta;
    -- las activas no hace falta mirarlas). Una sola pasada, por el índice de promocion_id.
    select distinct vi.promocion_id
    from ventas_items vi
    where vi.promocion_id in (
      select p0.id from promociones p0 where p0.empresa_id = p_empresa_id and not p0.activo
    )
  ),
  candidatas as materialized (
    -- Las promociones que entran: ya empezaron, coinciden con el período del Panel, son del punto
    -- elegido (o de todos), y están activas o ya se usaron en alguna venta. Las más recientes primero.
    select
      p.id, p.nombre, p.tipo_promocion, p.fecha_inicio, p.fecha_fin, p.punto_venta_id,
      p.aplica_a_categoria, p.item_regalo_id,
      exists (select 1 from promocion_items pi where pi.promocion_id = p.id) as tiene_productos,
      least(p.fecha_fin, hoy_colombia()) as fin_ef
    from promociones p
    where p.empresa_id = p_empresa_id
      and p.fecha_fin >= p.fecha_inicio
      and p.fecha_inicio <= hoy_colombia()
      and (p_desde is null or p.fecha_fin >= p_desde)
      and (p_hasta is null or p.fecha_inicio <= p_hasta)
      and (p_punto_venta_id is null or p.punto_venta_id is null or p.punto_venta_id = p_punto_venta_id)
      and (p.activo or p.id in (select u.promocion_id from usadas u))
    order by p.fecha_inicio desc, p.created_at desc, p.id
    limit greatest(coalesce(p_limite, 12), 1)
  ),
  ventanas as (
    -- Los días de la promoción (hasta hoy si sigue vigente) y el período anterior de la misma duración.
    -- Si duró menos de una semana, el período anterior se corre una semana completa hacia atrás para que
    -- caigan los mismos días de la semana.
    select
      c.*,
      (c.fin_ef - c.fecha_inicio + 1) as dias,
      (c.fecha_inicio - greatest(c.fin_ef - c.fecha_inicio + 1, 7)) as antes_desde,
      (c.fecha_inicio - greatest(c.fin_ef - c.fecha_inicio + 1, 7) + (c.fin_ef - c.fecha_inicio)) as antes_hasta
    from candidatas c
  ),
  primera as (
    -- El primer día con una venta (no anulada) guardada de la empresa.
    select (min(v.fecha) at time zone 'America/Bogota')::date as dia
    from ventas v
    where v.empresa_id = p_empresa_id and not v.anulada
  )
  select
    w.id,
    w.nombre,
    w.tipo_promocion,
    w.fecha_inicio,
    w.fecha_fin,
    w.dias,
    (w.fecha_fin >= hoy_colombia()) as vigente,
    w.antes_desde,
    w.antes_hasta,
    coalesce(s.ventas_con, 0),
    coalesce(s.ventas_sin, 0),
    coalesce((select pr.dia from primera pr) <= w.antes_desde, false),
    coalesce(s.antes_con_promocion, false)
  from ventanas w
  left join lateral (
    select
      sum(l.cantidad * l.precio_unitario)
        filter (where l.dia between w.fecha_inicio and w.fin_ef) as ventas_con,
      sum(l.cantidad * l.precio_unitario)
        filter (where l.dia between w.antes_desde and w.antes_hasta) as ventas_sin,
      bool_or(l.promocion_id is not null)
        filter (where l.dia between w.antes_desde and w.antes_hasta) as antes_con_promocion
    from (
      -- Un solo recorrido por las ventas desde el inicio del período anterior hasta el final de la
      -- promoción; los filtros de arriba separan cada período.
      select x.dia, vi.item_id, vi.cantidad, vi.precio_unitario, vi.promocion_id
      from ventas v
      cross join lateral (select (v.fecha at time zone 'America/Bogota')::date as dia) x
      cross join lateral (
        -- «offset 0» obliga a buscar las líneas de CADA venta por su índice; sin él, la base de datos
        -- recorría todas las líneas de venta de la empresa por cada promoción (10 veces más lento).
        select v2.item_id, v2.cantidad, v2.precio_unitario, v2.promocion_id
        from ventas_items v2
        where v2.venta_id = v.id
        offset 0
      ) vi
      where v.empresa_id = p_empresa_id
        and not v.anulada
        and v.fecha >= (w.antes_desde::timestamp at time zone 'America/Bogota')
        and v.fecha <  ((w.fin_ef + 1)::timestamp at time zone 'America/Bogota')
        and (p_punto_venta_id is null or v.punto_venta_id = p_punto_venta_id)
        and (w.punto_venta_id is null or v.punto_venta_id = w.punto_venta_id)
    ) l
    where case
        when w.tipo_promocion = 'fidelidad' then l.item_id = w.item_regalo_id
        when w.tiene_productos then exists (
          select 1 from promocion_items pi where pi.promocion_id = w.id and pi.item_id = l.item_id
        )
        when w.aplica_a_categoria is not null then
          (select i.categoria from inventario_items i where i.id = l.item_id) = w.aplica_a_categoria
        -- Todo el catálogo: toda línea con un producto del catálogo (las de texto libre no cuentan).
        else l.item_id is not null
      end
  ) s on true
  order by w.fecha_inicio desc, w.nombre, w.id;
$$;

-- Solo para quien inició sesión (igual que las tablas, que ya exigen sesión).
revoke execute on function panel_promociones(uuid, date, date, uuid, integer) from public, anon;
grant execute on function panel_promociones(uuid, date, date, uuid, integer) to authenticated;

-- Que la API de Supabase vea la función nueva (y que ya no vea la que se borró).
notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- Comprobación final (solo lectura). Debe dar:
--    funciones = 1 | authenticated_puede = 1 | anon_puede = 0 | prueba_vacia = 0 | utilidad_neta_restante = 0
-- ------------------------------------------------------------
select
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_promociones') as funciones,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_promociones'
      and has_function_privilege('authenticated', oid, 'execute')) as authenticated_puede,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_promociones'
      and has_function_privilege('anon', oid, 'execute')) as anon_puede,
  (select count(*) from panel_promociones('00000000-0000-0000-0000-000000000000'::uuid)) as prueba_vacia,
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'panel_utilidad_neta') as utilidad_neta_restante;
