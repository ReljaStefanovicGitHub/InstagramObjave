(function(){
  const C = window.BOOKING_CONFIG || {};
  const brand = C.brand || {};
  const root = document.documentElement;
  if(brand.accent) root.style.setProperty("--acc", brand.accent);
  if(brand.bg) root.style.setProperty("--bg", brand.bg);
  if(brand.bgLight) root.style.setProperty("--surface-2", brand.bgLight);

  const $ = id => document.getElementById(id);
  const state = { weekOffset: 0, slotId: null, slotLabel: "", activeTab: 0 };

  const DAY_NAMES = ["nedelja","ponedeljak","utorak","sreda","četvrtak","petak","subota"];
  const MONTH_NAMES = ["jan","feb","mar","apr","maj","jun","jul","avg","sep","okt","nov","dec"];

  function esc(s){
    return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
  }

  function pad(n){ return String(n).padStart(2,"0"); }
  function dateKey(d){ return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }

  function mondayOfWeek(d){
    const x = new Date(d);
    const day = x.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    x.setDate(x.getDate() + diff);
    x.setHours(0,0,0,0);
    return x;
  }

  function addDays(d, n){
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  }

  function formatDayLabel(d){
    return `${DAY_NAMES[d.getDay()]}, ${d.getDate()}. ${MONTH_NAMES[d.getMonth()]}.`;
  }

  function slotKey(dateStr, time){ return `${dateStr}T${time}`; }

  async function fetchTaken(){
    if((C.submitMode || "server") !== "server") return new Set();
    try{
      const r = await fetch(`${location.origin}/api/slots`, { cache: "no-store" });
      if(!r.ok) return new Set();
      const data = await r.json();
      return new Set((data.taken || []).map(s => s.id || s));
    }catch{
      return new Set();
    }
  }

  function buildWeekSlots(taken){
    const rules = C.slotRules || {};
    const today = new Date();
    today.setHours(0,0,0,0);
    const startMonday = mondayOfWeek(addDays(today, state.weekOffset * 7));
    const maxDate = addDays(today, (rules.weeksAhead || 8) * 7);
    const blocks = [];
    for(let i = 0; i < 7; i++){
      const day = addDays(startMonday, i);
      if(day < today || day > maxDate) continue;
      const isoDow = day.getDay() === 0 ? 7 : day.getDay();
      if(!(rules.days || []).includes(isoDow)) continue;
      const dk = dateKey(day);
      const buttons = (rules.times || []).map(time => {
        const id = slotKey(dk, time);
        return { id, time, isTaken: taken.has(id) };
      });
      blocks.push({ label: formatDayLabel(day), buttons });
    }
    return blocks;
  }

  function renderSlots(taken){
    const container = $("slots");
    if(!container) return;
    const blocks = buildWeekSlots(taken);
    if(!blocks.length){
      container.innerHTML = `<p class="hint">Nema slobodnih termina ove nedelje — pomerite nedelju ili nas pozovite na WhatsApp.</p>`;
      return;
    }
    container.innerHTML = blocks.map(b => `
      <div class="day-block">
        <div class="day-name">${esc(b.label)}</div>
        <div class="slot-grid">
          ${b.buttons.map(s => `
            <button type="button" class="slot-btn${s.isTaken ? " taken" : ""}${state.slotId === s.id ? " selected" : ""}"
              data-id="${esc(s.id)}" data-label="${esc(b.label)} u ${esc(s.time)}"
              ${s.isTaken ? "disabled" : ""}>${esc(s.time)}</button>
          `).join("")}
        </div>
      </div>
    `).join("");
    container.querySelectorAll(".slot-btn:not(:disabled)").forEach(btn => {
      btn.addEventListener("click", () => {
        state.slotId = btn.dataset.id;
        state.slotLabel = btn.dataset.label;
        container.querySelectorAll(".slot-btn").forEach(b => b.classList.toggle("selected", b.dataset.id === state.slotId));
        $("err-slot")?.classList.remove("show");
        updateSlotPriceUI();
      });
    });
    updateSlotPriceUI();
  }

  function updateSlotPriceUI(){
    const B = C.booking || {};
    const box = $("slotPriceBox");
    if(!box) return;
    if(state.slotId && B.sessionPrice){
      box.textContent = `${B.sessionLabel || "Trening"}: ${B.sessionPrice}`;
      box.classList.remove("hidden");
    } else {
      box.textContent = "";
      box.classList.add("hidden");
    }
  }

  function updateWeekLabel(){
    const rules = C.slotRules || {};
    const today = new Date();
    const start = mondayOfWeek(addDays(today, state.weekOffset * 7));
    const end = addDays(start, 6);
    const el = $("weekLabel");
    if(el){
      el.textContent = `${start.getDate()}. ${MONTH_NAMES[start.getMonth()]}. – ${end.getDate()}. ${MONTH_NAMES[end.getMonth()]}. ${end.getFullYear()}.`;
    }
    const maxWeek = (rules.weeksAhead || 8) - 1;
    if($("weekPrev")) $("weekPrev").disabled = state.weekOffset <= 0;
    if($("weekNext")) $("weekNext").disabled = state.weekOffset >= maxWeek;
  }

  async function refreshSlots(){
    renderSlots(await fetchTaken());
    updateWeekLabel();
  }

  function setStep(n){
    [1,2,3].forEach(i => {
      $("panel"+i)?.classList.toggle("hidden", i !== n);
      const step = $("step"+i);
      step?.classList.toggle("on", i === n);
      step?.classList.toggle("done", i < n);
    });
  }

  function bookingPriceLine(){
    const B = C.booking || {};
    return B.sessionPrice ? `${B.sessionLabel || "Trening"} · ${B.sessionPrice}` : "";
  }

  function showFormSummary(){
    if($("sumSlot")) $("sumSlot").textContent = state.slotLabel || "—";
    const sumPrice = $("sumPrice");
    if(sumPrice){
      sumPrice.textContent = state.slotId ? bookingPriceLine() : "";
      sumPrice.classList.toggle("hidden", !state.slotId);
    }
  }

  async function submitBooking(payload){
    const mode = C.submitMode || "server";
    if(mode === "formspree" && C.formspreeEndpoint && !C.formspreeEndpoint.includes("YOUR_FORM")){
      const r = await fetch(C.formspreeEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if(!r.ok) throw new Error("Slanje nije uspelo. Pokušaj ponovo ili piši na WhatsApp.");
      return;
    }
    const r = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => ({}));
    if(!r.ok) throw new Error(data.error || "Rezervacija nije sačuvana.");
  }

  function whatsappLink(text){
    const num = C.contact?.whatsapp;
    if(!num) return null;
    return `https://wa.me/${num.replace(/\D/g,"")}?text=${encodeURIComponent(text)}`;
  }

  function applyHeroImage(){
    const H = C.site?.hero || {};
    const heroImg = $("heroImage");
    const box = $("heroBg");
    const url = H.imageUrl || H.imageUrlMobile;
    if(!heroImg) return;
    if(url){
      if(heroImg.getAttribute("src") !== url) heroImg.src = url;
      heroImg.alt = H.imageAlt || brand.name || "";
      box?.classList.remove("hidden");
      box?.closest(".hero-visual")?.classList.remove("hidden");
    } else {
      box?.classList.add("hidden");
    }
  }

  function renderSite(){
    const S = C.site || {};
    const H = S.hero || {};
    const B = C.booking || {};
    const meta = document.querySelector('meta[name="description"]');
    if(S.description && meta) meta.setAttribute("content", S.description);
    document.title = S.title || `${brand.name} — trening`;

    $("navBrand").textContent = brand.name || "Igor Vida";
    $("heroKicker").textContent = H.kicker || "";
    $("heroBadge").textContent = H.badge || "";
    $("heroHeadline").textContent = H.headline || "";
    $("heroSub").textContent = H.subline || "";
    $("heroPeriod").textContent = H.period || "";
    const handleEl = $("heroHandle");
    const ig = (C.trainer?.instagram || (brand.handle || "").replace(/^@/, "")).trim();
    if(handleEl){
      if(ig){
        handleEl.textContent = brand.handle || `@${ig}`;
        handleEl.href = `https://instagram.com/${ig}`;
        handleEl.target = "_blank";
        handleEl.rel = "noopener noreferrer";
        handleEl.classList.remove("hidden");
      } else {
        handleEl.textContent = "";
        handleEl.classList.add("hidden");
      }
    }
    $("heroCtaBook").textContent = H.ctaBook || "Zakaži";
    $("heroCtaContact").textContent = H.ctaContact || "Kontakt";
    const Tix = S.ticket || {};
    $("navCta").textContent = "Termin";

    applyHeroImage();
    if(!H.imageUrl && !H.imageUrlMobile) $("heroBg")?.classList.add("hidden");

    if($("ticketLabel")) $("ticketLabel").textContent = Tix.label || B.sessionLabel || "Trening uživo";
    if($("ticketPriceHint")) $("ticketPriceHint").textContent = Tix.priceHint || "Cenu vidite kada izaberete termin u kalendaru.";
    if($("ticketCta") && Tix.cta) $("ticketCta").textContent = Tix.cta;

    if($("igorNote")) $("igorNote").textContent = S.personalNote || "";
    if($("factLine")) $("factLine").textContent = S.factLine || "";

    const sec = S.sections || {};
    if(sec.rad && $("radTitle")) $("radTitle").textContent = sec.rad;
    if(sec.radDeck && $("radDeck")) $("radDeck").textContent = sec.radDeck;
    if(sec.program && $("programTitle")) $("programTitle").textContent = sec.program;
    if(sec.faq && $("faqTitle")) $("faqTitle").textContent = sec.faq;
    const faqDeckEl = $("faqDeck");
    if(faqDeckEl){
      const fd = sec.faqDeck || "";
      faqDeckEl.textContent = fd;
      faqDeckEl.classList.toggle("hidden", !fd.trim());
    }
    if(sec.contact && $("contactTitle")) $("contactTitle").textContent = sec.contact;

    const field = S.fieldShot || {};
    const fieldImg = $("fieldImage");
    const fieldCap = $("fieldCaption");
    const fieldWrap = fieldImg?.closest(".field-shot");
    if(field.imageUrl && fieldImg){
      fieldImg.src = field.imageUrl;
      fieldImg.alt = field.alt || "";
      if(fieldCap){
        if(field.caption){
          fieldCap.textContent = field.caption;
          fieldCap.classList.remove("hidden");
        } else {
          fieldCap.textContent = "";
          fieldCap.classList.add("hidden");
        }
      }
    } else fieldWrap?.classList.add("hidden");

    const pillars = $("pillars");
    if(pillars){
      pillars.innerHTML = (S.pillars || []).map(p => `
        <article class="focus-item">
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.text)}</p>
        </article>
      `).join("");
    }

    const proc = $("processList");
    if(proc){
      proc.innerHTML = (S.process || []).map(s => `
        <li><strong>${esc(s.title)}</strong><span>${esc(s.text)}</span></li>
      `).join("");
    }

    const noteEl = $("sitePricingNote");
    if(C.pricingNote && noteEl) noteEl.textContent = C.pricingNote;
    else noteEl?.classList.add("hidden");

    renderProgramTabs();
    renderFaq();
  }

  function renderProgramTabs(){
    const tabs = $("programTabs");
    const panels = $("programPanels");
    const pkgs = C.packages || [];
    if(!tabs || !panels || !pkgs.length) return;

    tabs.innerHTML = pkgs.map((p, i) => `
      <button type="button" class="tab-btn" role="tab" id="tab-${esc(p.id || i)}"
        aria-selected="${i === 0 ? "true" : "false"}"
        aria-controls="panel-${esc(p.id || i)}">${esc(p.name)}</button>
    `).join("");

    panels.innerHTML = pkgs.map((p, i) => `
      <div class="tab-panel${i === 0 ? " active" : ""}" role="tabpanel" id="panel-${esc(p.id || i)}"
        aria-labelledby="tab-${esc(p.id || i)}"${i === 0 ? "" : " hidden"}>
        <p class="pkg-name">${esc(p.nameFull || p.name)}</p>
        ${p.showPriceInTab === false ? "" : `<p class="pkg-price">${esc(p.price || "")}${p.priceNote ? ` <span>/ ${esc(p.priceNote)}</span>` : ""}</p>`}
        ${p.showPriceInTab === false ? `<p class="pkg-price-hint">Cenu vidite u kalendaru kada izaberete termin.</p>` : ""}
        <p class="pkg-desc">${esc(p.desc)}</p>
        <a class="btn ${p.highlight ? "btn-solid" : "btn-line"} pkg-cta" href="${p.highlight ? "#rezervacija" : "#kontakt"}">
          ${p.highlight ? "Izaberite termin" : "Pitajte me prvo"}
        </a>
      </div>
    `).join("");

    const bar = tabs;
    const indicator = $("tabIndicator");
    const buttons = bar.querySelectorAll(".tab-btn");

    function selectTab(index){
      state.activeTab = index;
      buttons.forEach((btn, i) => {
        const on = i === index;
        btn.setAttribute("aria-selected", on ? "true" : "false");
        const panel = panels.querySelector(`#panel-${pkgs[i].id || i}`);
        if(panel){
          panel.classList.toggle("active", on);
          panel.hidden = !on;
        }
      });
      window.SiteMotion?.moveTabIndicator(bar, indicator, buttons[index]);
    }

    buttons.forEach((btn, i) => btn.addEventListener("click", () => selectTab(i)));
    window.addEventListener("resize", () => {
      window.SiteMotion?.moveTabIndicator(bar, indicator, buttons[state.activeTab]);
    });
    requestAnimationFrame(() => selectTab(0));
  }

  function renderFaq(){
    const list = $("faqList");
  const items = C.faq || [];
    if(!list || !items.length) return;
    list.innerHTML = items.map((item, i) => `
      <div class="faq-item" id="faq-${i}">
        <button type="button" class="faq-q" aria-expanded="false" aria-controls="faq-a-${i}">${esc(item.q)}</button>
        <div class="faq-a" id="faq-a-${i}" role="region">
          <div class="faq-a-inner">${esc(item.a)}</div>
        </div>
      </div>
    `).join("");
    list.querySelectorAll(".faq-q").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const inner = item.querySelector(".faq-a");
        const innerContent = item.querySelector(".faq-a-inner");
        const open = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        if(open){
          inner.style.height = `${innerContent.scrollHeight}px`;
        }else{
          inner.style.height = "0";
        }
      });
    });
  }

  function renderTrainer(){
    const T = C.trainer;
    if(!T || T.show === false) return;
    $("trainerTitle").textContent = T.title || "Trener";
    $("trainerName").textContent = brand.name || "";
    $("trainerIntro").textContent = T.intro || "";
    const story = $("trainerStory");
    if(story){
      if(T.story){ story.textContent = T.story; story.classList.remove("hidden"); }
      else story.classList.add("hidden");
    }
    const name = brand.name || "IV";
    const parts = name.trim().split(/\s+/);
    $("trainerInitials").textContent = parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
    const photo = $("trainerPhoto");
    if(T.photoUrl && photo){
      photo.innerHTML = `<img src="${esc(T.photoUrl)}" alt="${esc(name)}">`;
    }
    $("trainerCreds").innerHTML = (T.credentials || []).map(c => `<li>${esc(c)}</li>`).join("");
    $("trainerFocus").innerHTML = (T.focus || []).map(f => `<li>${esc(f)}</li>`).join("");
    $("trainerAudience").textContent = T.audience || "";
    const ig = T.instagram || (brand.handle || "").replace(/^@/, "");
    const igEl = $("trainerIg");
    if(ig && igEl){
      igEl.href = `https://instagram.com/${ig}`;
      igEl.textContent = `@${ig}`;
      igEl.classList.remove("hidden");
    }
  }

  function renderContactAndBooking(){
    const c = C.contact || {};
    const B = C.booking || {};
    $("contactLoc").textContent = c.location || "";
    $("footLoc").textContent = c.location || "";
    $("footBrand").textContent = brand.name || "";
    $("footYear").textContent = String(new Date().getFullYear());

    const phone = $("contactPhone");
    if(c.phoneDisplay && phone){
      phone.textContent = c.phoneDisplay;
      phone.href = `tel:${c.phoneDisplay.replace(/\s/g,"")}`;
    }
    const mail = $("contactEmail");
    if(c.email && mail){
      mail.textContent = c.email;
      mail.href = `mailto:${c.email}`;
    }
    const ig = C.trainer?.instagram || (brand.handle || "").replace(/^@/, "");
    const igA = $("contactIg");
    if(ig && igA){
      igA.textContent = `@${ig}`;
      igA.href = `https://instagram.com/${ig}`;
    }
    const waBtn = $("waAlt");
    if(c.whatsapp && waBtn){
      waBtn.href = whatsappLink("Zdravo Igor, zanima me termin za trening. Molim vas, javite kada vam odgovara.") || "#";
      waBtn.classList.remove("hidden");
    }
    const footNote = $("footNote");
    if(c.footNote && footNote) footNote.textContent = c.footNote;
    const contactHuman = $("contactHuman");
    if(c.footNote && contactHuman) contactHuman.textContent = c.footNote;

    const noteField = $("note");
    if(noteField && C.form?.notePlaceholder) noteField.placeholder = C.form.notePlaceholder;

    $("offerTitle").textContent = C.offer?.title || "Zauzmite termin";
    $("offerSub").textContent = C.offer?.subtitle || "";
    const offerNoteEl = $("offerNote");
    if(offerNoteEl){
      const on = C.offer?.note || "";
      offerNoteEl.textContent = on;
      offerNoteEl.classList.toggle("hidden", !on.trim());
    }
    if(B.paymentNote && $("bookPaymentNote")) $("bookPaymentNote").textContent = B.paymentNote;
    const consent = $("consentText");
    if(consent){
      consent.textContent = "Saglasan/saglasna sam da me Igor Vida kontaktira u vezi ove prijave (telefon ili poruka).";
    }
    if($("donePaymentHint")) $("donePaymentHint").textContent = bookingPriceLine();
  }

  function setNavOpen(open){
    const nav = $("navMenu");
    const backdrop = $("navBackdrop");
    const toggle = $("navToggle");
    if(!nav || !toggle) return;
    nav.classList.toggle("open", open);
    backdrop?.classList.toggle("hidden", !open);
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if(window.matchMedia("(max-width: 899px)").matches){
      nav.setAttribute("aria-hidden", open ? "false" : "true");
      if(backdrop) backdrop.setAttribute("aria-hidden", open ? "false" : "true");
    }
  }

  function bind(){
    const nav = $("navMenu");
    if(nav && window.matchMedia("(max-width: 899px)").matches){
      nav.setAttribute("aria-hidden", nav.classList.contains("open") ? "false" : "true");
    }
    $("navToggle")?.addEventListener("click", e => {
      e.preventDefault();
      const nav = $("navMenu");
      if(!nav) return;
      setNavOpen(!nav.classList.contains("open"));
    });
    $("navBackdrop")?.addEventListener("click", () => setNavOpen(false));
    document.addEventListener("keydown", e => {
      if(e.key === "Escape") setNavOpen(false);
    });
    $("navMenu")?.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => setNavOpen(false));
    });

    $("weekPrev")?.addEventListener("click", () => { state.weekOffset--; refreshSlots(); });
    $("weekNext")?.addEventListener("click", () => { state.weekOffset++; refreshSlots(); });

    $("toStep2")?.addEventListener("click", () => {
      if(!state.slotId){
        $("err-slot")?.classList.add("show");
        return;
      }
      showFormSummary();
      setStep(2);
    });
    $("back1")?.addEventListener("click", () => setStep(1));

    $("bookingForm")?.addEventListener("submit", async e => {
      e.preventDefault();
      const errEl = $("formErr");
      errEl?.classList.remove("show");
      if(!$("consent")?.checked){
        errEl.textContent = "Potrebna je saglasnost za kontakt.";
        errEl.classList.add("show");
        return;
      }
      const B = C.booking || {};
      const payload = {
        slotId: state.slotId,
        slotLabel: state.slotLabel,
        sessionLabel: B.sessionLabel,
        sessionPrice: B.sessionPrice,
        parentName: $("parentName").value.trim(),
        athleteName: $("athleteName").value.trim(),
        phone: $("phone").value.trim(),
        email: $("email").value.trim(),
        age: $("age").value,
        note: $("note").value.trim(),
        createdAt: new Date().toISOString(),
      };
      if(!payload.parentName || !payload.athleteName || !payload.phone){
        errEl.textContent = "Popunite obavezna polja.";
        errEl.classList.add("show");
        return;
      }
      const minA = C.form?.minAge ?? 6;
      const maxA = C.form?.maxAge ?? 18;
      const age = parseInt(payload.age, 10);
      if(!age || age < minA || age > maxA){
        errEl.textContent = `Uzrast: ${minA}–${maxA} godina.`;
        errEl.classList.add("show");
        return;
      }
      $("submitBtn").disabled = true;
      try{
        await submitBooking(payload);
        $("doneSlot").textContent = state.slotLabel;
        $("doneName").textContent = payload.athleteName;
        const priceBit = B.sessionPrice ? ` (${B.sessionPrice})` : "";
        const wa = whatsappLink(
          `Zdravo! Rezervisao sam individualni trening${priceBit} za ${payload.athleteName}, termin: ${state.slotLabel}. Tel: ${payload.phone}.`
        );
        const doneWa = $("doneWa");
        if(wa){ doneWa.href = wa; doneWa.classList.remove("hidden"); }
        else doneWa?.classList.add("hidden");
        setStep(3);
        await refreshSlots();
      }catch(err){
        errEl.textContent = err.message || "Greška.";
        errEl.classList.add("show");
      }
      $("submitBtn").disabled = false;
    });
  }

  renderSite();
  renderTrainer();
  renderContactAndBooking();
  bind();
  refreshSlots();
  window.SiteMotion?.init();
  window.addEventListener("resize", applyHeroImage, { passive: true });
})();