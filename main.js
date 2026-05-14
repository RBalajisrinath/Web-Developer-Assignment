// Mangalam HDPE, single vanilla file (no bundler). Wrapped in an IIFE so temp vars don't leak to global scope.
(function () {
  "use strict";

  // Burger menu: toggles .is-open on the header; layout/spacing is all CSS.
  var siteHeader = document.getElementById("siteHeader");
  var navToggle = document.getElementById("navToggle");
  if (navToggle && siteHeader) {
    navToggle.addEventListener("click", function () {
      var open = siteHeader.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  // Hero gallery: 6 slides + matching thumbs. Slides are built here because we're reusing placeholder art.
  var SLIDE_COUNT = 6;

  var slidesRoot = document.getElementById("carouselSlides");
  var thumbsRoot = document.getElementById("carouselThumbs");
  var viewport = document.getElementById("carouselViewport");
  var btnPrev = document.getElementById("carouselPrev");
  var btnNext = document.getElementById("carouselNext");
  var zoomPreview = document.getElementById("zoomPreview");
  var zoomPreviewInner = document.getElementById("zoomPreviewInner");

  var current = 0;
  var slideEls = [];
  var thumbEls = [];

  function phClass(i) {
    // Cycles ph-0 … ph-5 so thumbnails tint-match the big image without six separate classes in CSS.
    return "ph-" + (i % 6);
  }

  var zoomIconSvg =
    '<svg class="media-placeholder__zoom-svg" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.5 14.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var placeholderStackHtml =
    '<div class="media-placeholder__stack">' +
    '<span class="media-placeholder__zoom" aria-hidden="true">' +
    zoomIconSvg +
    "</span>" +
    '<span class="media-placeholder__label">Image placeholder</span>' +
    "</div>";

  function buildCarousel() {
    if (!slidesRoot || !thumbsRoot) return;

    var i;
    for (i = 0; i < SLIDE_COUNT; i++) {
      var slide = document.createElement("div");
      slide.className = "carousel-slide" + (i === 0 ? " is-active" : "");
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "slide");
      slide.setAttribute("aria-label", "Slide " + (i + 1) + " of " + SLIDE_COUNT);

      var inner = document.createElement("div");
      inner.className = "carousel-slide__ph";
      var ph = document.createElement("div");
      ph.className = "media-placeholder " + phClass(i);
      var img = document.createElement("img");
      img.className = "media-placeholder__real";
      img.alt = "";
      img.decoding = "async";
      img.width = 400;
      img.height = 400;
      img.hidden = true;
      ph.appendChild(img);
      ph.insertAdjacentHTML("beforeend", placeholderStackHtml);
      inner.appendChild(ph);
      slide.appendChild(inner);
      slidesRoot.appendChild(slide);
      slideEls.push(slide);

      var tb = document.createElement("button");
      tb.type = "button";
      tb.className = "carousel-thumb" + (i === 0 ? " is-active" : "");
      tb.setAttribute("role", "tab");
      tb.setAttribute("aria-selected", i === 0 ? "true" : "false");
      tb.setAttribute("aria-label", "Show slide " + (i + 1));
      var tph = document.createElement("div");
      tph.className = "carousel-thumb__ph " + phClass(i);
      tb.appendChild(tph);
      tb.addEventListener("click", function (index) {
        return function () {
          goTo(index);
        };
      }(i));
      thumbsRoot.appendChild(tb);
      thumbEls.push(tb);
    }
    syncZoomInner();
  }

  function goTo(index) {
    // Loops both ways so the arrows never hit a dead end.
    if (index < 0) index = SLIDE_COUNT - 1;
    if (index >= SLIDE_COUNT) index = 0;
    current = index;
    var j;
    for (j = 0; j < SLIDE_COUNT; j++) {
      slideEls[j].classList.toggle("is-active", j === current);
      thumbEls[j].classList.toggle("is-active", j === current);
      thumbEls[j].setAttribute("aria-selected", j === current ? "true" : "false");
    }
    clearAllSlidePhZoom();
    clearZoomPreviewBlock();
    syncZoomInner();
  }

  function syncZoomInner() {
    // Floating zoom panel mirrors whichever slide tint is active (ph-*).
    if (!zoomPreviewInner) return;
    zoomPreviewInner.className = "zoom-preview__inner";
    zoomPreviewInner.innerHTML =
      '<div class="zoom-preview__zoomblock ' + phClass(current) + '">' + placeholderStackHtml + "</div>";
  }

  function next() {
    goTo(current + 1);
  }

  function prev() {
    goTo(current - 1);
  }

  if (btnPrev) btnPrev.addEventListener("click", prev);
  if (btnNext) btnNext.addEventListener("click", next);

  // Left/right arrows: ignored while a modal is focused so we don't steal keys from the dialog.
  document.addEventListener("keydown", function (e) {
    if (
      !viewport ||
      (document.activeElement &&
        document.activeElement.closest &&
        document.activeElement.closest(".modal"))
    ) {
      return;
    }
    if (e.key === "ArrowLeft") {
      prev();
    } else if (e.key === "ArrowRight") {
      next();
    }
  });

  // Desktop-only hover zoom (phones/tablets with coarse pointers bail out via matchMedia).
  var zoomOn = false;

  function setZoomPreview(on) {
    zoomOn = on;
    if (!zoomPreview || !viewport) return;
    if (window.matchMedia("(hover: none)").matches) return;
    zoomPreview.classList.toggle("is-on", on);
    zoomPreview.setAttribute("aria-hidden", on ? "false" : "true");
    viewport.classList.toggle("is-zooming", on);
  }

  var ZOOM_SCALE_PREVIEW = 2.35;
  var ZOOM_SCALE_MAIN = 1.12;

  function getActiveSlidePh() {
    var slide = slideEls[current];
    return slide ? slide.querySelector(".carousel-slide__ph") : null;
  }

  function clearAllSlidePhZoom() {
    slideEls.forEach(function (s) {
      var ph = s.querySelector(".carousel-slide__ph");
      if (ph) {
        ph.style.transformOrigin = "";
        ph.style.transform = "";
      }
    });
  }

  function clearZoomPreviewBlock() {
    var zb = zoomPreviewInner ? zoomPreviewInner.querySelector(".zoom-preview__zoomblock") : null;
    if (zb) {
      zb.style.transformOrigin = "";
      zb.style.transform = "";
    }
  }

  function updateZoomPan(e) {
    if (!zoomOn || !viewport) return;
    if (window.matchMedia("(hover: none)").matches) return;
    var rect = viewport.getBoundingClientRect();
    var x = (e.clientX - rect.left) / rect.width;
    var y = (e.clientY - rect.top) / rect.height;
    // Tiny inset from 0% / 100% stops transform-origin sitting on the edge and looking jumpy.
    x = Math.min(0.995, Math.max(0.005, x));
    y = Math.min(0.995, Math.max(0.005, y));
    var ox = x * 100 + "% " + y * 100 + "%";
    var zb = zoomPreviewInner ? zoomPreviewInner.querySelector(".zoom-preview__zoomblock") : null;
    if (zb) {
      zb.style.transformOrigin = ox;
      zb.style.transform = "scale(" + ZOOM_SCALE_PREVIEW + ")";
    }
    var phEl = getActiveSlidePh();
    if (phEl) {
      phEl.style.transformOrigin = ox;
      phEl.style.transform = "scale(" + ZOOM_SCALE_MAIN + ")";
    }
  }

  if (viewport && zoomPreview) {
    viewport.addEventListener("mouseenter", function (e) {
      setZoomPreview(true);
      updateZoomPan(e);
    });
    viewport.addEventListener("mouseleave", function () {
      setZoomPreview(false);
      clearZoomPreviewBlock();
      clearAllSlidePhZoom();
    });
    viewport.addEventListener("mousemove", function (e) {
      if (!zoomOn) return;
      updateZoomPan(e);
    });
  }

  buildCarousel();

  // FAQ accordion. Copy lives in faqData so you can edit text without touching the HTML skeleton.
  var faqData = [
    {
      q: "What is the purpose of a laser cutter for sheet metal?",
      a: "It is designed to cut various types of sheet metal with precision, allowing for intricate designs and shapes that are essential in manufacturing processes."
    },
    {
      q: "What are the benefits of using aluminum tubing in manufacturing?",
      a: "Aluminum tubing offers a strong strength-to-weight ratio, corrosion resistance, and good thermal and electrical conductivity—supporting lightweight, durable assemblies."
    },
    {
      q: "How is aluminum tubing produced?",
      a: "Common processes include extrusion and drawing from billet or hollow stock, with controlled wall thickness, temper, and straightness to meet specification."
    },
    {
      q: "What are the common applications of aluminum tubing?",
      a: "Typical applications include aerospace structures, automotive fluid lines, heat exchangers, conveyor systems, and architectural components."
    },
    {
      q: "Can aluminum tubing be customized?",
      a: "Yes. Alloy grade, diameter, wall thickness, length, and secondary operations can be tailored to your drawings and end-use requirements."
    }
  ];

  var faqRoot = document.getElementById("faqAccordion");
  if (faqRoot) {
    faqData.forEach(function (item, idx) {
      var wrap = document.createElement("div");
      wrap.className = "accordion-item" + (idx === 0 ? " is-open" : "");

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "accordion-trigger";
      btn.setAttribute("aria-expanded", idx === 0 ? "true" : "false");
      btn.innerHTML =
        "<span>" +
        item.q +
        "</span><span class=\"accordion-trigger__icon\" aria-hidden=\"true\">" +
        (idx === 0 ? "↑" : "⌄") +
        "</span>";

      var panel = document.createElement("div");
      panel.className = "accordion-panel";
      var inner = document.createElement("div");
      inner.className = "accordion-panel__inner";
      inner.textContent = item.a;
      panel.appendChild(inner);

      btn.addEventListener("click", function () {
        var open = !wrap.classList.contains("is-open");
        // Collapse everyone first (simplest way to guarantee a single open panel).
        faqRoot.querySelectorAll(".accordion-item").forEach(function (el) {
          el.classList.remove("is-open");
          var t = el.querySelector(".accordion-trigger");
          var ic = el.querySelector(".accordion-trigger__icon");
          var p = el.querySelector(".accordion-panel");
          if (t) t.setAttribute("aria-expanded", "false");
          if (ic) ic.textContent = "⌄";
          if (p) p.style.maxHeight = "0px";
        });
        if (open) {
          wrap.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
          btn.querySelector(".accordion-trigger__icon").textContent = "↑";
          // max-height transition wants a real pixel value; +24 is a little breathing room below the answer.
          panel.style.maxHeight = inner.scrollHeight + 24 + "px";
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(panel);
      faqRoot.appendChild(wrap);

      if (idx === 0) {
        panel.style.maxHeight = inner.scrollHeight + 24 + "px";
      }
    });
  }

  // Manufacturing steps: tab buttons + panels are built from this array (beats eight static panels).
  var tabData = [
    {
      id: "raw",
      label: "Raw Material",
      title: "High-Grade Raw Material Selection",
      body: [
        "Vacuum sizing tanks ensure precise outer diameter while internal pressure maintains perfect roundness and wall thickness uniformity."
      ],
      bullets: ["PE100 grade material", "Optimal molecular weight distribution"]
    },
    {
      id: "extrusion",
      label: "Extrusion",
      title: "Controlled extrusion and dimensional stability",
      body: [
        "Barrier screw geometry and gravimetric feeding keep wall thickness within tight tolerance bands.",
        "Online OD, ovality, and cut-length checks trigger automatic segregation if limits are exceeded."
      ],
      bullets: ["Closed-loop thickness control", "Laser micrometer sampling"]
    },
    {
      id: "cooling",
      label: "Cooling",
      title: "Graduated cooling and stress relief",
      body: [
        "Vacuum calibration and spray tanks remove heat uniformly to minimise residual stress and ovality.",
        "Cooling curves are tuned per diameter to protect long-term hydrostatic strength."
      ],
      bullets: ["Profile cooling zones matched to wall thickness", "Marking and batch coding before coiling"]
    },
    {
      id: "sizing",
      label: "Sizing",
      title: "Sizing and calibration",
      body: [
        "Sizing sleeves and vacuum tanks lock in final OD and roundness before downstream cooling completes.",
        "Automated gauging logs support batch release and customer inspection test plans."
      ],
      bullets: ["Vacuum calibration tables", "Continuous profile scanning"]
    },
    {
      id: "qc",
      label: "Quality Control",
      title: "Validation before dispatch",
      body: [
        "Destructive and non-destructive tests are scheduled per standard and customer ITP requirements.",
        "Digital dossiers bundle MTCs, fusion coupons where applicable, and inspection reports."
      ],
      bullets: ["Hydrostatic and reversion testing", "Document pack aligned to your QA format"]
    },
    {
      id: "marking",
      label: "Marking",
      title: "Marking and traceability",
      body: [
        "Laser or inkjet marking applies standards-required text, batch codes, and manufacturing dates.",
        "Codes are verified against ERP batch records before reels leave the line."
      ],
      bullets: ["ISO-compliant marking layout", "Readable contrast on black PE surfaces"]
    },
    {
      id: "cutting",
      label: "Cutting",
      title: "Cutting to length",
      body: [
        "Fly-knife or planetary cutters deliver square ends suitable for field fusion equipment.",
        "Length tolerances are checked against customer cut schedules and shipping manifests."
      ],
      bullets: ["Burr-free end preparation", "Automatic length sorting"]
    },
    {
      id: "packaging",
      label: "Packaging",
      title: "Packaging and dispatch",
      body: [
        "Coils and sticks are wrapped, strapped, and labelled for lifting points agreed with logistics.",
        "Export-ready crating and VCI options are available for coastal and overseas projects."
      ],
      bullets: ["Coil stability for road transport", "Damage-resistant end caps"]
    }
  ];

  var tabsRoot = document.querySelector("[data-tabs]");
  if (tabsRoot) {
    var list = tabsRoot.querySelector(".tabs__list");
    var panels = tabsRoot.querySelector(".tabs__panels");
    tabData.forEach(function (tab, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tabs__btn" + (i === 0 ? " is-active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      b.dataset.tab = tab.id;
      b.textContent = tab.label;
      list.appendChild(b);

      var p = document.createElement("div");
      p.className = "tabs__panel" + (i === 0 ? " is-active" : "");
      p.setAttribute("role", "tabpanel");
      p.dataset.panel = tab.id;
      var grid = document.createElement("div");
      grid.className = "tabs__grid";
      var textCol = document.createElement("div");
      textCol.innerHTML =
        "<h3>" +
        tab.title +
        "</h3>" +
        tab.body.map(function (para) {
          return "<p>" + para + "</p>";
        }).join("") +
        "<ul>" +
        tab.bullets.map(function (li) {
          return "<li>" + li + "</li>";
        }).join("") +
        "</ul>";
      var imgCol = document.createElement("div");
      imgCol.className = "tab-image";
      var ph = document.createElement("div");
      ph.className = "tab-image__ph " + phClass(i);
      imgCol.appendChild(ph);
      grid.appendChild(textCol);
      grid.appendChild(imgCol);
      p.appendChild(grid);
      panels.appendChild(p);

      b.addEventListener("click", function () {
        tabsRoot.querySelectorAll(".tabs__btn").forEach(function (x) {
          x.classList.remove("is-active");
          x.setAttribute("aria-selected", "false");
        });
        tabsRoot.querySelectorAll(".tabs__panel").forEach(function (x) {
          x.classList.remove("is-active");
        });
        b.classList.add("is-active");
        b.setAttribute("aria-selected", "true");
        p.classList.add("is-active");
      });
    });
  }

  // Testimonial strip: translate is based on card width, so we recalc on resize.
  var tItems = [
    {
      title: "Revolutionized our FIBC production efficiency!",
      text:
        "Meera Industries' TFO machines have revolutionized our FIBC production efficiency. Precision engineering delivers the consistent yarn strength critical for our bulk container applications.",
      name: "Johann Mueller",
      role: "Production Director"
    },
    {
      title: "Excellent support for specialized applications.",
      text:
        "The durability and performance of Meera's fishnet processing equipment has significantly improved our marine product quality. Excellent support for specialized applications.",
      name: "Carlos Mendoza",
      role: "Operations Manager"
    },
    {
      title: "Excellent support for specialized applications.",
      text:
        "The durability and performance of Meera's fishnet processing equipment has significantly improved our marine product quality. Excellent support for specialized applications.",
      name: "Carlos Mendoza",
      role: "Operations Manager"
    },
    {
      title: "Provides the exact specifications we need!",
      text:
        "For our technical textile applications, Meera's specialized machinery provides the exact specifications we need. Their understanding of automotive textile requirements is exceptional.",
      name: "Rajesh Kumar",
      role: "Manufacturing Head"
    }
  ];

  var tTrack = document.getElementById("testimonialTrack");
  var tIndex = 0;

  function buildTestimonials() {
    if (!tTrack) return;
    tItems.forEach(function (it) {
      var card = document.createElement("article");
      card.className = "t-card";
      card.innerHTML =
        "<div class=\"t-card__quote\" aria-hidden=\"true\">“</div>" +
        "<h3>" +
        it.title +
        "</h3>" +
        "<p>" +
        it.text +
        "</p>" +
        "<div class=\"t-card__foot\">" +
        "<div class=\"t-card__avatar\" aria-hidden=\"true\"></div>" +
        "<div><div class=\"t-card__name\">" +
        it.name +
        "</div><div class=\"t-card__role\">" +
        it.role +
        "</div></div></div>";
      tTrack.appendChild(card);
    });
  }

  function updateTCarousel() {
    if (!tTrack) return;
    var card = tTrack.querySelector(".t-card");
    var gap = 16;
    // Fallback width keeps things from breaking if the track is empty for a beat.
    var w = card ? card.offsetWidth + gap : 320;
    tTrack.style.transform = "translateX(" + -tIndex * w + "px)";
  }

  buildTestimonials();
  window.addEventListener("resize", updateTCarousel);

  document.querySelectorAll("[data-tdir]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var dir = parseInt(btn.getAttribute("data-tdir"), 10) || 1;
      var max = tItems.length - 1;
      tIndex += dir;
      if (tIndex < 0) tIndex = max;
      if (tIndex > max) tIndex = 0;
      updateTCarousel();
    });
  });

  updateTCarousel();

  // Application cards sit in a horizontal scroller; arrows nudge it by a fixed chunk (~one card).
  var appsWrap = document.querySelector(".apps-strip__wrap");
  var appsPrev = document.getElementById("appsPrev");
  var appsNext = document.getElementById("appsNext");

  function appsScrollBy(delta) {
    if (!appsWrap) return;
    appsWrap.scrollBy({ left: delta, behavior: "smooth" });
  }

  if (appsPrev) {
    appsPrev.addEventListener("click", function () {
      appsScrollBy(-280);
    });
  }
  if (appsNext) {
    appsNext.addEventListener("click", function () {
      appsScrollBy(280);
    });
  }

  // Single dimmed backdrop; we just show/hide whichever dialog is needed and freeze body scroll underneath.
  var modalRoot = document.getElementById("modalRoot");
  var modalCatalogue = document.getElementById("modalCatalogue");
  var modalQuote = document.getElementById("modalQuote");

  function openModal(which) {
    if (!modalRoot) return;
    modalRoot.hidden = false;
    document.body.style.overflow = "hidden";
    if (which === "catalogue" && modalCatalogue) {
      modalCatalogue.hidden = false;
      modalQuote.hidden = true;
    } else if (which === "quote" && modalQuote) {
      modalQuote.hidden = false;
      modalCatalogue.hidden = true;
    }
  }

  function closeModals() {
    if (!modalRoot) return;
    modalRoot.hidden = true;
    if (modalCatalogue) modalCatalogue.hidden = true;
    if (modalQuote) modalQuote.hidden = true;
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-open-modal]").forEach(function (el) {
    el.addEventListener("click", function () {
      openModal(el.getAttribute("data-open-modal"));
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (el) {
    el.addEventListener("click", closeModals);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModals(); // same pattern as most overlay UIs
  });

  // Demo only: wire your POST endpoint here later.
  ["formCatalogue", "formQuote", "inlineQuoteForm", "newsletterForm"].forEach(function (id) {
    var f = document.getElementById(id);
    if (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        closeModals();
        window.alert("Thanks - this is a static demo. Hook up your form handler when you wire the backend.");
      });
    }
  });
})();
