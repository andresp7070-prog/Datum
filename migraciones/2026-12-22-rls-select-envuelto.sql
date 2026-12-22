-- ============================================================
-- Reglas de seguridad más rápidas con mucho volumen (2026-12-22)
-- ============================================================
-- Cambia SOLO cómo están escritas las reglas (políticas) de las tablas del
-- esquema "public": las funciones mi_empresa_id(), es_admin(), mi_punto_venta_id()
-- y auth.uid() pasan a llamarse envueltas en un select — por ejemplo
-- (select mi_empresa_id()) — para que Postgres las ejecute UNA vez por
-- consulta y no una vez por cada fila. Quién ve y quién puede modificar qué
-- NO cambia. No toca datos, tablas, vistas ni funciones, ni las reglas de
-- storage.objects (fotos y logos).
--
-- Se puede correr dos veces sin problema: la segunda vez no cambia nada.
-- Correr primero en Datum-test-first y después en Datum (producción).

do $$
declare
  -- cómo aparece una llamada ya envuelta, y una suelta, en el texto de una regla
  envuelta_fn  constant text := '\(\s*SELECT\s+((public\.)?(mi_empresa_id|es_admin|mi_punto_venta_id))\(\)(\s+AS\s+\3)?\s*\)';
  envuelta_uid constant text := '\(\s*SELECT\s+auth\.uid\(\)(\s+AS\s+uid)?\s*\)';
  suelta_fn    constant text := '(?<![\w.])((public\.)?(mi_empresa_id|es_admin|mi_punto_venta_id))\(\)';
  suelta_uid   constant text := '(?<![\w.])auth\.uid\(\)';
  p record;
  textos text[];
  hay_suelta boolean;
  i int;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
    order by tablename, policyname
  loop
    textos := array[p.qual, p.with_check];
    hay_suelta := false;
    for i in 1..2 loop
      if textos[i] is not null
         and regexp_replace(regexp_replace(textos[i], envuelta_fn, '', 'gi'), envuelta_uid, '', 'gi')
             ~* (suelta_fn || '|' || suelta_uid) then
        hay_suelta := true;
      end if;
    end loop;
    if hay_suelta then
      for i in 1..2 loop
        if textos[i] is not null then
          -- primero se deshace cualquier envoltura previa y luego se envuelve todo, para no envolver dos veces
          textos[i] := regexp_replace(regexp_replace(regexp_replace(regexp_replace(
                         textos[i],
                         envuelta_fn, '\1()', 'gi'),
                         envuelta_uid, 'auth.uid()', 'gi'),
                         suelta_fn, '(select \1())', 'g'),
                         suelta_uid, '(select auth.uid())', 'g');
        end if;
      end loop;
      execute format(
        'alter policy %I on %I.%I%s%s',
        p.policyname, p.schemaname, p.tablename,
        case when textos[1] is not null then ' using (' || textos[1] || ')' else '' end,
        case when textos[2] is not null then ' with check (' || textos[2] || ')' else '' end
      );
    end if;
  end loop;
end $$;

-- Comprobación (solo lectura, sirve en cualquier momento): "con_llamada_suelta" debe dar 0.
select
  count(*) as politicas_en_public,
  count(*) filter (where
    regexp_replace(regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''),
      '\(\s*SELECT\s+((public\.)?(mi_empresa_id|es_admin|mi_punto_venta_id))\(\)(\s+AS\s+\3)?\s*\)', '', 'gi'),
      '\(\s*SELECT\s+auth\.uid\(\)(\s+AS\s+uid)?\s*\)', '', 'gi')
    ~* '(?<![\w.])((public\.)?(mi_empresa_id|es_admin|mi_punto_venta_id))\(\)|(?<![\w.])auth\.uid\(\)'
  ) as con_llamada_suelta
from pg_policies
where schemaname = 'public';
