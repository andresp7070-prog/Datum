import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { idDeLaSesion } from "@/lib/supabase/usuario";

type Empresa = {
  id: string;
  nombre: string;
  tipo_negocio: string | null;
  modulos_activos: string[];
  permite_apartados: boolean;
  terminos_aceptados_en: string | null;
  activa: boolean;
  factura_electronica_activa: boolean;
  // Lo de abajo lo piden varias pantallas por su cuenta (cada una repetía su propia consulta
  // a `perfiles`/`empresas`, una detrás de otra). Viene en la misma consulta de siempre.
  // Pueden faltar (undefined) si se usó la consulta de respaldo — ver leerPerfil().
  crm_modo?: string | null;
  metodos_pago_disponibles?: string[] | null;
  logo_path?: string | null;
  hora_apertura?: string | null;
  hora_cierre?: string | null;
  atiende_festivos?: boolean | null;
  dias_atencion?: string[] | null;
  puntos_venta?: { id: string; nombre: string; activo: boolean }[];
};

export type Perfil = {
  id: string;
  rol: string;
  rol_empresa: "administrador" | "vendedor";
  nombre: string | null;
  empresa_id: string | null;
  punto_venta_id: string | null;
  debe_cambiar_password: boolean;
  ultima_actualizacion_vista_id: string | null;
  empresas: Empresa | null;
};

const CAMPOS_PERFIL =
  "id, rol, rol_empresa, nombre, empresa_id, punto_venta_id, debe_cambiar_password, ultima_actualizacion_vista_id";
const CAMPOS_EMPRESA =
  "id, nombre, tipo_negocio, modulos_activos, permite_apartados, terminos_aceptados_en, activa, factura_electronica_activa";
// Lo que además piden las pantallas (ver el tipo Empresa). `puntos_venta` va dentro de la
// misma consulta: así las pantallas ya no piden los puntos de venta aparte.
const CAMPOS_EMPRESA_EXTRA =
  "crm_modo, metodos_pago_disponibles, logo_path, hora_apertura, hora_cierre, atiende_festivos, dias_atencion, puntos_venta ( id, nombre, activo )";

type Cliente = Awaited<ReturnType<typeof createClient>>;

async function leerPerfil(supabase: Cliente, uid: string): Promise<Perfil | null> {
  const completo = await supabase
    .from("perfiles")
    .select(`${CAMPOS_PERFIL}, empresas ( ${CAMPOS_EMPRESA}, ${CAMPOS_EMPRESA_EXTRA} )`)
    .eq("id", uid)
    .single();
  if (!completo.error) return completo.data as unknown as Perfil | null;
  // Sin fila de perfil no hay nada que reintentar con otra consulta.
  if (completo.error.code === "PGRST116") return null;

  // Respaldo: si por alguna razón esa consulta ampliada falla (ej. una columna que todavía
  // no existe en alguna de las dos bases de datos), se vuelve a la consulta de siempre para
  // que nadie se quede sin poder entrar. Las pantallas que usan los campos extra ya traen
  // sus valores por defecto de antes para cuando no lleguen.
  console.error("getPerfilActual: la consulta ampliada falló, uso la básica:", completo.error.message);
  const basico = await supabase
    .from("perfiles")
    .select(`${CAMPOS_PERFIL}, empresas ( ${CAMPOS_EMPRESA} )`)
    .eq("id", uid)
    .single();
  return basico.data as unknown as Perfil | null;
}

// `cache` hace que, dentro de UNA misma petición, esto se calcule una sola vez aunque lo
// pidan el layout, el layout del módulo y la página (antes cada uno repetía el viaje a la
// base de datos). Fuera de una pantalla (acciones, rutas) no memoriza nada: se comporta
// como una función normal.
//
// La comprobación de la sesión y la lectura del perfil salen AL MISMO TIEMPO (antes iban una
// detrás de otra): se lanza la consulta del perfil con el id que trae la cookie y, si
// Supabase no confirma a esa misma persona, se descarta. Lo que se lee sigue protegido por
// Row Level Security, que valida el token por su cuenta.
export const getPerfilActual = cache(async (): Promise<Perfil | null> => {
  const supabase = await createClient();
  const uid = await idDeLaSesion(supabase.auth);
  if (!uid) return null;

  const [
    {
      data: { user },
    },
    perfil,
  ] = await Promise.all([supabase.auth.getUser(), leerPerfil(supabase, uid)]);

  if (!user || user.id !== uid) return null;

  // La relación empresa_id -> empresas.id es uno-a-uno; Supabase la tipa como
  // arreglo por falta de tipos generados, pero en tiempo de ejecución es un objeto.
  return perfil;
});

// Cualquier rol de plataforma (soporte o dueño) — distinto de un rol dentro
// de una empresa cliente. No confundir con requerirAdmin(): esto no protege
// el reporte global, solo decide navegación general (a dónde aterriza, qué
// ve el menú). El reporte global exige además el id exacto del usuario.
export function esRolDePlataforma(rol: string | undefined) {
  return rol === "admin" || rol === "super_admin";
}

// Bloquea el acceso directo por URL a un módulo que la empresa no tiene
// activo, o que el rol de la persona dentro de la empresa no le permite ver
// (aunque no aparezca en el menú, alguien podría intentar entrar escribiendo
// la dirección a mano). Un "vendedor" solo puede ver Ventas.
export async function requerirModulo(modulo: string) {
  const perfil = await getPerfilActual();
  if (esRolDePlataforma(perfil?.rol)) return;

  if (perfil?.rol_empresa === "vendedor" && modulo !== "ventas") {
    redirect("/ventas");
  }

  const modulosActivos = perfil?.empresas?.modulos_activos ?? [];
  if (!modulosActivos.includes(modulo)) {
    redirect("/resumen");
  }
}

// Bloquea el acceso al panel de administrador y sus pantallas (reporte
// global, editar plan de un cliente) a exactamente una cuenta — la de Andrés,
// identificada por su id de usuario en SUPER_ADMIN_USER_ID. No basta con
// tener rol = 'admin': si en el futuro existe otra cuenta con ese rol, esta
// función igual la bloquea. Es intencional — este panel ve datos de todas
// las empresas cliente juntas, y debe quedar exclusivo de una sola persona.
export async function requerirAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const superAdminId = process.env.SUPER_ADMIN_USER_ID;
  if (!user || !superAdminId || user.id !== superAdminId) {
    redirect("/resumen");
  }
}
