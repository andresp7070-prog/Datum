// Integración con Factus (facturación electrónica ante la DIAN) — ver
// CLAUDE.md, sección "Facturación electrónica — Factus". Código propio
// contra la API REST de Factus (fetch directo, sin SDK), mismo criterio
// que src/lib/wompi.ts y src/lib/google.ts.
//
// Corregido 2026-11-20: este archivo se escribió antes de confirmar que
// Factus es una cuenta por NIT (ver CLAUDE.md) — por eso originalmente
// leía client_id/client_secret/username/password de variables de entorno
// globales. Eso ya no aplica: esas cuatro credenciales son por EMPRESA
// (viven en integraciones_factus), así que ahora las recibe como
// parámetro quien llame estas funciones — nunca las lee de process.env.
//
// Solo una variable de entorno de verdad global, porque sí es un dato de
// AMBIENTE (igual que NEXT_PUBLIC_SUPABASE_URL), no de una empresa en
// particular:
// - FACTUS_BASE_URL — en Preview, la de sandbox
//   (https://api-sandbox.factus.com.co); en producción, la real
//   (https://api.factus.com.co). A diferencia de Wompi, las credenciales
//   de Factus no traen ningún prefijo que permita adivinar el ambiente
//   solo mirándolas, así que acá sí hace falta leer el host de una
//   variable aparte, en vez de calcularlo.
//
// Todo lo de este archivo quedó confirmado contra el sandbox real
// (2026-11-17) creando y validando una factura completa de punta a
// punta, no adivinado de la documentación: los nombres de los campos se
// aprendieron mandando cuerpos incompletos a propósito y leyendo los
// errores de validación de Factus (siempre dicen qué campo falta), y la
// forma de la respuesta exitosa, el PDF y el XML se confirmaron con una
// factura real (de prueba) que sí llegó a validarse ante la DIAN.
//
// Hallazgo importante probando esto: cada intento contra
// /v2/bills/validate consume un número real del rango de numeración
// compartido — y la cuenta de sandbox usada (sandboxv2@factus.com.co)
// parece compartida con otros desarrolladores probando la misma API, no
// exclusiva de Datum (el contador subió mucho más de lo que las propias
// pruebas de acá explican). No es una sandbox "de mentira" sin costo —
// cada factura de prueba real cuenta.
//
// Los códigos del catálogo de la DIAN (tipo de documento, responsabilidad
// fiscal, unidad de medida, estándar de codificación, impuestos, forma y
// método de pago) nunca se inventan acá — cada función los recibe como
// parámetro. La prueba real que confirmó este archivo usó códigos
// genéricos razonables (cédula de ciudadanía, "No responsable" R-99-PN,
// unidad, UNSPSC, IVA 19%, pago de contado en efectivo) que sí
// funcionaron contra el sandbox, pero hay que confirmar con Andrés los
// valores correctos para cada caso real antes de facturarle a un
// cliente de verdad.

function variableRequerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta configurar la variable de entorno ${nombre}`);
  return valor;
}

// Las 4 credenciales de la cuenta de Factus de UNA empresa — vienen de
// integraciones_factus, nunca de una variable de entorno (ver el
// comentario de cabecera de este archivo).
export interface CredencialesFactus {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
}

// Pide un token nuevo cada vez que se llama, sin cachearlo entre
// llamadas — mismo criterio que obtenerTokensAceptacionWompi() en
// wompi.ts: más simple que mantener un caché, y el token dura 1 hora
// (confirmado contra el sandbox real, 2026-11-17), tiempo de sobra para
// cualquier operación puntual de este archivo.
async function obtenerTokenFactus(credenciales: CredencialesFactus): Promise<string> {
  const baseUrl = variableRequerida("FACTUS_BASE_URL");
  const respuesta = await fetch(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "password",
      client_id: credenciales.clientId,
      client_secret: credenciales.clientSecret,
      username: credenciales.username,
      password: credenciales.password,
    }),
  });
  const cuerpo = await respuesta.json();
  if (!respuesta.ok || !cuerpo.access_token) {
    // Antes solo se mostraba error_description ("Client authentication
    // failed") — verdadero, pero sin decir CONTRA QUÉ host se probó ni el
    // código exacto de Factus, así que un error de credenciales (ej.
    // usar las de sandbox contra producción) quedaba indistinguible de
    // cualquier otro. Ahora el mensaje trae los tres datos juntos, para
    // no tener que adivinar ni volver a preguntar de dónde salieron las
    // credenciales.
    throw new Error(
      `Factus rechazó la conexión contra ${baseUrl} (${respuesta.status}` +
        (cuerpo.error ? ` ${cuerpo.error}` : "") +
        `): ${cuerpo.error_description ?? "sin más detalle."}`,
    );
  }
  return cuerpo.access_token as string;
}

export interface ImpuestoItemFactura {
  // Código del impuesto en el catálogo de Factus/la DIAN (ej. "01" =
  // IVA, el que se usó en la prueba real) — viene de ese catálogo,
  // nunca se inventa acá. Se omite junto con "rate" cuando el ítem va
  // excluido (ver isExcluded) — Factus no los acepta juntos con
  // isExcluded en su único ejemplo real documentado.
  code?: string;
  rate?: number; // tarifa, ej. 19 para 19%
  // Para una empresa No responsable de IVA — confirmado contra la
  // documentación real de Factus (FAQ "¿Cómo funcionan los productos
  // excluidos o exentos de IVA?": "Si la empresa no es responsable de
  // IVA, los productos deben ir excluidos" + el ejemplo real "Impuesto
  // excluido", que manda solo { is_excluded: true }, sin code ni rate).
  // Sin confirmar todavía contra una venta real de una empresa marcada
  // como No responsable — ver CLAUDE.md.
  isExcluded?: boolean;
}

export interface ItemFactura {
  codeReference: string; // referencia/SKU propio del ítem (puede ser el id de inventario_items)
  name: string;
  quantity: number;
  price: number; // precio unitario
  // Código de unidad de medida del catálogo de la DIAN (ej. "94" =
  // unidad, el que se usó en la prueba real) — nunca se inventa acá.
  unitMeasureCode: string;
  // Código del estándar de codificación del ítem — ej. "1" = UNSPSC
  // (el que se usó en la prueba real) — nunca se inventa acá.
  standardCode: string;
  taxes: ImpuestoItemFactura[];
  discount?: number;
}

export interface ClienteFactura {
  // Código de tipo de documento del catálogo de la DIAN — ej. "13" =
  // cédula de ciudadanía (el que se usó en la prueba real) — nunca se
  // inventa acá.
  identificationDocumentCode: string;
  identification: string; // número de documento
  names: string;
  // Responsabilidades fiscales del catálogo de la DIAN — confirmado que
  // es un arreglo de códigos (ej. ["R-99-PN"] = No responsable, el que
  // se usó en la prueba real).
  responsibilities: string[];
  email?: string;
  phone?: string;
  address?: string;
  // Código de "tipo de organización jurídica" del catálogo de la DIAN —
  // obligatorio cuando el cliente se identifica con NIT (confirmado
  // probando el sandbox real, 2026-11-20: Factus lo rechaza sin esto).
  // "1" = Persona Jurídica, "2" = Persona Natural — valores estándar del
  // catálogo, pero sin confirmar todavía contra una factura real con NIT
  // que sí se haya validado.
  legalOrganizationCode?: string;
  // Razón social — también obligatorio cuando el cliente se identifica
  // con NIT (confirmado probando el sandbox real, 2026-11-20). En
  // nuestro formulario de Ventas solo hay un nombre de cliente (no se
  // distingue "nombre de contacto" de "razón social"), así que se manda
  // el mismo valor que "names".
  company?: string;
}

export interface DetallePagoFactura {
  // Forma de pago del catálogo de la DIAN — ej. "1" = pago de contado
  // (el que se usó en la prueba real).
  paymentForm: string;
  // Método de pago del catálogo de la DIAN — ej. "10" = efectivo (el
  // que se usó en la prueba real).
  paymentMethodCode: string;
  amount: number; // cuánto se paga con este método — permite pagos repartidos entre varios
}

// Códigos de la forma y del método de pago, tomados de las tablas de referencia de la
// documentación de Factus (leída 2026-12-18): métodos 10 Efectivo, 42 Consignación, 20
// Cheque, 47 Transferencia, 71 Bonos, 72 Vales, 49 Tarjeta débito, 48 Tarjeta crédito, 1
// Medio de pago no definido y ZZZ Otro; formas 1 Pago de contado y 2 Pago a crédito.
export const FORMA_PAGO_CONTADO = "1";
export const METODO_PAGO_EFECTIVO = "10";
// Un cupón de devolución es un VALE que el comercio le entregó al cliente por lo que le
// debía (ver cuponComoMedioDePago() en src/lib/cupones.ts) — por eso "72 Vales". La
// documentación de Factus lista también "71 Bonos" y no dice cuál corresponde a un
// cupón: es una suposición mía, pendiente de que Oficina Datum la confirme, y sin
// probar contra Factus (la cuenta de pruebas compartida está bloqueada; ver CLAUDE.md).
export const METODO_PAGO_CUPON = "72";

// Cómo se declara el pago de una factura. Siempre "de contado"; lo que no pagó el cupón
// se declara en efectivo (la misma simplificación de siempre: el método real de la venta
// no se manda) y, si hay un cupón de devolución, se agrega el cupón como un medio de
// pago más. Los montos suman EXACTO el total de la factura (con el IVA que calcula Factus
// a partir de los mismos ítems). Sin cupón devuelve un solo pago por el total, igual que
// antes. Un cupón mayor que el total solo cubre el total (nunca queda un pago negativo).
export function detallesDePagoFactura(montoTotal: number, cuponComoPago = 0): DetallePagoFactura[] {
  const aCentavos = (valor: number) => Math.round(valor * 100) / 100;
  const total = aCentavos(montoTotal);
  const cupon = cuponComoPago > 0 ? Math.min(aCentavos(cuponComoPago), total) : 0;
  const resto = aCentavos(total - cupon);
  const pagos: DetallePagoFactura[] = [];
  if (resto > 0 || cupon === 0) {
    pagos.push({ paymentForm: FORMA_PAGO_CONTADO, paymentMethodCode: METODO_PAGO_EFECTIVO, amount: resto });
  }
  if (cupon > 0) {
    pagos.push({ paymentForm: FORMA_PAGO_CONTADO, paymentMethodCode: METODO_PAGO_CUPON, amount: cupon });
  }
  return pagos;
}

export interface FacturaFactusInput {
  numberingRangeId: number;
  // Referencia propia de Datum para esta factura (ej. el numero_venta) —
  // así se puede referenciar sin usar el id técnico de Factus.
  referenceCode: string;
  // Confirmado que es un arreglo, no un objeto — mandarlo como objeto
  // (como se intentó al principio) produce errores de validación
  // confusos, porque Factus lo interpreta como un arreglo con las
  // claves del objeto como índices.
  paymentDetails: DetallePagoFactura[];
  customer: ClienteFactura;
  items: ItemFactura[];
}

export interface FacturaFactusExitosa {
  exitosa: true;
  // El número oficial que le asigna Factus (prefijo + consecutivo, ej.
  // "SETP990037334") — es lo que identifica la factura en
  // descargarPdfFactura()/descargarXmlFactura(), no el reference_code
  // propio de Datum.
  numero: string;
  cufe: string;
  linkQr: string; // página de verificación pública de la DIAN
  linkPublico: string; // página de Factus donde se puede ver el documento
  // Avisos de la propia DIAN que pueden venir incluso con la factura ya
  // validada (ej. que el documento de identidad no coincide con el RUT)
  // — no significan que la factura haya fallado, is_validated es la
  // señal real de éxito. Quedan acá para poder mostrarlos si hace falta.
  // Corregido 2026-11-25: es un arreglo de texto, no un objeto — se tenía
  // mal tipado (nunca se había inspeccionado la forma real hasta probar
  // notas crédito, que devuelve este mismo campo).
  avisosDian: string[];
  data: unknown; // la respuesta completa de Factus, por si se necesita algo no extraído acá
}

export interface FacturaFactusFallida {
  exitosa: false;
  errores: unknown; // los errores de validación que devuelve Factus, campo por campo
  data: unknown;
}

// Crea y valida una factura electrónica — Factus la firma y transmite a
// la DIAN en esta misma llamada (no es un borrador, ver CLAUDE.md).
export async function crearYValidarFacturaFactus(
  credenciales: CredencialesFactus,
  input: FacturaFactusInput,
): Promise<FacturaFactusExitosa | FacturaFactusFallida> {
  const baseUrl = variableRequerida("FACTUS_BASE_URL");
  const token = await obtenerTokenFactus(credenciales);

  const respuesta = await fetch(`${baseUrl}/v2/bills/validate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      numbering_range_id: input.numberingRangeId,
      reference_code: input.referenceCode,
      payment_details: input.paymentDetails.map((detalle) => ({
        payment_form: detalle.paymentForm,
        payment_method_code: detalle.paymentMethodCode,
        amount: detalle.amount,
      })),
      customer: {
        identification_document_code: input.customer.identificationDocumentCode,
        identification: input.customer.identification,
        names: input.customer.names,
        responsibilities: input.customer.responsibilities,
        ...(input.customer.email ? { email: input.customer.email } : {}),
        ...(input.customer.phone ? { phone: input.customer.phone } : {}),
        ...(input.customer.address ? { address: input.customer.address } : {}),
        ...(input.customer.legalOrganizationCode
          ? { legal_organization_code: input.customer.legalOrganizationCode }
          : {}),
        ...(input.customer.company ? { company: input.customer.company } : {}),
      },
      items: input.items.map((item) => ({
        code_reference: item.codeReference,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        unit_measure_code: item.unitMeasureCode,
        standard_code: item.standardCode,
        // Nunca code/rate junto con is_excluded — mismo criterio que el
        // único ejemplo real de Factus para un ítem excluido de IVA.
        taxes: item.taxes.map((impuesto) => ({
          ...(impuesto.code ? { code: impuesto.code } : {}),
          ...(impuesto.rate !== undefined ? { rate: impuesto.rate } : {}),
          ...(impuesto.isExcluded ? { is_excluded: impuesto.isExcluded } : {}),
        })),
        ...(item.discount ? { discount: item.discount } : {}),
      })),
    }),
  });

  const cuerpo = await respuesta.json();
  if (!respuesta.ok || !cuerpo.data?.is_validated) {
    return {
      exitosa: false,
      errores: erroresDeRespuestaFactus(cuerpo, respuesta.status),
      data: cuerpo.data,
    };
  }
  return {
    exitosa: true,
    numero: cuerpo.data.number,
    cufe: cuerpo.data.cufe,
    linkQr: cuerpo.data.links?.qr,
    linkPublico: cuerpo.data.links?.public_url,
    avisosDian: cuerpo.data.errors ?? [],
    data: cuerpo.data,
  };
}

