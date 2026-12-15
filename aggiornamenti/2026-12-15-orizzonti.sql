-- Novaula · Metodo Orizzonti (campione 1D/1E): diari di progetto e pagine della Biblioteca.
-- NON ANCORA APPLICATO. Va eseguito solo dopo il via libera di Licensing (audit 2026-12-15-pr79-orizzonti.md)
-- e dopo il backup del database (Actions > Database backup > Run workflow). Finché queste tabelle non esistono,
-- Novaula tiene diari e pagine solo sul dispositivo (orizzonti.js passa da solo al database quando le trova).
--
-- Regole (Licensing C1-C6):
-- - Solo la classe legge (C1, opzione a): ogni classe ha una «parola della classe» scelta dal docente.
--   Nessuna SELECT diretta per anon: si legge e si scrive solo con le funzioni qui sotto, che chiedono la parola.
--   Il docente (accesso con email) legge tutto, anche ciò che è nascosto.
-- - Niente nomi, obiettivi o voti. Diari e pagine non sono firmati. Un diario si scrive solo con la sua chiave.
-- - Chiavi e parole della classe sono salvate solo come hash bcrypt con sale (C6).
-- - Il docente può nascondere diari, voci, pagine e singole versioni (C2). Chiunque nella classe può «Segnalare»:
--   l'elemento si nasconde subito finché il docente non lo guarda (C3).
-- - Conservazione (C3): ciò che è nascosto da più di 30 giorni si cancella; tutto ciò che è stato scritto prima
--   dell'1 settembre dell'anno scolastico in corso non si legge più e si cancella. La pulizia gira dentro le
--   scritture (nessun cron); orizzonti_fine_anno() la fa tutta subito, a mano, entro il 31 agosto.
-- Si può rieseguire: usa solo create if not exists / create or replace (nessun drop: il connettore li annulla).

create extension if not exists pgcrypto with schema extensions;

create table if not exists orizzonti_classi (
  class_id text primary key references classes(id),
  parola_hash text not null,
  updated_at timestamptz not null default now()
);

create table if not exists orizzonti_diari (
  id uuid primary key default gen_random_uuid(),
  class_id text not null references classes(id),
  titolo text not null check (char_length(titolo) between 3 and 120),
  orizzonte text check (orizzonte is null or char_length(orizzonte) <= 400),
  chiave_hash text not null,
  nascosto boolean not null default false,
  nascosto_at timestamptz,
  segnalato boolean not null default false,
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
  nascosta_at timestamptz,
  segnalata boolean not null default false,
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
  nascosta_at timestamptz,
  segnalata boolean not null default false,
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
  nascosta boolean not null default false,
  nascosta_at timestamptz,
  segnalata boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists biblioteca_versioni_pagina on biblioteca_versioni (pagina_id, versione desc);

alter table orizzonti_classi    enable row level security;
alter table orizzonti_diari     enable row level security;
alter table orizzonti_voci      enable row level security;
alter table biblioteca_pagine   enable row level security;
alter table biblioteca_versioni enable row level security;

-- Nessun accesso diretto per anon. Il docente legge le tabelle (senza hash) e cambia solo i flag nascosto/segnalato.
revoke all on orizzonti_classi, orizzonti_diari, orizzonti_voci, biblioteca_pagine, biblioteca_versioni from anon, authenticated;
grant select (id, class_id, titolo, orizzonte, nascosto, nascosto_at, segnalato, created_at, updated_at) on orizzonti_diari to authenticated;
grant select on orizzonti_voci, biblioteca_pagine, biblioteca_versioni to authenticated;
grant select (class_id, updated_at) on orizzonti_classi to authenticated;
grant update (nascosto, nascosto_at, segnalato) on orizzonti_diari to authenticated;
grant update (nascosta, nascosta_at, segnalata) on orizzonti_voci, biblioteca_pagine, biblioteca_versioni to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'orizzonti_classi' and policyname = 'oz classi docente') then
    create policy "oz classi docente" on orizzonti_classi for select using (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_policies where tablename = 'orizzonti_diari' and policyname = 'oz diari docente') then
    create policy "oz diari docente" on orizzonti_diari for all using (current_user_is_teacher()) with check (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_policies where tablename = 'orizzonti_voci' and policyname = 'oz voci docente') then
    create policy "oz voci docente" on orizzonti_voci for all using (current_user_is_teacher()) with check (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_policies where tablename = 'biblioteca_pagine' and policyname = 'oz pagine docente') then
    create policy "oz pagine docente" on biblioteca_pagine for all using (current_user_is_teacher()) with check (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_policies where tablename = 'biblioteca_versioni' and policyname = 'oz versioni docente') then
    create policy "oz versioni docente" on biblioteca_versioni for all using (current_user_is_teacher()) with check (current_user_is_teacher()); end if;
