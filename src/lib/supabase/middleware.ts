import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { conUsuarioEnMemoria } from "./usuario";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Igual que en las pantallas: la sesión se comprueba con Supabase, pero no en cada
  // petición — solo si pasó más de un minuto desde la última vez (ver usuario.ts).
  conUsuarioEnMemoria(supabase.auth);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = request.nextUrl.pathname.startsWith("/login");
  // Accesibles sin sesión: la raíz (landing pública — src/app/page.tsx
  // decide ahí mismo si muestra la landing o redirige adentro de la
  // plataforma), recuperar contraseña (pide el correo), el enlace del
  // correo que la confirma (todavía no hay sesión hasta que se valide el
  // token ahí adentro), y Términos/Privacidad como páginas propias (para
  // que Google pueda visitarlas directamente desde la pantalla de
  // consentimiento de OAuth — ver src/app/terminos y src/app/privacidad).
  const esRutaPublica =
    isLoginPage ||
    request.nextUrl.pathname === "/" ||
    request.nextUrl.pathname.startsWith("/recuperar-password") ||
    request.nextUrl.pathname.startsWith("/auth/confirm") ||
    request.nextUrl.pathname.startsWith("/terminos") ||
    request.nextUrl.pathname.startsWith("/privacidad");

  if (!user && !esRutaPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
