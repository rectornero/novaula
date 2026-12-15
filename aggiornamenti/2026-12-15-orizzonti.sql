-- Novaula · Metodo Orizzonti (campione 1D/1E): diari di progetto e pagine della Biblioteca.
-- NON ANCORA APPLICATO. Va eseguito solo dopo il via libera di Licensing e dopo il backup del database
-- (Actions > Database backup > Run workflow). Finché queste tabelle non esistono, Novaula tiene
-- diari e pagine solo sul dispositivo (orizzonti.js passa da solo al database quando le trova).
--
-- Niente dati personali: nessun nome, nessun obiettivo, nessun voto. Diari e pagine non sono firmati.
-- Un diario si scrive solo con la sua chiave (parole a caso che lo studente tiene sul quaderno);
-- nel database c'è solo l'impronta SHA-256 della chiave. Le pagine della Biblioteca le può migliorare
-- chiunque; ogni versione resta. Il docente può nascondere diari, voci e pagine.
-- Si può rieseguire: usa solo create if not exists / create or replace (nessun drop: il connettore li annulla).

create extension if not exists pgcrypto with schema extensions;

create table if not exists orizzonti_diari (
  id uuid primary key default gen_random_uuid(),
  class_id text not null references classes(id),
  titolo text not null check (char_length(titolo) between 3 and 120),
  orizzonte text check (orizzonte is null or char_length(orizzonte) <= 400),
  chiave_hash text not null,
  nascosto boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orizzonti_diari_classe on orizzonti_diari (class_id, updated_at desc);

create table if not exists orizzonti_voci (
  id uuid primary key default gen_random_uuid(),
  diario_id uuid not null references orizzonti_diari(id) on delete cascade,
  tipo text not null check (tipo in ('provato', 'trovato', 'costruito', 'lasciato', 'domanda', 'bloccato')),
  testo text not null check (char_length(testo) between 1 and 2000),
  link text check (link is null or (char_length(link) <= 500 and link ~* '^https://')),
  nascosta boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists orizzonti_voci_diario on orizzonti_voci (diario_id, created_at desc);

create table if not exists biblioteca_pagine (
  id uuid primary key default gen_random_uuid(),
  class_id text not null references classes(id),
  titolo text not null check (char_length(titolo) between 3 and 120),
  testo text not null check (char_length(testo) between 1 and 20000),
  versione int not null default 1,
  nascosta boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists biblioteca_pagine_classe on biblioteca_pagine (class_id, updated_at desc);

create table if not exists biblioteca_versioni (
  id uuid primary key default gen_random_uuid(),
  pagina_id uuid not null references biblioteca_pagine(id) on delete cascade,
  versione int not null,
  titolo text not null,
  testo text not null,
  created_at timestamptz not null default now()
);
create index if not exists biblioteca_versioni_pagina on biblioteca_versioni (pagina_id, versione desc);

alter table orizzonti_diari     enable row level security;
alter table orizzonti_voci      enable row level security;
alter table biblioteca_pagine   enable row level security;
alter table biblioteca_versioni enable row level security;

-- Lettura: tutti vedono ciò che non è nascosto; il docente vede tutto. Nessuno legge chiave_hash.
revoke all on orizzonti_diari, orizzonti_voci, biblioteca_pagine, biblioteca_versioni from anon, authenticated;
grant select (id, class_id, titolo, orizzonte, nascosto, created_at, updated_at) on orizzonti_diari to anon, authenticated;
grant select on orizzonti_voci, biblioteca_pagine, biblioteca_versioni to anon, authenticated;
grant update (nascosto) on orizzonti_diari to authenticated;
grant update (nascosta) on orizzonti_voci, biblioteca_pagine to authenticated;

do $$ begin if not exists (select 1 from pg_policies where tablename = 'orizzonti_diari' and policyname = 'diari read') then
  create policy "diari read" on orizzonti_diari for select using (not nascosto or current_user_is_teacher());
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename = 'orizzonti_diari' and policyname = 'diari hide') then
  create policy "diari hide" on orizzonti_diari for update using (current_user_is_teacher()) with check (current_user_is_teacher());
end if; end $$;

do $$ begin if not exists (select 1 from pg_policies where tablename = 'orizzonti_voci' and policyname = 'voci read') then
  create policy "voci read" on orizzonti_voci for select using (
  (not nascosta and exists (select 1 from orizzonti_diari d where d.id = diario_id and not d.nascosto)) or current_user_is_teacher());
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename = 'orizzonti_voci' and policyname = 'voci hide') then
  create policy "voci hide" on orizzonti_voci for update using (current_user_is_teacher()) with check (current_user_is_teacher());
end if; end $$;

do $$ begin if not exists (select 1 from pg_policies where tablename = 'biblioteca_pagine' and policyname = 'pagine read') then
  create policy "pagine read" on biblioteca_pagine for select using (not nascosta or current_user_is_teacher());
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename = 'biblioteca_pagine' and policyname = 'pagine hide') then
  create policy "pagine hide" on biblioteca_pagine for update using (current_user_is_teacher()) with check (current_user_is_teacher());
end if; end $$;

do $$ begin if not exists (select 1 from pg_policies where tablename = 'biblioteca_versioni' and policyname = 'versioni read') then
  create policy "versioni read" on biblioteca_versioni for select using (
  exists (select 1 from biblioteca_pagine p where p.id = pagina_id and (not p.nascosta or current_user_is_teacher())));
