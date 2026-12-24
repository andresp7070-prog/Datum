-- ============================================================
-- Promociones: «Unidades con descuento» y «Dinero regalado/descontado» ya no cuentan las ventas anuladas (2026-12-24)
-- ============================================================
-- Por qué: en la ficha de cada promoción («Desempeño») y en el CSV de la lista de Promociones, cuatro
-- de las seis cifras dejaban fuera las ventas anuladas (ventas con este descuento, ingresos de esas
-- ventas, ticket promedio y ventas totales del período) pero otras dos —las unidades con descuento y el
-- dinero regalado/descontado— sumaban TODAS las líneas con la promoción, anuladas o no. Una venta
-- anulada con nota crédito ya no entró de verdad, así que esas dos cifras salían de más y no coincidían
-- con las otras cuatro. Andrés pidió corregirlo (2026-12-24).
--
-- Qué hace (cambia UNA vista de solo lectura; no toca ningún dato guardado, ninguna tabla ni ninguna
-- función):
--   vista_efectividad_promociones
--       Mismas 13 columnas, con los mismos nombres y tipos (la pantalla y el CSV no cambian). Solo cambian
--       dos cifras: unidades_con_descuento y descuento_total_otorgado ahora suman únicamente las líneas de
--       ventas que NO están anuladas. Las otras cuatro cifras quedan exactamente igual.
--       De paso la vista queda más rápida: las unidades y el dinero se suman en la misma pasada que ya
--       contaba las ventas (antes eran dos consultas aparte por promoción). Medido con 37 promociones y
--       75.000 ventas: la lista completa pasó de ~165 ms a ~65–100 ms, y la ficha de una promoción de ~45 a ~16–22 ms.
--   Vuelve a activar security_invoker en la vista: «create or replace view» lo borra, y sin él la vista
--       dejaría de respetar las reglas de seguridad por empresa (cada empresa ve solo lo suyo).
--   Avisa a la API de Supabase para que vea el cambio.
--
-- Es seguro correrlo más de una vez. Se corre en las DOS bases (Datum-test-first y Datum).
-- ============================================================

create or replace view vista_efectividad_promociones as
with ventas_con_promo as (
  -- Una fila por (venta, promoción), sin las ventas anuladas: lo que vale la venta y lo que esa
  -- promoción movió dentro de ella (unidades y dinero descontado). Todas las cifras de abajo se
  -- suman de aquí, en una sola pasada.
  select v.id as venta_id, v.monto, vi.promocion_id,
         sum(vi.cantidad) as unidades,
         sum(vi.descuento_aplicado) as descuento
  from ventas v
  join ventas_items vi on vi.venta_id = v.id
  where vi.promocion_id is not null and not v.anulada
  group by v.id, v.monto, vi.promocion_id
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
  coalesce(sum(vc.unidades), 0) as unidades_con_descuento,
  coalesce(sum(vc.descuento), 0) as descuento_total_otorgado,
  (select coalesce(sum(v2.monto), 0) from ventas v2
     where v2.empresa_id = p.empresa_id
       and v2.fecha >= (p.fecha_inicio::timestamp at time zone 'America/Bogota')
       and v2.fecha <  ((p.fecha_fin + 1)::timestamp at time zone 'America/Bogota')
       and not v2.anulada) as ventas_totales_del_periodo
from promociones p
left join ventas_con_promo vc on vc.promocion_id = p.id
group by p.id, p.empresa_id, p.nombre, p.tipo_promocion, p.codigo, p.fecha_inicio, p.fecha_fin;
alter view vista_efectividad_promociones set (security_invoker = true);

-- Que la API de Supabase vea el cambio.
notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- Comprobación final (solo lectura). Debe dar:
--    columnas = 13 | security_invoker = true | filas_con_diferencia = 0
-- (filas_con_diferencia compara la vista contra una suma directa de las líneas de venta sin anular;
--  si da más de 0, el cambio no quedó aplicado completo: corre este archivo otra vez entero.)
-- ------------------------------------------------------------
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'vista_efectividad_promociones') as columnas,
  coalesce((select reloptions @> array['security_invoker=true']
              from pg_class where oid = 'public.vista_efectividad_promociones'::regclass), false) as security_invoker,
  (select count(*) from vista_efectividad_promociones v
    where v.unidades_con_descuento is distinct from
            (select coalesce(sum(vi.cantidad), 0)
               from ventas_items vi join ventas ve on ve.id = vi.venta_id
              where vi.promocion_id = v.promocion_id and not ve.anulada)
       or v.descuento_total_otorgado is distinct from
            (select coalesce(sum(vi.descuento_aplicado), 0)
               from ventas_items vi join ventas ve on ve.id = vi.venta_id
              where vi.promocion_id = v.promocion_id and not ve.anulada)) as filas_con_diferencia;
