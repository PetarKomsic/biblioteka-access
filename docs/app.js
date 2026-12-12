/* ==========================================================================
   Biblioteka · web verzija Access aplikacije
   Ista pravila kao u bazi: validacija polja, referencijalni integritet i
   podatkovni makro koji ne dozvoljava dvije aktivne posudbe istog primjerka.
   ========================================================================== */
(() => {
  "use strict";

  const STORE_KEY = "biblioteka-db-v1";
  const SESSION_KEY = "biblioteka-session";
  const REPO_URL = "https://github.com/PetarKomsic/biblioteka-access";

  /* ------------------------------------------------------------ podaci */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let db = load();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (saved && saved.knjige) return saved;
    } catch (_) { /* oštećen zapis: koristi početne podatke */ }
    return freshSeed();
  }
  /* Datumi iz Access baze se pomjeraju tako da najnovija posudba bude od prije 3 dana:
     demo uvijek ima i aktivne posudbe i posudbe koje kasne, bez obzira na današnji datum. */
  function freshSeed() {
    const s = clone(window.SEED);
    const last = s.posudbe.reduce((m, p) => (p.datumPosudbe > m ? p.datumPosudbe : m), "");
    const shift = Math.round((new Date(addDays(todayISO(), -3) + "T00:00:00") - new Date(last + "T00:00:00")) / 864e5);
    for (const p of s.posudbe) for (const k of ["datumPosudbe", "rokPovratka", "datumPovratka"]) if (p[k]) p[k] = addDays(p[k], shift);
    return s;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
    catch (_) { toast("Promjene nije moguće sačuvati u ovom pregledniku."); }
  }
  const nextId = (arr) => arr.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const byId = (arr, id) => arr.find((r) => r.id === Number(id));

  /* ------------------------------------------------------------ pomoćne */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const collator = new Intl.Collator("bs");
  const sortBy = (arr, ...keys) => [...arr].sort((a, b) => {
    for (const k of keys) { const r = collator.compare(String(k(a)), String(k(b))); if (r) return r; }
    return 0;
  });

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function addDays(iso, n) {
    const d = new Date(iso + "T00:00:00");
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function fmtDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return `${d}. ${m}. ${y}.`;
  }
  /* bosanska množina: 1 / 2-4 / 5+ (11-14 idu u treći oblik) */
  const plural = (n, one, few, many) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many; };
  const MJESECI = ["", "januar", "februar", "mart", "april", "maj", "juni", "juli", "august", "septembar", "oktobar", "novembar", "decembar"];

  const autorIme = (id) => { const a = byId(db.autori, id); return a ? `${a.ime} ${a.prezime}` : "—"; };
  const knjigaOd = (primjerakId) => { const p = byId(db.primjerci, primjerakId); return p ? byId(db.knjige, p.knjigaId) : null; };
  const isActive = (p) => !p.datumPovratka;
  const isLate = (p) => isActive(p) && p.rokPovratka < todayISO();
  const primjerakIzdat = (primjerakId, osimPosudbe = 0) =>
    db.posudbe.some((p) => p.primjerakId === Number(primjerakId) && isActive(p) && p.id !== osimPosudbe);

  /* Posudbe spojene s čitateljem, primjerkom i knjigom (kao JOIN u upitima) */
  function posudbeJoin() {
    return db.posudbe.map((p) => {
      const c = byId(db.citatelji, p.citateljId) || {};
      const pr = byId(db.primjerci, p.primjerakId) || {};
      const k = byId(db.knjige, pr.knjigaId) || {};
      return { ...p, ime: c.ime, prezime: c.prezime, clanskiBroj: c.clanskiBroj, inv: pr.inv, naslov: k.naslov };
    });
  }

  /* ------------------------------------------------------------ dijalog */
  const dlg = $("#msg");
  function message(text, { type = "warn", confirm = false, ok = "U redu", cancel = "Odustani" } = {}) {
    return new Promise((resolve) => {
      $("#msg-text").textContent = text;
      const icon = $("#msg-icon");
      icon.className = "msg-icon" + (type === "info" ? " info" : "");
      icon.textContent = type === "info" ? "i" : "!";
      const actions = $("#msg-actions");
      actions.innerHTML = "";
      const mk = (label, val, cls) => {
        const b = document.createElement("button");
        b.textContent = label; if (cls) b.className = cls;
        b.onclick = () => { dlg.close(); resolve(val); };
        actions.append(b); return b;
      };
      const okBtn = mk(ok, true);
      if (confirm) mk(cancel, false, "secondary");
      dlg.onclose = () => resolve(false);
      dlg.showModal();
      okBtn.focus();
    });
  }
  let toastTimer;
  function toast(text, undo) {
    const t = $("#toast");
    t.textContent = text;
    if (undo) {
      const b = document.createElement("button");
      b.className = "toast-undo"; b.textContent = "Poništi";
      b.onclick = () => { t.classList.remove("show"); undo(); };
      t.append(b);
    }
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), undo ? 6000 : 2400);
  }

  /* ------------------------------------------------------------ SQL */
  const J3 = `FROM Knjiga INNER JOIN (Primjerak INNER JOIN (Citatelj INNER JOIN Posudba
    ON Citatelj.CitateljID = Posudba.CitateljID)
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID`;
  const SQL = {
    AktivnePosudbe: `SELECT Posudba.PosudbaID, Posudba.CitateljID, Posudba.PrimjerakID,
       Posudba.RokPovratka, Citatelj.Ime, Citatelj.Prezime,
       Knjiga.Naslov, Primjerak.InventarniBroj, Posudba.DatumPovratka
${J3}
WHERE (((Posudba.DatumPovratka) Is Null))
ORDER BY Posudba.RokPovratka;`,
    PosudbeKasne: `SELECT Posudba.PosudbaID, Posudba.CitateljID, Posudba.PrimjerakID,
       Posudba.RokPovratka, Citatelj.Ime, Citatelj.Prezime,
       Knjiga.Naslov, Primjerak.InventarniBroj
${J3}
WHERE (((Posudba.RokPovratka)<Date()) AND ((Posudba.DatumPovratka) Is Null))
ORDER BY Posudba.RokPovratka;`,
    VracenePousdbe: `SELECT Posudba.PosudbaID, Posudba.CitateljID, Posudba.PrimjerakID,
       Posudba.RokPovratka, Citatelj.Ime, Citatelj.Prezime,
       Knjiga.Naslov, Primjerak.InventarniBroj, Posudba.DatumPovratka
${J3}
WHERE (((Posudba.DatumPovratka) Is Not Null))
ORDER BY Posudba.DatumPovratka DESC;`,
    KatalogKnjiga: `SELECT k.Naslov, k.ISBN, k.GodinaIzdanja, Count(p.PrimjerakID) AS BrojPrimjeraka
FROM Knjiga AS k LEFT JOIN Primjerak AS p ON k.KnjigaID = p.KnjigaID
GROUP BY k.KnjigaID, k.Naslov, k.ISBN, k.GodinaIzdanja
ORDER BY k.Naslov;`,
    MjesecniPregledPosudbi: `SELECT Year([DatumPosudbe]) AS Godina, Month([DatumPosudbe]) AS Mjesec,
       Count(Posudba.PosudbaID) AS BrojPosudbi
FROM Posudba
GROUP BY Year([DatumPosudbe]), Month([DatumPosudbe])
ORDER BY Year([DatumPosudbe]) DESC, Month([DatumPosudbe]) DESC;

-- U izvještaju: =Sum([BrojPosudbi])`,
    SlobodniPrimjerci: `SELECT k.Naslov, p.InventarniBroj, p.PrimjerakID
FROM Knjiga AS k INNER JOIN Primjerak AS p ON k.KnjigaID = p.KnjigaID
WHERE NOT EXISTS (
    SELECT * FROM Posudba AS o
    WHERE o.PrimjerakID = p.PrimjerakID
      AND o.DatumPovratka IS NULL
)
ORDER BY k.Naslov, p.InventarniBroj;`,
    NajposudjivanijaKnjiga: `SELECT Knjiga.Naslov, Count(Posudba.PosudbaID) AS BrojPosudbi
FROM Knjiga INNER JOIN (Primjerak INNER JOIN Posudba
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
GROUP BY Knjiga.Naslov, Knjiga.KnjigaID
ORDER BY Count(Posudba.PosudbaID) DESC;`,
    PosudbaPoCitatelju: `TRANSFORM Count(Posudba.PosudbaID) AS CountOfPosudbaID
SELECT Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
FROM Citatelj INNER JOIN Posudba ON Citatelj.CitateljID = Posudba.CitateljID
GROUP BY Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
PIVOT Year([DatumPosudbe]);`,
    HistorijaPosudbi: `SELECT Knjiga.Naslov, Primjerak.InventarniBroj, Citatelj.Ime, Citatelj.Prezime,
       Posudba.DatumPosudbe, Posudba.RokPovratka, Posudba.DatumPovratka
${J3}
WHERE (((Knjiga.Naslov)=[Unesi naslov knjige]))
ORDER BY Posudba.DatumPosudbe DESC;`,
    HistorijaPosudbiCitatelja: `SELECT Knjiga.Naslov, Primjerak.InventarniBroj, Citatelj.Ime, Citatelj.Prezime,
       Posudba.DatumPosudbe, Posudba.RokPovratka, Posudba.DatumPovratka,
       Citatelj.ClanskiBroj
${J3}
WHERE (((Citatelj.ClanskiBroj)=[Unesi clanski broj]))
ORDER BY Posudba.DatumPosudbe DESC;`,
    DataMacro: `-- Podatkovni makro: tabela Posudba, događaj Before Change
If IsNull([DatumPovratka]) Then
    SetLocalVar TrenutnaPosudba = IIf([IsInsert], 0, [PosudbaID])
    LookUpRecord In Posudba AS P
        Where [P].[PrimjerakID] = [Posudba].[PrimjerakID]
          And IsNull([P].[DatumPovratka])
          And [P].[PosudbaID] <> [TrenutnaPosudba]
        RaiseError 1001, "Ovaj primjerak je vec posudjen"
End If`,
  };

  function highlight(sql) {
    const tokens = /(--[^\n]*)|("[^"]*"|'[^']*')|(\[(?:Unesi[^\]]*|IsInsert)\])|\b(Count|Year|Month|Date|Sum|IsNull|IIf)(?=\()|\b(SELECT|FROM|WHERE|AND|OR|NOT|EXISTS|INNER|LEFT|JOIN|ON|AS|GROUP|BY|ORDER|DESC|IS|NULL|TRANSFORM|PIVOT|If|Then|End|In|Where|And|LookUpRecord|SetLocalVar|RaiseError)\b/g;
    let out = "", last = 0, m;
    while ((m = tokens.exec(sql))) {
      out += esc(sql.slice(last, m.index));
      const [t] = m;
      if (m[1]) out += `<span class="cm">${esc(t)}</span>`;
      else if (m[2]) out += `<span class="str">${esc(t)}</span>`;
      else if (m[3]) out += `<span class="prm">${esc(t)}</span>`;
      else if (m[4]) out += `<span class="fn">${esc(t)}</span>`;
      else out += `<span class="kw">${esc(t)}</span>`;
      last = tokens.lastIndex;
    }
    return out + esc(sql.slice(last));
  }
  const sqlBlock = (name, label = `SQL iz Accessa · ${name}`) =>
    `<details class="sql"><summary>${esc(label)}</summary><pre><code>${highlight(SQL[name])}</code></pre></details>`;

  /* ------------------------------------------------------------ tabela */
  function table(cols, rows, { foot, rowAttr } = {}) {
    if (!rows.length) return `<div class="table-wrap"><div class="empty">Nema zapisa.</div></div>`;
    const th = cols.map((c) => `<th class="${c.num ? "num" : ""}">${c.label ? esc(c.label) : `<span class="sr-only">Status</span>`}</th>`).join("");
    const tr = rows.map((r) => `<tr ${rowAttr ? rowAttr(r) : ""}>${cols.map((c) => {
      const v = c.html ? c.html(r) : esc(c.get ? c.get(r) : r[c.key]);
      return `<td class="${c.num ? "num" : ""} ${c.mono ? "mono" : ""}">${v}</td>`;
    }).join("")}</tr>`).join("");
    const tf = foot ? `<tfoot><tr>${foot.map((f) => `<td class="${f.num ? "num" : ""}">${esc(f.text ?? "")}</td>`).join("")}</tr></tfoot>` : "";
    return `<div class="table-wrap" tabindex="0" role="region" aria-label="Tabela"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody>${tf}</table></div>`;
  }
  const statusBadge = (p) => !isActive(p) ? `<span class="badge ok">Vraćeno</span>`
    : isLate(p) ? `<span class="badge late">Kasni</span>` : `<span class="badge active">Aktivna</span>`;

  /* ============================================================ VIEWS */
  const view = $("#view");
  const views = {};
  let current = "meni";

  function go(name, { push = true } = {}) {
    if (!views[name]) name = "meni";
    current = name;
    $("#app").dataset.band = name;
    if (push && location.hash !== "#" + name) history.pushState(null, "", "#" + name);
    $$("#nav button").forEach((b) => { if (b.dataset.go === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $("#nav").classList.remove("open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
    view.style.animation = "none"; void view.offsetWidth; view.style.animation = "";
    views[name]();
    document.title = `${$("h2", view)?.textContent || "Biblioteka"} · Biblioteka`;
    window.scrollTo({ top: 0 });
    if (push) view.focus({ preventScroll: true });
  }
  const rerender = () => views[current]();

  /* ------------------------------------------------------------ meni */
  views.meni = () => {
    const aktivne = db.posudbe.filter(isActive);
    const kasne = aktivne.filter(isLate);
    const slobodni = db.primjerci.filter((p) => !primjerakIzdat(p.id)).length;
    const tiles = [
      ["knjige", "var(--b-knjige)", "Knjige", "Naslovi i njihovi primjerci"],
      ["citatelji", "var(--b-citatelji)", "Čitatelji", "Članovi biblioteke"],
      ["autori", "var(--b-autori)", "Autori", "Autori knjiga u fondu"],
      ["posudba", "var(--b-posudba)", "Nova posudba", "Izdavanje slobodnog primjerka"],
      ["povrat", "var(--b-povrat)", "Povrat knjige", "Upis datuma povratka"],
      ["izvjestaji", "var(--b-izvjestaji)", "Izvještaji", "Pregledi, upiti i statistika"],
    ];
    view.innerHTML = `
      <section class="hero">
        <div>
          <h2>Dobro došli u biblioteku</h2>
          <p>Evidencija knjiga, fizičkih primjeraka, čitatelja i posudbi. Web verzija Access aplikacije, s istim pravilima i upitima.</p>
        </div>
      </section>
      <p class="ledger">
        <span><b>${db.knjige.length}</b> naslova u katalogu</span>
        <span><b>${slobodni} / ${db.primjerci.length}</b> slobodnih primjeraka</span>
        <span><b>${aktivne.length}</b> ${plural(aktivne.length, "aktivna posudba", "aktivne posudbe", "aktivnih posudbi")}</span>
        <button class="${kasne.length ? "late" : ""}" data-report="kasne"><b>${kasne.length}</b> ${plural(kasne.length, "posudba kasni", "posudbe kasne", "posudbi kasni")}</button>
      </p>
      <ul class="index">
        ${tiles.map(([go, c, t, s]) => `<li><button data-go="${go}" style="--c:${c}"><b>${t}</b><span>${s}</span></button></li>`).join("")}
      </ul>
      <section class="try">
        <h3>Kako isprobati za minutu</h3>
        <ol>
          <li>U <button class="link-btn" data-go="posudba">Novoj posudbi</button> odaberite primjerak označen s (izdat): podatkovni makro odbija drugu aktivnu posudbu istog primjerka.</li>
          <li>U <button class="link-btn" data-go="povrat">Povratu</button> upišite datum povratka. Posudba ostaje u historiji s rokom, pa se vidi da li je vraćena na vrijeme.</li>
          <li>U <button class="link-btn" data-go="izvjestaji">Izvještajima</button> otvorite SQL ispod tabele: to je originalni upit iz Access baze.</li>
        </ol>
      </section>`;
    $("[data-report]", view).addEventListener("click", (e) => { reportSel = e.currentTarget.dataset.report; go("izvjestaji"); });
  };

  /* ------------------------------------------------------------ CRUD forma */
  /* Zajednička forma za Knjige, Čitatelje i Autore: popis lijevo, zapis desno,
     dugmad za kretanje, Novi zapis, Spremi i Obriši, kao na Access formama. */
  function crudView(cfg) {
    const st = cfg.state;
    const rows = () => sortBy(db[cfg.table], ...cfg.sort);
    const filtered = () => rows().filter((r) => cfg.listText(r).toLowerCase().includes(st.q.toLowerCase()));
    let list = rows();
    if (st.id !== null && !byId(db[cfg.table], st.id)) st.id = list[0]?.id ?? null;
    if (st.id === undefined) st.id = list[0]?.id ?? null;
    const rec = st.id === null ? null : byId(db[cfg.table], st.id);
    const pos = rec ? list.findIndex((r) => r.id === rec.id) : -1;

    view.innerHTML = `
      <div class="page-head">
        <div><h2>${cfg.title}</h2><p>${cfg.subtitle}</p></div>
      </div>
      <div class="split">
        <aside class="panel list">
          <input class="list-search" type="search" placeholder="Pretraži…" value="${esc(st.q)}" aria-label="Pretraga">
          <div class="list-items">
            ${filtered().map((r) => `<button class="list-item" data-id="${r.id}" ${r.id === st.id ? 'aria-current="true"' : ""}>${cfg.listItem(r)}</button>`).join("") || `<div class="empty">Nema rezultata.</div>`}
          </div>
        </aside>
        <section class="panel">
          <div class="panel-title"><span>${rec ? cfg.recordTitle(rec) : "Novi zapis"}</span>
            ${rec ? `<span class="tag">${cfg.idLabel}: ${rec.id}</span>` : `<span class="tag">(Novo)</span>`}</div>
          <form class="form-grid" id="crud-form" novalidate>
            ${cfg.fields.map((f) => fieldHTML(f, rec)).join("")}
          </form>
          <div class="form-actions">
            <div class="record-nav">
              <button class="btn btn-sm" data-nav="-1" ${pos <= 0 ? "disabled" : ""} aria-label="Prethodni zapis">◀</button>
              <span>${rec ? `${pos + 1} od ${list.length}` : `novi / ${list.length}`}</span>
              <button class="btn btn-sm" data-nav="1" ${pos < 0 || pos >= list.length - 1 ? "disabled" : ""} aria-label="Sljedeći zapis">▶</button>
            </div>
            <span class="spacer"></span>
            <button class="btn btn-ghost" id="btn-new">Novi zapis</button>
            <button class="btn btn-primary" id="btn-save">Spremi</button>
            ${rec ? `<button class="btn btn-danger" id="btn-del">Obriši</button>` : ""}
          </div>
          ${rec && cfg.extra ? cfg.extra(rec) : ""}
        </section>
      </div>`;

    const search = $(".list-search", view);
    search.addEventListener("input", () => {
      st.q = search.value;
      $(".list-items", view).innerHTML = filtered().map((r) => `<button class="list-item" data-id="${r.id}" ${r.id === st.id ? 'aria-current="true"' : ""}>${cfg.listItem(r)}</button>`).join("") || `<div class="empty">Nema rezultata.</div>`;
    });
    $(".list-items", view).addEventListener("click", (e) => {
      const b = e.target.closest(".list-item"); if (!b) return;
      st.id = Number(b.dataset.id); rerender();
    });
    $$("[data-nav]", view).forEach((b) => b.addEventListener("click", () => {
      st.id = list[pos + Number(b.dataset.nav)].id; rerender();
    }));
    $("#btn-new", view).addEventListener("click", () => { st.id = null; rerender(); $("#crud-form input", view)?.focus(); });
    $("#btn-save", view).addEventListener("click", () => {
      const form = $("#crud-form", view);
      const data = Object.fromEntries(cfg.fields.map((f) => [f.key, form.elements[f.key].value.trim()]));
      let ok = true;
      for (const f of cfg.fields) {
        const err = f.validate ? f.validate(data[f.key], data, rec) : "";
        const input = form.elements[f.key];
        input.setAttribute("aria-invalid", err ? "true" : "false");
        $(`[data-err="${f.key}"]`, form).textContent = err || "";
        if (err && ok) { ok = false; message(err); input.focus(); }
      }
      if (!ok) return;
      const values = cfg.toRecord(data);
      if (rec) Object.assign(rec, values);
      else { const id = nextId(db[cfg.table]); db[cfg.table].push({ id, ...values }); st.id = id; }
      save(); toast("Zapis je spremljen."); rerender();
    });
    $("#btn-del", view)?.addEventListener("click", async () => {
      const block = cfg.canDelete(rec);
      if (block) { message(block); return; }
      if (!(await message("Izbrisat ćete 1 zapis. Ako kliknete U redu, ovu promjenu nećete moći poništiti.", { confirm: true }))) return;
      db[cfg.table] = db[cfg.table].filter((r) => r.id !== rec.id);
      st.id = undefined; save(); toast("Zapis je obrisan."); rerender();
    });
    cfg.bind?.(rec);
  }

  function fieldHTML(f, rec) {
    const v = rec ? (f.value ? f.value(rec) : rec[f.key]) ?? "" : f.default ?? "";
    const input = f.options
      ? `<select name="${f.key}"><option value="">— odaberite —</option>${f.options().map((o) => `<option value="${o.value}" ${String(o.value) === String(v) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`
      : `<input name="${f.key}" value="${esc(v)}" ${f.attrs || ""} placeholder="${esc(f.placeholder || "")}" aria-describedby="err-${f.key}">`;
    return `<label class="field ${f.full ? "full" : ""}"><span>${f.label}</span>${input}${f.hint ? `<small>${f.hint}</small>` : ""}<span class="err" id="err-${f.key}" data-err="${f.key}"></span></label>`;
  }

  const notBlank = (label, fem = false) => (v) => /\S/.test(v) ? "" : `${label} ne smije biti ${fem ? "prazan" : "prazno"}`;
  const relatedMsg = (t) => `Zapis se ne može izbrisati ili promijeniti jer tabela '${t}' sadrži povezane zapise.`;

  /* ------------------------------------------------------------ knjige */
  const knjigeState = { id: undefined, q: "" };
  views.knjige = () => crudView({
    table: "knjige", state: knjigeState, idLabel: "KnjigaID",
    title: "Knjige", subtitle: "Podaci o naslovu i podforma s fizičkim primjercima. Svaki primjerak ima svoj inventarni broj.",
    sort: [(r) => r.naslov],
    listText: (r) => `${r.naslov} ${autorIme(r.autorId)} ${r.isbn}`,
    listItem: (r) => `<b>${esc(r.naslov)}</b><small>${esc(autorIme(r.autorId))} · ${r.godina}</small>`,
    recordTitle: (r) => esc(r.naslov),
    fields: [
      { key: "naslov", label: "Naslov", full: true, validate: notBlank("Naslov", true) },
      { key: "isbn", label: "ISBN", attrs: 'inputmode="numeric" maxlength="13"', hint: "13 cifara, bez crtica",
        validate: (v, _d, rec) => !/^\d{13}$/.test(v) ? "ISBN mora imati 13 cifara bez crtica"
          : db.knjige.some((k) => k.isbn === v && k.id !== rec?.id) ? "Knjiga s ovim ISBN-om već postoji (jedinstveni indeks)." : "" },
      { key: "godina", label: "Godina izdanja", attrs: 'inputmode="numeric" maxlength="4"',
        validate: (v) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= new Date().getFullYear() ? "" : "Unesite godinu izdanja od 1 do tekuće godine"; } },
      { key: "autorId", label: "Autor", full: true,
        options: () => sortBy(db.autori, (a) => a.prezime, (a) => a.ime).map((a) => ({ value: a.id, label: `${a.prezime}, ${a.ime}` })),
        validate: (v) => v ? "" : "Odaberite autora" },
    ],
    toRecord: (d) => ({ naslov: d.naslov, isbn: d.isbn, godina: Number(d.godina), autorId: Number(d.autorId) }),
    canDelete: (r) => db.primjerci.some((p) => p.knjigaId === r.id) ? relatedMsg("Primjerak") : "",
    extra: (r) => {
      const prim = sortBy(db.primjerci.filter((p) => p.knjigaId === r.id), (p) => p.inv);
      return `<div class="subform">
        <h3>Primjerci <span class="tag">${prim.length}</span></h3>
        <div class="chips">${prim.map((p) => {
          const out = primjerakIzdat(p.id);
          return `<span class="chip ${out ? "out" : ""}" title="${out ? "Izdat" : "Slobodan"}"><i></i>${esc(p.inv)}<span class="sr-only">${out ? ", izdat" : ", slobodan"}</span>
            <button class="chip-x" data-del-prim="${p.id}" aria-label="Ukloni ${esc(p.inv)}"><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8"/></svg></button></span>`;
        }).join("") || `<span class="muted">Nijedan primjerak još nije unesen.</span>`}</div>
        <div class="inline-add">
          <input id="new-inv" placeholder="INV-021" maxlength="7" aria-label="Novi inventarni broj">
          <button class="btn" id="add-inv">Dodaj primjerak</button>
        </div>
      </div>`;
    },
    bind: (r) => {
      if (!r) return;
      const inp = $("#new-inv", view);
      const nextInv = "INV-" + String(db.primjerci.reduce((m, p) => Math.max(m, Number(p.inv.slice(4)) || 0), 0) + 1).padStart(3, "0");
      inp.placeholder = nextInv;
      $("#add-inv", view).addEventListener("click", () => {
        const v = (inp.value.trim() || nextInv).toUpperCase();
        if (!/^INV-\d{3}$/.test(v)) return message("Unesite inventarni broj u formatu INV-001");
        if (db.primjerci.some((p) => p.inv === v)) return message("Primjerak s ovim inventarnim brojem već postoji (jedinstveni indeks).");
        db.primjerci.push({ id: nextId(db.primjerci), inv: v, knjigaId: r.id });
        save(); toast(`Dodan primjerak ${v}.`); rerender();
      });
      $$("[data-del-prim]", view).forEach((b) => b.addEventListener("click", async () => {
        const id = Number(b.dataset.delPrim);
        if (db.posudbe.some((p) => p.primjerakId === id)) return message(relatedMsg("Posudba"));
        if (!(await message("Ukloniti ovaj primjerak?", { confirm: true }))) return;
        db.primjerci = db.primjerci.filter((p) => p.id !== id);
        save(); rerender();
      }));
    },
  });

  /* ------------------------------------------------------------ čitatelji */
  const citateljiState = { id: undefined, q: "" };
  views.citatelji = () => crudView({
    table: "citatelji", state: citateljiState, idLabel: "CitateljID",
    title: "Čitatelji", subtitle: "Članovi biblioteke. Članski broj je jedinstven i prati format CL-001. Imena i e-mail adrese su nasumično generisani, ne radi se o stvarnim osobama.",
    sort: [(r) => r.prezime, (r) => r.ime],
    listText: (r) => `${r.ime} ${r.prezime} ${r.clanskiBroj} ${r.email || ""}`,
    listItem: (r) => {
      const n = db.posudbe.filter((p) => p.citateljId === r.id && isActive(p)).length;
      return `<b>${esc(r.prezime)} ${esc(r.ime)}</b><small>${esc(r.clanskiBroj)}${n ? ` · ${n} aktivn${n === 1 ? "a" : "e"}` : ""}</small>`;
    },
    recordTitle: (r) => `${esc(r.ime)} ${esc(r.prezime)}`,
    fields: [
      { key: "ime", label: "Ime", validate: notBlank("Ime") },
      { key: "prezime", label: "Prezime", validate: notBlank("Prezime") },
      { key: "clanskiBroj", label: "Članski broj", placeholder: "CL-001", attrs: 'maxlength="6"', default: "CL-",
        validate: (v, _d, rec) => !/^CL-\d{3}$/.test(v) ? "Unesite članski broj u formatu CL-001"
          : db.citatelji.some((c) => c.clanskiBroj === v && c.id !== rec?.id) ? "Čitatelj s ovim članskim brojem već postoji (jedinstveni indeks)." : "" },
      { key: "email", label: "E-Mail", placeholder: "nije obavezno", attrs: 'type="email"',
        validate: (v) => !v || (/^.+@.+\..+$/.test(v) && !/[ ,;]/.test(v)) ? "" : "Unesite validnu E-Mail adresu" },
    ],
    toRecord: (d) => ({ ime: d.ime, prezime: d.prezime, clanskiBroj: d.clanskiBroj, email: d.email || null }),
    canDelete: (r) => db.posudbe.some((p) => p.citateljId === r.id) ? relatedMsg("Posudba") : "",
    extra: (r) => {
      const rows = posudbeJoin().filter((p) => p.citateljId === r.id).sort((a, b) => b.datumPosudbe.localeCompare(a.datumPosudbe));
      return `<div class="subform"><h3>Historija posudbi <span class="tag">${rows.length}</span></h3>
        ${table([
          { label: "Naslov", key: "naslov" }, { label: "Primjerak", key: "inv", mono: true },
          { label: "Posuđeno", get: (p) => fmtDate(p.datumPosudbe) }, { label: "Rok", get: (p) => fmtDate(p.rokPovratka) },
          { label: "Status", html: statusBadge },
        ], rows)}</div>`;
    },
  });

  /* ------------------------------------------------------------ autori */
  const autoriState = { id: undefined, q: "" };
  views.autori = () => crudView({
    table: "autori", state: autoriState, idLabel: "AutorID",
    title: "Autori", subtitle: "Jedan autor može biti povezan s više knjiga (veza 1:N).",
    sort: [(r) => r.prezime, (r) => r.ime],
    listText: (r) => `${r.ime} ${r.prezime}`,
    listItem: (r) => {
      const n = db.knjige.filter((k) => k.autorId === r.id).length;
      return `<b>${esc(r.prezime)}, ${esc(r.ime)}</b><small>${n} ${n === 1 ? "knjiga" : n > 1 && n < 5 ? "knjige" : "knjiga"}</small>`;
    },
    recordTitle: (r) => `${esc(r.ime)} ${esc(r.prezime)}`,
    fields: [
      { key: "ime", label: "Ime", validate: notBlank("Ime") },
      { key: "prezime", label: "Prezime", validate: notBlank("Prezime") },
    ],
    toRecord: (d) => ({ ime: d.ime, prezime: d.prezime }),
    canDelete: (r) => db.knjige.some((k) => k.autorId === r.id) ? relatedMsg("Knjiga") : "",
    extra: (r) => {
      const k = sortBy(db.knjige.filter((x) => x.autorId === r.id), (x) => x.naslov);
      return `<div class="subform"><h3>Knjige autora</h3>${k.length
        ? `<div class="chips">${k.map((x) => `<button class="chip chip-link" data-open-book="${x.id}">${esc(x.naslov)} · ${x.godina}</button>`).join("")}</div>`
        : `<span class="muted">Nema knjiga.</span>`}</div>`;
    },
    bind: () => $$("[data-open-book]", view).forEach((b) => b.addEventListener("click", () => {
      knjigeState.id = Number(b.dataset.openBook); go("knjige");
    })),
  });

  /* ------------------------------------------------------------ nova posudba */
  views.posudba = () => {
    const citatelji = sortBy(db.citatelji, (c) => c.prezime, (c) => c.ime);
    const primjerci = sortBy(db.primjerci, (p) => p.inv);
    const slobodni = primjerci.filter((p) => !primjerakIzdat(p.id));
    const t = todayISO();
    view.innerHTML = `
      <div class="page-head"><div><h2>Nova posudba</h2>
        <p>Odaberite čitatelja i primjerak. Ako je primjerak već izdat, podatkovni makro zaustavlja spremanje, kao u Accessu.</p></div></div>
      <div class="split split-side">
        <section class="panel">
          <form class="form-grid" id="loan-form" novalidate>
            <label class="field full"><span>Čitatelj</span>
              <select name="citatelj"><option value="">— odaberite čitatelja —</option>
                ${citatelji.map((c) => `<option value="${c.id}">${esc(c.prezime)} ${esc(c.ime)} · ${esc(c.clanskiBroj)}</option>`).join("")}
              </select></label>
            <label class="field full"><span>Primjerak</span>
              <select name="primjerak"><option value="">— odaberite primjerak —</option>
                ${primjerci.map((p) => `<option value="${p.id}">${esc(p.inv)} · ${esc(byId(db.knjige, p.knjigaId)?.naslov)}${primjerakIzdat(p.id) ? " (izdat)" : ""}</option>`).join("")}
              </select>
              <small>Primjerci označeni s (izdat) su namjerno ostavljeni u listi, da se vidi provjera dostupnosti.</small></label>
            <label class="field"><span>Datum posudbe</span><input type="date" name="datum" value="${t}"></label>
            <label class="field"><span>Rok povratka</span><input type="date" name="rok" value="${addDays(t, 14)}"></label>
          </form>
          <div class="form-actions"><span class="spacer"></span><button class="btn btn-primary" id="loan-save">Unesi posudbu</button></div>
          ${sqlBlock("DataMacro", "Podatkovni makro · Posudba Before Change")}
        </section>
        <aside class="panel">
          <div class="panel-title"><span>Slobodni primjerci</span><span class="tag">${slobodni.length}</span></div>
          <div class="list-items">
            ${slobodni.map((p) => `<button class="list-item" data-pick="${p.id}" aria-pressed="false"><b>${esc(byId(db.knjige, p.knjigaId)?.naslov)}</b><small><code>${esc(p.inv)}</code></small></button>`).join("") || `<div class="empty">Svi primjerci su izdati.</div>`}
          </div>
        </aside>
      </div>`;
    const form = $("#loan-form", view);
    $$("[data-pick]", view).forEach((b) => b.addEventListener("click", () => {
      form.elements.primjerak.value = b.dataset.pick;
      $$("[data-pick]", view).forEach((x) => x.setAttribute("aria-pressed", x === b));
    }));
    $("#loan-save", view).addEventListener("click", () => {
      const f = form.elements;
      if (!f.citatelj.value) return message("Odaberite čitatelja.");
      if (!f.primjerak.value) return message("Odaberite primjerak.");
      if (!f.datum.value || !f.rok.value) return message("Unesite datum posudbe i rok povratka.");
      if (f.rok.value < f.datum.value) return message("Rok povratka i datum povratka ne mogu biti prije datuma posudbe.");
      // podatkovni makro Before Change
      if (primjerakIzdat(f.primjerak.value)) return message('"Ovaj primjerak je vec posudjen"', { type: "info" });
      const p = { id: nextId(db.posudbe), datumPosudbe: f.datum.value, rokPovratka: f.rok.value, datumPovratka: null,
        citateljId: Number(f.citatelj.value), primjerakId: Number(f.primjerak.value) };
      db.posudbe.push(p); save();
      toast(`Posudba unesena: ${byId(db.primjerci, p.primjerakId).inv}`);
      rerender();
    });
  };

  /* ------------------------------------------------------------ povrat */
  let povratSel = null;
  views.povrat = () => {
    const rows = posudbeJoin().filter(isActive).sort((a, b) => a.rokPovratka.localeCompare(b.rokPovratka));
    if (!rows.some((r) => r.id === povratSel)) povratSel = rows[0]?.id ?? null;
    const sel = rows.find((r) => r.id === povratSel);
    view.innerHTML = `
      <div class="page-head"><div><h2>Povrat knjige</h2>
        <p>Odaberite aktivnu posudbu i upišite stvarni datum povratka. Rok ostaje sačuvan, pa se kašnjenje vidi i nakon povrata.</p></div></div>
      <div class="split split-side">
        <section>
          ${table([
            { label: "Čitatelj", get: (r) => `${r.ime} ${r.prezime}` }, { label: "Naslov", key: "naslov" },
            { label: "Primjerak", key: "inv", mono: true }, { label: "Rok", get: (r) => fmtDate(r.rokPovratka) },
            { label: "Status", html: statusBadge },
          ], rows, { rowAttr: (r) => `class="clickable${r.id === povratSel ? " selected" : ""}" data-id="${r.id}" tabindex="0" ${r.id === povratSel ? 'aria-current="true"' : ""}` })}
        </section>
        <aside class="panel">
          ${sel ? `
          <div class="panel-title"><span>Posudba #${sel.id}</span>${statusBadge(sel)}</div>
          <div class="form-grid one-col">
            <div class="field"><span>Čitatelj</span><div>${esc(sel.ime)} ${esc(sel.prezime)} · <code>${esc(sel.clanskiBroj)}</code></div></div>
            <div class="field"><span>Primjerak</span><div><code>${esc(sel.inv)}</code> · ${esc(sel.naslov)}</div></div>
            <div class="field"><span>Posuđeno / rok</span><div>${fmtDate(sel.datumPosudbe)} → ${fmtDate(sel.rokPovratka)}</div></div>
            <label class="field"><span>Datum povratka</span><input type="date" id="ret-date" value="${todayISO()}" min="${sel.datumPosudbe}"></label>
          </div>
          <div class="form-actions"><button class="btn btn-primary btn-block" id="ret-save">Spremi povrat</button></div>`
          : `<div class="empty">Nema aktivnih posudbi.</div>`}
        </aside>
      </div>`;
    const pick = (tr) => { povratSel = Number(tr.dataset.id); rerender(); $(`tr[data-id="${povratSel}"]`, view)?.focus(); };
    $$("tr[data-id]", view).forEach((tr) => {
      tr.addEventListener("click", () => pick(tr));
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(tr); } });
    });
    $("#ret-save", view)?.addEventListener("click", () => {
      const d = $("#ret-date", view).value;
      if (!d) return message("Unesite datum povratka.");
      if (d < sel.datumPosudbe) return message("Rok povratka i datum povratka ne mogu biti prije datuma posudbe.");
      const p = byId(db.posudbe, sel.id);
      p.datumPovratka = d; save();
      povratSel = null; rerender();
      toast(`Povrat evidentiran: ${sel.inv}`, () => { p.datumPovratka = null; save(); povratSel = p.id; if (current === "povrat") rerender(); });
    });
  };

  /* ------------------------------------------------------------ izvještaji */
  const REPORTS = [
    { group: "Izvještaji" },
    { id: "aktivne", title: "Aktivne posudbe", tag: "Izvještaj", sql: "AktivnePosudbe",
      desc: "Posudbe kojima datum povratka još nije upisan, poredane po roku povratka.",
      render: () => table([
        { label: "Ime", key: "ime" }, { label: "Prezime", key: "prezime" }, { label: "Naslov", key: "naslov" },
        { label: "Primjerak", key: "inv", mono: true }, { label: "Rok povratka", get: (r) => fmtDate(r.rokPovratka) },
        { label: "Status", html: statusBadge }],
        posudbeJoin().filter(isActive).sort((a, b) => a.rokPovratka.localeCompare(b.rokPovratka))) },
    { id: "kasne", title: "Čitatelji koji kasne", tag: "Izvještaj", sql: "PosudbeKasne",
      desc: "Aktivne posudbe kojima je rok prošao (RokPovratka < Date()).",
      render: () => table([
        { label: "Ime", key: "ime" }, { label: "Prezime", key: "prezime" }, { label: "Rok povratka", get: (r) => fmtDate(r.rokPovratka) },
        { label: "Kasni dana", num: true, get: (r) => Math.round((new Date(todayISO()) - new Date(r.rokPovratka)) / 864e5) },
        { label: "Naslov", key: "naslov" }, { label: "Primjerak", key: "inv", mono: true }],
        posudbeJoin().filter(isLate).sort((a, b) => a.rokPovratka.localeCompare(b.rokPovratka))) },
    { id: "vracene", title: "Vraćene posudbe", tag: "Izvještaj", sql: "VracenePousdbe",
      desc: "Završene posudbe, od najnovijeg povrata.",
      render: () => table([
        { label: "Ime", key: "ime" }, { label: "Prezime", key: "prezime" }, { label: "Naslov", key: "naslov" },
        { label: "Primjerak", key: "inv", mono: true }, { label: "Rok", get: (r) => fmtDate(r.rokPovratka) },
        { label: "Vraćeno", get: (r) => fmtDate(r.datumPovratka) },
        { label: "", html: (r) => r.datumPovratka > r.rokPovratka ? `<span class="badge late">nakon roka</span>` : `<span class="badge ok">na vrijeme</span>` }],
        posudbeJoin().filter((p) => !isActive(p)).sort((a, b) => b.datumPovratka.localeCompare(a.datumPovratka))) },
    { id: "katalog", title: "Katalog knjiga", tag: "Izvještaj", sql: "KatalogKnjiga",
      desc: "Svi naslovi s brojem evidentiranih primjeraka. LEFT JOIN zadržava i naslove bez primjeraka.",
      render: () => table([
        { label: "Naslov", key: "naslov" }, { label: "Autor", get: (k) => autorIme(k.autorId) }, { label: "ISBN", key: "isbn", mono: true },
        { label: "Godina", key: "godina", num: true }, { label: "Primjeraka", num: true, get: (k) => db.primjerci.filter((p) => p.knjigaId === k.id).length }],
        sortBy(db.knjige, (k) => k.naslov)) },
    { id: "mjesecne", title: "Mjesečne posudbe", tag: "Izvještaj · grupiranje", sql: "MjesecniPregledPosudbi",
      desc: "Broj posudbi po mjesecu izdavanja. Zbir na dnu odgovara izrazu =Sum([BrojPosudbi]).",
      render: () => {
        const m = new Map();
        db.posudbe.forEach((p) => { const k = p.datumPosudbe.slice(0, 7); m.set(k, (m.get(k) || 0) + 1); });
        const rows = [...m].sort((a, b) => b[0].localeCompare(a[0])).map(([k, n]) => ({ godina: +k.slice(0, 4), mjesec: +k.slice(5), n }));
        const max = Math.max(...rows.map((r) => r.n), 1);
        const total = rows.reduce((s, r) => s + r.n, 0);
        return `<div class="panel panel-chart"><div class="bars">${[...rows].reverse().map((r) =>
          `<div class="bar"><span>${MJESECI[r.mjesec]} ${r.godina}.</span><div class="bar-track"><div class="bar-fill" style="width:${(r.n / max) * 100}%"></div></div><b>${r.n}</b></div>`).join("")}</div></div>`
          + table([{ label: "Godina", key: "godina", num: true }, { label: "Mjesec", key: "mjesec", num: true }, { label: "Broj posudbi", key: "n", num: true }],
            rows, { foot: [{ text: "Ukupno" }, { text: "" }, { text: total, num: true }] });
      } },
    { group: "Upiti" },
    { id: "slobodni", title: "Slobodni primjerci", tag: "Upit · NOT EXISTS", sql: "SlobodniPrimjerci",
      desc: "Primjerci za koje ne postoji posudba s praznim datumom povratka.",
      render: () => table([{ label: "Naslov", key: "naslov" }, { label: "Inventarni broj", key: "inv", mono: true }, { label: "PrimjerakID", key: "id", num: true }],
        sortBy(db.primjerci.filter((p) => !primjerakIzdat(p.id)).map((p) => ({ ...p, naslov: byId(db.knjige, p.knjigaId)?.naslov })), (p) => p.naslov, (p) => p.inv)) },
    { id: "najposudjivanija", title: "Najposuđivanija knjiga", tag: "Upit · zbirni", sql: "NajposudjivanijaKnjiga",
      desc: "Broj posudbi po naslovu. U zbir ulaze posudbe svih primjeraka iste knjige.",
      render: () => {
        const rows = db.knjige.map((k) => ({ naslov: k.naslov, n: posudbeJoin().filter((p) => knjigaOd(p.primjerakId)?.id === k.id).length }))
          .filter((r) => r.n).sort((a, b) => b.n - a.n || collator.compare(a.naslov, b.naslov));
        const max = Math.max(...rows.map((r) => r.n), 1);
        return `<div class="panel"><div class="bars">${rows.map((r) =>
          `<div class="bar bar-wide"><span>${esc(r.naslov)}</span><div class="bar-track"><div class="bar-fill" style="width:${(r.n / max) * 100}%"></div></div><b>${r.n}</b></div>`).join("")}</div></div>`;
      } },
    { id: "unakrsni", title: "Posudbe po čitatelju", tag: "Upit · unakrsni", sql: "PosudbaPoCitatelju",
      desc: "Unakrsni (crosstab) upit: redovi su čitatelji, kolone godine, u presjeku broj posudbi.",
      render: () => {
        const rows = posudbeJoin();
        const years = [...new Set(rows.map((r) => r.datumPosudbe.slice(0, 4)))].sort();
        const people = sortBy(db.citatelji.filter((c) => rows.some((r) => r.citateljId === c.id)), (c) => c.clanskiBroj);
        return table([
          { label: "Članski broj", key: "clanskiBroj", mono: true }, { label: "Ime", key: "ime" }, { label: "Prezime", key: "prezime" },
          ...years.map((y) => ({ label: y, num: true, get: (c) => rows.filter((r) => r.citateljId === c.id && r.datumPosudbe.startsWith(y)).length || "" }))],
          people);
      } },
    { id: "historija", title: "Historija posudbi", tag: "Upit · parametarski", sql: "HistorijaPosudbi", param: "naslov",
      desc: "Upit traži naslov knjige i prikazuje posudbe svih njenih primjeraka, od najnovije.",
      render: (v) => histTable(posudbeJoin().filter((p) => p.naslov === v)) },
    { id: "historijaCitatelja", title: "Historija čitatelja", tag: "Upit · parametarski", sql: "HistorijaPosudbiCitatelja", param: "clanski",
      desc: "Upit traži članski broj i prikazuje sve posudbe tog čitatelja.",
      render: (v) => histTable(posudbeJoin().filter((p) => p.clanskiBroj === v)) },
  ];
  function histTable(rows) {
    return table([
      { label: "Naslov", key: "naslov" }, { label: "Primjerak", key: "inv", mono: true }, { label: "Čitatelj", get: (r) => `${r.ime} ${r.prezime}` },
      { label: "Posuđeno", get: (r) => fmtDate(r.datumPosudbe) }, { label: "Rok", get: (r) => fmtDate(r.rokPovratka) },
      { label: "Vraćeno", get: (r) => fmtDate(r.datumPovratka) }, { label: "", html: statusBadge }],
      rows.sort((a, b) => b.datumPosudbe.localeCompare(a.datumPosudbe)));
  }
  let reportSel = "aktivne";
  const paramVal = { naslov: "1984", clanski: "CL-003" };
  views.izvjestaji = () => {
    const r = REPORTS.find((x) => x.id === reportSel) || REPORTS[1];
    let paramHTML = "";
    if (r.param === "naslov") {
      paramHTML = `<div class="param"><label class="field"><span>[Unesi naslov knjige]</span><select id="param">${sortBy(db.knjige, (k) => k.naslov).map((k) =>
        `<option ${k.naslov === paramVal.naslov ? "selected" : ""}>${esc(k.naslov)}</option>`).join("")}</select></label></div>`;
    } else if (r.param === "clanski") {
      paramHTML = `<div class="param"><label class="field"><span>[Unesi clanski broj]</span><select id="param">${sortBy(db.citatelji, (c) => c.clanskiBroj).map((c) =>
        `<option value="${esc(c.clanskiBroj)}" ${c.clanskiBroj === paramVal.clanski ? "selected" : ""}>${esc(c.clanskiBroj)} · ${esc(c.ime)} ${esc(c.prezime)}</option>`).join("")}</select></label></div>`;
    }
    view.innerHTML = `
      <div class="page-head"><div><h2>Izvještaji i upiti</h2>
        <p>Pet izvještaja iz Access baze i dodatni upiti. Ispod svakog pregleda je originalni SQL izvučen iz .accdb fajla.</p></div></div>
      <div class="report-layout">
        <nav class="report-menu" aria-label="Izvještaji i upiti">${REPORTS.map((x) => x.group ? `<h3 class="report-group">${x.group}</h3>`
          : `<button data-rep="${x.id}" aria-current="${x.id === r.id}">${x.title}</button>`).join("")}</nav>
        <section>
          <div class="report-head"><div><h3 class="report-title">${r.title}</h3><p>${r.desc}</p></div><span class="tag">${r.tag}</span></div>
          ${paramHTML}
          <div id="rep-body">${r.render(paramVal[r.param])}</div>
          ${sqlBlock(r.sql)}
        </section>
      </div>`;
    $$("[data-rep]", view).forEach((b) => b.addEventListener("click", () => { reportSel = b.dataset.rep; rerender(); }));
    $("#param", view)?.addEventListener("change", (e) => {
      paramVal[r.param] = e.target.value;
      $("#rep-body", view).innerHTML = r.render(e.target.value);
    });
  };

  /* ------------------------------------------------------------ o projektu */
  views.projekat = () => {
    view.innerHTML = `
      <div class="page-head"><div><h2>Upravljanje bibliotekom</h2>
        <p>Seminarski rad iz predmeta KN220 Baze podataka, PMF Univerziteta u Sarajevu. Originalna aplikacija je urađena u Microsoft Accessu, a ova stranica je njena web verzija.</p></div></div>
      <div class="about">
        <section class="panel">
          <div class="panel-title"><span>ER dijagram</span></div>
          <img src="assets/er-dijagram.png" width="1262" height="602" alt="ER dijagram: Autor, Knjiga, Primjerak, Čitatelj i Posudba s vezama 1:N" loading="lazy">
          <div class="panel-title panel-title-gap"><span>Veze u Microsoft Accessu</span></div>
          <img src="assets/relacije.png" width="1001" height="515" alt="Prozor Relationships u Accessu s pet tabela i četiri veze" loading="lazy">
        </section>
        <section class="panel">
          <div class="panel-title"><span>Šta baza sadrži</span></div>
          <p class="spec"><b>5</b> tabela · <b>10</b> upita · <b>9</b> formi · <b>5</b> izvještaja</p>
          <ul>
            <li><b>Knjiga i primjerak su odvojeni.</b> Isti naslov može imati više fizičkih kopija, a posudba se veže za tačno određeni primjerak.</li>
            <li><b>Referencijalni integritet</b> na sve četiri veze, bez kaskadnog brisanja.</li>
            <li><b>Pravila validacije:</b> ISBN od 13 cifara, formati <code>CL-001</code> i <code>INV-001</code>, jedinstveni indeksi i provjera datuma.</li>
            <li><b>Podatkovni makro</b> (Before Change) ne dozvoljava da isti primjerak bude istovremeno izdat dvama čitateljima.</li>
            <li><b>Upiti:</b> operativni, parametarski, zbirni, unakrsni i upit s podupitom (NOT EXISTS).</li>
            <li><b>Forme:</b> prijava, glavni meni, Knjige s podformom, Autori, Čitatelji, Nova posudba i Povrat knjige.</li>
          </ul>
          <div class="links">
            <a class="btn btn-primary" href="${REPO_URL}" target="_blank" rel="noopener">GitHub repozitorij</a>
            <a class="btn" href="${REPO_URL}/tree/main/sql" target="_blank" rel="noopener">SQL kod</a>
          </div>
        </section>
      </div>`;
  };

  /* ============================================================ PRIJAVA */
  function showApp() {
    $("#login").hidden = true;
    $("#app").hidden = false;
    go(location.hash.slice(1) || "meni", { push: false });
  }
  $("#login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const u = $("#login-user").value.trim(), p = $("#login-pass").value;
    if (u === "admin" && p === "admin") {
      sessionStorage.setItem(SESSION_KEY, "1");
      showApp();
    } else {
      $("#login-error").textContent = "Pogrešno korisničko ime ili šifra.";
    }
  });
  $("#logout").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    $("#app").hidden = true; $("#login").hidden = false;
    $("#login-error").textContent = "";
  });
  $("#reset").addEventListener("click", async () => {
    if (!(await message("Vratiti početne podatke iz Access baze? Sve promjene napravljene na ovoj stranici bit će izgubljene.", { confirm: true }))) return;
    db = freshSeed(); save();
    [knjigeState, citateljiState, autoriState].forEach((s) => { s.id = undefined; s.q = ""; });
    toast("Početni podaci su vraćeni."); rerender();
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) go(b.dataset.go);
  });
  $("#menu-toggle").addEventListener("click", () => {
    const open = $("#nav").classList.toggle("open");
    $("#menu-toggle").setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#nav").classList.contains("open")) {
      $("#nav").classList.remove("open");
      $("#menu-toggle").setAttribute("aria-expanded", "false");
      $("#menu-toggle").focus();
    }
  });
  window.addEventListener("popstate", () => { if (!$("#app").hidden) go(location.hash.slice(1) || "meni", { push: false }); });

  if (sessionStorage.getItem(SESSION_KEY)) showApp();
})();