end if; end $$;

-- Freno anti-abuso: al massimo 40 scritture per classe ogni 10 minuti (diari, voci, pagine insieme)
create or replace function orizzonti_freno(cid text) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select (select count(*) from orizzonti_diari where class_id = cid and created_at > now() - interval '10 minutes')
       + (select count(*) from orizzonti_voci v join orizzonti_diari d on d.id = v.diario_id where d.class_id = cid and v.created_at > now() - interval '10 minutes')
       + (select count(*) from biblioteca_versioni v join biblioteca_pagine p on p.id = v.pagina_id where p.class_id = cid and v.created_at > now() - interval '10 minutes')
    into n;
  if n >= 40 then raise exception 'Troppe scritture in poco tempo: riprova tra qualche minuto.'; end if;
end $$;
revoke all on function orizzonti_freno(text) from public, anon, authenticated;

create or replace function orizzonti_hash(chiave text) returns text language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(lower(regexp_replace(coalesce(chiave, ''), '[^a-zA-Z0-9]', '', 'g')), 'sha256'), 'hex')
$$;
revoke all on function orizzonti_hash(text) from public, anon, authenticated;

-- Nuovo diario: restituisce l'id. La chiave la sceglie il dispositivo (parole a caso) e resta allo studente.
create or replace function diario_crea(cid text, titolo text, orizzonte text, chiave text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  if not exists (select 1 from classes where id = cid) then raise exception 'Classe sconosciuta'; end if;
  if char_length(regexp_replace(coalesce(chiave, ''), '[^a-zA-Z0-9]', '', 'g')) < 12 then raise exception 'Chiave troppo corta'; end if;
  perform orizzonti_freno(cid);
  insert into orizzonti_diari (class_id, titolo, orizzonte, chiave_hash)
  values (cid, btrim(titolo), nullif(btrim(coalesce(orizzonte, '')), ''), orizzonti_hash(chiave)) returning id into nid;
  return nid;
end $$;

-- Ritrova un diario dalla chiave (per scriverci da un altro dispositivo)
create or replace function diario_trova(cid text, chiave text) returns uuid
language sql security definer set search_path = public as $$
  select id from orizzonti_diari where class_id = cid and chiave_hash = orizzonti_hash(chiave) and not nascosto limit 1
$$;

create or replace function diario_scrivi(did uuid, chiave text, tipo text, testo text, link text) returns uuid
language plpgsql security definer set search_path = public as $$
declare d orizzonti_diari; nid uuid;
begin
  select * into d from orizzonti_diari where id = did;
  if d.id is null or d.chiave_hash <> orizzonti_hash(chiave) then raise exception 'Chiave del diario non valida'; end if;
  if d.nascosto then raise exception 'Questo diario è stato nascosto dal docente'; end if;
  perform orizzonti_freno(d.class_id);
  insert into orizzonti_voci (diario_id, tipo, testo, link) values (did, tipo, btrim(testo), nullif(btrim(coalesce(link, '')), '')) returning id into nid;
  update orizzonti_diari set updated_at = now() where id = did;
  return nid;
end $$;

create or replace function diario_modifica(did uuid, chiave text, titolo text, orizzonte text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update orizzonti_diari set titolo = btrim(diario_modifica.titolo), orizzonte = nullif(btrim(coalesce(diario_modifica.orizzonte, '')), ''), updated_at = now()
  where id = did and chiave_hash = orizzonti_hash(chiave) and not nascosto;
  if not found then raise exception 'Chiave del diario non valida'; end if;
end $$;

-- Pagine della Biblioteca: chiunque crea o migliora; ogni salvataggio è una versione nuova
create or replace function pagina_salva(pid uuid, cid text, titolo text, testo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare p biblioteca_pagine; nid uuid;
begin
  if pid is null then
    if not exists (select 1 from classes where id = cid) then raise exception 'Classe sconosciuta'; end if;
    perform orizzonti_freno(cid);
    insert into biblioteca_pagine (class_id, titolo, testo) values (cid, btrim(titolo), testo) returning id into nid;
    insert into biblioteca_versioni (pagina_id, versione, titolo, testo) values (nid, 1, btrim(titolo), testo);
    return nid;
  end if;
  select * into p from biblioteca_pagine where id = pid for update;
  if p.id is null then raise exception 'Pagina sconosciuta'; end if;
  if p.nascosta then raise exception 'Questa pagina è stata nascosta dal docente'; end if;
  perform orizzonti_freno(p.class_id);
  update biblioteca_pagine set titolo = btrim(pagina_salva.titolo), testo = pagina_salva.testo, versione = p.versione + 1, updated_at = now() where id = pid;
  insert into biblioteca_versioni (pagina_id, versione, titolo, testo) values (pid, p.versione + 1, btrim(pagina_salva.titolo), pagina_salva.testo);
  return pid;
end $$;

revoke all on function diario_crea(text, text, text, text), diario_trova(text, text), diario_scrivi(uuid, text, text, text, text),
  diario_modifica(uuid, text, text, text), pagina_salva(uuid, text, text, text) from public;
grant execute on function diario_crea(text, text, text, text), diario_trova(text, text), diario_scrivi(uuid, text, text, text, text),
  diario_modifica(uuid, text, text, text), pagina_salva(uuid, text, text, text) to anon, authenticated;
