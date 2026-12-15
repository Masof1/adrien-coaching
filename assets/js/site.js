/* Adrien Coaching · v3 — comportements communs à toutes les pages */
(() => {
  const WA = "32498792768";
  const wa = t => "https://wa.me/" + WA + "?text=" + encodeURIComponent(t);
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* WhatsApp : chaque lien data-wa reçoit le numéro et son message */
  $$("a[data-wa]").forEach(a => { a.href = wa(a.dataset.wa || "Salut Adrien, je viens de ton site."); a.rel = "noopener"; });

  /* Menu téléphone */
  const menu = $("#menu"), btm = $("#bt-menu");
  if (menu && btm) {
    const ouvre = o => { document.documentElement.classList.toggle("menu-ouvert", o); btm.setAttribute("aria-expanded", o); btm.setAttribute("aria-label", o ? "Fermer le menu" : "Ouvrir le menu"); if (o) menu.querySelector("a").focus(); };
    /* le focus reste dans le menu ouvert (bouton du menu compris) */
    addEventListener("keydown", e => {
      if (e.key !== "Tab" || btm.getAttribute("aria-expanded") !== "true") return;
      const f = [btm, ...menu.querySelectorAll("a")], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      else if (i === -1) { e.preventDefault(); f[0].focus(); }
    });
    btm.addEventListener("click", () => ouvre(btm.getAttribute("aria-expanded") !== "true"));
    addEventListener("keydown", e => { if (e.key === "Escape" && btm.getAttribute("aria-expanded") === "true") { ouvre(false); btm.focus(); } });
  }

  /* Barre du haut : fond plein dès qu'on a défilé */
  const barre = $(".barre");
  if (barre) { const maj = () => barre.classList.toggle("pleine", scrollY > 24); maj(); addEventListener("scroll", maj, { passive: true }); }

  /* Bouton fixe (téléphone) : apparaît après le premier écran, se cache sur le formulaire */
  const fixe = $("#fixe");
  if (fixe) {
    const cible = $(".heros") || $("main > section"), form = $("#form-bilan");
    const etat = { heros: true, form: false };
    const maj = () => fixe.classList.toggle("cache", etat.heros || etat.form);
    new IntersectionObserver(([e]) => { etat.heros = e.isIntersecting; maj(); }, { threshold: 0.15 }).observe(cible);
    if (form) new IntersectionObserver(([e]) => { etat.form = e.isIntersecting; maj(); }).observe(form);
  }

  /* Vidéos : pause si mouvement réduit, bouton pause, lecture à la demande */
  $$("video[data-boucle]").forEach(v => {
    if (reduit) { v.removeAttribute("autoplay"); v.pause(); }
    const b = v.parentElement.querySelector(".pause");
    if (!b) return;
    const maj = () => { b.setAttribute("aria-label", v.paused ? "Lire la vidéo" : "Mettre la vidéo en pause"); b.dataset.etat = v.paused ? "lire" : "pause"; };
    b.addEventListener("click", () => { v.paused ? v.play() : v.pause(); }); v.addEventListener("play", maj); v.addEventListener("pause", maj); maj();
  });
  $$("[data-lire]").forEach(b => b.addEventListener("click", () => {
    const box = b.closest(".video"), v = document.createElement("video");
    v.src = b.dataset.lire; v.controls = true; v.playsInline = true; v.autoplay = true; v.poster = box.querySelector("img").src;
    box.innerHTML = ""; box.appendChild(v); v.focus(); v.play().catch(() => {});
  }));

  /* Formulaire : la demande part sur WhatsApp, déjà écrite */
  const f = $("#form-bilan");
  if (f) {
    const q = new URLSearchParams(location.search).get("offre");
    if (q) { const r = $$("[name=offre]", f).find(x => x.value === q); if (r) r.checked = true; }
    const formule = new URLSearchParams(location.search).get("formule");
    const nettoie = el => el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true") { el.setAttribute("aria-invalid", "false"); $("#e-" + el.id).textContent = ""; } });
    nettoie(f.prenom); nettoie(f.tel);
    f.addEventListener("submit", e => {
      e.preventDefault();
      const p = f.prenom, t = f.tel; let ok = true;
      const err = (el, msg) => { el.setAttribute("aria-invalid", !!msg); $("#e-" + el.id).textContent = msg; if (msg) ok = false; };
      err(p, p.value.trim() ? "" : "Ton prénom, pour qu'Adrien sache qui rappeler.");
      err(t, t.value.replace(/\D/g, "").length >= 9 ? "" : "Il manque des chiffres : un numéro belge ou français, ex. 0470 12 34 56.");
      if (!ok) { $("[aria-invalid=true]", f).focus(); return; }
      const offre = ($("[name=offre]:checked", f) || {}).value || "", obj = ($("[name=obj]:checked", f) || {}).value || "";
      const url = wa(`Salut Adrien, je voudrais demander mon bilan de forme.\nPrénom : ${p.value.trim()}\nTéléphone : ${t.value.trim()}\nCe qui m'intéresse : ${offre}${formule ? " (formule " + formule + ")" : ""}\nObjectif : ${obj}`);
      const w = window.open(url, "_blank"); if (w) w.opener = null; else location.href = url;
      const sec = $("#wa-secours"); if (sec) sec.href = url;
      $("#merci-nom").textContent = ", " + p.value.trim(); f.classList.add("envoye");
      const h = $(".merci h3", f); h.tabIndex = -1; h.focus();
    });
  }

  /* ---------------- Mouvement ---------------- */
  const fin = () => document.documentElement.classList.add("pret");
  if (!window.gsap || reduit) {
    $$("[data-compte]").forEach(el => el.textContent = el.dataset.compte);
    $$(".ex[data-fait]").forEach(e => e.classList.add("fait"));
    fin(); return;
  }
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1 });
  /* téléphone : mouvements plus courts et plus légers (60 images/s sur un téléphone moyen) */
  const tel = matchMedia("(max-width: 980px)").matches;
  const D = tel ? 0.7 : 1, Y = tel ? 16 : 30;

  /* Entrée du héros : une seule séquence orchestrée */
  const h = $(".heros");
  if (h) {
    const tl = gsap.timeline({ delay: 0.08 });
    tl.from($$("h1 .l > span", h), { yPercent: 108, duration: 1.1, stagger: 0.09 })
      .from($$("[data-entre]", h), { y: 22, autoAlpha: 0, duration: 0.9, stagger: 0.07 }, "-=0.75")
      /* les boutons ne sont jamais masqués ni retardés : léger glissement seulement, déjà visibles */
      .from($$(".actions .bt", h), { y: 10, duration: 0.6, stagger: 0.05, clearProps: "transform" }, 0.1)
      /* média : glisse et apparaît (transform + opacité, aucun repeint) */
      .from($$("[data-media]", h), { y: tel ? 24 : 48, autoAlpha: 0, duration: 1.1 * D, ease: "expo.out" }, 0.05)
      .from($$("[data-carte]", h), { y: 40, autoAlpha: 0, rotate: 0, duration: 1 }, "-=0.6")
      .from($$(".rail li", h), { "--s": 0, duration: 0.7, stagger: 0.12, ease: "power3.inOut" }, "-=0.6");
  }
  fin();

  /* Révélations au défilement, par lots */
  /* garde-fou : un bouton d'appel n'est jamais dans un bloc masqué */
  $$("[data-rev]").forEach(el => { if (el.matches(".bt, .actions") || el.querySelector(".bt-acc, .bt-encre, [data-wa]")) el.removeAttribute("data-rev"); });
  ScrollTrigger.batch("[data-rev]", {
    start: "top 88%", once: true,
    onEnter: els => gsap.fromTo(els, { y: Y, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9 * D, stagger: tel ? 0.05 : 0.08, overwrite: true, clearProps: "transform" })
  });
  /* Photos : dévoilées de bas en haut */
  /* (avant : clip-path animé = repeint à chaque image ; maintenant transform + opacité, par lots) */
  /* Photos : fixes, sans zoom ni dévoilement (Mathys, 15/12 ~16 h 25 : « retire les animations […] avec les photos qui zooment ») */
  /* Titres de section : lignes qui montent */
  $$("[data-titre]").forEach(t => gsap.from(t.querySelectorAll(".l > span"), { yPercent: 105, duration: 1, stagger: 0.08, scrollTrigger: { trigger: t, start: "top 86%", once: true } }));
  /* Compteurs */
  $$("[data-compte]").forEach(el => {
    const fin = +el.dataset.compte, o = { v: 0 };
    el.textContent = "0";
    gsap.to(o, { v: fin, duration: 1.6, ease: "power2.out", onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });
  /* Téléphone du programme : séries cochées une à une */
  $$("[data-tel]").forEach(t => {
    const lignes = t.querySelectorAll(".ex"), barre = t.querySelector(".prog i");
    const tl = gsap.timeline({ scrollTrigger: { trigger: t, start: "top 75%", once: true } });
    tl.from(t, { y: tel ? 30 : 60, autoAlpha: 0, duration: 1.2 * D })
      .from(lignes, { x: tel ? 12 : 24, autoAlpha: 0, stagger: 0.09, duration: 0.7 * D }, "-=0.7")
    t.querySelectorAll(".ex[data-fait]").forEach((e, i) => tl.call(() => e.classList.add("fait"), null, i ? "+=0.35" : "-=0.1"));
    tl.from(barre,{ scaleX: 0, transformOrigin: "left", duration: 1.2, ease: "power3.inOut" }, "<");
  });
  /* Profondeur légère des médias (ordinateur seulement) */
  gsap.matchMedia().add("(min-width: 900px) and (hover: hover)", () => {
    $$("[data-para]").forEach(el => gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: el.parentElement, scrub: 0.6 } }));
    /* Liste des offres : l'image suit le curseur */
    const ap = $("#apercu");
    if (ap) {
      const xT = gsap.quickTo(ap, "x", { duration: 0.5, ease: "power3" }), yT = gsap.quickTo(ap, "y", { duration: 0.5, ease: "power3" });
      $$(".offres a").forEach(a => {
        a.addEventListener("pointerenter", () => { ap.querySelector("img").src = a.dataset.img; gsap.to(ap, { autoAlpha: 1, duration: 0.2, ease: "power2.out" }); });
        a.addEventListener("pointerleave", () => gsap.to(ap, { autoAlpha: 0, duration: 0.15, ease: "power2.out" }));
        a.addEventListener("pointermove", e => { xT(e.clientX + 90); yT(e.clientY - 150); });
      });
    }
  });
  /* recalcul une seule fois, quand polices et images sont là */
  addEventListener("load", () => document.fonts.ready.then(() => ScrollTrigger.refresh()));
})();
