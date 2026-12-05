/** Scroll progress, reveal, parallax, magnetic — GPU-only motion */
(function(global){
  const reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initScrollProgress(bar){
    if(!bar || reduced) return;
    function onScroll(){
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? window.scrollY / h : 0;
      bar.style.transform = `scaleX(${p})`;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initReveals(){
    const els = document.querySelectorAll(".reveal");
    if(reduced){
      els.forEach(el => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach((entry, i) => {
        if(!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = el.parentElement?.querySelectorAll(".reveal");
        if(siblings){
          siblings.forEach((sib, idx) => {
            if(sib.dataset.revealDelay === undefined){
              sib.dataset.revealDelay = String(idx);
            }
          });
        }
        const delay = el.dataset.revealDelay;
        if(delay) el.dataset.revealDelay = delay;
        requestAnimationFrame(() => el.classList.add("is-in"));
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach((el, idx) => {
      if(!el.dataset.revealDelay && el.closest(".hero-content")){
        el.dataset.revealDelay = String(idx);
      }
      io.observe(el);
    });
  }

  function initHeroEntrance(){
    if(reduced) return;
    document.querySelectorAll(".hero .reveal").forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.07}s`;
      requestAnimationFrame(() => el.classList.add("is-in"));
    });
  }

  function initParallax(){
    if(reduced) return;
    const heroParallaxOk = window.matchMedia("(min-width: 900px)").matches;
    const heroImg = !reduced && heroParallaxOk ? document.querySelector(".hero-photo-img") : null;
    if(heroImg){
      let ticking = false;
      window.addEventListener("scroll", () => {
        if(!ticking){
          ticking = true;
          requestAnimationFrame(() => {
            heroImg.style.transform = `translate3d(0,${window.scrollY * 0.12}px,0)`;
            ticking = false;
          });
        }
      }, { passive: true });
    }
    const nodes = document.querySelectorAll("[data-parallax]");
    if(!nodes.length) return;
    let ticking = false;
    function update(){
      const y = window.scrollY;
      nodes.forEach(n => {
        const f = parseFloat(n.dataset.parallax) || 0.2;
        n.style.transform = `translate3d(0,${y * f}px,0)`;
      });
      ticking = false;
    }
    window.addEventListener("scroll", () => {
      if(!ticking){
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initMagnetic(selector = ".magnetic", strength = 0.22){
    if(reduced || !global.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(selector).forEach(btn => {
      btn.addEventListener("mousemove", e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate3d(${x * strength}px,${y * strength}px,0)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });
  }

  function moveTabIndicator(bar, indicator, btn){
    if(!bar || !indicator || !btn) return;
    const shell = bar.closest(".program-shell");
    const shellR = shell ? shell.getBoundingClientRect() : bar.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    indicator.style.width = `${r.width}px`;
    indicator.style.height = `${r.height}px`;
    indicator.style.transform = `translate3d(${r.left - shellR.left}px,${r.top - shellR.top}px,0)`;
  }

  global.SiteMotion = {
    init(){
      const bar = document.getElementById("scrollProgress");
      if(bar) initScrollProgress(bar);
      initHeroEntrance();
      initReveals();
      initParallax();
      initMagnetic();
    },
    moveTabIndicator,
  };
})(window);