// Construye los items y el monto total para mandarle a Factus (factura o
// nota crédito, misma fórmula en los dos casos — se comparte acá para
// que nunca queden desincronizados entre sí). ventas_items.precio_unitario
// ya incluye el IVA si la empresa es responsable (confirmado con Andrés,
// 2026-11-20) — Factus espera el precio SIN IVA y él mismo suma el 19%
// declarado en "taxes", así que hay que restarlo antes de mandarlo. Si no
// es responsable de IVA, el precio se manda tal cual (nunca tuvo IVA que
// restar) y el ítem va marcado como excluido.
//
// "factorDeCobro" (2026-12-18): en una venta pagada en parte con un cupón, ventas_items
// guarda los productos a su precio completo pero el cliente pagó menos (productos −
// cupón). Qué se factura depende del cupón (ver factorDeFactura() en src/lib/cupones.ts,
// respuesta de Oficina Datum): un cupón de DEVOLUCIÓN se factura completo (factor 1) y el
// cupón se declara como medio de pago (ver detallesDePagoFactura()); un cupón que es un
// DESCUENTO se factura por lo que el cliente pagó, así que el precio de cada línea se
// multiplica por esa fracción ANTES de quitarle el IVA — la misma fracción en todos los
// documentos (factura, su nota crédito y la nota crédito de una devolución), para que
// la factura y sus notas siempre cuadren. Sin cupón vale 1 y nada cambia. Se ajusta el
// precio de cada línea (y no un descuento aparte) porque así no hace falta ningún campo
// nuevo del lado de Factus.
const PORCENTAJE_IVA_FACTURA = 19;
const IVA_FACTURA = PORCENTAJE_IVA_FACTURA / 100;

