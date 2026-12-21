import type { SupabaseClient, User } from "@supabase/supabase-js";

// Cada vez que se abre una pantalla, el código le pregunta a Supabase "¿quién es esta
// persona y su sesión sigue viva?" (`auth.getUser()`) — en el proxy y otra vez en la
// pantalla. Son dos viajes de red, uno detrás del otro, antes de que la pantalla pueda
// siquiera empezar a pedir sus datos: por eso toda pantalla tardaba de más.
//
// Esto recuerda en la memoria del servidor, durante un minuto, que ESA sesión exacta
// (el token completo) ya se comprobó con Supabase. Mientras tanto responde al instante,
// sin viaje de red. Pasado el minuto, vuelve a preguntarle a Supabase.
//
// Qué NO cambia: la comprobación sigue siendo contra Supabase (no se confía en lo que
// diga la cookie por sí sola — un token inventado nunca está en la memoria, así que
// siempre se comprueba), y si alguien inicia sesión en otro dispositivo (lo que cierra
// las demás sesiones, ver `login()`), la sesión vieja se da cuenta como máximo un minuto
// después. Antes era en la siguiente petición; el documento ya aceptaba hasta una hora.
// Los datos siguen protegidos por Row Level Security, que valida el token en cada
// consulta sin importar nada de esto.
const VIGENCIA_MS = 60_000;
const MAXIMO_GUARDADOS = 500;
const verificados = new Map<string, { usuario: User; hasta: number }>();

type Auth = SupabaseClient["auth"];

function guardar(token: string, usuario: User, ahora: number) {
  if (verificados.size >= MAXIMO_GUARDADOS) {
    for (const [clave, valor] of verificados) {
      if (valor.hasta <= ahora) verificados.delete(clave);
    }
    if (verificados.size >= MAXIMO_GUARDADOS) verificados.clear();
  }
  verificados.set(token, { usuario, hasta: ahora + VIGENCIA_MS });
}

// Cambia `auth.getUser()` (sin argumentos) por la versión que primero mira la memoria.
// Con un token explícito (`getUser(jwt)`) hace exactamente lo de siempre.
export function conUsuarioEnMemoria(auth: Auth): void {
  const original = auth.getUser.bind(auth);

  auth.getUser = (async (jwt?: string) => {
    if (jwt) return original(jwt);

    // Lee la sesión de la cookie (no sale a la red, salvo para renovar un token vencido).
    const {
      data: { session },
    } = await auth.getSession();
    const token = session?.access_token;
    if (!token) return original();

    const ahora = Date.now();
    const guardado = verificados.get(token);
    if (guardado && guardado.hasta > ahora) {
      return { data: { user: guardado.usuario }, error: null };
    }

    const respuesta = await original();
    if (respuesta.data.user) guardar(token, respuesta.data.user, ahora);
    return respuesta;
  }) as Auth["getUser"];
}

// El id de la persona según la cookie de sesión, leído SIN preguntarle nada a Supabase
// (solo decodifica el token que ya viene en la cookie). Sirve para lanzar ya mismo la
// consulta del perfil mientras `auth.getUser()` comprueba la sesión, en vez de esperar
// una cosa y después la otra. No es una comprobación de seguridad: lo que lee de la base
// de datos sigue protegido por Row Level Security, que valida el token por su cuenta, y
// quien lo usa descarta el resultado si `getUser()` no confirma a la misma persona.
export async function idDeLaSesion(auth: Auth): Promise<string | null> {
  const {
    data: { session },
  } = await auth.getSession();
  const token = session?.access_token;
  if (!token) return null;
  try {
    const carga = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
    return typeof carga.sub === "string" ? carga.sub : null;
  } catch {
    return null;
  }
}
