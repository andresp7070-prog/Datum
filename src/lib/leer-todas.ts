// Supabase entrega, por defecto, como máximo 1.000 filas por consulta y NO avisa
// cuando corta: una lista con 3.000 ventas llega con las primeras 1.000 y nada
// más, igual que si solo hubiera esas. Esta función lee todas las páginas de
// una consulta hasta que ya no queda nada, para los lugares donde de verdad
// hacen falta todas las filas (ej. descargar el CSV completo).
//
// `pagina(desde, hasta)` es la consulta ya armada con `.range(desde, hasta)` al
// final. El siguiente pedido arranca donde terminó lo que de verdad llegó, así
// que funciona igual aunque el servidor entregue menos filas de las pedidas (si
// alguien cambia el máximo de filas en el panel de Supabase).
//
// `maximo` protege contra rangos enormes: si hay más filas que eso, se devuelve
// `excedido: true` en vez de seguir leyendo sin fin (o de devolver una lista
// cortada sin decirlo).
export async function leerTodas<T>(
  pagina: (
    desde: number,
    hasta: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  opciones: { tamano?: number; maximo?: number } = {},
): Promise<{ data: T[]; error: string | null; excedido: boolean }> {
  const tamano = opciones.tamano ?? 1000;
  const maximo = opciones.maximo ?? 50_000;
  const filas: T[] = [];

  while (true) {
    const desde = filas.length;
    const { data, error } = await pagina(desde, desde + tamano - 1);
    if (error) return { data: [], error: error.message, excedido: false };

    const lote = data ?? [];
    if (lote.length === 0) return { data: filas, error: null, excedido: false };

    filas.push(...lote);
    if (filas.length > maximo) return { data: [], error: null, excedido: true };
  }
}
