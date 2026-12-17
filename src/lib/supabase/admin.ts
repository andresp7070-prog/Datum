import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Se salta Row Level Security a propósito — usarlo con cuidado, solo desde
// código de servidor, y solo cuando de verdad no hay ninguna sesión con la
// que autenticar la operación. Nueve usos legítimos hoy:
// 1. El formulario público de agendamiento de la landing (src/lib/agendar.ts):
//    un visitante sin cuenta en Datum agenda una reunión, así que no hay
//    sesión de usuario posible — se usa este cliente, con mucho cuidado, solo
//    para leer el refresh_token de Google guardado por el admin y para crear
//    el lead/evento resultante en las tablas internas de Datum.
// 2. Crear una empresa cliente nueva (src/app/(app)/admin/clientes/nuevo/
//    actions.ts): acá SÍ hay una sesión (la de Andrés, verificada con
//    requerirAdmin() antes de tocar este archivo), pero RLS no sirve para
//    esta operación — las políticas de "empresas"/"perfiles" están armadas
//    para que cada quien vea/edite SU PROPIA empresa (mi_empresa_id()), y acá
//    justo se está creando una empresa que todavía no es de nadie. También
//    necesita el Admin API de Supabase Auth (crear el usuario en auth.users),
//    al que tampoco se llega con la sesión normal del navegador.
// 3. Guardar el método de pago de Wompi de un cliente (guardarMetodoPago()
//    en src/lib/metodos-pago.ts, usado tanto por /api/wompi/
//    guardar-metodo-pago como por /api/wompi/bancolombia-callback): acá SÍ
//    hay sesión (la del propio cliente), pero desde que se cerró el
//    permiso de edición sobre "suscripciones" (ver schema.sql, sección
//    "COBRO AUTOMÁTICO CON WOMPI") esa sesión solo puede leer su propia
//    fila, nunca escribirla — a propósito, para que nadie pueda marcarse
//    "activo" sin haber pagado de verdad. Solo se usa después de que
//    Wompi ya confirmó que la tarjeta o cuenta quedó tokenizada.
// 4. El webhook de Wompi (src/app/api/webhooks/wompi/route.ts) y el cron
//    de cobro diario (src/app/api/cron/cobro-suscripciones/route.ts): a
//    ninguno de los dos lo llama una persona con sesión — no hay forma de
//    que exista una. El webhook valida la firma del aviso antes de confiar
//    en cualquier dato (ver verificarFirmaEventoWompi en src/lib/wompi.ts).
// 5. Cambiar el plan de un cliente que ya existe (src/app/(app)/admin/
//    clientes/[id]/editar/actions.ts): acá SÍ hay sesión (la de Andrés,
//    verificada con requerirAdmin()), pero igual que en el punto 3,
//    "suscripciones" ya no acepta escritura desde ninguna sesión normal,
//    ni siquiera la de un admin — solo lectura.
// 6. (mismo caso que el 5, mencionado acá para que el número coincida con
//    el comentario que ya tenía ese archivo) — no hace falta repetirlo.
// 7. La pantalla donde un cliente activa Facturación Electrónica
//    (src/app/facturacion-electronica/page.tsx y actions.ts): a
//    diferencia del admin cargando las credenciales de Factus de ese
//    cliente (src/app/(app)/admin/clientes/[id]/factus/, que sí puede
//    usar la sesión normal porque integraciones_factus sigue la política
//    "solo admin" de siempre), acá quien entra es el CLIENTE, sin permiso
//    para leer ni escribir esa tabla bajo ningún RLS — ni siquiera su
//    propia fila, porque guarda credenciales de un proveedor externo. Se
//    usa solo para leer si tiene algo "pendiente" y, al aceptar, marcarlo
//    "activa" — las credenciales nunca se le muestran ni se leen en esta
//    pantalla.
// 8. Facturar electrónicamente una venta desde "Agregar venta"
//    (facturarVentaElectronicamente() en src/app/(app)/ventas/nueva/
//    actions.ts): mismo motivo que el punto 7 — integraciones_factus
//    guarda las credenciales de la cuenta de Factus de la empresa, y la
//    sesión normal del cliente no puede leerla bajo ningún RLS. Acá sí
//    hay sesión (la de quien registra la venta), pero esta tabla en
//    particular siempre exige la llave de servicio, sin importar quién
//    pregunte.
// 9. Las notas crédito y débito de una factura ya emitida: anular con nota
//    crédito y agregar una nota débito (src/app/(app)/ventas/actions.ts) y,
//    desde 2026-12-17, la nota crédito que se emite sola al aceptar una
//    devolución de una venta facturada (src/lib/nota-credito-devolucion.ts).
//    Mismo motivo que 7 y 8: solo para leer las credenciales de Factus de la
//    empresa en integraciones_factus. Lo demás de la nota crédito por
//    devolución (leer la factura, crear y actualizar su fila) va con la
//    sesión normal de la persona — RLS ya la limita a su empresa.
// Nunca importar esto desde un componente de cliente. Si se usa desde una
// ruta pública que recibe peticiones de un usuario final sin sesión (como el
// caso 2), esa ruta debe validar cuidadosamente su propia entrada — este
// cliente no tiene ningún control de acceso propio.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
