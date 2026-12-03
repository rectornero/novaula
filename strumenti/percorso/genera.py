#!/usr/bin/env python3
"""Nuovo percorso: scrive l'SQL che aggiunge al Programma le lezioni del nuovo percorso.

Legge strumenti/percorso/programma.json e scrive aggiornamenti/<data>-nuovo-percorso.sql.

L'SQL e' additivo e idempotente: non cancella e non modifica gli argomenti del programma classico.
  1. topics.percorso (text, solo 'nuovo' o null) e il suo vincolo.
  2. Controllo: ogni titolo in 'da' esiste una sola volta nella classe e ogni argomento classico
     compare in una sola lezione nuova. Se qualcosa non torna, l'SQL si ferma con l'elenco dei problemi.
  3. Un materiale per ogni nuova lezione che ha gia' il suo deck (contenuti/percorso/<deck>.html).
  4. Le lezioni del nuovo percorso (percorso = 'nuovo'): 'done' vale true solo se tutti gli argomenti
     classici raccolti sono svolti; i materiali sono il nuovo deck oppure, finche' non c'e', i materiali
     degli argomenti classici raccolti.
  5. Quando arriva il deck di una lezione gia' inserita, la lezione passa al nuovo materiale.

Uso: python3 strumenti/percorso/genera.py [AAAA-MM-GG]
"""
import json
import os
import re
import sys
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PLAN = os.path.join(ROOT, "strumenti", "percorso", "programma.json")
CLASSES = {"1d+1e": ["1d", "1e"]}


def q(s):
    return "'" + s.replace("'", "''") + "'"


def rows():
    plan = json.load(open(PLAN, encoding="utf-8"))
    out = []
    for key, items in plan.items():
        if key.startswith("_"):
            continue
        for cid in CLASSES.get(key, [key]):
            seq = 0
            for e in items:
                deck = e.get("deck")
                if e.get("extra"):
                    # Extra facoltativo: in fondo al Programma, come aggiornamenti/2026-12-03-5g-cyber-extra.sql
                    n = re.match(r"^Cybersecurity avanzata ([0-9]):", e["t"])
                    p = 1000 + (int(n.group(1)) if n else seq + 1) * 10
                    descr = ("Extra facoltativo, fuori dalla sequenza del programma. " + e["d"]) if e.get("d") else None
                else:
                    seq += 1
                    p = seq * 10
                    descr = e.get("d")
                pdf = None
                if deck and os.path.exists(os.path.join(ROOT, "sito", "contenuti", "percorso", deck + ".pdf")):
                    pdf = "contenuti/percorso/" + deck + ".pdf"
                if deck and not os.path.exists(os.path.join(ROOT, "sito", "contenuti", "percorso", deck + ".html")):
                    sys.exit("deck mancante: " + deck)
                out.append({"c": cid, "p": p, "t": e["t"], "da": e["da"], "d": descr or None,
                            "url": ("contenuti/percorso/" + deck + ".html") if deck else None, "pdf": pdf})
    return out


