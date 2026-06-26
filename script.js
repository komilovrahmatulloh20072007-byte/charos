(() => {
  "use strict";

  const CONFIG = window.CHAROS_CONFIG || {};
  const SUPABASE_URL = String(CONFIG.SUPABASE_URL || "").replace(/\/$/, "");
  const SUPABASE_KEY = String(CONFIG.SUPABASE_PUBLISHABLE_KEY || "");

  const STORAGE_DRAFT = "charosLoveDraft_v3";
  const STORAGE_SENT = "charosLoveAlreadySent_v3";
  const STORAGE_SENT_ID = "charosLoveSentId_v3";

  const stepsRoot = document.querySelector("#stepsRoot");
  const stepCounter = document.querySelector("#stepCounter");
  const stepName = document.querySelector("#stepName");
  const progressBar = document.querySelector("#progressBar");
  const backBtn = document.querySelector("#backBtn");
  const nextBtn = document.querySelector("#nextBtn");
  const navRow = document.querySelector("#navRow");
  const fxLayer = document.querySelector("#fxLayer");

  let currentStep = 0;
  let sending = false;
  let draft = safeJson(localStorage.getItem(STORAGE_DRAFT), {});

  const steps = [
    {
      name: "Welcome",
      title: "Salom, Charos...",
      text: "Bu kichkina sahifa Rahmatullohdan senga. Har bir savolda ozgina mehr, ozgina samimiyat va juda ko‘p qadrlash bor.",
      kicker: "Boshladikmi?",
      fields: []
    },
    {
      name: "O‘zing haqida",
      title: "O‘zing haqingda",
      text: "Seni yaxshiroq tushunish, asrash va ko‘nglingga yaqin bo‘lish uchun bir nechta savol.",
      kicker: "Sen haqingda",
      fields: [
        { key: "about_name", label: "Ismingni qanday erkalab aytishlarini yoqtirasan?", type: "input" },
        { key: "about_character", label: "O‘zingdagi eng yoqimli xarakter qaysi?", type: "textarea" },
        { key: "about_smile", label: "Nimalar seni chin dildan kuldiradi?", type: "textarea" }
      ]
    },
    {
      name: "Yoqtirgan narsalaring",
      title: "Nimalarni yoqtirasan?",
      text: "Mayda narsalar ham sevgida juda muhim. Rahmatulloh seni xursand qiladigan narsalarni bilishni xohlaydi.",
      kicker: "Yoqtirganlaring",
      fields: [
        { key: "likes_flowers", label: "Qaysi gullarni yoqtirasan?", type: "input" },
        { key: "likes_color", label: "Yoqtirgan ranging?", type: "input" },
        { key: "likes_gift", label: "Qanday sovg‘a seni xursand qiladi?", type: "textarea" },
        { key: "likes_place", label: "Qaysi joyda sayr qilish yoqadi?", type: "textarea" }
      ]
    },
    {
      name: "Muomala",
      title: "Qanday muomala yoqadi?",
      text: "Senga qanday e’tibor kerakligini bilish — seni qadrlashning eng chiroyli yo‘li.",
      kicker: "E’tibor",
      fields: [
        { key: "treatment_words", label: "Qanday shirin so‘zlar yoqadi?", type: "textarea" },
        { key: "treatment_attention", label: "Qanday e’tibor seni baxtli qiladi?", type: "textarea" },
        { key: "treatment_when_sad", label: "Xafa bo‘lganingda qanday muomala qilishlarini xohlaysan?", type: "textarea" }
      ]
    },
    {
      name: "Orzularing",
      title: "Orzularing",
      text: "Orzularingni bilish — sen bilan bir yo‘lda yurishni istash degani.",
      kicker: "Kelajak",
      fields: [
        { key: "dreams_big", label: "Eng katta orzuing nima?", type: "textarea" },
        { key: "dreams_family", label: "Kelajakda qanday hayotni xohlaysan?", type: "textarea" },
        { key: "dreams_travel", label: "Qayerlarga borishni orzu qilasan?", type: "textarea" }
      ]
    },
    {
      name: "Biz haqimizda",
      title: "Biz haqimizda",
      text: "Rahmatulloh seni juda qadrlaydi, seni asrashni, yuzingda tabassum ko‘rishni va yoningda ishonchli inson bo‘lishni xohlaydi.",
      kicker: "Ikkimiz",
      fields: [
        { key: "us_first", label: "Biz haqimizda birinchi fikring qanday?", type: "textarea" },
        { key: "us_trust", label: "Senga ishonch beradigan narsalar nimalar?", type: "textarea" },
        { key: "us_future", label: "Bizning kelajagimizni qanday tasavvur qilasan?", type: "textarea" }
      ]
    },
    {
      name: "Xotiralar",
      title: "Xotiralar",
      text: "Ba’zi xotiralar oddiy ko‘rinsa ham, yurakda juda chiroyli joy egallaydi.",
      kicker: "Esdaliklar",
      fields: [
        { key: "memories_best", label: "Eng yoqimli xotiramiz qaysi?", type: "textarea" },
        { key: "memories_funny", label: "Eng kulgili holatimiz?", type: "textarea" },
        { key: "memories_message", label: "Rahmatullohga aytmoqchi bo‘lgan gaping?", type: "textarea" }
      ]
    },
    {
      name: "Sovg‘a",
      title: "Sovg‘ang tayyor bo‘ldi ❤️",
      text: "Bu video sen uchun. Mayli kichkina bo‘lsin, lekin ichida samimiyat, hurmat va mehr bor.",
      kicker: "Maxsus video",
      video: true,
      fields: [
        { key: "gift_reaction", label: "Video haqida fikring qanday?", type: "textarea" }
      ]
    },
    {
      name: "Final",
      title: "Charos... Meni sevasanmi?",
      text: "Rahmatulloh seni majburlamaydi. Faqat yuragidagi mehrini samimiy aytyapti: seni qadrlaydi, asrashni va baxtli qilishni xohlaydi.",
      kicker: "Eng muhim savol",
      final: true,
      fields: []
    }
  ];

  function safeJson(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function saveDraft() {
    localStorage.setItem(STORAGE_DRAFT, JSON.stringify(draft));
  }

  function toastRomantic(message) {
    const existing = document.querySelector(".toast");
    if (existing) existing.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 240);
    }, 2400);
  }

  function createFx() {
    if (!fxLayer) return;
    const items = ["❤️", "💕", "✨", "petal", "spark"];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i += 1) {
      const type = items[i % items.length];
      const span = document.createElement("span");
      span.className = "fx-item " + (type === "petal" ? "fx-petal" : type === "spark" ? "fx-spark" : "fx-heart");
      if (type !== "petal" && type !== "spark") span.textContent = type;
      span.style.left = Math.random() * 100 + "vw";
      span.style.animationDuration = 7 + Math.random() * 8 + "s";
      span.style.animationDelay = -Math.random() * 10 + "s";
      span.style.fontSize = 13 + Math.random() * 15 + "px";
      span.style.setProperty("--drift", (Math.random() * 110 - 55) + "px");
      frag.appendChild(span);
    }
    fxLayer.innerHTML = "";
    fxLayer.appendChild(frag);
  }

  function render() {
    const step = steps[currentStep];
    const progress = ((currentStep + 1) / steps.length) * 100;

    stepCounter.textContent = `${currentStep + 1} / ${steps.length}`;
    stepName.textContent = step.name;
    progressBar.style.width = `${progress}%`;
    backBtn.style.visibility = currentStep === 0 ? "hidden" : "visible";
    nextBtn.textContent = currentStep === steps.length - 1 ? "Javob berish ❤️" : "Keyingisi ❤️";
    navRow.style.display = step.final ? "none" : "flex";

    const fieldsHtml = (step.fields || []).map((field) => {
      const value = escapeHtml(draft[field.key] || "");
      const control = field.type === "textarea"
        ? `<textarea required data-key="${field.key}" rows="4" placeholder="Javobingni yoz...">${value}</textarea>`
        : `<input required data-key="${field.key}" value="${value}" placeholder="Javobingni yoz..." />`;
      return `<div class="field ${field.type === "textarea" ? "full" : ""}"><label>${escapeHtml(field.label)}</label>${control}</div>`;
    }).join("");

    const videoHtml = step.video ? `
      <div class="video-card">
        <video src="./assets/video/vd.mp4" playsinline controls preload="metadata"></video>
      </div>
    ` : "";

    const finalHtml = step.final ? `
      <div class="final-actions">
        <button type="button" class="btn main" id="yesBtn">Ha, sevaman ❤️</button>
        <button type="button" class="btn ghost no-btn" id="noBtn">Yo‘q...</button>
      </div>
      <div id="finalMessage" class="final-message hidden"></div>
    ` : "";

    stepsRoot.innerHTML = `
      <div class="step">
        <span class="kicker">${escapeHtml(step.kicker)} ❤️</span>
        <h1 class="title">${escapeHtml(step.title)}</h1>
        <p class="text">${escapeHtml(step.text)}</p>
        ${videoHtml}
        ${fieldsHtml ? `<div class="form-grid">${fieldsHtml}</div>` : ""}
        <div id="errorNote" class="error-note hidden">Iltimos, barcha joylarni to‘ldir ❤️</div>
        ${finalHtml}
      </div>
    `;

    stepsRoot.querySelectorAll("[data-key]").forEach((el) => {
      el.addEventListener("input", () => {
        draft[el.dataset.key] = el.value.trim();
        el.classList.remove("field-error");
        saveDraft();
      });
    });

    document.querySelector("#yesBtn")?.addEventListener("click", () => handleFinal("yes"));
    document.querySelector("#noBtn")?.addEventListener("click", () => handleNo());
    const noBtn = document.querySelector("#noBtn");
    noBtn?.addEventListener("mouseenter", moveNoButton);
    noBtn?.addEventListener("touchstart", moveNoButton, { passive: true });
  }

  function collectCurrentStep() {
    const fields = [...stepsRoot.querySelectorAll("[data-key]")];
    let ok = true;
    fields.forEach((field) => {
      const value = field.value.trim();
      draft[field.dataset.key] = value;
      if (!value) {
        ok = false;
        field.classList.add("field-error");
      }
    });
    saveDraft();
    const note = document.querySelector("#errorNote");
    if (note) note.classList.toggle("hidden", ok);
    return ok;
  }

  function moveNoButton(event) {
    const btn = event.currentTarget;
    const x = Math.random() * 34 - 17;
    const y = Math.random() * 24 - 12;
    btn.style.transform = `translate(${x}px, ${y}px)`;
    setTimeout(() => { btn.style.transform = ""; }, 650);
  }

  function buildPayload(decision) {
    return {
      person: "Charos",
      from: "Rahmatulloh",
      decision,
      final_answer: decision === "yes" ? "Ha, sevaman ❤️" : "Yo‘q...",
      final_message: decision === "yes"
        ? "Men ham seni juda ham sevaman ❤️"
        : "Men seni majburlay olmayman, lekin birga harakat qilamiz ❤️",
      answers: { ...draft },
      user_agent: navigator.userAgent,
      page_url: location.href,
      created_local: new Date().toISOString()
    };
  }

  function validateConfig() {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.error("CHAROS_CONFIG missing", CONFIG);
      return false;
    }
    if (SUPABASE_URL.includes("PASTE") || SUPABASE_KEY.includes("PASTE")) {
      console.error("CHAROS_CONFIG placeholders are not replaced", CONFIG);
      return false;
    }
    return true;
  }

  async function sendToSupabase(decision) {
    if (localStorage.getItem(STORAGE_SENT) === "true") {
      return { ok: true, already: true, id: localStorage.getItem(STORAGE_SENT_ID) };
    }

    if (!validateConfig()) {
      throw new Error("Config not ready");
    }

    const payload = buildPayload(decision);
    const url = `${SUPABASE_URL}/rest/v1/love_answers`;

    console.info("Sending love_answers insert", { url, payload });

    const res = await fetch(url, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({ answers: payload })
    });

    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }

    if (!res.ok) {
      console.error("Supabase insert error", { status: res.status, statusText: res.statusText, data });
      throw new Error(`Supabase insert failed: ${res.status}`);
    }

    console.info("Supabase insert success", data);
    const id = Array.isArray(data) && data[0] ? data[0].id : "sent";
    localStorage.setItem(STORAGE_SENT, "true");
    localStorage.setItem(STORAGE_SENT_ID, String(id));
    return { ok: true, id, data };
  }

  async function handleFinal(decision) {
    if (sending) return;
    const yesBtn = document.querySelector("#yesBtn");
    const msg = document.querySelector("#finalMessage");
    sending = true;
    if (yesBtn) yesBtn.textContent = "Bir soniya... ❤️";

    try {
      await sendToSupabase(decision);
      msg.textContent = decision === "yes" ? "Men ham seni juda ham sevaman ❤️" : "Men seni majburlay olmayman, lekin birga harakat qilamiz ❤️";
      msg.classList.remove("hidden");
      toastRomantic("Sovg‘ang tayyor bo‘ldi ❤️");
    } catch (error) {
      console.error("Final send error:", error);
      msg.textContent = "Internet bilan muammo bo‘ldi, yana urinib ko‘r ❤️";
      msg.classList.remove("hidden");
    } finally {
      sending = false;
      if (yesBtn) yesBtn.textContent = "Ha, sevaman ❤️";
    }
  }

  async function handleNo() {
    const msg = document.querySelector("#finalMessage");
    if (msg) {
      msg.textContent = "Men seni majburlay olmayman, lekin birga harakat qilamiz ❤️";
      msg.classList.remove("hidden");
    }
    await handleFinal("no");
  }

  nextBtn.addEventListener("click", () => {
    if (!collectCurrentStep()) return;
    if (currentStep < steps.length - 1) {
      currentStep += 1;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  backBtn.addEventListener("click", () => {
    collectCurrentStep();
    if (currentStep > 0) {
      currentStep -= 1;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  createFx();
  render();
})();
