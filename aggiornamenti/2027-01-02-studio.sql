-- Novaula · Studio in autonomia (3.26.0): segnali dai banchi e traguardi salvati con la chiave del quaderno.
-- Licensing ha dato il via libera il 2 gennaio 2027 (audit 2027-01-02-pr99-studio.md); backup fatto lo stesso giorno prima di eseguirlo.
-- Finché queste tabelle non esistono, Novaula tiene segnali e traguardi solo sul dispositivo (studio.js passa da solo
-- al database quando trova le funzioni).
--
-- Regole (Licensing):
-- S1  Il server riceve solo stati scelti o confermati dallo studente. L'inattività si misura sul dispositivo («Ci sei?»):
--     al server arriva al massimo un «assente» se nessuno risponde. Niente tasti, focus, schede o minuti contati qui.
-- S2  Solo il giorno stesso: una riga per banco (l'ultimo stato), nessun registro dei cambi, nessun riepilogo.
--     La pulizia gira dentro le scritture e quando il docente apre la pagina (nessun cron).
-- S4  Il codice del banco rispetta ^[A-Za-z0-9-]{1,8}$; l'attività viene da un elenco fisso, mai testo libero.
-- S5  Solo il docente legge (SELECT e Realtime). anon non ha nessun permesso sulle tabelle.
-- S6  Traguardi: chiave bcrypt come i diari, solo conteggi, nessuna vista per studente per il docente,
--     cancellati a fine anno; chiave persa = traguardi persi.
-- Si può rieseguire: solo create if not exists / create or replace (nessun drop).

create extension if not exists pgcrypto with schema extensions;

/* ---------- Tempi per classe (il docente li cambia) ---------- */
create table if not exists studio_classi (
  class_id text primary key references classes(id),
  t_ci_sei int not null default 5 check (t_ci_sei between 2 and 30),     -- minuti senza input prima di «Ci sei?»
  t_assente int not null default 3 check (t_assente between 1 and 15),   -- minuti senza risposta prima dell'avviso
  updated_at timestamptz not null default now()
);

/* ---------- Segnali dai banchi: l'ultimo stato di ogni sessione, solo oggi ---------- */
create table if not exists studio_segnali (
  sid uuid primary key,                                  -- sessione del dispositivo (casuale, nuova ogni volta)
  class_id text not null references classes(id),
  codice text not null check (codice ~ '^[A-Za-z0-9-]{1,8}$'),
  stato text not null check (stato in ('attivo', 'fuori', 'pausa', 'aiuto', 'assente', 'fine', 'visto')),
  attivita text check (attivita is null or attivita in ('lezione', 'esercizi', 'relazione', 'altro')),
  lezione text check (lezione is null or lezione ~ '^[a-z0-9-]{1,60}$'),
  token_hash text not null,                              -- solo chi ha aperto la sessione la aggiorna
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table studio_classi add column if not exists acceso date;
alter table studio_classi add column if not exists verifica text[] not null default '{}';  -- 3.27.0: lezioni (id degli argomenti) della prossima verifica, scelte dal docente  -- R1: «Studio in classe» acceso dal docente per questo giorno
alter table studio_segnali add column if not exists aiuta text check (aiuta is null or aiuta ~ '^[a-z0-9-]{1,60}$');  -- W1: lezione su cui il banco si offre di aiutare
alter table studio_segnali add column if not exists aiuto_at timestamptz;  -- B: ultima richiesta al prof (al massimo una ogni 20 minuti)
create index if not exists studio_segnali_classe on studio_segnali (class_id, updated_at desc);

/* ---------- Traguardi con la chiave del quaderno (solo conteggi) ---------- */
create table if not exists studio_traguardi (
  id uuid primary key default gen_random_uuid(),
  class_id text not null references classes(id),
  chiave_hash text not null,
  dati jsonb not null default '{}'::jsonb check (jsonb_typeof(dati) = 'object' and pg_column_size(dati) < 24000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists studio_traguardi_classe on studio_traguardi (class_id);

/* ---------- Aiuto tra banchi: punti del giorno (W2, W5) ---------- */
create table if not exists studio_sale (giorno date primary key, sale text not null);
create table if not exists studio_punti (
  id bigint generated always as identity primary key,
  class_id text not null references classes(id),
  giorno date not null,
  codice text not null check (codice ~ '^[A-Za-z0-9-]{1,8}$'),   -- banco che ha aiutato
  aiutato text not null,                                           -- impronta della sessione aiutata (sale del giorno)
  created_at timestamptz not null default now()
);
create index if not exists studio_punti_classe on studio_punti (class_id, giorno);
create table if not exists studio_letture (class_id text not null, t timestamptz not null default now());  -- freno W6

alter table studio_sale enable row level security;
alter table studio_punti enable row level security;
alter table studio_letture enable row level security;
revoke all on studio_sale, studio_punti, studio_letture from anon, authenticated;
grant select on studio_punti to authenticated;

alter table studio_classi enable row level security;
alter table studio_segnali enable row level security;
alter table studio_traguardi enable row level security;
revoke all on studio_classi, studio_segnali, studio_traguardi from anon, authenticated;
-- Il docente legge i segnali (anche via Realtime) e li segna come «visto»; non legge mai i traguardi (S6)
grant select, update (stato, updated_at) on studio_segnali to authenticated;
grant select on studio_classi to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'studio_segnali' and policyname = 'studio segnali docente') then
    create policy "studio segnali docente" on studio_segnali for select using (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_policies where tablename = 'studio_segnali' and policyname = 'studio segnali docente visto') then
    create policy "studio segnali docente visto" on studio_segnali for update using (current_user_is_teacher()) with check (current_user_is_teacher() and stato = 'visto'); end if;
  if not exists (select 1 from pg_policies where tablename = 'studio_classi' and policyname = 'studio classi docente') then
    create policy "studio classi docente" on studio_classi for select using (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_policies where tablename = 'studio_punti' and policyname = 'studio punti docente') then
    create policy "studio punti docente" on studio_punti for select using (current_user_is_teacher()); end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'studio_segnali') then
    alter publication supabase_realtime add table studio_segnali; end if;
end $$;

/* ---------- Pulizia (S2): ciò che non è di oggi (ora di Roma) si cancella ---------- */
create or replace function studio_pulizia() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from studio_segnali where updated_at < date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome';
  delete from studio_punti where giorno < (now() at time zone 'Europe/Rome')::date;
  delete from studio_sale where giorno < (now() at time zone 'Europe/Rome')::date;
  delete from studio_letture where t < now() - interval '15 minutes';
end $$;
revoke all on function studio_pulizia() from public, anon, authenticated;

/* ---------- Studente: manda il suo stato (con la parola della classe) ---------- */
create or replace function studio_segnale(cid text, parola text, sid uuid, token text, codice text, stato text, attivita text, lezione text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare r studio_segnali; t studio_classi; n int;
begin
  perform oz_porta(cid, parola);
  if codice !~ '^[A-Za-z0-9-]{1,8}$' then raise exception 'Codice del banco non valido (fino a 8 lettere, cifre o trattini)'; end if;
  if stato not in ('attivo', 'fuori', 'pausa', 'aiuto', 'assente', 'fine') then raise exception 'Stato non valido'; end if;
  if attivita is not null and attivita not in ('lezione', 'esercizi', 'relazione', 'altro') then raise exception 'Attività non valida'; end if;
  if lezione is not null and lezione !~ '^[a-z0-9-]{1,60}$' then raise exception 'Lezione non valida'; end if;
  if char_length(coalesce(token, '')) < 16 then raise exception 'Sessione non valida'; end if;
  -- Freno anti-abuso: al massimo 300 segnali per classe ogni 10 minuti
  select count(*) into n from studio_segnali where class_id = cid and updated_at > now() - interval '10 minutes';
  if n >= 300 then raise exception 'Troppi segnali in poco tempo: riprova tra qualche minuto.'; end if;
  perform studio_pulizia();
  select * into r from studio_segnali s where s.sid = studio_segnale.sid;
  -- B: al prof al massimo una richiesta ogni 20 minuti per sessione
  if studio_segnale.stato = 'aiuto' and r.sid is not null and r.stato <> 'aiuto' and r.aiuto_at > now() - interval '20 minutes' then
    raise exception 'Hai già chiesto al prof da poco: prova con un compagno o riprova tra qualche minuto.'; end if;
  if r.sid is null then
    insert into studio_segnali (sid, class_id, codice, stato, attivita, lezione, token_hash, aiuto_at)
    values (studio_segnale.sid, cid, upper(codice), studio_segnale.stato, studio_segnale.attivita, studio_segnale.lezione, extensions.crypt(token, extensions.gen_salt('bf', 6)),
      case when studio_segnale.stato = 'aiuto' then now() end);
  else
    if r.class_id <> cid or extensions.crypt(token, r.token_hash) <> r.token_hash then raise exception 'Sessione non valida'; end if;
    if r.updated_at > now() - interval '2 seconds' and r.stato = studio_segnale.stato then raise exception 'Troppo veloce'; end if;
    update studio_segnali s set codice = upper(studio_segnale.codice), stato = studio_segnale.stato,
      attivita = studio_segnale.attivita, lezione = studio_segnale.lezione, updated_at = now(),
      aiuto_at = case when studio_segnale.stato = 'aiuto' and r.stato <> 'aiuto' then now() else r.aiuto_at end,
      aiuta = case when studio_segnale.stato = 'fine' then null else r.aiuta end
    where s.sid = studio_segnale.sid;
  end if;
  select * into t from studio_classi where class_id = cid;
  return jsonb_build_object('t_ci_sei', coalesce(t.t_ci_sei, 5), 't_assente', coalesce(t.t_assente, 3));
end $$;

/* ---------- Docente: tempi della classe e pulizia all'apertura ---------- */
create or replace function studio_tempi(cid text, ci_sei int, assente int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente'; end if;
  insert into studio_classi (class_id, t_ci_sei, t_assente) values (cid, ci_sei, assente)
  on conflict (class_id) do update set t_ci_sei = excluded.t_ci_sei, t_assente = excluded.t_assente, updated_at = now();
end $$;
create or replace function studio_apri_docente() returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente'; end if;
  perform studio_pulizia();
end $$;

-- R1 (Licensing): fuori dall'orario il codice serve solo se il docente accende lo studio per oggi
create or replace function studio_accendi(cid text, acceso boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente'; end if;
  insert into studio_classi (class_id, acceso) values (cid, case when studio_accendi.acceso then (now() at time zone 'Europe/Rome')::date end)
  on conflict (class_id) do update set acceso = excluded.acceso, updated_at = now();
end $$;
create or replace function studio_acceso(cid text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select acceso = (now() at time zone 'Europe/Rome')::date from studio_classi where class_id = cid), false)
$$;

-- 3.27.0: il docente segna a mano le lezioni della prossima verifica; tutti le vedono (niente dati personali)
create or replace function studio_segna_verifica(cid text, ids text[]) returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() then raise exception 'Solo il docente'; end if;
  if coalesce(array_length(ids, 1), 0) > 100 or exists (select 1 from unnest(ids) i where i !~ '^[A-Za-z0-9-]{1,64}$') then raise exception 'Elenco non valido'; end if;
  insert into studio_classi (class_id, verifica) values (cid, coalesce(ids, '{}'))
  on conflict (class_id) do update set verifica = excluded.verifica, updated_at = now();
end $$;
create or replace function studio_verifica(cid text) returns text[] language sql stable security definer set search_path = public as $$
  select coalesce((select verifica from studio_classi where class_id = cid), '{}'::text[])
$$;

/* ---------- Aiuto tra banchi (W1, W5, W6) ---------- */
-- Il banco si offre (o smette) di aiutare su una lezione
create or replace function studio_aiuto_offri(cid text, parola text, sid uuid, token text, lezione text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare r studio_segnali;
begin
  perform oz_porta(cid, parola);
  if lezione is not null and lezione !~ '^[a-z0-9-]{1,60}$' then raise exception 'Lezione non valida'; end if;
  select * into r from studio_segnali s where s.sid = studio_aiuto_offri.sid;
  if r.sid is null or r.class_id <> cid or extensions.crypt(token, r.token_hash) <> r.token_hash then raise exception 'Sessione non valida'; end if;
  update studio_segnali s set aiuta = studio_aiuto_offri.lezione where s.sid = studio_aiuto_offri.sid;
end $$;
-- Chi può aiutare su una lezione: solo codici e lezione, solo oggi, solo chi si è offerto
create or replace function studio_aiutanti(cid text, parola text, lezione text) returns table (codice text, su text)
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform oz_porta(cid, parola);
  if studio_aiutanti.lezione !~ '^[a-z0-9-]{1,60}$' then raise exception 'Lezione non valida'; end if;
  select count(*) into n from studio_letture l where l.class_id = cid and l.t > now() - interval '10 minutes';
  if n >= 300 then raise exception 'Troppe richieste in poco tempo: riprova tra qualche minuto.'; end if;
  insert into studio_letture (class_id) values (cid);
  return query select s.codice, s.aiuta from studio_segnali s
    where s.class_id = cid and s.aiuta = studio_aiutanti.lezione and s.stato <> 'fine'
      and s.updated_at >= date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome'
    order by s.codice;
end $$;
-- «Mi ha aiutato»: un punto al banco che ha aiutato (una volta l'ora per coppia, tre al giorno per sessione aiutata)
create or replace function studio_grazie(cid text, parola text, sid uuid, token text, aiutante text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare r studio_segnali; oggi date := (now() at time zone 'Europe/Rome')::date; sa text; imp text;
begin
  perform oz_porta(cid, parola);
  aiutante := upper(coalesce(aiutante, ''));
  if aiutante !~ '^[A-Z0-9-]{1,8}$' then raise exception 'Codice non valido'; end if;
  select * into r from studio_segnali s where s.sid = studio_grazie.sid;
  if r.sid is null or r.class_id <> cid or extensions.crypt(token, r.token_hash) <> r.token_hash then raise exception 'Sessione non valida'; end if;
  if r.codice = aiutante then raise exception 'Non puoi darti un punto da solo'; end if;
  if not exists (select 1 from studio_segnali s where s.class_id = cid and s.codice = aiutante and s.aiuta is not null
      and s.updated_at >= date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome') then
    raise exception 'Quel banco oggi non si è offerto di aiutare'; end if;
  insert into studio_sale (giorno, sale) values (oggi, encode(extensions.gen_random_bytes(16), 'hex')) on conflict (giorno) do nothing;
  select s.sale into sa from studio_sale s where s.giorno = oggi;
  imp := encode(extensions.digest(studio_grazie.sid::text || sa, 'sha256'), 'hex');
  if exists (select 1 from studio_punti p where p.aiutato = imp and p.codice = aiutante and p.created_at > now() - interval '1 hour') then
    raise exception 'Hai già ringraziato questo banco nell''ultima ora'; end if;
  if (select count(*) from studio_punti p where p.aiutato = imp and p.giorno = oggi) >= 3 then
    raise exception 'Oggi hai già dato tre punti'; end if;
  insert into studio_punti (class_id, giorno, codice, aiutato) values (cid, oggi, aiutante, imp);
end $$;

/* ---------- Traguardi: crea, trova con la chiave, salva, leggi ---------- */
-- C1 (Licensing): solo la forma dei traguardi, niente testo libero sotto una chiave tenuta per un anno
create or replace function studio_dati_ok(d jsonb) returns boolean language plpgsql immutable set search_path = public as $$
declare k text; x jsonb; e jsonb; f text;
begin
  if d is null or jsonb_typeof(d) <> 'object' then return false; end if;
  for k in select jsonb_object_keys(d) loop
    if k not in ('v', 'lez', 'rel', 'tro') then return false; end if;
  end loop;
  if d ? 'v' and jsonb_typeof(d->'v') <> 'number' then return false; end if;
  if d ? 'lez' then
    if jsonb_typeof(d->'lez') <> 'object' then return false; end if;
    if (select count(*) from jsonb_object_keys(d->'lez')) > 400 then return false; end if;
    for k, x in select * from jsonb_each(d->'lez') loop
      if k !~ '^[a-z0-9-]{1,60}$' or jsonb_typeof(x) <> 'object' then return false; end if;
      for f in select jsonb_object_keys(x) loop
        if f not in ('n', 'v', 'ntp', 'tp', 'nes', 'es', 'fr') then return false; end if;
        if f in ('n', 'ntp', 'nes', 'fr') and (jsonb_typeof(x->f) <> 'number' or (x->>f)::numeric not between 0 and 100000) then return false; end if;
        if f in ('v', 'es') and (jsonb_typeof(x->f) <> 'string' or (x->>f) !~ '^[01]*$' or length(x->>f) > 400) then return false; end if;
        if f = 'tp' then
          if jsonb_typeof(x->'tp') <> 'array' or jsonb_array_length(x->'tp') > 100 then return false; end if;
          for e in select * from jsonb_array_elements(x->'tp') loop
            if jsonb_typeof(e) <> 'number' or e::text !~ '^[0-9]{1,4}$' then return false; end if;
          end loop;
        end if;
      end loop;
    end loop;
  end if;
  if d ? 'rel' then
    x := d->'rel';
    if jsonb_typeof(x) <> 'object' then return false; end if;
    for f in select jsonb_object_keys(x) loop
      if f not in ('gg', 'ult', 'cod', 'img', 'usa') then return false; end if;
      if f in ('gg', 'cod', 'img') and (jsonb_typeof(x->f) <> 'number' or (x->>f)::numeric not between 0 and 1000) then return false; end if;
      if f = 'ult' and (jsonb_typeof(x->f) <> 'string' or (x->>f) !~ '^(\d{4}-\d{2}-\d{2})?$') then return false; end if;
      if f = 'usa' then
        if jsonb_typeof(x->'usa') <> 'array' or jsonb_array_length(x->'usa') > 400 then return false; end if;
        for e in select * from jsonb_array_elements(x->'usa') loop
          if jsonb_typeof(e) <> 'string' or (e#>>'{}') !~ '^[a-z0-9-]{1,60}$' then return false; end if;
        end loop;
      end if;
    end loop;
  end if;
  if d ? 'tro' then
    if jsonb_typeof(d->'tro') <> 'array' or jsonb_array_length(d->'tro') > 1200 then return false; end if;
    for e in select * from jsonb_array_elements(d->'tro') loop
      if jsonb_typeof(e) <> 'string' or (e#>>'{}') !~ '^[a-z0-9:-]{1,64}$' then return false; end if;
    end loop;
  end if;
  return true;
end $$;

create or replace function studio_traguardi_crea(cid text, parola text, chiave text, dati jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare nid uuid; n int;
begin
  perform oz_porta(cid, parola);
  if char_length(oz_norm(chiave)) < 12 then raise exception 'Chiave troppo corta'; end if;
  select count(*) into n from studio_traguardi where class_id = cid and created_at > now() - interval '10 minutes';
  if n >= 40 then raise exception 'Troppe chiavi nuove in poco tempo: riprova tra qualche minuto.'; end if;
  if dati is not null and not studio_dati_ok(dati) then raise exception 'Traguardi in un formato non valido'; end if;
  insert into studio_traguardi (class_id, chiave_hash, dati) values (cid, oz_hash(chiave), coalesce(dati, '{}'::jsonb)) returning id into nid;
  return nid;
end $$;
create or replace function studio_traguardi_trova(cid text, parola text, chiave text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare rid uuid;
begin
  perform oz_porta(cid, parola);
  select id into rid from studio_traguardi where class_id = cid and oz_check(chiave, chiave_hash) limit 1;
  if rid is null then raise exception 'Chiave dei traguardi non trovata in questa classe'; end if;
  return rid;
end $$;
create or replace function studio_traguardi_leggi(tid uuid, chiave text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare r studio_traguardi;
begin
  select * into r from studio_traguardi where id = tid;
  if r.id is null or not oz_check(chiave, r.chiave_hash) then raise exception 'Chiave dei traguardi non valida'; end if;
  return r.dati;
end $$;
create or replace function studio_traguardi_salva(tid uuid, chiave text, dati jsonb) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare r studio_traguardi;
begin
  select * into r from studio_traguardi where id = tid;
  if r.id is null or not oz_check(chiave, r.chiave_hash) then raise exception 'Chiave dei traguardi non valida'; end if;
  if not studio_dati_ok(dati) then raise exception 'Traguardi in un formato non valido'; end if;
  if r.updated_at > now() - interval '2 seconds' then return; end if;
  update studio_traguardi set dati = studio_traguardi_salva.dati, updated_at = now() where id = tid;
end $$;

-- Fine anno (S6): insieme a orizzonti_fine_anno(), entro il 31 agosto nel SQL editor
create or replace function studio_fine_anno() returns void language plpgsql security definer set search_path = public as $$
begin
  if not current_user_is_teacher() and session_user not in ('postgres', 'supabase_admin') then raise exception 'Solo il docente'; end if;
  delete from studio_traguardi where true;
  delete from studio_segnali where true;
  delete from studio_punti where true;
  delete from studio_sale where true;
  delete from studio_letture where true;
end $$;

revoke all on function studio_segnale(text, text, uuid, text, text, text, text, text), studio_tempi(text, int, int), studio_apri_docente(),
  studio_traguardi_crea(text, text, text, jsonb), studio_traguardi_trova(text, text, text), studio_traguardi_leggi(uuid, text),
  studio_traguardi_salva(uuid, text, jsonb), studio_fine_anno(), studio_dati_ok(jsonb), studio_accendi(text, boolean), studio_acceso(text), studio_segna_verifica(text, text[]), studio_verifica(text),
  studio_aiuto_offri(text, text, uuid, text, text), studio_aiutanti(text, text, text), studio_grazie(text, text, uuid, text, text) from public;
grant execute on function studio_segnale(text, text, uuid, text, text, text, text, text), studio_traguardi_crea(text, text, text, jsonb),
  studio_traguardi_trova(text, text, text), studio_traguardi_leggi(uuid, text), studio_traguardi_salva(uuid, text, jsonb), studio_acceso(text), studio_verifica(text),
  studio_aiuto_offri(text, text, uuid, text, text), studio_aiutanti(text, text, text), studio_grazie(text, text, uuid, text, text) to anon, authenticated;
grant execute on function studio_tempi(text, int, int), studio_apri_docente(), studio_fine_anno(), studio_accendi(text, boolean), studio_segna_verifica(text, text[]) to authenticated;
-- Supabase dà EXECUTE ad anon per default: toglierlo esplicitamente dove non serve (C2)
revoke execute on function studio_tempi(text, int, int), studio_apri_docente(), studio_fine_anno(), studio_dati_ok(jsonb), studio_pulizia(), studio_accendi(text, boolean), studio_segna_verifica(text, text[]) from anon;
revoke execute on function studio_dati_ok(jsonb), studio_pulizia() from authenticated;
