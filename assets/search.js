(() => {
  const input = document.getElementById("q");
  const list = document.getElementById("results");
  const hint = document.getElementById("search-hint");
  if (!input || !list) return;

  let rows = null;
  let loading = null;
  let active = -1;

  const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const tone = (n) => (n < 50 ? "bad" : n < 72 ? "mid" : "ok");
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function load() {
    if (!loading) {
      loading = fetch("audit-index.json")
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
        .then((d) => {
          rows = d.map(([id, nama, kec, kota, rating, ulasan, skor]) => ({
            id, nama, kec, kota, rating, ulasan, skor, hay: fold(`${nama} ${kec} ${kota}`), nm: fold(nama),
          }));
        })
        .catch(() => {
          loading = null;
          hint.textContent = "Daftar cafe gagal dimuat. Periksa koneksi lalu coba lagi.";
        });
    }
    return loading;
  }

  function search(q) {
    const terms = fold(q).split(/\s+/).filter(Boolean);
    const out = [];
    for (const r of rows) {
      if (!terms.every((t) => r.hay.includes(t))) continue;
      out.push({ r, rank: r.nm.startsWith(terms[0]) ? 0 : 1 });
    }
    out.sort((a, b) => a.rank - b.rank || b.r.ulasan - a.r.ulasan);
    return { total: out.length, items: out.slice(0, 8).map((x) => x.r) };
  }

  function render(items, total, q) {
    active = -1;
    input.setAttribute("aria-expanded", items.length ? "true" : "false");
    if (!items.length) {
      list.innerHTML = "";
      hint.textContent = `Tidak ada cafe bernama "${q}". Coba nama yang lebih singkat, atau chat WhatsApp kalau cafe Anda belum terdaftar.`;
      return;
    }
    hint.textContent = total > items.length ? `${items.length} dari ${total} hasil. Persempit dengan nama kecamatan.` : `${total} hasil.`;
    list.innerHTML = items
      .map(
        (c, i) => `<li role="presentation"><a class="res" role="option" id="opt-${i}" href="audit/${c.id}/">
          <span><b>${esc(c.nama)}</b><small>${esc(c.kec)}, ${esc(c.kota)} · ★ ${Number(c.rating).toFixed(1)} · ${c.ulasan.toLocaleString("id-ID")} ulasan</small></span>
          <span class="badge ${tone(c.skor)}">${c.skor}/100</span></a></li>`,
      )
      .join("");
  }

  function setActive(n) {
    const opts = list.querySelectorAll('[role="option"]');
    if (!opts.length) return;
    active = (n + opts.length) % opts.length;
    opts.forEach((o, i) => o.setAttribute("aria-selected", i === active ? "true" : "false"));
    input.setAttribute("aria-activedescendant", opts[active].id);
    opts[active].scrollIntoView({ block: "nearest" });
  }

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) {
      list.innerHTML = "";
      input.setAttribute("aria-expanded", "false");
      hint.textContent = "Ketik minimal 2 huruf nama cafe atau kecamatan.";
      return;
    }
    timer = setTimeout(async () => {
      await load();
      if (!rows) return;
      const { items, total } = search(q);
      render(items, total, q);
    }, 120);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      list.querySelectorAll('[role="option"]')[active].click();
    }
  });

  input.addEventListener("focus", load, { once: true });
  const q0 = new URLSearchParams(location.search).get("q");
  if (q0) { input.value = q0; input.dispatchEvent(new Event("input")); }
})();