end $$;

/* ---------- Aiuti interni (non chiamabili da fuori) ---------- */
create or replace function oz_norm(t text) returns text language sql immutable as $$
  select lower(regexp_replace(coalesce(t, ''), '[^a-zA-Z0-9]', '', 'g'))
$$;
create or replace function oz_hash(t text) returns text language sql volatile set search_path = public, extensions as $$
  select extensions.crypt(oz_norm(t), extensions.gen_salt('bf', 8))
$$;
create or replace function oz_check(t text, h text) returns boolean language sql stable set search_path = public, extensions as $$
  select h is not null and extensions.crypt(oz_norm(t), h) = h
$$;
-- Inizio dell'anno scolastico in corso (1 settembre): ciò che è più vecchio non si legge più
create or replace function oz_inizio_anno() returns timestamptz language sql stable as $$
  select make_timestamptz(case when extract(month from now()) >= 9 then extract(year from now())::int else extract(year from now())::int - 1 end, 9, 1, 0, 0, 0, 'Europe/Rome')
$$;
-- La parola della classe è giusta? (il docente passa sempre)
create or replace function oz_dentro(cid text, parola text) returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if current_user_is_teacher() then return true; end if;
  return exists (select 1 from orizzonti_classi where class_id = cid and oz_check(parola, parola_hash));
end $$;
create or replace function oz_porta(cid text, parola text) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not oz_dentro(cid, parola) then raise exception 'Parola della classe non valida'; end if;
end $$;
-- Freno anti-abuso: al massimo 40 scritture per classe ogni 10 minuti
create or replace function orizzonti_freno(cid text) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select (select count(*) from orizzonti_diari where class_id = cid and created_at > now() - interval '10 minutes')
       + (select count(*) from orizzonti_voci v join orizzonti_diari d on d.id = v.diario_id where d.class_id = cid and v.created_at > now() - interval '10 minutes')
       + (select count(*) from biblioteca_versioni v join biblioteca_pagine p on p.id = v.pagina_id where p.class_id = cid and v.created_at > now() - interval '10 minutes')
    into n;
  if n >= 40 then raise exception 'Troppe scritture in poco tempo: riprova tra qualche minuto.'; end if;
end $$;
-- Pulizia (C3): nascosti da più di 30 giorni e tutto ciò che precede l'anno scolastico in corso. Gira dentro le scritture.
create or replace function orizzonti_pulizia() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from orizzonti_diari where created_at < oz_inizio_anno() or (nascosto and nascosto_at < now() - interval '30 days');
  delete from orizzonti_voci where created_at < oz_inizio_anno() or (nascosta and nascosta_at < now() - interval '30 days');
  delete from biblioteca_pagine where created_at < oz_inizio_anno() or (nascosta and nascosta_at < now() - interval '30 days');
  delete from biblioteca_versioni where created_at < oz_inizio_anno() or (nascosta and nascosta_at < now() - interval '30 days');
end $$;
revoke all on function oz_norm(text), oz_hash(text), oz_check(text, text), oz_inizio_anno(), oz_dentro(text, text), oz_porta(text, text),
  orizzonti_freno(text), orizzonti_pulizia() from public, anon, authenticated;

-- Fine anno (C3): Nero la esegue entro il 31 agosto nel SQL editor. Cancella tutto, parole della classe comprese.
create or replace function orizzonti_fine_anno() returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() and session_user not in ('postgres', 'supabase_admin') then raise exception 'Solo il docente'; end if;
  delete from biblioteca_pagine where true;
  delete from orizzonti_diari where true;
  delete from orizzonti_classi where true;
end $$;
revoke all on function orizzonti_fine_anno() from public, anon;

