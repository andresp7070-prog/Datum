-- ============================================================
-- Total vendido en un período — tarjeta de la izquierda de Ventas (2026-12-22)
-- ============================================================
-- Qué hace (solo agrega una función de lectura; no toca ningún dato guardado):
--   1. Crea total_vendido_periodo(): suma el dinero y cuenta las ventas de un período (de una
--      empresa y, si se pide, de un solo punto de venta), sin contar las ventas anuladas. La
--      pantalla de Ventas la usa para la tarjeta de la izquierda ("Vendido en el último mes /
--      en el período / en total"). La suma se hace aquí, en la base de datos, y no en la
--      aplicación: Supabase corta en 1.000 filas sin avisar y un período largo tiene miles de
--      ventas.
--   2. Solo puede llamarla quien inició sesión, y corre con los permisos de esa persona: cada
--      empresa ve solo sus ventas (igual que resumen_ventas()).
--   3. Avisa a la API de Supabase para que vea la función nueva.
--
-- Se puede correr dos veces sin problema. Correr primero en Datum-test-first y después en Datum
-- (producción). Al final hay una consulta de comprobación (solo lectura).
-- El código de la aplicación que usa la función se sube a main DESPUÉS de confirmar que esto
-- corrió en las dos bases.

-- ------------------------------------------------------------
-- 1. La función
-- ------------------------------------------------------------
-- p_desde se incluye y p_hasta NO (es el primer instante que ya no entra); la pantalla los manda
-- ya como instantes de Colombia. null = sin límite de ese lado. p_punto_venta_id = null suma
-- todos los puntos.
drop function if exists total_vendido_periodo(uuid, timestamptz, timestamptz, uuid);
create or replace function total_vendido_periodo(
  p_empresa_id uuid,
  p_desde timestamptz default null,
  p_hasta timestamptz default null,
  p_punto_venta_id uuid default null
)
returns table (vendido numeric, cantidad bigint)
language sql stable
as $$
  select coalesce(sum(v.monto), 0), count(*)
  from ventas v
  where v.empresa_id = p_empresa_id
    and not v.anulada
    and v.fecha >= coalesce(p_desde, '-infinity'::timestamptz)
    and v.fecha < coalesce(p_hasta, 'infinity'::timestamptz)
    and (p_punto_venta_id is null or v.punto_venta_id = p_punto_venta_id);
$$;

-- ------------------------------------------------------------
-- 2. Solo para quien inició sesión (igual que las tablas, que ya exigen sesión)
-- ------------------------------------------------------------
revoke execute on function total_vendido_periodo(uuid, timestamptz, timestamptz, uuid) from public, anon;
grant execute on function total_vendido_periodo(uuid, timestamptz, timestamptz, uuid) to authenticated;

-- ------------------------------------------------------------
-- 3. Que la API de Supabase vea la función nueva
-- ------------------------------------------------------------
notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- 4. Comprobación final (solo lectura). Debe dar:
--    funciones = 1 | authenticated_puede = true | anon_puede = false | prueba_vacia = 0 | 0
-- ------------------------------------------------------------
select
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'total_vendido_periodo') as funciones,
  has_function_privilege('authenticated', 'total_vendido_periodo(uuid,timestamptz,timestamptz,uuid)', 'execute') as authenticated_puede,
  has_function_privilege('anon', 'total_vendido_periodo(uuid,timestamptz,timestamptz,uuid)', 'execute') as anon_puede,
  (select vendido::text || ' | ' || cantidad::text
     from total_vendido_periodo('00000000-0000-0000-0000-000000000000'::uuid)) as prueba_vacia;
