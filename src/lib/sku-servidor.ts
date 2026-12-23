// Lo que necesita la base de datos para el SKU automático (la regla de numeración está en
// `src/lib/sku.ts`). Solo para código de servidor: recibe el cliente de Supabase ya armado con la
// sesión de la persona, así que todo pasa por las reglas de seguridad (RLS) de siempre.
import type { SupabaseClient } from "@supabase/supabase-js";
import { leerTodas } from "@/lib/leer-todas";
import { formatoSku, siguienteNumeroSku } from "@/lib/sku";

// Cuántos productos se actualizan a la vez. Cada uno lleva su propio número, así que entre sí
// no pueden chocar; la tanda solo evita hacer cientos de pedidos uno detrás de otro.
const TAMANO_TANDA = 20;
// Si un número ya lo tiene otro producto (otra persona asignando al mismo tiempo), se prueba el
// siguiente. Tope para no insistir sin fin.
const INTENTOS_POR_CHOQUE = 25;

// Todos los SKU que ya existen en la empresa. Se leen TODOS (paginado): con el tope de 1.000
// filas de Supabase, calcular «el mayor» sobre una lista cortada podía repetir un número.
export async function leerSkusEmpresa(
  supabase: SupabaseClient,
  empresaId: string,
): Promise<{ data: string[]; error: string | null }> {
  const { data, error } = await leerTodas<{ sku: string | null }>((desde, hasta) =>
    supabase
      .from("inventario_items")
      .select("sku")
      .eq("empresa_id", empresaId)
      .not("sku", "is", null)
      .order("id")
      .range(desde, hasta),
  );
  if (error) return { data: [], error };
  return { data: data.map((fila) => fila.sku ?? "").filter(Boolean), error: null };
}

type Resultado = "ok" | "choque" | "otro_error" | "ya_tenia";

async function ponerSku(
  supabase: SupabaseClient,
  id: string,
  numero: number,
): Promise<{ resultado: Resultado; mensaje?: string }> {
  // `.is("sku", null)`: solo si SIGUE sin SKU — nunca le pisa uno que otra persona acabe de poner.
  const { data, error } = await supabase
    .from("inventario_items")
    .update({ sku: formatoSku(numero) })
    .eq("id", id)
    .is("sku", null)
    .select("id");
  if (error) {
    return error.code === "23505"
      ? { resultado: "choque" }
      : { resultado: "otro_error", mensaje: error.message };
  }
  return { resultado: (data ?? []).length === 1 ? "ok" : "ya_tenia" };
}

// Le pone un SKU automático a todos los productos de la empresa que no tienen (los que ya tienen
// no se tocan). Numera en orden de creación y, si empatan (los de una misma importación nacen en
// el mismo instante), por orden alfabético. Devuelve cuántos asignó y cuántos quedaron pendientes.
//
// OJO: necesita ver TODOS los productos de la empresa para no repetir un número de otro punto de
// venta — quien llama no debe usarla con una persona limitada a un punto (ver `punto_venta_id`
// del perfil): esa persona solo ve los productos de su punto.
export async function asignarSkuFaltantes(
  supabase: SupabaseClient,
  empresaId: string,
): Promise<{ asignados: number; pendientes: number; error: string | null }> {
  const sin = await leerTodas<{ id: string }>((desde, hasta) =>
    supabase
      .from("inventario_items")
      .select("id")
      .eq("empresa_id", empresaId)
      .is("sku", null)
      .order("created_at", { ascending: true })
      .order("nombre", { ascending: true })
      .order("id", { ascending: true })
      .range(desde, hasta),
  );
  if (sin.error) return { asignados: 0, pendientes: 0, error: sin.error };
  if (sin.excedido) {
    return { asignados: 0, pendientes: 0, error: "Son demasiados productos para asignarlos de una vez." };
  }
  const productos = sin.data;
  if (productos.length === 0) return { asignados: 0, pendientes: 0, error: null };

  const existentes = await leerSkusEmpresa(supabase, empresaId);
  if (existentes.error) return { asignados: 0, pendientes: productos.length, error: existentes.error };
  const primero = siguienteNumeroSku(existentes.data);

  let asignados = 0;
  let primerError: string | null = null;
  const conChoque: string[] = [];

  for (let i = 0; i < productos.length && !primerError; i += TAMANO_TANDA) {
    const tanda = productos.slice(i, i + TAMANO_TANDA);
    const resultados = await Promise.all(
      tanda.map((producto, k) => ponerSku(supabase, producto.id, primero + i + k)),
    );
    resultados.forEach((r, k) => {
      if (r.resultado === "ok") asignados += 1;
      else if (r.resultado === "choque") conChoque.push(tanda[k].id);
      else if (r.resultado === "otro_error") primerError ??= r.mensaje ?? "Error desconocido";
    });
  }

  // Los que chocaron con un SKU que no se veía (de otra persona, en este mismo momento): de uno
  // en uno, probando el número siguiente hasta que entre.
  let siguiente = primero + productos.length;
  let pendientes = 0;
  for (const id of conChoque) {
    if (primerError) {
      pendientes += 1;
      continue;
    }
    let puesto = false;
    for (let intento = 0; intento < INTENTOS_POR_CHOQUE && !puesto; intento++) {
      const r = await ponerSku(supabase, id, siguiente++);
      if (r.resultado === "ok") {
        asignados += 1;
        puesto = true;
      } else if (r.resultado === "ya_tenia") {
        puesto = true;
      } else if (r.resultado === "otro_error") {
        primerError = r.mensaje ?? "Error desconocido";
        break;
      }
    }
    if (!puesto) pendientes += 1;
  }

  if (primerError) {
    // Lo que no alcanzó a asignarse por el error también queda pendiente.
    pendientes = productos.length - asignados;
  }
  return { asignados, pendientes, error: primerError };
}