/* ---------- Docente: parola della classe ---------- */
create or replace function oz_parola_imposta(cid text, parola text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente'; end if;
  if char_length(oz_norm(parola)) < 6 then raise exception 'Parola troppo corta (almeno 6 lettere o cifre)'; end if;
  insert into orizzonti_classi (class_id, parola_hash) values (cid, oz_hash(parola))
  on conflict (class_id) do update set parola_hash = excluded.parola_hash, updated_at = now();
end $$;

/* ---------- Lettura (solo con la parola della classe) ---------- */
create or replace function oz_entra(cid text, parola text) returns boolean language sql stable security definer set search_path = public as $$
  select oz_dentro(cid, parola)
$$;

create or replace function oz_diari(cid text, parola text) returns table (id uuid, titolo text, orizzonte text, nascosto boolean, segnalato boolean, created_at timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform oz_porta(cid, parola);
  return query select d.id, d.titolo, d.orizzonte, d.nascosto, d.segnalato, d.created_at, d.updated_at from orizzonti_diari d
    where d.class_id = cid and d.created_at >= oz_inizio_anno() and (not d.nascosto or current_user_is_teacher())
    order by d.updated_at desc limit 300;
end $$;

create or replace function oz_voci(cid text, parola text) returns table (id uuid, diario_id uuid, tipo text, testo text, link text, nascosta boolean, segnalata boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform oz_porta(cid, parola);
  return query select v.id, v.diario_id, v.tipo, v.testo, v.link, v.nascosta, v.segnalata, v.created_at from orizzonti_voci v join orizzonti_diari d on d.id = v.diario_id
    where d.class_id = cid and v.created_at >= oz_inizio_anno() and ((not v.nascosta and not d.nascosto) or current_user_is_teacher())
    order by v.created_at desc limit 3000;
end $$;

create or replace function oz_pagine(cid text, parola text) returns table (id uuid, titolo text, testo text, versione int, nascosta boolean, segnalata boolean, created_at timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform oz_porta(cid, parola);
  -- la pagina mostra l'ultima versione non nascosta (il docente vede l'ultima in assoluto)
  return query select p.id, coalesce(v.titolo, p.titolo), coalesce(v.testo, p.testo), coalesce(v.versione, p.versione), p.nascosta, p.segnalata, p.created_at, coalesce(v.created_at, p.updated_at)
    from biblioteca_pagine p
    left join lateral (select x.titolo, x.testo, x.versione, x.created_at from biblioteca_versioni x
                       where x.pagina_id = p.id and (not x.nascosta or current_user_is_teacher()) order by x.versione desc limit 1) v on true
    where p.class_id = cid and p.created_at >= oz_inizio_anno() and (not p.nascosta or current_user_is_teacher())
      and (v.versione is not null or current_user_is_teacher())
    order by p.updated_at desc limit 500;
end $$;

create or replace function oz_versioni(cid text, parola text, pid uuid) returns table (id uuid, versione int, titolo text, testo text, nascosta boolean, segnalata boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform oz_porta(cid, parola);
  return query select v.id, v.versione, v.titolo, v.testo, v.nascosta, v.segnalata, v.created_at from biblioteca_versioni v join biblioteca_pagine p on p.id = v.pagina_id
    where p.id = pid and p.class_id = cid and ((not v.nascosta and not p.nascosta) or current_user_is_teacher())
    order by v.versione desc limit 200;
end $$;

/* ---------- Scrittura ---------- */
create or replace function diario_crea(cid text, parola text, titolo text, orizzonte text, chiave text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  perform oz_porta(cid, parola);
  if char_length(oz_norm(chiave)) < 12 then raise exception 'Chiave troppo corta'; end if;
  perform orizzonti_freno(cid);
  perform orizzonti_pulizia();
  insert into orizzonti_diari (class_id, titolo, orizzonte, chiave_hash)
  values (cid, btrim(titolo), nullif(btrim(coalesce(orizzonte, '')), ''), oz_hash(chiave)) returning id into nid;
  return nid;
end $$;

create or replace function diario_trova(cid text, parola text, chiave text) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  perform oz_porta(cid, parola);
  for r in select id, chiave_hash from orizzonti_diari where class_id = cid and not nascosto and created_at >= oz_inizio_anno() loop
    if oz_check(chiave, r.chiave_hash) then return r.id; end if;
  end loop;
  return null;
end $$;

create or replace function diario_scrivi(did uuid, chiave text, tipo text, testo text, link text) returns uuid
language plpgsql security definer set search_path = public as $$
declare d orizzonti_diari; nid uuid;
begin
  select * into d from orizzonti_diari where id = did;
  if d.id is null or not oz_check(chiave, d.chiave_hash) then raise exception 'Chiave del diario non valida'; end if;
  if d.nascosto then raise exception 'Questo diario è nascosto finché il docente non lo guarda'; end if;
  perform orizzonti_freno(d.class_id);
  perform orizzonti_pulizia();
  insert into orizzonti_voci (diario_id, tipo, testo, link) values (did, tipo, btrim(testo), nullif(btrim(coalesce(link, '')), '')) returning id into nid;
  update orizzonti_diari set updated_at = now() where id = did;
  return nid;
end $$;

create or replace function pagina_salva(pid uuid, cid text, parola text, titolo text, testo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare p biblioteca_pagine; nid uuid;
begin
  perform oz_porta(cid, parola);
  perform orizzonti_freno(cid);
  perform orizzonti_pulizia();
  if pid is null then
    insert into biblioteca_pagine (class_id, titolo, testo) values (cid, btrim(titolo), testo) returning id into nid;
    insert into biblioteca_versioni (pagina_id, versione, titolo, testo) values (nid, 1, btrim(titolo), testo);
    return nid;
  end if;
  select * into p from biblioteca_pagine where id = pid and class_id = cid for update;
  if p.id is null then raise exception 'Pagina sconosciuta'; end if;
  if p.nascosta then raise exception 'Questa pagina è nascosta finché il docente non la guarda'; end if;
  update biblioteca_pagine set titolo = btrim(pagina_salva.titolo), testo = pagina_salva.testo, versione = p.versione + 1, updated_at = now() where id = pid;
  insert into biblioteca_versioni (pagina_id, versione, titolo, testo) values (pid, p.versione + 1, btrim(pagina_salva.titolo), pagina_salva.testo);
  return pid;
end $$;

-- «Segnala» (C3): chiunque nella classe nasconde subito un elemento; il docente lo guarda e decide
create or replace function oz_segnala(cid text, parola text, tabella text, rid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform oz_porta(cid, parola);
  if tabella = 'orizzonti_diari' then
    update orizzonti_diari set nascosto = true, nascosto_at = now(), segnalato = true where id = rid and class_id = cid;
  elsif tabella = 'orizzonti_voci' then
    update orizzonti_voci v set nascosta = true, nascosta_at = now(), segnalata = true from orizzonti_diari d where v.id = rid and d.id = v.diario_id and d.class_id = cid;
  elsif tabella = 'biblioteca_pagine' then
    update biblioteca_pagine set nascosta = true, nascosta_at = now(), segnalata = true where id = rid and class_id = cid;
  elsif tabella = 'biblioteca_versioni' then
    update biblioteca_versioni v set nascosta = true, nascosta_at = now(), segnalata = true from biblioteca_pagine p where v.id = rid and p.id = v.pagina_id and p.class_id = cid;
  else raise exception 'Tabella sconosciuta'; end if;
end $$;

revoke all on function oz_parola_imposta(text, text), oz_entra(text, text), oz_diari(text, text), oz_voci(text, text), oz_pagine(text, text),
  oz_versioni(text, text, uuid), diario_crea(text, text, text, text, text), diario_trova(text, text, text),
  diario_scrivi(uuid, text, text, text, text), pagina_salva(uuid, text, text, text, text), oz_segnala(text, text, text, uuid) from public;
grant execute on function oz_entra(text, text), oz_diari(text, text), oz_voci(text, text), oz_pagine(text, text),
  oz_versioni(text, text, uuid), diario_crea(text, text, text, text, text), diario_trova(text, text, text),
  diario_scrivi(uuid, text, text, text, text), pagina_salva(uuid, text, text, text, text), oz_segnala(text, text, text, uuid) to anon, authenticated;
grant execute on function oz_parola_imposta(text, text), orizzonti_fine_anno() to authenticated;