// Divide dos enteros positivos redondeando al entero más cercano; si queda JUSTO en la mitad,
// lo manda al par (la regla de Factus, ver el cálculo del monto en construirItemsFactura()).
function dividirRedondeandoAlPar(numerador: number, divisor: number): number {
  const resto = numerador % divisor;
  const cociente = (numerador - resto) / divisor;
  const dobleResto = resto * 2;
  if (dobleResto > divisor) return cociente + 1;
  if (dobleResto < divisor) return cociente;
  return cociente % 2 === 0 ? cociente : cociente + 1;
}

export function construirItemsFactura(
  itemsVenta: {
    id: string;
    item_id: string | null;
    nombre_libre: string | null;
    cantidad: number;
    precio_unitario: number;
  }[],
  nombrePorItem: Map<string, string>,
  responsableIva: boolean,
  factorDeCobro = 1,
): { items: ItemFactura[]; monto: number } {
  const items = itemsVenta.map((item) => {
    const precioConIva = Number(item.precio_unitario) * factorDeCobro;
    const price = responsableIva
      ? Math.round((precioConIva / (1 + IVA_FACTURA)) * 100) / 100
      : // Sin IVA que restar el precio va tal cual — salvo que la fracción de cobro
        // lo haya dejado con más de 2 decimales (Factus los trabaja a centavos).
        factorDeCobro === 1
        ? precioConIva
        : Math.round(precioConIva * 100) / 100;
    return {
      codeReference: item.id,
      name: item.nombre_libre ?? nombrePorItem.get(item.item_id ?? "") ?? "Producto",
      quantity: Number(item.cantidad),
      price,
      unitMeasureCode: "94",
      standardCode: "1",
      taxes: responsableIva ? [{ code: "01", rate: PORCENTAJE_IVA_FACTURA }] : [{ isExcluded: true }],
    };
  });
  // El monto tiene que cuadrar EXACTO con el total que calcula Factus a partir de estos
  // mismos items, o Factus rechaza la factura ("La suma de todos los detalles de pago no es
  // igual al total de la factura"). Su regla — medida contra el sandbox real el 2026-12-18 con
  // más de 100 ventas de prueba (incluidas cantidades con decimales), sin ninguna excepción —
  // es: por CADA LÍNEA, la base es precio × cantidad redondeada a centavos y el IVA es el 19%
  // de esa misma base EXACTA (sin redondear antes) redondeado a centavos, los dos redondeos con
  // "la mitad va al par" (un IVA de $19,285 queda en $19,28, no en $19,29); el total es la
  // suma de las líneas. Antes se sumaba todo sin redondear y se redondeaba UNA sola vez al
  // final: con dos líneas de $25.000 daba $49.999,99 cuando Factus esperaba $50.000,00, y de
  // 60 ventas al azar de 1 a 6 líneas la factura se habría rechazado 15 veces. Todo en enteros
  // para no arrastrar errores de decimales. Límite de Factus descubierto de paso: la cantidad
  // admite hasta 2 decimales (con 3 responde "El formato del campo cantidad es inválido").
  const montoCentavos = items.reduce((suma, item) => {
    // La base exacta de la línea, en centésimas de centavo: precio (centavos) × cantidad (×100).
    const baseExacta = Math.round(item.price * 100) * Math.round(item.quantity * 100);
    const baseCentavos = dividirRedondeandoAlPar(baseExacta, 100);
    const ivaCentavos = responsableIva
      ? dividirRedondeandoAlPar(baseExacta * PORCENTAJE_IVA_FACTURA, 10000)
      : 0;
    return suma + baseCentavos + ivaCentavos;
  }, 0);
  return { items, monto: montoCentavos / 100 };
}