def main():
    day = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat()
    data = rows()
    lit = q(json.dumps(data, ensure_ascii=False))
    psel = ("select r.* from jsonb_to_recordset(" + lit + "::jsonb) "
            "as r(c text, p int, t text, da jsonb, d text, url text, pdf text)")
    plan = "with plan as (" + psel + ")"
    src = ("src as (select plan.c, plan.t, x.title, x.ord from plan, "
           "jsonb_array_elements_text(plan.da) with ordinality as x(title, ord))")
    per = {}
    for r in data:
        per[r["c"]] = per.get(r["c"], 0) + 1
    sql = []
    sql.append("-- Novaula: Nuovo percorso nel Programma (Storywriting, " + day + ")")
    sql.append("-- Generato da strumenti/percorso/genera.py da strumenti/percorso/programma.json: non modificare a mano.")
    sql.append("-- Aggiunge le lezioni del nuovo percorso (" + ", ".join(c + " " + str(n) for c, n in sorted(per.items())) + ")")
    sql.append("-- accanto al programma classico, che resta com'e'. Additivo e idempotente: non cancella niente.")
    sql.append("-- Prima di applicarlo: backup del database (Actions > Database backup > Run workflow).")
    sql.append("")
    sql.append("-- 1. Colonna percorso: null = programma classico, 'nuovo' = nuovo percorso")
    sql.append("alter table topics add column if not exists percorso text;")
    sql.append("do $$ begin if not exists (select 1 from pg_constraint where conname = 'topics_percorso_check') then "
               "alter table topics add constraint topics_percorso_check check (percorso is null or percorso = 'nuovo'); end if; end $$;")
    sql.append("")
    sql.append("-- 2. Controllo: ogni argomento classico in una sola lezione nuova, ogni titolo trovato una sola volta")
    sql.append("do $$ declare problemi text; begin")
    sql.append(plan + ", " + src + ",")
    sql.append("classico as (select class_id, title, count(*) n from topics where percorso is null and class_id in (select c from plan) group by class_id, title),")
    sql.append("usati as (select c, title, count(*) n from src group by c, title),")
    sql.append("p as (")
    sql.append("  select 'non trovato: ' || u.c || ' / ' || u.title as x from usati u left join classico k on k.class_id = u.c and k.title = u.title where k.title is null")
    sql.append("  union all select 'titolo doppio: ' || k.class_id || ' / ' || k.title from classico k join usati u on u.c = k.class_id and u.title = k.title where k.n > 1")
    sql.append("  union all select 'usato piu volte: ' || c || ' / ' || title from usati where n > 1")
    sql.append("  union all select 'non raccolto: ' || k.class_id || ' / ' || k.title from classico k left join usati u on u.c = k.class_id and u.title = k.title where u.title is null)")
    sql.append("select string_agg(x, E'\\n') into problemi from p;")
    sql.append("if problemi is not null then raise exception 'Nuovo percorso: il programma non torna:%', E'\\n' || problemi; end if;")
    sql.append("end $$;")
    sql.append("")
    sql.append("-- 3. Materiali delle nuove lezioni che hanno gia' il loro deck")
    sql.append("insert into materials (class_id, title, description, url, pdf_url)")
    sql.append(plan)
    sql.append("select plan.c, plan.t, plan.d, plan.url, plan.pdf from plan where plan.url is not null")
    sql.append("and not exists (select 1 from materials m where m.class_id = plan.c and m.url = plan.url);")
    sql.append("")
    sql.append("-- 4. Le lezioni del nuovo percorso")
    sql.append("insert into topics (class_id, position, title, description, done, material_ids, percorso)")
    sql.append(plan + ", " + src + ",")
    sql.append("old as (select src.c, src.t, src.ord, k.position, k.description, k.done, k.material_ids from src")
    sql.append("  join topics k on k.class_id = src.c and k.title = src.title and k.percorso is null),")
    sql.append("mats as (select c, t, array_agg(m order by first) ids from (")
    sql.append("  select old.c, old.t, u.m, min(old.ord * 1000 + u.i) first from old, unnest(old.material_ids) with ordinality u(m, i) group by old.c, old.t, u.m) z group by c, t),")
    sql.append("agg as (select c, t, bool_and(done) done, left(string_agg(description, ' ' order by ord), 1500) descr from old group by c, t)")
    sql.append("select plan.c, plan.p, plan.t, coalesce(plan.d, agg.descr), coalesce(agg.done, false),")
    sql.append("  case when plan.url is not null then coalesce((select array[m.id] from materials m where m.class_id = plan.c and m.url = plan.url order by m.created_at limit 1), '{}')")
    sql.append("       else coalesce(mats.ids, '{}') end, 'nuovo'")
    sql.append("from plan left join agg on agg.c = plan.c and agg.t = plan.t left join mats on mats.c = plan.c and mats.t = plan.t")
    sql.append("where not exists (select 1 from topics x where x.class_id = plan.c and x.title = plan.t and x.percorso = 'nuovo');")
    sql.append("")
    sql.append("-- 5. Lezioni gia' inserite il cui deck e' arrivato dopo: passano al nuovo materiale (e alla sua descrizione)")
    sql.append("update topics x set material_ids = array[m.id], description = coalesce(plan.d, x.description)")
    sql.append("from (" + psel + ") plan, materials m")
    sql.append("where plan.url is not null and m.class_id = plan.c and m.url = plan.url")
    sql.append("and x.class_id = plan.c and x.title = plan.t and x.percorso = 'nuovo' and not (x.material_ids @> array[m.id]);")
    sql.append("")
    out = os.path.join(ROOT, "aggiornamenti", day + "-nuovo-percorso.sql")
    open(out, "w", encoding="utf-8").write("\n".join(sql))
    print(out, sum(per.values()), "lezioni")


if __name__ == "__main__":
    main()
