import { NextResponse } from "next/server";
import { urlBaseApp, urlRedirectGoogle } from "@/lib/google";

// Ruta de diagnóstico de la conexión con Google Calendar. Nació el 2026-08-11
// para el error "Missing required parameter: client_id": confirma si las
// variables de entorno de Google realmente le llegan a la función en
// producción y cuál es la dirección de retorno que tiene que estar registrada
// en Google Cloud, sin exponer ningún valor sensible (solo booleanos y URLs
// públicas).
//
// DECISIÓN DE ANDRÉS (2026-12-22): SE QUEDA ACTIVA, aunque antes dijera
// "borrar". La va a usar al configurar Google para registrar clientes y
// agendar llamadas con ellos, para que comprobarlo sea abrir una dirección.
// No la borres. Ojo: no pide sesión (las rutas /api/* no pasan por el proxy),
// así que cualquiera puede abrirla; si algún día se quiere restringir a la
// cuenta de administrador, es un cambio chico.
export async function GET() {
  return NextResponse.json({
    tieneClientId: Boolean(process.env.GOOGLE_CLIENT_ID),
    tieneClientSecret: Boolean(process.env.GOOGLE_CLIENT_SECRET),
    appUrl: urlBaseApp(),
    redirectUriQueDebeEstarEnGoogle: urlRedirectGoogle(),
  });
}