// Factus no siempre trae el motivo dentro de "data": un 409 ("Se encontró una
// factura pendiente por enviar a la DIAN"), un 401 o un 500 traen solo
// { status, message } en la raíz. Sin esto, el motivo quedaba en undefined y la
// persona veía "Factus rechazó la factura: undefined" (descubierto 2026-12-17,
// cuando la cuenta compartida de pruebas se bloqueó por la factura pendiente
// de otro desarrollador). Prioridad: los errores campo por campo de Factus, lo
// que traiga "data", el mensaje de la raíz, y por último el código HTTP.
export function erroresDeRespuestaFactus(cuerpo: unknown, estadoHttp: number): unknown {
  const c = cuerpo as { data?: { errors?: unknown }; message?: unknown } | null | undefined;
  return (
    c?.data?.errors ??
    c?.data ??
    (typeof c?.message === "string" && c.message ? `${c.message} (HTTP ${estadoHttp})` : null) ??
    `Factus respondió HTTP ${estadoHttp} sin más detalle.`
  );
}

// Factus devuelve sus errores de validación campo por campo (ej.
// { identification: ["El número de documento no es válido"] }) — esto los
// junta en un texto legible, en vez de mostrar el JSON crudo o un mensaje
// genérico que no dice cuál fue el problema real. Compartida entre crear
// facturas y notas crédito.
export function formatearErroresFactus(errores: unknown): string {
  if (typeof errores === "string") return errores;
  if (errores && typeof errores === "object") {
    const partes = Object.entries(errores as Record<string, unknown>).map(([campo, valor]) => {
      const texto = Array.isArray(valor) ? valor.join(", ") : String(valor);
      return `${campo}: ${texto}`;
    });
    if (partes.length > 0) return partes.join(" | ");
  }
  return JSON.stringify(errores);
}

