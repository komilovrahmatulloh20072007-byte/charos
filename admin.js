(() => {
  "use strict";

  const CONFIG = window.CHAROS_CONFIG || {};
  const SUPABASE_URL = String(CONFIG.SUPABASE_URL || "").replace(/\/$/, "");
  const SUPABASE_KEY = String(CONFIG.SUPABASE_PUBLISHABLE_KEY || "");
  const ADMIN_PASSWORD = String(CONFIG.ADMIN_PASSWORD || "0009");

  const AUTH_KEY = "charosAdminAuth_v3";

  const $ = (s) => document.querySelector(s);
  const loginView = $("#loginView");
  const adminView = $("#adminView");
  const passwordInput = $("#passwordInput");
  const loginBtn = $("#loginBtn");
  const logoutBtn = $("#logoutBtn");
  const refreshBtn = $("#refreshBtn");
  const deleteAllBtn = $("#deleteAllBtn");
  const list = $("#answersList");
  const countText = $("#countText");
  const searchInput = $("#searchInput");
  const modal = $("#detailModal");
  const modalTitle = $("#modalTitle");
  const modalBody = $("#modalBody");
  const closeModalBtn = $("#closeModalBtn");

  let rows = [];
  let filtered = [];

  const labels = {
    person: "Kim uchun",
    from: "Kimdan",
    decision: "Final tanlov",
    final_answer: "Final javob",
    final_message: "Final xabar",
    created_local: "Yaratilgan vaqt",
    user_agent: "Qurilma",
    page_url: "Sahifa URL",
    about_name: "Erkalab aytiladigan ismi",
    about_character: "Xarakteri",
    about_smile: "Kuldiradigan narsalar",
    likes_flowers: "Yoqtirgan gullari",
    likes_color: "Yoqtirgan rangi",
    likes_gift: "Yoqtirgan sovg‘asi",
    likes_place: "Yoqtirgan joyi",
    treatment_words: "Yoqtiradigan so‘zlari",
    treatment_attention: "Yoqtiradigan e’tibor",
    treatment_when_sad: "Xafa bo‘lganda muomala",
    dreams_big: "Katta orzusi",
    dreams_family: "Kelajak hayoti",
    dreams_travel: "Bormoqchi bo‘lgan joylari",
    us_first: "Biz haqimizda fikri",
    us_trust: "Ishonch beradigan narsalar",
    us_future: "Kelajak tasavvuri",
    memories_best: "Eng yoqimli xotira",
    memories_funny: "Eng kulgili holat",
    memories_message: "Rahmatullohga gapi",
    gift_reaction: "Video fikri"
  };

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function toast(message) {
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 240);
    }, 2200);
  }

  function formatDate(value) {
    if (!value) return "Sana yo‘q";
    try {
      return new Intl.DateTimeFormat("uz-UZ", {
        year: "numeric",
        month: "long",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(value));
    } catch {
      return String(value);
    }
  }

  function api(path = "") {
    return `${SUPABASE_URL}/rest/v1/love_answers${path}`;
  }

  function headers(extra = {}) {
    return {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...extra
    };
  }

  function validateConfig() {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.error("CHAROS_CONFIG missing", CONFIG);
      return false;
    }
    if (SUPABASE_URL.includes("PASTE") || SUPABASE_KEY.includes("PASTE")) {
      console.error("CHAROS_CONFIG placeholders not replaced", CONFIG);
      return false;
    }
    return true;
  }

  function normalize(value) {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "Ha" : "Yo‘q";
    if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
    if (typeof value === "object") return JSON.stringify(value, null, 2);
    return String(value);
  }

  function labelOf(key) {
    return labels[key] || key.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function flatten(obj, prefix = "") {
    const out = [];
    Object.entries(obj || {}).forEach(([key, value]) => {
      const full = prefix ? `${prefix}_${key}` : key;
      if (value && typeof value === "object" && !Array.isArray(value)) {
        out.push(...flatten(value, full));
      } else {
        out.push({ key: full, label: labelOf(full), value: normalize(value) });
      }
    });
    return out;
  }

  function fieldsOf(row) {
    const root = row.answers || {};
    const payload = root.answers && typeof root.answers === "object" ? { ...root, ...root.answers } : root;
    delete payload.answers;
    return flatten(payload);
  }

  function copyText(row) {
    return [
      `ID: ${row.id}`,
      `Sana: ${formatDate(row.created_at)}`,
      "",
      ...fieldsOf(row).map((f) => `${f.label}: ${f.value}`)
    ].join("\n");
  }

  async function copyRow(id) {
    const row = rows.find((r) => String(r.id) === String(id));
    if (!row) return;
    try {
      await navigator.clipboard.writeText(copyText(row));
      toast("Copy qilindi ❤️");
    } catch (err) {
      console.error("Copy error", err);
      toast("Copy bo‘lmadi");
    }
  }

  function previewOf(row) {
    const fields = fieldsOf(row);
    const decision = fields.find((f) => f.key === "final_answer")?.value;
    const first = decision || fields.find((f) => f.value && f.value !== "—")?.value || "Javob mavjud";
    return first.length > 90 ? `${first.slice(0, 90)}...` : first;
  }

  function empty(title, text = "Javob kelganda shu yerda chiqadi.") {
    list.innerHTML = `<div class="empty-box"><i>💌</i><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></div>`;
  }

  function render() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    filtered = q
      ? rows.filter((row) => copyText(row).toLowerCase().includes(q))
      : [...rows];

    countText.textContent = `${filtered.length} ta javob`;
    if (!filtered.length) {
      empty(q ? "Qidiruv bo‘yicha topilmadi" : "Hali javoblar yo‘q");
      return;
    }

    list.innerHTML = filtered.map((row, idx) => `
      <article class="answer-card">
        <div class="answer-top">
          <div class="answer-num">${idx + 1}</div>
          <div class="answer-info">
            <h3>Javob #${escapeHtml(row.id)}</h3>
            <p>${escapeHtml(formatDate(row.created_at))}</p>
          </div>
        </div>
        <div class="answer-preview">${escapeHtml(previewOf(row))}</div>
        <div class="answer-actions">
          <button class="admin-btn small primary" data-open="${escapeHtml(row.id)}">Ochish</button>
          <button class="admin-btn small ghost" data-copy="${escapeHtml(row.id)}">Copy</button>
          <button class="admin-btn small danger" data-delete="${escapeHtml(row.id)}">Delete</button>
        </div>
      </article>
    `).join("");
  }

  async function loadRows() {
    if (!validateConfig()) {
      empty("Config xato", "config.js ichidagi URL yoki keyni tekshiring.");
      return;
    }
    empty("Javoblar ochilmoqda...", "Bir soniya ❤️");
    try {
      const url = api("?select=*&order=created_at.desc");
      console.info("Loading love_answers", url);
      const res = await fetch(url, { method: "GET", headers: headers() });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      if (!res.ok) {
        console.error("Supabase select error", { status: res.status, data });
        empty("Javoblarni ochib bo‘lmadi", "Console’da xato ko‘rinadi.");
        return;
      }
      rows = Array.isArray(data) ? data : [];
      render();
    } catch (err) {
      console.error("Load network error", err);
      empty("Internet bilan muammo", "Yana urinib ko‘ring.");
    }
  }

  function openDetail(id) {
    const row = rows.find((r) => String(r.id) === String(id));
    if (!row) return;
    const fields = fieldsOf(row);
    modalTitle.textContent = `Javob #${row.id}`;
    modalBody.innerHTML = `
      <div class="detail-hero">
        <div class="detail-icon">💖</div>
        <div><h3>Charos javoblari</h3><p>${escapeHtml(formatDate(row.created_at))}</p></div>
      </div>
      <div class="detail-grid">
        ${fields.map((f) => `<div class="detail-field"><label>${escapeHtml(f.label)}</label><div class="detail-value">${escapeHtml(f.value)}</div></div>`).join("")}
      </div>
      <div class="detail-footer">
        <button class="admin-btn ghost" data-copy="${escapeHtml(row.id)}">Hammasini copy qilish</button>
        <button class="admin-btn danger" data-delete="${escapeHtml(row.id)}">Shu javobni o‘chirish</button>
      </div>
    `;
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeModal() {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  async function deleteById(id) {
    if (!confirm(`Javob #${id} o‘chirilsinmi?`)) return;
    try {
      const res = await fetch(api(`?id=eq.${encodeURIComponent(id)}`), { method: "DELETE", headers: headers() });
      const data = await res.text();
      if (!res.ok) {
        console.error("Delete error", { status: res.status, data });
        toast("O‘chirishda xatolik");
        return;
      }
      rows = rows.filter((r) => String(r.id) !== String(id));
      closeModal();
      render();
      toast("O‘chirildi");
    } catch (err) {
      console.error("Delete network error", err);
      toast("Internet bilan muammo");
    }
  }

  async function deleteAll() {
    if (!rows.length) return toast("Javob yo‘q");
    if (!confirm("Hamma javoblar o‘chirilsinmi?")) return;
    try {
      const res = await fetch(api("?id=gte.0"), { method: "DELETE", headers: headers() });
      const data = await res.text();
      if (!res.ok) {
        console.error("Delete all error", { status: res.status, data });
        toast("Hammasini o‘chirishda xato");
        return;
      }
      rows = [];
      closeModal();
      render();
      toast("Hammasi o‘chirildi");
    } catch (err) {
      console.error("Delete all network error", err);
      toast("Internet bilan muammo");
    }
  }

  function login() {
    const value = (passwordInput.value || "").trim();
    if (!value) return toast("Parol kiriting");
    if (value !== ADMIN_PASSWORD) return toast("Parol noto‘g‘ri");
    localStorage.setItem(AUTH_KEY, "true");
    passwordInput.value = "";
    loginView.classList.add("hidden");
    adminView.classList.remove("hidden");
    loadRows();
  }

  function logout() {
    localStorage.removeItem(AUTH_KEY);
    rows = [];
    adminView.classList.add("hidden");
    loginView.classList.remove("hidden");
  }

  loginBtn?.addEventListener("click", login);
  passwordInput?.addEventListener("keydown", (e) => { if (e.key === "Enter") login(); });
  logoutBtn?.addEventListener("click", logout);
  refreshBtn?.addEventListener("click", loadRows);
  deleteAllBtn?.addEventListener("click", deleteAll);
  searchInput?.addEventListener("input", render);
  closeModalBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  document.addEventListener("click", (e) => {
    const openId = e.target.closest("[data-open]")?.dataset.open;
    const copyId = e.target.closest("[data-copy]")?.dataset.copy;
    const deleteId = e.target.closest("[data-delete]")?.dataset.delete;
    if (openId) openDetail(openId);
    if (copyId) copyRow(copyId);
    if (deleteId) deleteById(deleteId);
  });

  if (localStorage.getItem(AUTH_KEY) === "true") {
    loginView.classList.add("hidden");
    adminView.classList.remove("hidden");
    loadRows();
  }
})();
