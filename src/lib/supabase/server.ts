import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { conUsuarioEnMemoria } from "./usuario";

export async function createClient() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Se llama desde un Server Component; el middleware ya refresca la sesión.
          }
        },
      },
    },
  );

  // `auth.getUser()` deja de ir a Supabase en cada llamada: recuerda un minuto que esa
  // sesión ya se comprobó (ver src/lib/supabase/usuario.ts).
  conUsuarioEnMemoria(supabase.auth);
  return supabase;
}