// Tipos compartidos entre nota crédito y nota débito — Factus usa
// exactamente la misma forma de cuerpo y de respuesta para las dos
// (confirmado contra el sandbox real, 2026-11-25: notas crédito con
// "/v2/credit-notes/validate" y notas débito con "/v2/debit-notes/validate",
// mismos campos, misma respuesta con "cude" y "links"). Solo cambia el
// endpoint y el catálogo de valores válidos de correction_concept_code
// (nunca intercambiables entre las dos).
export interface NotaAjusteFactusInput {
  // El número que asignó Factus a la factura que se está ajustando (ej.
  // "SETP990037334") — no el reference_code propio de Datum.
  billNumber: string;
  // El rango de numeración PROPIO de este tipo de documento — nunca el
  // mismo que usan las facturas, ni el de notas crédito para una nota
  // débito o viceversa. Confirmado probando el sandbox real (2026-11-25):
  // Factus devuelve "El campo id rango de numeración es inválido" si se
  // reusa el de otro tipo de documento.
  numberingRangeId: number;
  referenceCode: string;
  // Código de concepto de corrección del catálogo de la DIAN — el
  // catálogo válido depende de si es nota crédito o nota débito.
  correctionConceptCode: string;
  paymentDetails: DetallePagoFactura[];
  customer: ClienteFactura;
  items: ItemFactura[];
}

export interface NotaAjusteFactusExitosa {
  exitosa: true;
  // El número propio de la nota (ej. "NC2645" o "ND635") — distinto al
  // de la factura que ajusta.
  numero: string;
  // Código Único de Documento Electrónico — el equivalente al CUFE para
  // este tipo de documento (confirmado contra la respuesta real de
  // Factus: el campo se llama "cude", no "cufe").
  cude: string;
  linkQr: string;
  linkPublico: string;
  avisosDian: string[];
  data: unknown;
}

export interface NotaAjusteFactusFallida {
  exitosa: false;
  errores: unknown;
  data: unknown;
}

// Un error ANTES de mandarle el documento a Factus (no se pudo iniciar sesión, o
// falta la configuración): se sabe con certeza que no se emitió nada, así que
// quien lo atrapa puede descartar el intento sin riesgo de dejar una nota "perdida"
// en Factus. Cualquier otro error (se cae la conexión mientras se manda el
// documento) NO dice si Factus alcanzó a recibirlo. Sigue siendo un Error normal
// con el mismo mensaje para quien solo lo muestre.
export class ErrorAntesDeEmitirFactus extends Error {}

