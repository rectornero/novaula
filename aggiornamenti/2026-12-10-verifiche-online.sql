-- Novaula 3.13.0 · Verifiche online: le risposte arrivano al docente con il solo codice anonimo.
-- Nero, 2026-12-10: «Novaula database, code only». Condizioni di Licensing
-- (management/licensing/audits/2026-12-10-pr73-verifiche-online.md):
--  1. solo verifica, codice, versione, risposte e orari: niente IP, user agent o nomi;
--  2. gli studenti (anon) possono solo consegnare, con una funzione che controlla dimensione, codice e finestra aperta;
--     legge solo il docente;
--  3. si cancella quando il docente segna la verifica come registrata, e comunque dopo 30 giorni
--     (quando apre l'Area docente, con conferma del numero; nessun cron).
-- Solo aggiunte: si può eseguire più volte.

create table if not exists verifiche_online_finestre (
  verifica text primary key,                -- es. '3e-2026-12-<codice>'
  titolo text not null,
  aperta_fino timestamptz,                  -- null = consegne chiuse
  chiave jsonb,                             -- soluzioni: le legge solo il docente
  aggiornata timestamptz not null default now()
);
create table if not exists verifiche_online (
  id uuid primary key default gen_random_uuid(),
  verifica text not null references verifiche_online_finestre(verifica) on delete cascade,
  codice text not null check (codice ~ '^[A-Z0-9-]{2,10}$'),
  variante text not null check (variante in ('A','B')),
  risposte jsonb not null,
  iniziata timestamptz,
  consegnata timestamptz not null default now()
);
create index if not exists verifiche_online_verifica on verifiche_online (verifica, consegnata);

alter table verifiche_online_finestre enable row level security;
alter table verifiche_online enable row level security;
-- nessuna policy per anon: niente lettura e niente scrittura diretta
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'verifiche_online_finestre' and policyname = 'docente') then
    create policy docente on verifiche_online_finestre for all using (current_user_is_teacher()) with check (current_user_is_teacher());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'verifiche_online' and policyname = 'docente legge') then
    create policy "docente legge" on verifiche_online for select using (current_user_is_teacher());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'verifiche_online' and policyname = 'docente cancella') then
    create policy "docente cancella" on verifiche_online for delete using (current_user_is_teacher());
  end if;
end $$;
revoke all on verifiche_online from anon;
revoke all on verifiche_online_finestre from anon;

-- La consegna: l'unico modo in cui uno studente scrive.
create or replace function verifica_consegna(p_verifica text, p_codice text, p_variante text, p_risposte jsonb, p_iniziata timestamptz default null)
returns text language plpgsql security definer set search_path = public as $$
declare f verifiche_online_finestre;
begin
  select * into f from verifiche_online_finestre where verifica = p_verifica;
  if f.verifica is null then raise exception 'Verifica sconosciuta.'; end if;
  if f.aperta_fino is null or f.aperta_fino < now() then
    raise exception 'Le consegne sono chiuse: chiedi al professore di aprirle.';
  end if;
  if p_codice is null or upper(p_codice) !~ '^[A-Z0-9-]{2,10}$' then raise exception 'Codice non valido.'; end if;
  if p_variante not in ('A','B') then raise exception 'Versione non valida.'; end if;
  if p_risposte is null or jsonb_typeof(p_risposte) <> 'object' or octet_length(p_risposte::text) > 30000 then
    raise exception 'Risposte non valide o troppo lunghe.';
  end if;
  if (select count(*) from verifiche_online where verifica = p_verifica and codice = upper(p_codice)) >= 3 then
    raise exception 'Questo codice ha già consegnato: chiedi al professore.';
  end if;
  insert into verifiche_online (verifica, codice, variante, risposte, iniziata)
  values (p_verifica, upper(p_codice), p_variante, p_risposte, case when p_iniziata between now() - interval '1 day' and now() then p_iniziata end);
  return 'ok';
end $$;
revoke all on function verifica_consegna(text, text, text, jsonb, timestamptz) from public;
grant execute on function verifica_consegna(text, text, text, jsonb, timestamptz) to anon, authenticated;

-- Pulizia a 30 giorni, chiamata dall'Area docente dopo la conferma del docente.
create or replace function verifiche_online_scadute(p_cancella boolean default false)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente.'; end if;
  select count(*) into n from verifiche_online where consegnata < now() - interval '30 days';
  if p_cancella then delete from verifiche_online where consegnata < now() - interval '30 days'; end if;
  return n;
end $$;
revoke all on function verifiche_online_scadute(boolean) from public;
grant execute on function verifiche_online_scadute(boolean) to authenticated;
