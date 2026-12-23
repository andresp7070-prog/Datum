// Regla del SKU automático de un producto — UN solo lugar, para que el formulario de «Agregar
// producto», la importación por CSV y el botón «Asignar SKU» de la lista numeren igual.
//
//   · Formato: número de 5 dígitos con ceros a la izquierda (00000, 00001, 00002…).
//   · El siguiente es el mayor SKU numérico ya usado en la empresa + 1 (si no hay ninguno, 00000).
//   · Solo cuentan los SKU hechos solo de dígitos y de hasta 7 cifras: los que tienen letras
//     («CAM-01») no cuentan, y tampoco los códigos de barras (de 8, 12 o 13 cifras) que alguien haya
//     puesto a mano — si contaran, la numeración saltaría a 7701234567891 y todo lo que se
//     asigne después saldría con ese número enorme.
//
// Sin imports: se puede usar tanto en el servidor como en pantalla (el formulario muestra el
// próximo SKU como referencia con esta misma función).

export const DIGITOS_SKU = 5;
const MAXIMO_DIGITOS_CONTADOS = 7;

export function formatoSku(numero: number): string {
  return String(numero).padStart(DIGITOS_SKU, "0");
}

// El número que sigue: el mayor SKU numérico (de hasta 7 cifras) + 1, o 0 si no hay ninguno.
export function siguienteNumeroSku(skus: ReadonlyArray<string | null | undefined>): number {
  let maximo = -1;
  for (const sku of skus) {
    if (!sku) continue;
    if (!/^\d+$/.test(sku) || sku.length > MAXIMO_DIGITOS_CONTADOS) continue;
    maximo = Math.max(maximo, Number(sku));
  }
  return maximo + 1;
}

export function siguienteSku(skus: ReadonlyArray<string | null | undefined>): string {
  return formatoSku(siguienteNumeroSku(skus));
}
