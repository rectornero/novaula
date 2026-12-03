-- Novaula 3.3.2: 5G, il blocco "Cybersecurity avanzata" diventa materiale extra (Storywriting, 2026-12-03)
-- Decisione di Nero sul desk (3 dic 2026): "The advanced lessons aren't needed. Make them extras."
-- Le 8 lezioni escono dalla sequenza (tra la CTF e l'Unità 2) e vanno in fondo al Programma come extra
-- facoltativi, sia nel programma classico sia nel nuovo percorso. La loro verifica diventa facoltativa e va dopo
-- l'Unità 6. Le date delle verifiche delle Unità 2-6 restano come sono.
-- I titoli degli argomenti NON cambiano: il nuovo percorso (2026-12-02-nuovo-percorso.sql) li ritrova per titolo.
-- Nessuna lezione, compito o file viene cancellato. Idempotente; funziona prima o dopo il nuovo percorso.

-- 1. Gli argomenti vanno in fondo (posizioni 1010-1080, dopo "Orientamento" a 600) e la descrizione dice "Extra"
update topics set position = 1000 + (substring(title from '^Cybersecurity avanzata ([0-9]):'))::int * 10
where class_id = '5g' and title ~ '^Cybersecurity avanzata [0-9]:'
  and position <> 1000 + (substring(title from '^Cybersecurity avanzata ([0-9]):'))::int * 10;
update topics set description = 'Extra facoltativo, fuori dalla sequenza del programma. ' || coalesce(description, '')
where class_id = '5g' and title ~ '^Cybersecurity avanzata [0-9]:'
  and coalesce(description, '') not like 'Extra facoltativo%';

-- 2. La verifica del blocco: facoltativa, dopo l'Unità 6, senza data
update tests set position = 70, title = 'Verifica extra (facoltativa): cybersecurity avanzata'
where class_id = '5g' and title = 'Verifica: cybersecurity avanzata';
update tests set description = 'Facoltativa, solo per chi ha seguito gli extra di cybersecurity avanzata. ' || coalesce(description, '')
where class_id = '5g' and title = 'Verifica extra (facoltativa): cybersecurity avanzata'
  and coalesce(description, '') not like 'Facoltativa%';