// Implementación compartida — arma el mismo cuerpo de nota crédito/débito
// y lo manda al endpoint que corresponda. No se exporta directamente:
// crearNotaCreditoFactus()/crearNotaDebitoFactus() son los puntos de
// entrada reales, cada uno fijando su propio endpoint.
async function crearNotaAjusteFactus(
  endpoint: "/v2/credit-notes/validate" | "/v2/debit-notes/validate",
  credenciales: CredencialesFactus,
  input: NotaAjusteFactusInput,
): Promise<NotaAjusteFactusExitosa | NotaAjusteFactusFallida> {
  // Todo lo que falle hasta acá (falta la configuración, o no se pudo iniciar
  // sesión en Factus) pasó ANTES de mandarle el documento: se sabe con certeza
  // que no se emitió nada.
  let baseUrl: string;
  let token: string;
  try {
    baseUrl = variableRequerida("FACTUS_BASE_URL");
    token = await obtenerTokenFactus(credenciales);
  } catch (error) {
    throw new ErrorAntesDeEmitirFactus(error instanceof Error ? error.message : String(error));
  }

  const respuesta = await fetch(`${baseUrl}${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      bill_number: input.billNumber,
      numbering_range_id: input.numberingRangeId,
      reference_code: input.referenceCode,
      correction_concept_code: input.correctionConceptCode,
      payment_details: input.paymentDetails.map((detalle) => ({
        payment_form: detalle.paymentForm,
        payment_method_code: detalle.paymentMethodCode,
        amount: detalle.amount,
      })),
      customer: {
        identification_document_code: input.customer.identificationDocumentCode,
        identification: input.customer.identification,
        names: input.customer.names,
        responsibilities: input.customer.responsibilities,
        ...(input.customer.email ? { email: input.customer.email } : {}),
        ...(input.customer.phone ? { phone: input.customer.phone } : {}),
        ...(input.customer.address ? { address: input.customer.address } : {}),
        ...(input.customer.legalOrganizationCode
          ? { legal_organization_code: input.customer.legalOrganizationCode }
          : {}),
        ...(input.customer.company ? { company: input.customer.company } : {}),
      },
      items: input.items.map((item) => ({
        code_reference: item.codeReference,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        unit_measure_code: item.unitMeasureCode,
        standard_code: item.standardCode,
        taxes: item.taxes.map((impuesto) => ({
          ...(impuesto.code ? { code: impuesto.code } : {}),
          ...(impuesto.rate !== undefined ? { rate: impuesto.rate } : {}),
          ...(impuesto.isExcluded ? { is_excluded: impuesto.isExcluded } : {}),
        })),
        ...(item.discount ? { discount: item.discount } : {}),
      })),
    }),
  });

  const cuerpo = await respuesta.json();
  if (!respuesta.ok || !cuerpo.data?.is_validated) {
    return {
      exitosa: false,
      errores: erroresDeRespuestaFactus(cuerpo, respuesta.status),
      data: cuerpo.data,
    };
  }
  return {
    exitosa: true,
    numero: cuerpo.data.number,
    cude: cuerpo.data.cude,
    linkQr: cuerpo.data.links?.qr,
    linkPublico: cuerpo.data.links?.public_url,
    avisosDian: cuerpo.data.errors ?? [],
    data: cuerpo.data,
  };
}

// Anula una factura electrónica ya validada — Factus la valida y
// transmite a la DIAN en esta misma llamada, igual que una factura. La
// factura original nunca se borra ni cambia; esta nota crédito queda
// como un documento aparte, enlazado a ella.
export async function crearNotaCreditoFactus(
  credenciales: CredencialesFactus,
  input: NotaAjusteFactusInput,
): Promise<NotaAjusteFactusExitosa | NotaAjusteFactusFallida> {
  return crearNotaAjusteFactus("/v2/credit-notes/validate", credenciales, input);
}

// Agrega un cobro extra sobre una factura ya validada (ej. un interés
// por mora, un ajuste de precio) — lo contrario de una nota crédito.
export async function crearNotaDebitoFactus(
  credenciales: CredencialesFactus,
  input: NotaAjusteFactusInput,
): Promise<NotaAjusteFactusExitosa | NotaAjusteFactusFallida> {
  return crearNotaAjusteFactus("/v2/debit-notes/validate", credenciales, input);
}

// Elimina una nota crédito que Factus creó pero la DIAN no validó — según la
// documentación de Factus ("Eliminar no validada" de notas crédito):
// DELETE /v2/credit-notes/reference/{reference_code} (sin "destroy", distinto
// al de facturas), y solo funciona con notas NO validadas. Sin esto, una nota
// rechazada queda viva en Factus y bloquea las siguientes de esa empresa (409).
// Es un intento de limpieza: nunca lanza, y devuelve si Factus confirmó que la
// eliminó (un 404 es normal: significa que la nota nunca llegó a crearse).
// Ruta tomada de la documentación; sin probar todavía contra el sandbox real.
export async function eliminarNotaCreditoNoValidadaFactus(
  credenciales: CredencialesFactus,
  referenceCode: string,
): Promise<boolean> {
  try {
    const baseUrl = variableRequerida("FACTUS_BASE_URL");
    const token = await obtenerTokenFactus(credenciales);
    const respuesta = await fetch(
      `${baseUrl}/v2/credit-notes/reference/${encodeURIComponent(referenceCode)}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } },
    );
    return respuesta.ok;
  } catch {
    return false;
  }
}

