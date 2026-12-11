// Quillhive - shared page behaviour
(function () {
  const WA_NUMBER = "923126592340";
  const EMAIL = "quillhivelabs@gmail.com";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // mobile menu
  const menuBtn = document.querySelector(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", open);
    });
    document.querySelectorAll(".nav-links a").forEach(a =>
      a.addEventListener("click", () => document.body.classList.remove("menu-open")));
  }

  // header border on scroll
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  // 3D tilt on cards
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(card => {
      card.addEventListener("mousemove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  // automation flow: a dot travels the line and lights each step
  document.querySelectorAll(".flow").forEach(flow => {
    const steps = [...flow.querySelectorAll(".flow-step")];
    const dot = flow.querySelector(".flow-line i");
    const fill = flow.querySelector(".flow-line b");
    const vertical = () => window.matchMedia("(max-width: 760px)").matches;
    let t0 = null, running = false;
    const DURATION = 5200;
    function frame(ts) {
      if (!running) return;
      if (t0 === null) t0 = ts;
      const p = ((ts - t0) % DURATION) / DURATION;   // 0..1
      const travel = Math.min(p / 0.8, 1);           // pause at end
      const pct = (travel * 100).toFixed(2) + "%";
      if (vertical()) { dot.style.left = ""; dot.style.top = pct; fill.style.height = pct; fill.style.width = ""; }
      else { dot.style.top = ""; dot.style.left = `calc(${pct} - 5px)`; fill.style.width = pct; fill.style.height = ""; }
      steps.forEach((s, i) => s.classList.toggle("lit", travel >= i / (steps.length - 1) - 0.001));
      requestAnimationFrame(frame);
    }
    if (reduced) { steps.forEach(s => s.classList.add("lit")); fill.style.width = "100%"; return; }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; t0 = null; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) running = false;
    }).observe(flow);
  });

  // chat mock: messages appear one by one, then loop
  document.querySelectorAll(".chat").forEach(chat => {
    const msgs = [...chat.querySelectorAll(".msg")];
    if (reduced) { msgs.forEach(m => m.classList.add("show")); return; }
    let timer = null, i = 0;
    function step() {
      if (i < msgs.length) { msgs[i++].classList.add("show"); timer = setTimeout(step, 1100); }
      else timer = setTimeout(() => { msgs.forEach(m => m.classList.remove("show")); i = 0; timer = setTimeout(step, 700); }, 3500);
    }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) step();
      else if (!e.isIntersecting && timer) { clearTimeout(timer); timer = null; }
    }).observe(chat);
  });

  // contact form: sends through WhatsApp or email (no server needed)
  const form = document.querySelector("#project-form");
  if (form) {
    const err = form.querySelector(".form-error");
    function compose() {
      const d = new FormData(form);
      const name = (d.get("name") || "").trim();
      const msg = (d.get("message") || "").trim();
      if (!name || !msg) { err.textContent = "Please add your name and a short message."; return null; }
      err.textContent = "";
      const services = d.getAll("service");
      const details = [
        d.get("contact") ? `Contact: ${d.get("contact")}` : "",
        d.get("company") ? `Business: ${d.get("company")}` : "",
        services.length ? `Interested in: ${services.join(", ")}` : ""
      ].filter(Boolean);
      const lines = [`Hi Quillhive, I'm ${name}.`, ...details, "", msg];
      return { name, text: lines.join("\n") };
    }
    form.addEventListener("submit", e => {
      e.preventDefault();
      const c = compose(); if (!c) return;
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(c.text)}`, "_blank", "noopener");
    });
    const mailBtn = form.querySelector("[data-send-email]");
    if (mailBtn) mailBtn.addEventListener("click", () => {
      const c = compose(); if (!c) return;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("New project enquiry from " + c.name)}&body=${encodeURIComponent(c.text)}`;
    });
  }

  // footer year
  document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
})();
