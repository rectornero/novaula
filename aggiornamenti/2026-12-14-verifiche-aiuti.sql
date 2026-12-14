-- Novaula 3.15.0 · Verifiche online: gli aiuti a pagamento (uno per domanda, costa metà dei punti della domanda).
-- Nero, 2026-12-14. Nella verifica vera il testo dell'aiuto NON è nella pagina: lo dà questa funzione,
-- che segna quale codice ha chiesto quale aiuto, così il docente toglie i punti con certezza.
-- Stesse condizioni di Licensing delle consegne (audits/2026-12-10-pr73-verifiche-online.md): solo il codice anonimo,
-- niente IP, user agent o nomi; legge solo il docente; si cancella con le consegne e comunque dopo 30 giorni.
-- Dopo 2026-12-10-verifiche-online.sql. Solo aggiunte e funzioni sostituite: si può eseguire più volte.

create table if not exists verifiche_online_aiuti (
  verifica text not null references verifiche_online_finestre(verifica) on delete cascade,
  codice text not null check (codice ~ '^[A-Z0-9-]{2,10}$'),
  domanda text not null check (domanda ~ '^[a-z][0-9]{1,2}$'),
  chiesto timestamptz not null default now(),
  primary key (verifica, codice, domanda)
);
alter table verifiche_online_aiuti enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'verifiche_online_aiuti' and policyname = 'docente legge') then
    create policy "docente legge" on verifiche_online_aiuti for select using (current_user_is_teacher());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'verifiche_online_aiuti' and policyname = 'docente cancella') then
    create policy "docente cancella" on verifiche_online_aiuti for delete using (current_user_is_teacher());
  end if;
end $$;
revoke all on verifiche_online_aiuti from anon;

-- L'aiuto: solo a consegne aperte, solo per una domanda che esiste. Chiederlo di nuovo non costa di più.
create or replace function verifica_aiuto(p_verifica text, p_codice text, p_variante text, p_domanda text)
returns text language plpgsql security definer set search_path = public as $$
declare f verifiche_online_finestre; t text; c text := upper(coalesce(p_codice, ''));
begin
  select * into f from verifiche_online_finestre where verifica = p_verifica;
  if f.verifica is null then raise exception 'Verifica sconosciuta.'; end if;
  if f.aperta_fino is null or f.aperta_fino < now() then
    raise exception 'La verifica è chiusa: gli aiuti si chiedono solo mentre è aperta.';
  end if;
  if c !~ '^[A-Z0-9-]{2,10}$' then raise exception 'Codice non valido.'; end if;
  if p_variante not in ('A','B') or coalesce(p_domanda, '') !~ '^[a-z][0-9]{1,2}$' then raise exception 'Domanda non valida.'; end if;
  t := f.chiave -> 'varianti' -> p_variante -> 'suggerimenti' ->> p_domanda;
  if t is null then raise exception 'Per questa domanda non c''è un aiuto.'; end if;
  if (select count(*) from verifiche_online_aiuti where verifica = p_verifica) >= 3000 then
    raise exception 'Troppe richieste: chiedi al professore.';
  end if;
  insert into verifiche_online_aiuti (verifica, codice, domanda) values (p_verifica, c, p_domanda)
  on conflict do nothing;
  return t;
end $$;
revoke all on function verifica_aiuto(text, text, text, text) from public;
grant execute on function verifica_aiuto(text, text, text, text) to anon, authenticated;

-- Pulizia a 30 giorni: ora anche gli aiuti.
create or replace function verifiche_online_scadute(p_cancella boolean default false)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente.'; end if;
  select count(*) into n from verifiche_online where consegnata < now() - interval '30 days';
  if p_cancella then
    delete from verifiche_online where consegnata < now() - interval '30 days';
    delete from verifiche_online_aiuti where chiesto < now() - interval '30 days';
  end if;
  return n;
end $$;
revoke all on function verifiche_online_scadute(boolean) from public;
grant execute on function verifiche_online_scadute(boolean) to authenticated;