// Descarga el PDF de una factura YA validada — Factus lo entrega como
// texto en base64 dentro del JSON, no como un archivo binario directo
// ni como una URL para descargar después; hay que decodificarlo del
// lado de quien llame esta función. "numero" es el que asignó Factus
// (ej. "SETP990037334"), no el reference_code propio de Datum.
export async function descargarPdfFactura(
  credenciales: CredencialesFactus,
  numero: string,
): Promise<{ nombreArchivo: string; pdfBase64: string }> {
  const baseUrl = variableRequerida("FACTUS_BASE_URL");
  const token = await obtenerTokenFactus(credenciales);
  const respuesta = await fetch(`${baseUrl}/v2/bills/${numero}/download-pdf`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const cuerpo = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(cuerpo.message ?? "No se pudo descargar el PDF de la factura.");
  }
  return { nombreArchivo: cuerpo.data.file_name, pdfBase64: cuerpo.data.pdf_base_64_encoded };
}

// Mismo patrón que descargarPdfFactura(), confirmado igual contra el
// sandbox real.
export async function descargarXmlFactura(
  credenciales: CredencialesFactus,
  numero: string,
): Promise<{ nombreArchivo: string; xmlBase64: string }> {
  const baseUrl = variableRequerida("FACTUS_BASE_URL");
  const token = await obtenerTokenFactus(credenciales);
  const respuesta = await fetch(`${baseUrl}/v2/bills/${numero}/download-xml`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const cuerpo = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(cuerpo.message ?? "No se pudo descargar el XML de la factura.");
  }
  return { nombreArchivo: cuerpo.data.file_name, xmlBase64: cuerpo.data.xml_base_64_encoded };
}

// Hace que Factus mismo le mande la factura por correo al cliente, con la
// representación gráfica dentro de un ZIP — confirmado contra la
// documentación real (developers.factus.com.co/facturas/enviar-correo,
// 2026-11-20), no adivinado: POST, cuerpo { email }, el correo de destino
// va explícito ahí, Factus no asume el que quedó guardado en el cliente de
// la factura. La documentación no muestra la forma de una respuesta
// exitosa (solo el cuerpo del request) — por eso esta función no intenta
// leer nada de vuelta, solo confirma que la llamada no haya fallado.
// "numero" es el que asignó Factus (ej. "SETP990037334"), no el
// reference_code propio de Datum.
export async function enviarFacturaPorCorreo(
  credenciales: CredencialesFactus,
  numero: string,
  email: string,
): Promise<void> {
  const baseUrl = variableRequerida("FACTUS_BASE_URL");
  const token = await obtenerTokenFactus(credenciales);
  const respuesta = await fetch(`${baseUrl}/v2/bills/${numero}/send-email`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email }),
  });
  if (!respuesta.ok) {
    // Se muestra el texto crudo de la respuesta (en vez de adivinar en qué
    // campo viene el mensaje, ej. .message) porque esta llamada todavía no
    // se ha confirmado contra el sandbox real — así se ve el motivo
    // exacto en el primer intento, sin tener que adivinar dos veces.
    const textoCrudo = await respuesta.text();
    throw new Error(`Factus respondió ${respuesta.status}: ${textoCrudo || "(sin detalle)"}`);
  }
}
