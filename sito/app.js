/* Piattaforma di classe: lezioni, materiali, verifiche e chat per classe.
   Gli studenti non hanno account; il docente accede con email e password. */
(function () {
  "use strict";

  // Versione dell'app: ogni modifica la aumenta e la descrive in CHANGELOG.md
  var VERSION = "3.28.1";
  var CFG = window.PIATTAFORMA_CONFIG || {};
  var DEMO = !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY;
  var app = document.getElementById("app");

  /* ---------- Piccoli aiuti ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "text") el.textContent = v;
      else if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(x); });
      else el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
    return d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
  }
  function fmtTime(iso) {
    var d = new Date(iso), now = new Date();
    var t = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
    return d.toDateString() === now.toDateString() ? t : d.toLocaleDateString("it-IT", { day: "numeric", month: "short" }) + " " + t;
  }
  function safeName(name) {
    var n = (name || "file").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_");
    return n.slice(-80) || "file";
  }
  function uid() {
    return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  }
  // Materiale che è un file (caricato o in /contenuti) e non un link a un sito
  function isFile(m) {
    return !!m.file_path || /^contenuti\//.test(m.url || "") || /\.(pdf|docx?|pptx?|xlsx?|odt|odp|ods|zip|txt|png|jpe?g)(\?|$)/i.test(m.url || "");
  }
  // Le lezioni del sito sanno dove tornare quando si preme Chiudi
  // I PDF si aprono nel visualizzatore del sito, che ha il pulsante Chiudi
  function openHref(url, classId, tab, m) {
    var da = encodeURIComponent("c/" + classId + "/" + tab);
    if (m && url && kindOf(m) === "PDF") return "pdf.html?f=" + encodeURIComponent(url) + "&t=" + encodeURIComponent(m.title) + "&da=" + da;
    // Le lezioni del Nuovo percorso aperte da qui partono sempre come slide, anche sul telefono (?slide)
    if (/^contenuti\/percorso\/[\w-]+\.html?$/.test(url || "")) return url + "?slide";
    if (!/^contenuti\/lezioni\/.*\.html?$/.test(url || "")) return url;
    return url + "?da=" + da;
  }
  function fileName(m) {
    return m.file_name || decodeURIComponent((m.url || "").split("?")[0].split("/").pop()) || "file";
  }
  function classParts(c) {
    var i = c.name.indexOf(" ");
    return i < 0 ? [c.name, ""] : [c.name.slice(0, i), c.name.slice(i + 1)];
  }
  function classColor(c) { return "var(--c" + (classes.indexOf(c) % 5 + 1) + ")"; }
  function kindOf(m) {
    var u = (m.file_name || m.url || "").toLowerCase().split("?")[0];
    if (/claude\.ai\/artifact/.test(m.url || "") || /^contenuti\/lezioni\/.*\.html?$/.test(m.url || "")) return "Presentazione";
    if (/\.pdf$/.test(u)) return "PDF";
    if (/\.html?$/.test(u)) return "Interattivo";
    if (/\.(png|jpe?g|gif|webp)$/.test(u)) return "Immagine";
    if (/\.(pptx?|odp)$/.test(u)) return "Slide";
    if (/\.(docx?|odt|txt)$/.test(u)) return "Documento";
    if (/\.(xlsx?|ods|csv)$/.test(u)) return "Foglio di calcolo";
    return isFile(m) ? "File" : "Link";
  }
  var ICONS = {
    materiali: "M5 4h9l5 5v11H5z M14 4v5h5",
    compiti: "M9 4h6v3H9z M6 6h3 M15 6h3v14H6V6 M9 12l2 2 4-4",
    chat: "M4 5h16v11H9l-5 4z",
    programma: "M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01",
    verifiche: "M6 3h9l3 3v15H6z M9 9h6 M9 13l2 2 4-4",
    domande: "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7 M12 17h.01 M4 5h16v11H9l-5 4z",
    lezioni: "M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 M12 6.5c2-1.5 5-2 8-1.5v13c-3-.5-6 0-8 1.5 M12 6.5v13",
    orizzonte: "M3 17h18 M6 17a6 6 0 0 1 12 0 M12 4v3 M4.9 8.9l2.1 2.1 M19.1 8.9l-2.1 2.1 M5 21h14",
    diari: "M6 3h11a1 1 0 0 1 1 1v17H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M5 18a2 2 0 0 1 2-2h11 M9 8h6 M9 11h4",
    biblioteca: "M4 4h4v16H4z M9 4h4v16H9z M14.5 5.5l3.8-1 3.2 14.5-3.8 1z",
    aiuto: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M5.6 5.6l3.6 3.6 M14.8 14.8l3.6 3.6 M18.4 5.6l-3.6 3.6 M9.2 14.8l-3.6 3.6"
  };
  function icon(name) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "ico");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICONS[name]); svg.appendChild(path);
    return svg;
  }
  function initials(name) {
    return (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase();
  }
  function hue(name) {
    var n = 0; for (var i = 0; i < (name || "").length; i++) n = (n * 31 + name.charCodeAt(i)) >>> 0;
    return "var(--c" + (n % 5 + 1) + ")";
  }
  function isoDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function daysLeft(iso) {
    var d = new Date(iso + "T00:00:00"), t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((d - t) / 86400000);
  }
  function notice(kind, text) { return h("p", { class: "notice " + kind, role: kind === "err" ? "alert" : "status", text: text }); }
  var toastEl;
  function toast(text) {
    if (!toastEl) { toastEl = h("div", { class: "toast", role: "alert" }); document.body.appendChild(toastEl); }
    toastEl.textContent = text; toastEl.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.hidden = true; }, 5000);
  }
  // Pulsante che chiede conferma con un secondo tocco (niente finestre pop-up)
  function confirmBtn(label, cls, action) {
    var armed = false, timer;
    var b = h("button", { class: cls, type: "button", text: label });
    b.addEventListener("click", async function () {
      if (!armed) {
        armed = true; b.textContent = "Tocca di nuovo per confermare";
        timer = setTimeout(function () { armed = false; b.textContent = label; }, 4000);
        return;
      }
      clearTimeout(timer); b.disabled = true;
      try { await action(); } catch (e) { toast(errText(e)); armed = false; b.textContent = label; b.disabled = false; }
    });
    return b;
  }
  function errText(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    if (/fetch|network/i.test(m)) return "Connessione assente. Riprova tra poco.";
    return "Qualcosa non ha funzionato: " + m;
  }

  /* ---------- Dati: Supabase ---------- */
  function supabaseApi() {
    var sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    function ok(res) { if (res.error) throw res.error; return res.data; }
    var teacher = false;
    return {
      client: sb,
      init: async function () {
        var s = ok(await sb.auth.getSession());
        teacher = s.session ? !!ok(await sb.rpc("current_user_is_teacher")) : false;
      },
      isTeacher: function () { return teacher; },
      signIn: async function (email, password) {
        ok(await sb.auth.signInWithPassword({ email: email, password: password }));
        teacher = !!ok(await sb.rpc("current_user_is_teacher"));
        if (!teacher) { await sb.auth.signOut(); throw new Error("questo account non è registrato come docente."); }
      },
      signOut: async function () { await sb.auth.signOut(); teacher = false; },
      classes: async function () { return ok(await sb.from("classes").select("*").order("sort")); },
      materials: async function (c) { return ok(await sb.from("materials").select("*").eq("class_id", c).order("created_at", { ascending: false })); },
      addMaterial: async function (row, file) {
        if (file) {
          var path = row.class_id + "/" + uid() + "-" + safeName(file.name);
          ok(await sb.storage.from("materiali").upload(path, file, { contentType: file.type || undefined }));
          row.file_path = path; row.file_name = file.name;
        }
        return ok(await sb.from("materials").insert(row).select().single());
      },
      deleteMaterial: async function (m) {
        if (m.file_path) await sb.storage.from("materiali").remove([m.file_path]);
        ok(await sb.from("materials").delete().eq("id", m.id));
      },
      materialUrl: function (m, download) {
        if (!m.file_path) return m.url;
        return sb.storage.from("materiali").getPublicUrl(m.file_path, download ? { download: m.file_name || true } : undefined).data.publicUrl;
      },
      topics: async function (c) { return ok(await sb.from("topics").select("*").eq("class_id", c).order("position").order("created_at")); },
      addTopic: async function (row) { ok(await sb.from("topics").insert(row)); },
      updateTopic: async function (id, patch) { ok(await sb.from("topics").update(patch).eq("id", id)); },
      deleteTopic: async function (t) { ok(await sb.from("topics").delete().eq("id", t.id)); },
      // I compiti collegati a un argomento compaiono quando l'argomento è svolto: scadenza a due settimane
      releaseAssignments: async function (topicId, due) { ok(await sb.from("assignments").update({ due_date: due }).eq("topic_id", topicId).is("due_date", null)); },
      tests: async function (c) { return ok(await sb.from("tests").select("*").eq("class_id", c).order("position").order("created_at")); },
      testFiles: async function (ids) { return ids.length ? ok(await sb.from("test_files").select("*").in("test_id", ids)) : []; },
      updateTest: async function (id, patch) { ok(await sb.from("tests").update(patch).eq("id", id)); },
      questions: async function (c) { return ok(await sb.from("slide_questions").select("*").eq("class_id", c).order("created_at", { ascending: false }).limit(500)); },
      openQuestions: async function () { return ok(await sb.from("slide_questions").select("*").is("answer", null).order("created_at", { ascending: false }).limit(200)); },
      answerQuestion: async function (id, answer) { ok(await sb.from("slide_questions").update({ answer: answer || null, answered_at: answer ? new Date().toISOString() : null }).eq("id", id)); },
      deleteQuestion: async function (q) { ok(await sb.from("slide_questions").delete().eq("id", q.id)); },
      assignments: async function (c) { return ok(await sb.from("assignments").select("*").eq("class_id", c).order("created_at", { ascending: false })); },
      addAssignment: async function (row) { ok(await sb.from("assignments").insert(row)); },
      deleteAssignment: async function (a) { ok(await sb.from("assignments").delete().eq("id", a.id)); },
      // Senza dati personali: chat e sportello si svuotano dopo 7 giorni (lo lancia il docente quando apre l'Area docente o una chat)
      cleanup: async function () { try { await sb.rpc("anon_cleanup"); } catch (e) {} },
      messages: async function (c) {
        var rows = ok(await sb.from("messages").select("*").eq("class_id", c).order("created_at", { ascending: false }).limit(150));
        return rows.reverse();
      },
      send: async function (row) { return ok(await sb.from("messages").insert(row).select("id").single()); },
      deleteMessage: async function (m) { ok(await sb.from("messages").delete().eq("id", m.id)); },
      watch: function (c, onAdd, onDel) {
        var ch = sb.channel("chat-" + c)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "class_id=eq." + c }, function (p) { onAdd(p.new); })
          .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, function (p) { onDel(p.old && p.old.id); })
          .subscribe();
        return function () { sb.removeChannel(ch); };
      }
    };
  }

  /* ---------- Dati: modalità demo (solo questo browser) ---------- */
  function demoApi() {
    var KEY = "piattaforma-demo-v1";
    var db;
    try { db = JSON.parse(store(KEY) || "null"); } catch (e) { db = null; }
    if (!db) db = {
      classes: [
        { id: "1d", name: "1D Informatica", sort: 1 }, { id: "1e", name: "1E Informatica", sort: 2 },
        { id: "3g", name: "3E TPSI", sort: 3 }, { id: "5f", name: "5F GPOI", sort: 4 }, { id: "5g", name: "5G TPSI", sort: 5 }
      ],
      materials: [], assignments: [], messages: [], seq: 1
    };
    db.topics = db.topics || [];
    var seedTime = Date.now() - 86400000;
    (window.PIATTAFORMA_SEED || []).forEach(function (m, i) {
      if (!db.materials.some(function (x) { return x.title === m.title && x.class_id === m.class_id; }))
        db.materials.push(Object.assign({ id: uid(), created_at: new Date(seedTime + i * 1000).toISOString() }, m));
    });
    // Programma di esempio: i materiali sono indicati con il loro url
    (window.PIATTAFORMA_SEED_PROGRAMMA || []).forEach(function (t) {
      if (db.topics.some(function (x) { return x.title === t.title && x.class_id === t.class_id; })) return;
      var ids = (t.urls || []).map(function (u) {
        var m = db.materials.filter(function (x) { return x.class_id === t.class_id && x.url === u; })[0];
        return m && m.id;
      }).filter(Boolean);
      db.topics.push({ id: uid(), class_id: t.class_id, position: t.position, title: t.title, description: t.description || null, done: t.done !== false, material_ids: ids, created_at: new Date().toISOString() });
    });
    (window.PIATTAFORMA_SEED_COMPITI || []).forEach(function (a) {
      if (db.assignments.some(function (x) { return x.title === a.title && x.class_id === a.class_id; })) return;
      var row = Object.assign({ id: uid(), created_at: new Date().toISOString() }, a);
      if (a.topic) {
        var t = db.topics.filter(function (x) { return x.class_id === a.class_id && x.title === a.topic; })[0];
        row.topic_id = t ? t.id : null; delete row.topic;
      }
      db.assignments.push(row);
    });
    db.tests = db.tests || []; db.test_files = db.test_files || [];
    (window.PIATTAFORMA_SEED_VERIFICHE || []).forEach(function (v) {
      if (db.tests.some(function (x) { return x.title === v.title && x.class_id === v.class_id; })) return;
      var id = uid();
      db.tests.push({ id: id, class_id: v.class_id, position: v.position, title: v.title, description: v.description, test_date: v.test_date, practice_url: v.practice_url, done: false, created_at: new Date().toISOString() });
      db.test_files.push({ test_id: id, test_url: v.test_url, solutions_url: v.solutions_url });
    });
    var QKEY = "novaula-domande-demo";
    function qload() { try { return JSON.parse(store(QKEY) || "[]"); } catch (e) { return []; } }
    function qsave(list) { store(QKEY, JSON.stringify(list)); }
    var teacher = store(KEY + "-teacher") === "1";
    var listeners = [];
    function save() { store(KEY, JSON.stringify(db)); }
    function byClass(list, c) { return list.filter(function (x) { return x.class_id === c; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }); }
    function readFile(file) {
      return new Promise(function (res) {
        if (!file) return res(null);
        if (file.size > 2 * 1024 * 1024) return res("");
        var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(file);
      });
    }
    save();
    return {
      init: async function () {},
      isTeacher: function () { return teacher; },
      signIn: async function (email, password) {
        if (password !== "demo") throw new Error("in modalità demo la password è: demo");
        teacher = true; store(KEY + "-teacher", "1");
      },
      signOut: async function () { teacher = false; store(KEY + "-teacher", "0"); },
      classes: async function () { return db.classes; },
      materials: async function (c) { return byClass(db.materials, c); },
      addMaterial: async function (row, file) {
        if (file) { row.file_path = await readFile(file); row.file_name = file.name; }
        var m = Object.assign({ id: uid(), created_at: new Date().toISOString() }, row);
        db.materials.push(m); save(); return m;
      },
      deleteMaterial: async function (m) { db.materials = db.materials.filter(function (x) { return x.id !== m.id; }); save(); },
      materialUrl: function (m) { return m.file_path || m.url; },
      topics: async function (c) {
        return db.topics.filter(function (x) { return x.class_id === c; }).sort(function (a, b) { return a.position - b.position || (a.created_at < b.created_at ? -1 : 1); });
      },
      addTopic: async function (row) { db.topics.push(Object.assign({ id: uid(), created_at: new Date().toISOString() }, row)); save(); },
      updateTopic: async function (id, patch) { db.topics.forEach(function (x) { if (x.id === id) Object.assign(x, patch); }); save(); },
      deleteTopic: async function (t) { db.topics = db.topics.filter(function (x) { return x.id !== t.id; }); save(); },
      releaseAssignments: async function (topicId, due) { db.assignments.forEach(function (a) { if (a.topic_id === topicId && !a.due_date) a.due_date = due; }); save(); },
      tests: async function (c) { return db.tests.filter(function (x) { return x.class_id === c; }).sort(function (a, b) { return a.position - b.position; }); },
      testFiles: async function (ids) {
        return db.test_files.filter(function (f) {
          var t = db.tests.filter(function (x) { return x.id === f.test_id; })[0];
          return ids.indexOf(f.test_id) >= 0 && (teacher || (t && t.done));
        });
      },
      updateTest: async function (id, patch) { db.tests.forEach(function (x) { if (x.id === id) Object.assign(x, patch); }); save(); },
      questions: async function (c) { return qload().filter(function (q) { return q.class_id === c; }).reverse(); },
      openQuestions: async function () { return qload().filter(function (q) { return !q.answer; }).reverse(); },
      answerQuestion: async function (id, answer) { var l = qload(); l.forEach(function (q) { if (q.id === id) { q.answer = answer || null; q.answered_at = new Date().toISOString(); } }); qsave(l); },
      deleteQuestion: async function (q) { qsave(qload().filter(function (x) { return x.id !== q.id; })); },
      assignments: async function (c) {
        return byClass(db.assignments, c).filter(function (a) {
          if (teacher || !a.topic_id) return true;
          var t = db.topics.filter(function (x) { return x.id === a.topic_id; })[0];
          return t && t.done !== false;
        });
      },
      addAssignment: async function (row) { db.assignments.push(Object.assign({ id: uid(), created_at: new Date().toISOString() }, row)); save(); },
      deleteAssignment: async function (a) { db.assignments = db.assignments.filter(function (x) { return x.id !== a.id; }); save(); },
      cleanup: async function () {},
      messages: async function (c) { return db.messages.filter(function (x) { return x.class_id === c; }).slice(-150); },
      send: async function (row) {
        var m = Object.assign({ id: db.seq++, created_at: new Date().toISOString() }, row);
        db.messages.push(m); save();
        listeners.forEach(function (l) { if (l.c === m.class_id) l.add(m); });
        return m;
      },
      deleteMessage: async function (m) {
        db.messages = db.messages.filter(function (x) { return x.id !== m.id; }); save();
        listeners.forEach(function (l) { l.del(m.id); });
      },
      watch: function (c, onAdd, onDel) {
        var l = { c: c, add: onAdd, del: onDel }; listeners.push(l);
        return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
      }
    };
  }

  var api = DEMO ? demoApi() : supabaseApi();
  if (window.NovaulaStudio && api.client) window.NovaulaStudio.usa(api.client);
  var classes = [];
  var stopChat = null;
  var stopAvvisi = null;

  /* ---------- Pagine ---------- */
  function setPage(title) {
    document.title = title ? title + " · " + (CFG.TITLE || "Piattaforma di classe") : (CFG.TITLE || "Piattaforma di classe");
    if (stopChat) { stopChat(); stopChat = null; }
    if (stopAvvisi) { stopAvvisi(); stopAvvisi = null; }
    app.textContent = "";
    document.body.dataset.view = "";
  }
  function loading() { app.appendChild(h("p", { class: "empty", text: "Caricamento…" })); }
  function findClass(id) { return classes.filter(function (c) { return c.id === id; })[0]; }

  function nowBoard() {
    if (!api.isTeacher() || !window.NovaulaOrario) return;
    // la paga sopra le lezioni: contatori sempre accesi, ognuno con il suo interruttore (paga.js)
    var stopPaga = window.NovaulaPaga ? window.NovaulaPaga(app, { h: h, sb: api.client }) : null;
    var box = h("div");
    app.appendChild(box);
    var stopOrario = window.NovaulaOrario(box, { h: h, sb: api.client, findClass: findClass, classParts: classParts, classColor: classColor });
    stopChat = function () { if (stopPaga) stopPaga(); if (stopOrario) stopOrario(); };
  }

  // Orizzonti: la home è il «Porto». Cielo a tutto schermo, il titolo grande sull'orizzonte,
  // le classi sono carte d'imbarco sul mare.
  var SHIP_SVG = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M30 2v26M30 4l18 22H30M28 8L14 26h14" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 30h52l-7 8H14z" fill="currentColor"/></svg>';
  function ship(cls) { var s = h("span", { class: cls || "ship" }); s.innerHTML = SHIP_SVG; return s; }
  function homePage() {
    setPage("");
    document.body.dataset.view = "porto";
    nowBoard();
    if (api.isTeacher() && api.client && window.NovaulaRiunioni) window.NovaulaRiunioni.strip(app, rnCtx());
    var today = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
    var last = store("last-class");
    app.appendChild(h("section", { class: "porto" },
      h("div", { class: "porto-text" },
        h("p", { class: "porto-kicker" }, h("span", { text: today }), h("span", { class: "dot", "aria-hidden": "true", text: "·" }), h("span", { text: "Porto di partenza" })),
        h("h1", { class: "porto-title" }, "Dove si salpa ", h("em", { text: "oggi?" })),
        h("p", { class: "porto-lede", text: "Ogni classe è una nave e ogni lezione una rotta. Scegli la tua e prendi il largo: lezioni, libro, verifiche e la chat della classe, senza account e senza dati personali." }),
        h("button", { class: "porto-cta", type: "button", onclick: function () { document.getElementById("rotte").scrollIntoView({ behavior: "smooth" }); } }, h("span", { text: "Scegli la tua rotta" }), h("span", { "aria-hidden": "true", text: "↓" }))
      ),
      h("div", { class: "porto-horizon", "aria-hidden": "true" }, ship("ship sailing"))
    ));
    var passes = h("div", { class: "passes" }, classes.map(function (c, i) {
      var p = classParts(c);
      return h("a", { class: "pass", style: "--cc:" + classColor(c), href: "#/c/" + c.id + "/" + (OZ && OZ.on(c.id) ? "lezioni" : "programma"), "data-class": c.id },
        h("span", { class: "pass-stub" },
          h("span", { class: "pass-label", text: "Classe" }),
          h("span", { class: "code", text: p[0] })),
        h("span", { class: "pass-body" },
          h("span", { class: "pass-label", text: "Rotta" }),
          h("span", { class: "subject", text: p[1] }),
          h("span", { class: "pass-route", "aria-hidden": "true" }, h("span", { class: "pin" }), h("span", { class: "line" }), ship("ship mini"), h("span", { class: "pin end" })),
          h("span", { class: "pass-foot" },
            h("span", { class: "pass-gate", text: "Molo " + (i + 1) }),
            c.id === last ? h("span", { class: "tag", text: "Ultima aperta" }) : null,
            OZ && OZ.on(c.id) ? h("span", { class: "tag oz-class-tag", text: "🧭 Orizzonti" }) : null,
            h("span", { class: "go", text: "Entra →" })))
      );
    }));
    app.appendChild(h("section", { class: "rotte", id: "rotte" },
      h("header", { class: "rotte-head" },
        h("p", { class: "porto-kicker", text: "Le navi in porto" }),
        h("h2", { text: "Scegli la tua rotta" })),
      OZ && OZ.banner ? OZ.banner({ h: h, classes: classes, classParts: classParts, classColor: classColor }) : null,
      passes,
      h("footer", { class: "molo" },
        h("p", { class: "tip", text: "Consiglio: aggiungi Novaula alla schermata Home del telefono per aprirla come un'app." }),
        versionLine())
    ));
    if (window.NovaulaAvvisi && api.client) window.NovaulaAvvisi.badges(passes, avCtx());
  }

  function classPage(id, tab, sub) {
    var c = findClass(id);
    if (!c) return homePage();
    // Metodo Orizzonti (orizzonti.js): schede Orizzonte, Diari, Biblioteca; quelle di sempre restano dentro la Biblioteca
    var oz = OZ && OZ.on(id);
    tab = (tab || "").split("?")[0];
    if (tab === "orizzonte" || (oz && tab === "programma")) tab = "lezioni"; // 3.26.0: una sola lista di lezioni, in Lezioni: Lezioni ha preso il posto di Orizzonte (vecchi link)
    var known = ["programma", "materiali", "verifiche", "chat", "domande", "aiuto"].concat(oz ? ["lezioni", "diari", "biblioteca"] : []);
    tab = known.indexOf(tab) >= 0 ? tab : oz ? "lezioni" : "programma";
    setPage(c.name);
    store("last-class", id);
    var p = classParts(c);
    document.body.dataset.view = "nave";
    var TABS = (oz ? OZ.tabs : []).concat([["programma", "Programma"], ["materiali", "Materiali"], ["verifiche", "Verifiche"], ["aiuto", "Aiuto"], ["chat", "Chat"], ["domande", "Chat"]]);
    var here = TABS.filter(function (t) { return t[0] === tab; })[0];
    app.appendChild(h("header", { class: "class-head nave-head", style: "--cc:" + classColor(c) },
      h("div", { class: "class-top" },
        h("a", { class: "back", href: "#/", text: "← Porto" }),
        c.classroom_url ? h("a", { class: "btn classroom-link", href: c.classroom_url, target: "_blank", rel: "noopener", text: "Classroom ↗" }) : null),
      h("p", { class: "porto-kicker" }, h("span", { text: "A bordo" }), h("span", { class: "dot", "aria-hidden": "true", text: "·" }), h("span", { text: here ? here[1] : "" })),
      h("h1", null, h("span", { class: "code", text: p[0] }), " ", h("span", { class: "subject", text: p[1] }))
    ));
    if (window.NovaulaAvvisi && api.client) {
      var av = window.NovaulaAvvisi.bar(c, Object.assign(avCtx(), { cc: classColor(c) }));
      app.appendChild(av.el);
      stopAvvisi = av.stop;
    }
    var tabList = oz ? OZ.tabs : [["programma", "Programma"], ["materiali", "Materiali"], ["verifiche", "Verifiche"], ["aiuto", "Aiuto"], ["chat", "Chat"]];
    var curTab = oz ? OZ.shelfOf(tab) : tab === "domande" ? "chat" : tab;
    app.appendChild(h("nav", { class: "tabs deck" + (oz ? " tabs-oz" : ""), style: "--cc:" + classColor(c), "aria-label": "Sezioni" }, tabList.map(function (t) {
      return h("a", { href: "#/c/" + id + "/" + t[0], "aria-current": t[0] === curTab ? "page" : null }, icon(t[0]), h("span", { text: t[1] }));
    })));
    if (oz && curTab === "biblioteca" && tab !== "biblioteca") app.appendChild(h("a", { class: "back oz-shelf-back", href: "#/c/" + id + "/biblioteca", text: "← Biblioteca" }));
    // «La tua settimana» in cima al programma: prossima lezione, date della scuola, Classroom e suggerimenti
    if ((tab === "programma" || tab === "lezioni") && window.NovaulaAgenda) window.NovaulaAgenda.student(app, Object.assign(agCtx(), { teacher: api.isTeacher() }), c);
    var box = h("section", { class: "list" });
    app.appendChild(box);
    if (oz && ["lezioni", "diari", "biblioteca"].indexOf(tab) >= 0) OZ.show(tab, c, box, ozCtx(c), sub);
    else if (tab === "materiali") materialsTab(c, box);
    else if (tab === "programma") programTab(c, box);
    else if (tab === "verifiche") testsTab(c, box);
    else if (tab === "domande") questionsTab(c, box);
    else if (tab === "aiuto" && window.NovaulaHelpdesk) stopChat = window.NovaulaHelpdesk(c, box, { h: h, api: api, store: store, toast: toast, errText: errText, notice: notice, confirmBtn: confirmBtn, fmtTime: fmtTime, hue: hue, initials: initials, cc: classColor(c) });
    else chatTab(c, box);
  }

  var OZ = window.NovaulaOrizzonti;
  function ozCtx(c) {
    return { h: h, api: api, toast: toast, errText: errText, notice: notice, confirmBtn: confirmBtn, fmtDate: fmtDate, fmtTime: fmtTime,
      route: route, findClass: findClass, classParts: classParts, classColor: classColor, cc: classColor(c),
      openHref: openHref, kindOf: kindOf, programma: programTab, libro: function (cid) { return LIBRI[cid] || null; } };
  }

  /* Materiali */
  async function materialsTab(c, box) {
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    var items;
    try { items = await api.materials(c.id); } catch (e) { box.textContent = ""; box.appendChild(notice("err", errText(e))); return; }
    box.textContent = "";
    if (api.isTeacher()) box.appendChild(addMaterialForm(c));
    if (!items.length) box.appendChild(h("p", { class: "empty", text: "Ancora nessun materiale per questa classe." }));
    items.forEach(function (m) {
      var url = m.url || api.materialUrl(m);
      var kind = kindOf(m);
      var dl = downloadOf(m);
      box.appendChild(h("article", { class: "card material" },
        h("div", { class: "card-top" },
          h("span", { class: "badge", "data-kind": kind, text: kind }),
          h("span", { class: "date", text: fmtDate(m.created_at) })
        ),
        h("h2", { text: m.title }),
        m.description && h("p", { class: "desc", text: m.description }),
        h("div", { class: "row actions" },
          url && h("a", { class: "btn primary", href: openHref(url, c.id, "materiali", m), target: "_blank", rel: "noopener", text: "Apri" }),
          dl && h("a", { class: "btn", href: dl.href, download: dl.name, text: kind !== "PDF" && /\.pdf$/i.test(dl.name) ? "Scarica PDF" : "Scarica" }),
          api.isTeacher() && confirmBtn("Elimina", "btn danger", async function () { await api.deleteMaterial(m); route(); })
        )
      ));
    });
  }

  // Versione da scaricare: file caricato, PDF allegato a una presentazione, o il file stesso
  function downloadOf(m) {
    if (m.file_path) return { href: api.materialUrl(m, true), name: fileName(m) };
    if (m.pdf_url) return { href: m.pdf_url, name: decodeURIComponent(m.pdf_url.split("?")[0].split("/").pop()) };
    if (isFile(m)) return { href: api.materialUrl(m, true), name: fileName(m) };
    return null;
  }

  function addMaterialForm(c) {
    var msg = h("div");
    var topicSel = h("select", { name: "topic" }, h("option", { value: "", text: "Nessuno" }));
    api.topics(c.id).then(function (ts) {
      var n = { nuovo: 0, classico: 0 }, both = ts.some(isNuovo) && ts.some(function (t) { return !isNuovo(t); });
      ts.forEach(function (t) { var k = isNuovo(t) ? "nuovo" : "classico"; n[k]++;
        topicSel.appendChild(h("option", { value: t.id, text: (both ? (k === "nuovo" ? "Nuovo percorso · " : "Classico · ") : "") + n[k] + ". " + t.title })); });
      topicSel._topics = ts;
    }).catch(function () {});
    var form = h("form", { class: "stack" },
      h("label", null, "Titolo", h("input", { type: "text", name: "title", required: true, maxlength: 200 })),
      h("label", null, "Descrizione (facoltativa)", h("textarea", { name: "description", maxlength: 2000 })),
      h("label", null, "Link (facoltativo)", h("input", { type: "url", name: "url", placeholder: "https://…" })),
      h("label", null, "File (facoltativo): PDF, slide, immagini", h("input", { type: "file", name: "file" }),
        h("span", { class: "muted small", style: "font-weight:400", text: "Con un link, il file diventa la versione da scaricare (es. il PDF di una presentazione)." })),
      h("label", null, "Argomento del programma (facoltativo)", topicSel),
      h("button", { class: "btn primary", type: "submit", text: "Pubblica il materiale" }),
      msg
    );
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = form.elements, file = f.file.files[0];
      if (!f.url.value && !file) { msg.replaceChildren(notice("err", "Inserisci un link oppure scegli un file.")); return; }
      form.querySelector("button").disabled = true;
      try {
        var m = await api.addMaterial({ class_id: c.id, title: f.title.value.trim(), description: f.description.value.trim() || null, url: f.url.value.trim() || null }, file);
        var t = (topicSel._topics || []).filter(function (x) { return x.id === topicSel.value; })[0];
        if (t && m && m.id) await api.updateTopic(t.id, { material_ids: (t.material_ids || []).concat([m.id]) });
        route();
      } catch (err) { msg.replaceChildren(notice("err", errText(err))); form.querySelector("button").disabled = false; }
    });
    return h("details", { class: "teacher" }, h("summary", { text: "Docente: aggiungi materiale" }), form);
  }

  /* Libri di classe in sito/contenuti/libri (fatti con strumenti fuori dal repo, vedi CHANGELOG 3.8.0) */
  var LIBRI = {
    "5f": ["libro-5f", "Progetti, imprese, persone", 17],
    "5g": ["libro-5g", "Servizi, reti, sicurezza", 16],
    "3g": ["libro-3e", "Il web, i dati, il sistema", 15],
    "1d": ["libro-1de", "Pensare, calcolare, programmare", 13],
    "1e": ["libro-1de", "Pensare, calcolare, programmare", 13]
  };

  /* Lezioni del Nuovo percorso che hanno anche la versione da telefono (sito/contenuti/telefono/<slug>.html) */
  var TELEFONO = ("gpoi-officina-bmc gpoi-impresa gpoi-startup-pmi gpoi-mercato gpoi-analisi-mercato gpoi-officina-swot gpoi-processi gpoi-organizzazione gpoi-ict-lean gpoi-sostenibilita gpoi-project-management gpoi-avvio-progetto gpoi-wbs gpoi-officina-wbs gpoi-team gpoi-reticoli gpoi-gantt gpoi-officina-cpm gpoi-costi-preventivi gpoi-rischi-controllo gpoi-officina-preventivo gpoi-comunicazione-chiusura gpoi-business-plan gpoi-officina-pitch gpoi-industria40 gpoi-iiot gpoi-sviluppo-prodotto gpoi-progettazione-prodotto gpoi-test-avviamento gpoi-qualita-six-sigma gpoi-documenti-tecnici gpoi-document-management gpoi-certificazioni gpoi-sistemi-gestione gpoi-iso-9001 gpoi-iso-ambiente-sicurezza gpoi-sicurezza-figure gpoi-rischio-valutazione gpoi-vdt-elettrico").split(" ");
  function phoneOf(m) {
    var k = /(?:^|\/)contenuti\/percorso\/([\w-]+)\.html$/.exec((m.url || "").split("?")[0]);
    return k && TELEFONO.indexOf(k[1]) >= 0 ? "contenuti/telefono/" + k[1] + ".html" : null;
  }

  /* Programma svolto */
  async function programTab(c, box) {
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    var topics, mats;
    try { var r = await Promise.all([api.topics(c.id), api.materials(c.id)]); topics = r[0]; mats = r[1]; }
    catch (e) { box.textContent = ""; box.appendChild(notice("err", errText(e))); return; }
    box.textContent = "";
    var byId = {}; mats.forEach(function (m) { byId[m.id] = m; });
    var teacher = api.isTeacher();
    // Nuovo percorso e programma classico: se la classe ha argomenti del nuovo percorso, si sceglie quale vedere
    var pista = pistaOf(c.id, topics);
    if (pista) {
      topics = topics.filter(function (t) { return (pista === "nuovo") === isNuovo(t); });
      var pbtns = [["nuovo", "Nuovo percorso", "le lezioni nuove"], ["classico", "Programma classico", "le lezioni di prima"]].map(function (k) {
        return h("button", { class: "track-btn" + (k[0] === pista ? " on" : ""), type: "button", role: "tab", "aria-selected": k[0] === pista ? "true" : "false",
          onclick: function () { store("programma-pista-" + c.id, k[0]); route(); } },
          h("b", { text: k[1] }), h("span", { class: "track-count", text: k[2] }));
      });
      box.appendChild(h("div", { class: "track-switch pista-switch", role: "tablist", "aria-label": "Nuovo percorso o programma classico", style: "--cc:" + classColor(c) }, pbtns));
    }
    // Il libro della classe (PDF di Artache): testo, eserciziario e soluzioni
    var libro = LIBRI[c.id];
    if (libro) box.appendChild(h("p", { class: "program-intro book-link" },
      h("b", { text: "Il libro della classe" }), " · «" + libro[1] + "» ",
      h("a", { class: "chip", href: "contenuti/libri/" + libro[0] + ".pdf", download: libro[0] + ".pdf", title: "Scarica il libro in PDF", text: "Scarica il PDF" }),
      h("span", { class: "muted", text: " Testo, eserciziario e soluzioni, circa " + libro[2] + " MB." })));
    if (teacher) box.appendChild(topicForm(c, mats, null, topics, pista));
    if (!topics.length) { box.appendChild(h("p", { class: "empty", text: "Il programma di questa classe non è ancora stato pubblicato." })); return; }
    var done = topics.filter(function (t) { return t.done !== false; }).length;
    box.appendChild(h("p", { class: "program-intro" },
      h("b", { text: done + (done === 1 ? " argomento svolto" : " argomenti svolti") }),
      topics.length > done ? " · " + (topics.length - done) + " in programma" : "",
      h("span", { class: "muted", text: " Tocca un materiale per aprirlo." })));
    function list(items) {
    var ol = h("ol", { class: "program", style: "--cc:" + classColor(c) });
    items.forEach(function (t, i) {
      var linked = (t.material_ids || []).map(function (id) { return byId[id]; }).filter(Boolean);
      var li = h("li", { class: "topic" + (t.done === false ? " todo" : ""), "data-topic": t.id },
        h("span", { class: "dot", "aria-hidden": "true", text: String(i + 1) }),
        h("div", { class: "topic-body" },
          h("div", { class: "topic-head" },
            h("h2", { text: t.title }),
            t.done === false && h("span", { class: "badge todo-badge", text: "In programma" })
          ),
          t.description && h("p", { class: "desc", text: t.description }),
          linked.length ? h("div", { class: "chips" }, linked.map(function (m) {
            var dl = downloadOf(m), kind = kindOf(m), tel = phoneOf(m);
            return h("span", { class: "chip-group" },
              h("a", { class: "chip", "data-kind": kind, href: openHref(m.url || api.materialUrl(m), c.id, "programma", m), target: "_blank", rel: "noopener", title: kind + ": " + m.title }, h("span", { class: "chip-kind", text: { Presentazione: "Slide", "Foglio di calcolo": "Foglio", Interattivo: "Attività" }[kind] || kind }), h("span", { text: m.title })),
              dl && /\.pdf$/i.test(dl.name) && kind !== "PDF" ? h("a", { class: "chip chip-pdf", href: dl.href, download: dl.name, title: "Scarica il PDF di " + m.title, text: "PDF" }) : null,
              tel ? h("a", { class: "chip chip-pdf chip-tel", href: tel, target: "_blank", rel: "noopener", title: "Ripassa dal telefono: " + m.title, "aria-label": "Ripasso da telefono di " + m.title },
                h("span", { class: "tel-ico", "aria-hidden": "true" }), h("span", { text: "Ripasso" })) : null
            );
          })) : null,
          teacher && h("div", { class: "row topic-tools" },
            h("button", { class: "btn link", type: "button", text: "↑", "aria-label": "Sposta su", disabled: i === 0 ? true : null, onclick: function () { swap(items[i], items[i - 1]); } }),
            h("button", { class: "btn link", type: "button", text: "↓", "aria-label": "Sposta giù", disabled: i === items.length - 1 ? true : null, onclick: function () { swap(items[i], items[i + 1]); } }),
            h("button", { class: "btn link", type: "button", text: t.done === false ? "Segna come svolto" : "Segna da svolgere", onclick: async function () {
              try {
                await api.updateTopic(t.id, { done: t.done === false });
                route();
              } catch (e) { toast(errText(e)); }
            } }),
            h("button", { class: "btn link", type: "button", text: "Modifica", onclick: function () { li.replaceWith(h("li", { class: "topic editing" }, topicForm(c, mats, t, topics))); } }),
            confirmBtn("Elimina", "btn link danger", async function () { await api.deleteTopic(t); route(); })
          )
        )
      );
      ol.appendChild(li);
    });
    return ol;
    }
    // Teoria e Officina: se la classe ha argomenti «Officina …», il programma si divide in due percorsi
    var off = topics.filter(isOfficina);
    if (!off.length) { box.appendChild(list(topics)); }
    else {
      var tracks = [
        { key: "teoria", name: "Teoria", items: topics.filter(function (t) { return !isOfficina(t); }) },
        { key: "officina", name: "Officina", items: off }
      ];
      var hours = TRACK_HOURS[c.id] || {};
      var saved = store("programma-percorso-" + c.id);
      var cur = tracks.some(function (k) { return k.key === saved; }) ? saved : "teoria";
      var panel = h("div", { class: "track-panel" });
      var btns = tracks.map(function (k) {
        var d = k.items.filter(function (t) { return t.done !== false; }).length;
        return h("button", { class: "track-btn", type: "button", role: "tab", "data-track": k.key, onclick: function () { show(k.key); } },
          h("b", { text: k.name }), h("span", { class: "track-count", text: d + " / " + k.items.length }));
      });
      box.appendChild(h("div", { class: "track-switch", role: "tablist", "aria-label": "Percorsi del programma", style: "--cc:" + classColor(c) }, btns));
      box.appendChild(panel);
      show(cur);
      function show(key) {
        var k = tracks.filter(function (x) { return x.key === key; })[0];
        btns.forEach(function (b) { var on = b.getAttribute("data-track") === key; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
        store("programma-percorso-" + c.id, key);
        panel.textContent = "";
        panel.appendChild(h("p", { class: "track-lede", text: k.name + (hours[key] ? " · " + hours[key] : "") }));
        panel.appendChild(k.items.length ? list(k.items) : h("p", { class: "empty", text: "Nessun argomento in questo percorso." }));
      }
    }
    async function swap(A, B) {
      var pa = A.position, pb = B.position;
      if (pa === pb) { pa = topics.indexOf(A) * 10; pb = topics.indexOf(B) * 10; }
      try { await api.updateTopic(A.id, { position: pb }); await api.updateTopic(B.id, { position: pa }); route(); } catch (e) { toast(errText(e)); }
    }
  }
  function isOfficina(t) { return /^Officina\s/.test(t.title || ""); }
  function isNuovo(t) { return t.percorso === "nuovo"; }
  // Quale percorso mostrare per la classe: null se ha solo il programma classico; altrimenti l'ultimo scelto (di base il nuovo)
  function pistaOf(cid, topics) {
    if (!topics.some(isNuovo)) return null;
    return store("programma-pista-" + cid) === "classico" ? "classico" : "nuovo";
  }
  // Per l'agenda e il ripasso: solo gli argomenti del percorso scelto
  window.NovaulaPista = function (cid, topics) {
    var p = pistaOf(cid, topics || []);
    return p ? topics.filter(function (t) { return (p === "nuovo") === isNuovo(t); }) : topics;
  };
  var TRACK_HOURS = { "5f": { teoria: "1 ora a settimana", officina: "2 ore a settimana, consegne di gruppo" } };

  function topicForm(c, mats, t, topics, pista) {
    var msg = h("div");
    var chosen = (t && t.material_ids) || [];
    var checks = mats.length ? h("fieldset", { class: "pick" }, h("legend", { text: "Materiali collegati" }), mats.map(function (m) {
      return h("label", { class: "check-row" }, h("input", { type: "checkbox", name: "mat", value: m.id, checked: chosen.indexOf(m.id) >= 0 ? true : null }), h("span", { text: m.title }));
    })) : h("p", { class: "muted small", text: "Pubblica prima qualche materiale per poterlo collegare." });
    var form = h("form", { class: "stack" },
      h("label", null, "Argomento", h("input", { type: "text", name: "title", required: true, maxlength: 200, value: t ? t.title : null })),
      h("label", null, "Dettagli (facoltativi)", h("textarea", { name: "description", maxlength: 2000 }, t && t.description ? t.description : null)),
      checks,
      h("label", { class: "check-row" }, h("input", { type: "checkbox", name: "done", checked: !t || t.done !== false ? true : null }), h("span", { text: "Già svolto" })),
      h("div", { class: "row" },
        h("button", { class: "btn primary", type: "submit", text: t ? "Salva" : "Aggiungi al programma" }),
        t && h("button", { class: "btn", type: "button", text: "Annulla", onclick: function () { route(); } })
      ),
      msg
    );
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var f = form.elements;
      var ids = [].slice.call(form.querySelectorAll('input[name="mat"]:checked')).map(function (x) { return x.value; });
      var row = { title: f.title.value.trim(), description: f.description.value.trim() || null, material_ids: ids, done: f.done.checked };
      form.querySelector("button").disabled = true;
      try {
        if (t) await api.updateTopic(t.id, row);
        else {
          var max = topics.reduce(function (a, x) { return Math.max(a, x.position || 0); }, 0);
          await api.addTopic(Object.assign({ class_id: c.id, position: max + 10 }, pista === "nuovo" ? { percorso: "nuovo" } : {}, row));
        }
        route();
      } catch (err) { msg.replaceChildren(notice("err", errText(err))); form.querySelector("button").disabled = false; }
    });
    if (t) return form;
    return h("details", { class: "teacher" }, h("summary", { text: "Docente: aggiungi un argomento" }), form);
  }

  /* Verifiche */
  async function testsTab(c, box) {
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    var tests, files;
    try {
      tests = await api.tests(c.id);
      files = await api.testFiles(tests.map(function (t) { return t.id; }));
    } catch (e) { box.textContent = ""; box.appendChild(notice("err", errText(e))); return; }
    box.textContent = "";
    var teacher = api.isTeacher();
    var fileOf = {}; files.forEach(function (f) { fileOf[f.test_id] = f; });
    if (!tests.length) { box.appendChild(h("p", { class: "empty", text: "Nessuna verifica per ora." })); return; }
    box.appendChild(h("p", { class: "program-intro" }, h("b", { text: "Verifiche scritte in classe" }),
      h("span", { class: "muted", text: " Studia con la simulazione: testo e soluzioni della verifica compaiono qui dopo la prova." })));
    tests.forEach(function (t) {
      // 3.9.0: le date proposte in automatico non si mostrano agli studenti; si vede la data solo a verifica svolta
      var f = fileOf[t.id], showDate = t.test_date && (teacher || t.done), dd = showDate ? new Date(t.test_date + "T12:00:00") : null;
      var pdf = function (url, label, cls) { return url && h("a", { class: "btn " + (cls || ""), href: openHref(url, c.id, "verifiche", { url: url, title: t.title + " · " + label }), target: "_blank", rel: "noopener", text: label }); };
      var card = h("article", { class: "card assignment test" + (t.done ? " is-done" : "") },
        h("div", { class: "assign-head" },
          dd && h("div", { class: "cal", "aria-hidden": "true" },
            h("span", { class: "cal-m", text: dd.toLocaleDateString("it-IT", { month: "short" }).replace(".", "") }),
            h("span", { class: "cal-d", text: String(dd.getDate()) })),
          h("div", { class: "assign-title" },
            h("h2", { text: t.title }),
            h("p", { class: "due", text: (t.done ? "Svolta" : "Da svolgere") + (showDate ? " · " + fmtDate(t.test_date) : "") }))),
        t.description && h("p", { class: "desc", text: t.description }),
        h("div", { class: "row actions" },
          /\.html?$/i.test(t.practice_url || "") ? h("a", { class: "btn primary", href: t.practice_url, target: "_blank", rel: "noopener", text: "Simulazione online" }) : pdf(t.practice_url, "Simulazione (PDF)", "primary"),
          f && pdf(f.test_url, "Verifica (PDF)"),
          f && pdf(f.solutions_url, "Soluzioni (PDF)"))
      );
      if (teacher) {
        var date = h("input", { type: "date", value: t.test_date || "", "aria-label": "Data della verifica" });
        date.addEventListener("change", async function () { try { await api.updateTest(t.id, { test_date: date.value || null }); route(); } catch (e) { toast(errText(e)); } });
        card.appendChild(h("details", { class: "teacher" }, h("summary", { text: "Docente" }),
          h("div", { class: "stack" },
            h("p", { class: "muted small", text: t.done ? "Testo e soluzioni sono visibili agli studenti." : "Testo e soluzioni li vedi solo tu finché non segni la verifica come svolta." }),
            h("label", null, "Data della verifica", date),
            window.NovaulaAgenda ? h("div", { class: "row" }, window.NovaulaAgenda.share(agCtx(), shareUrl(c, "verifiche"), "Verifica: " + t.title,
              (t.test_date ? "Verifica il " + fmtDate(t.test_date) + ". " : "") + "La simulazione per prepararsi è su Novaula.")) : null,
            h("div", { class: "row" }, h("button", { class: "btn", type: "button", text: t.done ? "Segna da svolgere (nascondi testo e soluzioni)" : "Segna come svolta (pubblica testo e soluzioni)", onclick: async function () {
              try { await api.updateTest(t.id, { done: !t.done }); route(); } catch (e) { toast(errText(e)); }
            } })))));
      }
      box.appendChild(card);
    });
  }

  /* Domande sulle slide */
  function deckLink(q, classId) {
    return "contenuti/lezioni/" + q.deck + ".html?da=" + encodeURIComponent("c/" + classId + "/domande") + "#" + q.slide;
  }
  function questionCard(q, classId, titles, teacher) {
    var ta = teacher ? h("textarea", { rows: 2, maxlength: 2000, placeholder: "Scrivi la risposta (la vede tutta la classe)", "aria-label": "Risposta" }) : null;
    if (ta) ta.value = q.answer || "";
    return h("article", { class: "card question" + (q.answer ? " answered" : "") },
      h("p", { class: "muted small" },
        h("a", { href: deckLink(q, classId), target: "_blank", rel: "noopener", text: (titles[q.deck] || q.deck) + " · slide " + q.slide }),
        " · " + fmtTime(q.created_at)),
      q.slide_title && h("p", { class: "muted small", text: "«" + q.slide_title + "»" }),
      h("p", null, h("b", { text: "Studente: " }), q.body),
      q.answer && !teacher && h("p", { class: "answer" }, h("b", { text: "Risposta del docente: " }), q.answer),
      teacher && h("div", { class: "stack" }, ta, h("div", { class: "row" },
        h("button", { class: "btn primary", type: "button", text: q.answer ? "Aggiorna risposta" : "Rispondi", onclick: async function () {
          try { await api.answerQuestion(q.id, ta.value.trim()); route(); } catch (e) { toast(errText(e)); }
        } }),
        confirmBtn("Elimina", "btn link danger", async function () { await api.deleteQuestion(q); route(); })))
    );
  }
  async function deckTitles(classId) {
    var titles = {};
    try {
      (await api.materials(classId)).forEach(function (m) { var r = /contenuti\/lezioni\/([^/?#]+)\.html/.exec(m.url || ""); if (r) titles[r[1]] = m.title; });
    } catch (e) {}
    return titles;
  }
  async function questionsTab(c, box) {
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    var list, titles;
    try { list = await api.questions(c.id); titles = await deckTitles(c.id); } catch (e) { box.textContent = ""; box.appendChild(notice("err", errText(e))); return; }
    box.textContent = "";
    var teacher = api.isTeacher();
    box.appendChild(h("p", { class: "program-intro" }, h("b", { text: "Domande sulle slide" }),
      h("span", { class: "muted", text: " Nelle lezioni tocca «? Domande» per chiedere qualcosa su una slide: la domanda arriva al docente e la vede tutta la classe." })));
    if (!list.length) { box.appendChild(h("p", { class: "empty", text: "Ancora nessuna domanda." })); return; }
    list.sort(function (a, b) { return (!!a.answer - !!b.answer) || (a.created_at < b.created_at ? 1 : -1); });
    list.forEach(function (q) { box.appendChild(questionCard(q, c.id, titles, teacher)); });
  }

  // Aiuti per avvisi.js
  function avCtx() {
    return { h: h, sb: api.client, teacher: api.isTeacher(), toast: toast, errText: errText, notice: notice, confirmBtn: confirmBtn, findClass: findClass, classes: classes };
  }
  // Aiuti per riunioni.js
  function rnCtx() {
    return { h: h, sb: api.client, isTeacher: api.isTeacher, toast: toast, errText: errText, notice: notice, confirmBtn: confirmBtn, findClass: findClass, classes: classes };
  }
  // Aiuti per valutazioni.js
  function vlCtx() {
    return { h: h, sb: api.client, toast: toast, errText: errText, notice: notice, confirmBtn: confirmBtn, findClass: findClass, classColor: classColor, classes: classes, route: route };
  }
  // Aiuti per agenda.js
  function agCtx() {
    return { h: h, sb: api.client, toast: toast, errText: errText, notice: notice, confirmBtn: confirmBtn, findClass: findClass, classColor: classColor, classes: classes, route: route };
  }
  function shareUrl(c, tab) { return location.origin + location.pathname + "#/c/" + c.id + "/" + tab; }

  /* Chat */
  async function chatTab(c, box) {
    var teacher = api.isTeacher();
    if (teacher) api.cleanup();
    var qlink = h("a", { class: "card qlink", href: "#/c/" + c.id + "/domande" }, icon("domande"), h("span", { text: "Domande sulle slide" }), h("b", { class: "qcount" }));
    box.appendChild(qlink);
    api.questions(c.id).then(function (l) {
      var open = l.filter(function (q) { return !q.answer; }).length;
      qlink.querySelector(".qcount").textContent = l.length ? l.length + (teacher && open ? " · " + open + " senza risposta" : "") : "";
    }).catch(function () {});
    // Chat anonima: gli studenti scrivono come «Studente», il prof come «Docente». I propri messaggi si riconoscono
    // dagli id salvati su questo dispositivo, senza nomi.
    var name = teacher ? "Docente" : "Studente";
    var mineIds = (store("chat-mine") || "").split(",").filter(Boolean);
    var msgs = h("div", { class: "msgs", role: "log", "aria-label": "Messaggi" });
    var input = h("textarea", { "aria-label": "Scrivi un messaggio", placeholder: "Scrivi un messaggio…", maxlength: 1000, rows: 1 });
    var sendBtn = h("button", { class: "btn primary", type: "submit", text: "Invia" });
    var who = h("div", { class: "who" });
    var composer = h("form", { class: "composer" }, input, sendBtn);
    var chat = h("div", { class: "chat" }, msgs, who, composer);
    var seen = {};
    var lastSent = 0;

    function setWho() {
      who.replaceChildren(teacher ? "Scrivi come Docente." : "Scrivi come Studente, senza nome. ",
        h("b", { class: "no-names", text: "Non scrivere nomi, voti o dati personali." }));
    }
    function nearBottom() { return msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80; }
    function add(m) {
      if (!m || seen[m.id]) return;
      seen[m.id] = true;
      var stick = nearBottom();
      var mine = !teacher && !m.is_teacher && mineIds.indexOf(String(m.id)) >= 0;
      var who = m.is_teacher ? "Docente" : "Studente";
      var el = h("div", { class: "msg" + (m.is_teacher ? " teacher" : "") + (mine || (teacher && m.is_teacher) ? " mine" : ""), "data-id": m.id },
        h("span", { class: "avatar", style: "--av:" + (m.is_teacher ? "var(--hl)" : hue(who)), "aria-hidden": "true", text: m.is_teacher ? "★" : initials(who) }),
        h("div", { class: "bubble" },
        h("div", { class: "meta" }, h("b", { text: who }), h("span", { text: fmtTime(m.created_at) }),
          teacher && confirmBtn("elimina", "btn link small", async function () { await api.deleteMessage(m); remove(m.id); })),
        h("div", { class: "body", text: m.body }))
      );
      var empty = msgs.querySelector(".empty"); if (empty) empty.remove();
      msgs.appendChild(el);
      if (stick) msgs.scrollTop = msgs.scrollHeight;
    }
    function remove(id) { var el = msgs.querySelector('[data-id="' + id + '"]'); if (el) el.remove(); }

    composer.addEventListener("submit", async function (e) {
      e.preventDefault();
      var body = input.value.trim();
      if (!body) return;
      if (Date.now() - lastSent < 2000) return;
      lastSent = Date.now();
      sendBtn.disabled = true;
      try {
        var sent = await api.send({ class_id: c.id, author: name, body: body, is_teacher: teacher });
        if (!teacher && sent && sent.id) {
          mineIds = mineIds.concat(String(sent.id)).slice(-50); store("chat-mine", mineIds.join(","));
          // il messaggio può essere già arrivato in tempo reale prima della risposta all'invio
          var own = msgs.querySelector('[data-id="' + sent.id + '"]'); if (own) own.classList.add("mine");
        }
        input.value = "";
        if (DEMO) msgs.scrollTop = msgs.scrollHeight;
      } catch (err) { toast(errText(err)); }
      sendBtn.disabled = false;
      input.focus();
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); composer.requestSubmit(); }
    });

    box.appendChild(chat);
    setWho();
    msgs.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    async function load() {
      try {
        var rows = await api.messages(c.id);
        msgs.textContent = ""; seen = {};
        if (!rows.length) msgs.appendChild(h("p", { class: "empty", text: "Nessun messaggio. Scrivi tu il primo!" }));
        rows.forEach(add);
        msgs.scrollTop = msgs.scrollHeight;
      } catch (e) { msgs.replaceChildren(notice("err", errText(e))); }
    }
    await load();
    var unwatch = api.watch(c.id, add, remove);
    function onVisible() { if (document.visibilityState === "visible") load(); }
    document.addEventListener("visibilitychange", onVisible);
    stopChat = function () { unwatch(); document.removeEventListener("visibilitychange", onVisible); };
  }

  /* Area docente */
  function teacherPage() {
    if (api.isTeacher() && /^#\/docente\/valutazioni/.test(location.hash) && window.NovaulaValutazioni) {
      setPage("Stampa verifiche");
      window.NovaulaValutazioni.page(app, vlCtx());
      return;
    }
    if (api.isTeacher() && /^#\/docente\/consegne/.test(location.hash) && window.NovaulaConsegne && api.client) {
      setPage("Verifiche online");
      window.NovaulaConsegne.page(app, vlCtx());
      return;
    }
    if (api.isTeacher() && /^#\/docente\/agenda/.test(location.hash) && window.NovaulaAgenda && api.client) {
      setPage("Agenda");
      window.NovaulaAgenda.page(app, agCtx());
      return;
    }
    if (api.isTeacher() && /^#\/docente\/riunioni/.test(location.hash) && window.NovaulaRiunioni && api.client) {
      setPage("Riunioni");
      window.NovaulaRiunioni.page(app, rnCtx());
      return;
    }
    if (api.isTeacher() && /^#\/docente\/studio/.test(location.hash) && window.NovaulaStudio) {
      setPage("Studio in classe");
      stopChat = window.NovaulaStudio.docente(app, { h: h, sb: api.client, materials: api.materials, classes: classes, classParts: classParts, toast: toast, errText: errText });
      return;
    }
    if (api.isTeacher() && /^#\/docente\/orario/.test(location.hash) && window.NovaulaOrarioPage) {
      setPage("Orario");
      stopChat = window.NovaulaOrarioPage(app, { h: h, sb: api.client, findClass: findClass, classParts: classParts, classColor: classColor }, location.hash.split("/")[3]);
      return;
    }
    setPage("Area docente");
    app.appendChild(h("a", { class: "back", href: "#/", text: "← Tutte le classi" }));
    app.appendChild(h("h1", { text: "Area docente" }));
    if (api.isTeacher()) {
      api.cleanup();
      // 3.28.0 (Nero, 2 gen): durante l'ora di una classe, Area docente si apre sul monitor dello studio di quella classe
      // (una volta per ora: «← Area docente» resta qui)
      if (window.NovaulaStudio && window.NovaulaStudio.classeInOra) {
        var slotAuto = h("div");
        app.appendChild(slotAuto);
        window.NovaulaStudio.classeInOra(classes).then(function (r) {
          if (!r || !/^#\/docente\/?$/.test(location.hash)) return;
          var c = findClass(r.id), k = "studio-auto:" + r.id + ":" + new Date().toDateString() + ":" + r.fine;
          var gia = false; try { gia = !!sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); } catch (e) {}
          if (!gia) { location.replace("#/docente/studio/" + r.id); return; }
          slotAuto.appendChild(h("a", { class: "btn primary studio-ora-link", href: "#/docente/studio/" + r.id, text: "🧭 Ora in aula: " + (c ? classParts(c)[0] : r.id) + " · monitor, turni e richieste" }));
        });
      }
      nowBoard();
      app.appendChild(h("div", { class: "card" },
        h("p", { text: "Hai effettuato l'accesso come docente. Nelle pagine delle classi trovi i pannelli gialli per pubblicare materiali e moderare la chat. Consegne, voti e assenze restano su Google Classroom e sul registro elettronico: Novaula non conserva dati personali degli studenti." }),
        h("div", { class: "row" },
          h("a", { class: "btn primary", href: "#/", text: "Vai alle classi" }),
          window.NovaulaStudio ? h("a", { class: "btn", href: "#/docente/studio", text: "🧭 Studio in classe" }) : null,
          window.NovaulaAgenda && api.client ? h("a", { class: "btn", href: "#/docente/agenda", text: "🗓️ Agenda e calendario" }) : null,
          window.NovaulaOrarioPage ? h("a", { class: "btn", href: "#/docente/orario", text: "📅 Orario completo" }) : null,
          window.NovaulaRiunioni && api.client ? h("a", { class: "btn", href: "#/docente/riunioni", text: "🎥 Riunioni" }) : null,
          window.NovaulaValutazioni && api.client ? h("a", { class: "btn", href: "#/docente/valutazioni", text: "🖨️ Stampa verifiche" }) : null,
          window.NovaulaConsegne && api.client ? h("a", { class: "btn", href: "#/docente/consegne", text: "📝 Verifiche online" }) : null,
          h("button", { class: "btn", type: "button", text: "Esci", onclick: async function () { await api.signOut(); route(); } })
        )
      ));
      if (window.NovaulaNotifiche && api.client) app.appendChild(h("div", { class: "card" }, window.NovaulaNotifiche.panel({ h: h, sb: api.client, toast: toast, errText: errText, owner: "docente", subscribe: async function (ep, p256dh, auth) {
        var r = await api.client.rpc("teacher_push_subscribe", { p_endpoint: ep, p_p256dh: p256dh, p_auth: auth }); if (r.error) throw r.error;
      } })));
      if (window.NovaulaRiunioni && api.client) window.NovaulaRiunioni.board(app, rnCtx());
      if (window.NovaulaAvvisi && api.client) window.NovaulaAvvisi.board(app, avCtx());
      if (window.NovaulaConsegne && api.client) window.NovaulaConsegne.board(app, vlCtx());
      app.appendChild(versionLine());
      var qbox = h("section", { class: "list" }, h("p", { class: "empty", text: "Caricamento delle domande…" }));
      app.appendChild(h("h2", { text: "Domande senza risposta" }));
      app.appendChild(qbox);
      api.openQuestions().then(async function (list) {
        qbox.textContent = "";
        if (!list.length) { qbox.appendChild(h("p", { class: "empty", text: "Nessuna domanda in attesa." })); return; }
        var byClass = {};
        list.forEach(function (q) { (byClass[q.class_id] = byClass[q.class_id] || []).push(q); });
        for (var cid in byClass) {
          var titles = await deckTitles(cid), cl = findClass(cid);
          qbox.appendChild(h("h3", { text: (cl ? cl.name : cid) + " · " + byClass[cid].length }));
          byClass[cid].forEach(function (q) { qbox.appendChild(questionCard(q, cid, titles, true)); });
        }
      }).catch(function (e) { qbox.replaceChildren(notice("err", errText(e))); });
      return;
    }
    var msg = h("div");
    var form = h("form", { class: "card stack" },
      h("p", { class: "muted", text: DEMO ? "Modalità demo: usa un'email qualsiasi e la password demo." : "Riservata al docente. Gli studenti non devono accedere." }),
      h("label", null, "Email", h("input", { type: "email", name: "email", required: true, autocomplete: "username" })),
      h("label", null, "Password", h("input", { type: "password", name: "password", required: true, autocomplete: "current-password" })),
      h("button", { class: "btn primary", type: "submit", text: "Accedi" }),
      msg
    );
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var btn = form.querySelector("button"); btn.disabled = true;
      try { await api.signIn(form.elements.email.value.trim(), form.elements.password.value); location.hash = "#/"; }
      catch (err) { msg.replaceChildren(notice("err", "Accesso non riuscito: " + (err.message === "Invalid login credentials" ? "email o password errate." : err.message))); btn.disabled = false; }
    });
    app.appendChild(form);
  }

  /* ---------- Novità (note di versione, pubbliche) ---------- */
  function versionLine() {
    return h("p", { class: "version" }, h("a", { href: "#/novita", text: "Novaula " + VERSION + " · Novità" }),
      " · ", h("a", { href: "privacy.html", text: "Privacy" }));
  }

  function novitaPage() {
    setPage("Novità");
    if (window.NovaulaNovita) window.NovaulaNovita.page(app, { h: h, version: VERSION });
    else app.appendChild(versionLine());
  }

  /* ---------- Avvio ---------- */
  function route() {
    var parts = (location.hash || "#/").slice(2).split("/");
    if (parts[0] === "orario") { location.replace("#/docente/orario" + (parts[1] ? "/" + parts[1] : "")); return; }
    if (parts[0] === "c") classPage(parts[1], parts[2], parts[3] ? decodeURIComponent(parts[3]) : null);
    else if (parts[0] === "docente") teacherPage();
    else if (parts[0] === "novita") novitaPage();
    else homePage();
    document.getElementById("teacherLink").textContent = api.isTeacher() ? "Docente ✓" : "Area docente";
    // Orario a un tocco da ogni pagina (solo docente: l'orario è riservato)
    var ol = document.getElementById("orarioLink");
    if (ol) { ol.hidden = !(api.isTeacher() && window.NovaulaOrarioPage); ol.setAttribute("aria-current", /^#\/docente\/orario/.test(location.hash) ? "page" : "false"); }
    // sveglia delle riunioni: suona in qualunque pagina finché Novaula è aperto
    if (api.isTeacher() && api.client && window.NovaulaRiunioni) window.NovaulaRiunioni.alarm(rnCtx());
    // contatori della paga: su ogni altra pagina restano nel dock in basso a destra (se acceso)
    if (window.NovaulaPaga && window.NovaulaPaga.dock) window.NovaulaPaga.dock({ h: h, sb: api.client, teacher: api.isTeacher() });
    window.scrollTo(0, 0);
  }

  async function start() {
    document.getElementById("brand").textContent = CFG.TITLE || "Piattaforma di classe";
    document.getElementById("demoBanner").hidden = !DEMO;
    loading();
    try {
      await api.init();
      classes = await api.classes();
    } catch (e) {
      app.replaceChildren(notice("err", errText(e)), h("button", { class: "btn", type: "button", text: "Riprova", onclick: start }));
      return;
    }
    window.addEventListener("hashchange", route);
    route();
  }

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  start();
})();
