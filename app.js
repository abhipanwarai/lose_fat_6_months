/* ==========================================================================
   LOSE FAT IN 6 MONTHS — Interactive Application Logic
   Drives both index.html (sales landing page) and guide.html (full website).
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.PRODUCT_CONFIG || { priceFormatted: "$3.99", title: "Lose Fat in 6 Months", checkoutUrl: "", coachName: "Your Coach" };
  const DATA = window.GUIDE_DATA || {};
  const STORAGE_KEY = "lf6m_snapshot_v1";

  function safeHttpsUrl(raw) {
    if (typeof raw !== "string" || !raw.trim()) return "";
    try {
      const parsed = new URL(raw.trim());
      return parsed.protocol === "https:" ? parsed.href : "";
    } catch (_) {
      return "";
    }
  }

  function safeNum(val, min, max, fallback) {
    const n = Number(val);
    return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ------------------------------------------------------------------------
     1. Hydrate Price & Config Labels everywhere
     ------------------------------------------------------------------------ */
  function hydrateConfig() {
    document.querySelectorAll("[data-cfg-price]").forEach((el) => {
      el.textContent = CFG.priceFormatted;
    });
    document.querySelectorAll("[data-cfg-coach]").forEach((el) => {
      el.textContent = CFG.coachName;
    });
  }

  /* ------------------------------------------------------------------------
     2. Sticky Nav + Mobile Drawer
     ------------------------------------------------------------------------ */
  function initNav() {
    const nav = document.querySelector(".site-nav");
    const toggle = document.querySelector(".nav-toggle");
    const menu = document.querySelector(".mobile-menu");

    if (nav) {
      const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (toggle && menu) {
      const setOpen = (open) => {
        menu.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
      };
      toggle.addEventListener("click", () => setOpen(!menu.classList.contains("is-open")));
      menu.querySelectorAll("a, button").forEach((el) => el.addEventListener("click", () => setOpen(false)));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("is-open")) setOpen(false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Reveal Observer + Multi-Plane Hero Depth & 26-Week Journey Rail
     ------------------------------------------------------------------------ */
  function initMotionAndRail() {
    const reveals = document.querySelectorAll("[data-reveal]");
    if (reveals.length) {
      if (prefersReduced() || !("IntersectionObserver" in window)) {
        reveals.forEach((el) => el.classList.add("is-in"));
      } else {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          });
        }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
        reveals.forEach((el) => io.observe(el));
      }
    }

    const hero = document.querySelector(".hero");
    const rings = document.querySelector(".hero-rings");
    const watermark = document.querySelector(".hero-watermark");
    const bookWrap = document.querySelector(".hero-book-wrap");
    const chipTop = document.querySelector(".hero-chip--top");
    const chipBottom = document.querySelector(".hero-chip--bottom");

    const topProgressFill = document.querySelector(".top-progress__fill");

    let ticking = false;
    function updateScroll() {
      ticking = false;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const docMax = Math.max(document.documentElement.scrollHeight - vh, 1);
      const docP = Math.min(Math.max(y / docMax, 0), 1);

      if (hero && !prefersReduced()) {
        const hp = Math.min(Math.max(y / Math.max(hero.offsetHeight, 1), 0), 1.2);
        if (rings) rings.style.transform = `translate3d(0, calc(-50% + ${hp * 68}px), 0) scale(${1 + hp * 0.06})`;
        if (watermark) watermark.style.transform = `translate3d(-50%, ${hp * -42}px, 0)`;
        if (bookWrap) bookWrap.style.transform = `translate3d(0, ${hp * -26}px, 0) scale(${1 - hp * 0.04})`;
        if (chipTop) chipTop.style.transform = `translate3d(0, ${hp * -54}px, 0)`;
        if (chipBottom) chipBottom.style.transform = `translate3d(0, ${hp * 36}px, 0)`;
      }

      if (topProgressFill) {
        topProgressFill.style.transform = `scaleX(${docP})`;
      }
    }

    const requestTick = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScroll);
      }
    };
    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", requestTick, { passive: true });
    updateScroll();

    // Gentle additive pointer depth on desktop only (never locks cursor)
    if (hero && bookWrap && finePointer() && !prefersReduced()) {
      hero.addEventListener("pointermove", (e) => {
        const rect = hero.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        bookWrap.style.rotate = `${ny * -2.2}deg`;
        if (chipTop) chipTop.style.marginLeft = `${nx * -12}px`;
        if (chipBottom) chipBottom.style.marginLeft = `${nx * 14}px`;
      }, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     4. Checkout Modal (honest preview until checkoutUrl is configured)
     ------------------------------------------------------------------------ */
  function initCheckoutModal() {
    const backdrop = document.getElementById("checkout-modal");
    if (!backdrop) return;

    const closeBtn = backdrop.querySelector(".modal-close");
    const savedBox = backdrop.querySelector(".modal-saved-target");
    const actionBtn = backdrop.querySelector("[data-modal-proceed]");
    const setupNote = backdrop.querySelector(".modal-setup-note");
    let lastTrigger = null;

    function openModal(trigger) {
      const safeCheckout = safeHttpsUrl(CFG.checkoutUrl);
      if (safeCheckout) {
        window.open(safeCheckout, "_blank", "noopener,noreferrer");
        return;
      }
      lastTrigger = trigger || document.activeElement;

      // Carry forward user's calculated targets safely using validated numbers
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        const target = saved ? safeNum(saved.target, 800, 8000, 0) : 0;
        const pLow = saved ? safeNum(saved.proteinLow, 20, 400, 0) : 0;
        const pHigh = saved ? safeNum(saved.proteinHigh, 20, 500, 0) : 0;
        if (target && savedBox) {
          savedBox.textContent = "";
          const strong = document.createElement("strong");
          strong.textContent = "Your saved starting target: ";
          savedBox.appendChild(strong);
          savedBox.appendChild(document.createTextNode(`${target.toLocaleString()} kcal/day and ${pLow} to ${pHigh} g protein (Mifflin-St Jeor, Chapters 3 & 4).`));
          savedBox.classList.add("is-visible");
        } else if (savedBox) {
          savedBox.classList.remove("is-visible");
        }
      } catch (_) {}

      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    }

    document.querySelectorAll("[data-buy]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openModal(btn);
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && backdrop.classList.contains("is-open")) closeModal();
    });

    if (actionBtn) {
      actionBtn.addEventListener("click", () => {
        const safeCheckout = safeHttpsUrl(CFG.checkoutUrl);
        if (safeCheckout) {
          window.open(safeCheckout, "_blank", "noopener,noreferrer");
        } else if (setupNote) {
          setupNote.scrollIntoView({ behavior: "smooth", block: "nearest" });
          setupNote.style.boxShadow = "0 0 0 2px #F08220";
          setTimeout(() => { setupNote.style.boxShadow = ""; }, 1600);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Interactive 26-Week Roadmap Tabs
     ------------------------------------------------------------------------ */
  function initRoadmap() {
    const tabWrap = document.getElementById("roadmap-tabs");
    const panel = document.getElementById("roadmap-panel");
    if (!tabWrap || !panel || !DATA.roadmap) return;

    function render(monthIdx) {
      const m = DATA.roadmap[monthIdx];
      tabWrap.querySelectorAll(".rm-tab").forEach((b, i) => {
        b.classList.toggle("is-active", i === monthIdx);
        b.setAttribute("aria-selected", String(i === monthIdx));
      });
      panel.innerHTML = `
        <div>
          <span class="kicker">Month ${m.month} (${m.weeks})</span>
          <h3>${m.phase}</h3>
          <p style="color: var(--ink-soft); font-size: 1.02rem;">${m.tagline}</p>
          <div class="rm-specs">
            <div class="rm-spec"><strong>Calories</strong><span>${m.calories}</span></div>
            <div class="rm-spec"><strong>Protein</strong><span>${m.protein}</span></div>
            <div class="rm-spec"><strong>Daily Steps</strong><span>${m.steps}</span></div>
            <div class="rm-spec"><strong>Training</strong><span>${m.training}</span></div>
          </div>
        </div>
        <div>
          <h4 style="font-size: 1.02rem; margin-bottom: 10px;">Habits to lock in</h4>
          <ul class="rm-habits">
            ${m.habits.map((h) => `<li><span class="rm-check" aria-hidden="true">&#10003;</span><span>${h}</span></li>`).join("")}
          </ul>
          <div class="coach-note"><strong>Coach's note:</strong> ${m.note}</div>
        </div>
      `;
    }

    tabWrap.innerHTML = DATA.roadmap.map((m, i) => `
      <button type="button" class="rm-tab${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-rm="${i}">
        <span class="rm-month">Month ${m.month}</span>
        <span class="rm-phase">${m.phase}</span>
        <span class="rm-weeks">${m.weeks}</span>
      </button>
    `).join("");

    tabWrap.querySelectorAll(".rm-tab").forEach((btn) => {
      btn.addEventListener("click", () => render(Number(btn.dataset.rm)));
    });
    render(0);
  }

  /* ------------------------------------------------------------------------
     6. Mifflin-St Jeor Calculator (Exact PDF Formulas, Chapters 2, 3 & 4)
     ------------------------------------------------------------------------ */
  function initCalculator() {
    const form = document.getElementById("bmr-form");
    if (!form) return;
    form.addEventListener("submit", (e) => e.preventDefault());

    const outTarget = document.getElementById("calc-target");
    const outBmr = document.getElementById("calc-bmr");
    const outTdee = document.getElementById("calc-tdee");
    const outProtein = document.getElementById("calc-protein");
    const outRange = document.getElementById("calc-range");
    const outPlan = document.getElementById("calc-plan-match");
    const floorWarn = document.getElementById("calc-floor-warn");
    const outWhtr = document.getElementById("calc-whtr");
    const applyBtn = document.getElementById("calc-apply-btn");

    let sex = "women";
    let lastSaved = null;

    form.querySelectorAll("[data-sex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sex = btn.dataset.sex;
        form.querySelectorAll("[data-sex]").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        compute();
      });
    });

    function matchMealAdjustment(kcal) {
      if (kcal < 1550) return "About 1,400 kcal: remove afternoon snack carbs (keep protein) and trim starch by a third at lunch and dinner.";
      if (kcal <= 1830) return "1,650 to 1,800 kcal: follow the 7-day Omnivore or Vegetarian meal plans as written.";
      if (kcal <= 2000) return "About 1,900 kcal: add 1 slice bread or tortilla, 1 fruit, and 20 g almonds.";
      if (kcal <= 2200) return "About 2,100 kcal: add 1 cup rice/pasta, 1 cup beans/lentils, 1 fruit, and 20 g almonds.";
      return "About 2,300 kcal: use the 2,100 kcal additions plus 1 tbsp peanut butter and a glass of milk.";
    }

    function compute() {
      const age = Math.max(18, Number(document.getElementById("c-age").value) || 30);
      const height = Math.max(120, Number(document.getElementById("c-height").value) || 165);
      const weight = Math.max(35, Number(document.getElementById("c-weight").value) || 75);
      const goalW = Math.max(35, Number(document.getElementById("c-goal").value) || Math.round(weight * 0.88));
      const waist = Number(document.getElementById("c-waist")?.value) || 0;
      const mult = Number(document.getElementById("c-activity").value) || 1.375;
      const deficitPct = Number(document.getElementById("c-deficit").value) || 0.2;

      // Exact Mifflin-St Jeor equation from Chapter 3, p. 14
      const bmr = Math.round((10 * weight) + (6.25 * height) - (5 * age) + (sex === "men" ? 5 : -161));
      const tdee = Math.round(bmr * mult);
      const rawTarget = Math.round((tdee * (1 - deficitPct)) / 10) * 10;
      const floor = sex === "men" ? 1500 : 1200;
      const hitFloor = rawTarget < floor;
      const target = Math.max(rawTarget, floor);

      // Protein target from Chapter 4, p. 17 (1.6 to 2.0 g per kg of goal weight)
      const proteinLow = Math.round(goalW * 1.6);
      const proteinHigh = Math.round(goalW * 2.0);

      // Illustrative 6-month loss rate (0.5 to 1% body weight per week, p. 8)
      const dailyDeficit = Math.max(tdee - target, 0);
      const weeklyKg = (dailyDeficit * 7) / 7700;
      const sixMoLow = Math.max(2, Math.round(weeklyKg * 22));
      const sixMoHigh = Math.max(sixMoLow + 1, Math.round(weeklyKg * 25));

      if (outTarget) outTarget.textContent = target.toLocaleString();
      if (outBmr) outBmr.textContent = `${bmr.toLocaleString()} kcal`;
      if (outTdee) outTdee.textContent = `${tdee.toLocaleString()} kcal`;
      if (outProtein) outProtein.textContent = `${proteinLow} to ${proteinHigh} g`;
      if (outRange) outRange.textContent = `~${sixMoLow} to ${sixMoHigh} kg`;
      if (outPlan) {
        outPlan.textContent = "";
        const label = document.createElement("strong");
        label.textContent = "Chapter 7 meal match: ";
        outPlan.appendChild(label);
        outPlan.appendChild(document.createTextNode(matchMealAdjustment(target)));
      }
      if (floorWarn) {
        floorWarn.classList.toggle("is-visible", hitFloor);
        floorWarn.textContent = `Safety floor applied (p. 15): adult ${sex === "men" ? "men should not go below about 1,500 kcal" : "women should not go below about 1,200 kcal"} without medical supervision.`;
      }
      if (outWhtr) {
        if (waist > 40) {
          const ratio = (waist / height).toFixed(2);
          outWhtr.textContent = `${ratio} (${Number(ratio) < 0.5 ? "under 0.5 target" : "aim below 0.5"})`;
        } else {
          outWhtr.textContent = "Enter waist (cm)";
        }
      }

      lastSaved = { sex, age, height, weight, goalW, bmr, tdee, target, proteinLow, proteinHigh, note: matchMealAdjustment(target) };
    }

    form.querySelectorAll("input, select").forEach((el) => el.addEventListener("input", compute));
    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        if (!lastSaved) return;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lastSaved)); } catch (_) {}
        applyBtn.textContent = "Target saved to your plan";
        setTimeout(() => { applyBtn.textContent = "Save target for checkout"; }, 2200);
        const mealHint = document.getElementById("meal-personal-hint");
        if (mealHint) {
          mealHint.textContent = "";
          const strong = document.createElement("strong");
          strong.textContent = `Your saved target (${lastSaved.target.toLocaleString()} kcal, ${lastSaved.proteinLow} to ${lastSaved.proteinHigh} g protein): `;
          mealHint.appendChild(strong);
          mealHint.appendChild(document.createTextNode(lastSaved.note));
          mealHint.style.display = "block";
        }
      });
    }

    compute();
  }

  /* ------------------------------------------------------------------------
     7. Meal Plan Switcher (Omnivore / Vegetarian, Days 1 to 7)
     ------------------------------------------------------------------------ */
  function initMealPlans() {
    const root = document.getElementById("meal-explorer");
    if (!root || !DATA.mealPlans) return;

    const dietBtns = root.querySelectorAll("[data-diet]");
    const dayStrip = root.querySelector(".day-strip");
    const summaryEl = root.querySelector(".macro-summary");
    const tbody = root.querySelector("tbody");
    const photoEl = document.getElementById("meal-photo");

    let diet = "omnivore";
    let dayIdx = 0;

    function render() {
      const days = DATA.mealPlans[diet];
      const d = days[dayIdx];
      dietBtns.forEach((b) => {
        b.classList.toggle("is-active", b.dataset.diet === diet);
        b.setAttribute("aria-pressed", String(b.dataset.diet === diet));
      });

      if (photoEl) {
        photoEl.src = diet === "omnivore" ? "assets/meal-plate.jpg" : "assets/veg-meal.jpg";
        photoEl.alt = diet === "omnivore"
          ? "Balanced omnivore plate method meal with grilled chicken, white rice, broccoli, Greek yogurt with berries, lemon water, and kitchen scale."
          : "Balanced vegetarian high-protein meal with golden lentil dal, rice, roasted tofu, vegetables, Greek yogurt with almonds and berries, and salad.";
      }

      if (dayStrip) {
        dayStrip.innerHTML = days.map((item, i) => `
          <button type="button" class="day-btn${i === dayIdx ? " is-active" : ""}" data-day="${i}">Day ${item.day}</button>
        `).join("");
        dayStrip.querySelectorAll("[data-day]").forEach((btn) => {
          btn.addEventListener("click", () => {
            dayIdx = Number(btn.dataset.day);
            render();
          });
        });
      }

      if (summaryEl) {
        summaryEl.innerHTML = `
          <div><span>Daily Calories</span><strong class="nums">${d.kcal.toLocaleString()} kcal</strong></div>
          <div><span>Protein</span><strong class="nums">${d.protein} g</strong></div>
          <div><span>Carbs</span><strong class="nums">${d.carbs} g</strong></div>
          <div><span>Fat</span><strong class="nums">${d.fat} g</strong></div>
        `;
      }

      if (tbody) {
        tbody.innerHTML = d.meals.map((m) => `
          <tr>
            <td><strong>${m.slot}</strong></td>
            <td>${m.food}</td>
            <td class="nums">${m.kcal}</td>
            <td class="nums">${m.protein} g</td>
          </tr>
        `).join("");
      }
    }

    dietBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        diet = btn.dataset.diet;
        render();
      });
    });

    render();
  }

  /* ------------------------------------------------------------------------
     8. Accordions (FAQ)
     ------------------------------------------------------------------------ */
  function initAccordions() {
    document.querySelectorAll(".acc-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".acc-item");
        const isOpen = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. Guide Page Dynamic Explorers (TOC, Workouts, Foods, Exercises)
     ------------------------------------------------------------------------ */
  function initGuidePage() {
    // Table of Contents
    const tocRoot = document.getElementById("toc-grid");
    if (tocRoot && DATA.parts) {
      tocRoot.innerHTML = DATA.parts.map((part) => `
        <article class="part-card" data-reveal>
          <div class="part-card-head">
            <h3>${part.name}</h3>
            <span>${part.chapters} &bull; ${part.pages}</span>
          </div>
          <p style="font-size: 0.9rem; color: var(--ink-soft); margin-bottom: 14px;">${part.summary}</p>
          <ul class="toc-list">
            ${part.items.map((it) => `
              <li class="toc-item">
                <span class="toc-num">${it.num}</span>
                <div><strong>${it.title}</strong><small>${it.desc}</small></div>
                <span class="toc-page nums">p. ${it.page}</span>
              </li>
            `).join("")}
          </ul>
        </article>
      `).join("");
    }

    // Workout Browser
    const wkRoot = document.getElementById("workout-explorer");
    if (wkRoot && DATA.workouts) {
      let path = "home";
      let phaseIdx = 0;
      const pathBtns = wkRoot.querySelectorAll("[data-wpath]");
      const phaseStrip = document.getElementById("wk-phases");
      const content = document.getElementById("wk-content");

      function renderWk() {
        const phases = DATA.workouts[path];
        const ph = phases[phaseIdx];
        pathBtns.forEach((b) => {
          b.classList.toggle("is-active", b.dataset.wpath === path);
          b.setAttribute("aria-pressed", String(b.dataset.wpath === path));
        });
        phaseStrip.innerHTML = phases.map((p, i) => `
          <button type="button" class="day-btn${i === phaseIdx ? " is-active" : ""}" data-wphase="${i}">${p.phase}</button>
        `).join("");
        phaseStrip.querySelectorAll("[data-wphase]").forEach((b) => {
          b.addEventListener("click", () => { phaseIdx = Number(b.dataset.wphase); renderWk(); });
        });

        content.innerHTML = `
          <div style="margin-bottom: 18px;">
            <p style="color: var(--ink-soft); font-size: 0.95rem;"><strong>${ph.weeks}:</strong> ${ph.schedule}. Equipment: ${ph.equipment}.</p>
          </div>
          <div style="display: grid; gap: 20px;">
            ${ph.sessions.map((s) => `
              <div class="data-table-wrap">
                <div style="padding: 12px 16px; background: var(--mint-soft); font-family: var(--font-display); font-weight: 800; color: var(--teal-brand);">${s.name}</div>
                <table class="data-table">
                  <thead><tr><th>Exercise / Tool</th><th>Sets x Reps</th><th>Rest</th><th>Coaching Note</th></tr></thead>
                  <tbody>
                    ${s.rows.map((r) => `<tr><td><strong>${r[0]}</strong></td><td class="nums">${r[1]}</td><td class="nums">${r[2]}</td><td>${r[3]}</td></tr>`).join("")}
                  </tbody>
                </table>
              </div>
            `).join("")}
          </div>
        `;
      }

      pathBtns.forEach((b) => {
        b.addEventListener("click", () => { path = b.dataset.wpath; phaseIdx = 0; renderWk(); });
      });
      renderWk();
    }

    // Searchable Global Food Guide
    const foodBody = document.getElementById("food-tbody");
    const foodSearch = document.getElementById("food-search");
    const foodCat = document.getElementById("food-cat");
    if (foodBody && DATA.globalFoods) {
      const renderFoods = () => {
        const q = (foodSearch?.value || "").trim().toLowerCase();
        const cat = foodCat?.value || "all";
        const rows = DATA.globalFoods.filter((f) => {
          const matchCat = cat === "all" || f.cat === cat;
          const matchQ = !q || f.food.toLowerCase().includes(q) || f.cat.toLowerCase().includes(q);
          return matchCat && matchQ;
        });
        foodBody.innerHTML = rows.length
          ? rows.map((f) => `
              <tr>
                <td><strong>${f.food}</strong><br><small style="color: var(--ink-soft);">${f.cat}</small></td>
                <td class="nums">${f.kcal}</td>
                <td class="nums">${f.protein} g</td>
                <td class="nums">${f.carbs} g</td>
                <td class="nums">${f.fat} g</td>
              </tr>
            `).join("")
          : `<tr><td colspan="5" style="text-align: center; color: var(--ink-soft);">No matching foods found. Try searching rice, lentils, egg, or salmon.</td></tr>`;
      };
      foodSearch?.addEventListener("input", renderFoods);
      foodCat?.addEventListener("change", renderFoods);
      renderFoods();
    }

    // 8-Movement Exercise Library
    const exGrid = document.getElementById("exercise-grid");
    if (exGrid && DATA.exercises) {
      exGrid.innerHTML = DATA.exercises.map((ex) => `
        <article class="ex-card">
          <h4>${ex.num}. ${ex.name}</h4>
          <div class="ex-works">Works: ${ex.works}</div>
          <p>${ex.cue}</p>
          <div class="ex-vars">
            <div><strong>Easier:</strong> ${ex.easier}</div>
            <div><strong>Harder:</strong> ${ex.harder}</div>
          </div>
        </article>
      `).join("");
    }

    // Global Cuisine Table
    const cuisineBody = document.getElementById("cuisine-tbody");
    if (cuisineBody && DATA.cuisines) {
      cuisineBody.innerHTML = DATA.cuisines.map((c) => `
        <tr>
          <td><strong>${c.region}</strong></td>
          <td>${c.good}</td>
          <td>${c.watch}</td>
        </tr>
      `).join("");
    }

    // Swaps Table
    const swapsBody = document.getElementById("swaps-tbody");
    if (swapsBody && DATA.swaps) {
      swapsBody.innerHTML = DATA.swaps.map((s) => `
        <tr>
          <td>${s.from}</td>
          <td><strong>${s.to}</strong></td>
          <td class="nums" style="color: var(--teal-coach-dark); font-weight: 700;">${s.saving}</td>
        </tr>
      `).join("");
    }

    // Calorie Scaling Table (Chapter 7, p. 27)
    const scalingBody = document.getElementById("scaling-tbody");
    if (scalingBody && DATA.calorieAdjustments) {
      scalingBody.innerHTML = DATA.calorieAdjustments.map((row) => `
        <tr>
          <td class="nums"><strong>${row.target}</strong></td>
          <td class="nums" style="white-space: nowrap; color: var(--teal-coach-dark); font-weight: 700;">${row.change}</td>
          <td>${row.action}</td>
        </tr>
      `).join("");
    }

    // Interactive Starting Snapshot (Appendix A, p. 67)
    const snapForm = document.getElementById("snapshot-form");
    const snapSave = document.getElementById("save-snapshot-btn");
    const snapPrint = document.getElementById("print-snapshot-btn");
    const snapStatus = document.getElementById("snapshot-status");
    const SNAP_KEY = "lf6m_appendix_a_v1";
    if (snapForm) {
      snapForm.addEventListener("submit", (e) => e.preventDefault());
      const flds = {
        name: document.getElementById("s-name"),
        date: document.getElementById("s-date"),
        weight: document.getElementById("s-weight"),
        goal: document.getElementById("s-goal"),
        waist: document.getElementById("s-waist"),
        path: document.getElementById("s-path"),
        kcal: document.getElementById("s-kcal"),
        protein: document.getElementById("s-protein"),
        why: document.getElementById("s-why")
      };

      // Pre-fill from saved calculator result first, then overlay saved snapshot
      try {
        const calc = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (calc) {
          if (flds.weight && calc.weight) flds.weight.value = calc.weight;
          if (flds.goal && calc.goalW) flds.goal.value = calc.goalW;
          if (flds.kcal && calc.target) flds.kcal.value = calc.target;
          if (flds.protein && calc.proteinLow) flds.protein.value = `${calc.proteinLow} to ${calc.proteinHigh}`;
        }
          const saved = JSON.parse(localStorage.getItem(SNAP_KEY) || "null");
          if (saved && typeof saved === "object") {
            Object.keys(flds).forEach((k) => {
              if (flds[k] && typeof saved[k] === "string" && saved[k] !== "") {
                flds[k].value = saved[k].slice(0, 180);
              }
            });
          }
        if (flds.date && !flds.date.value) {
          flds.date.value = new Date().toISOString().slice(0, 10);
        }
      } catch (_) {}

      snapSave?.addEventListener("click", () => {
        const out = {};
        Object.keys(flds).forEach((k) => { out[k] = flds[k]?.value || ""; });
        try { localStorage.setItem(SNAP_KEY, JSON.stringify(out)); } catch (_) {}
        if (snapStatus) {
          snapStatus.textContent = "Saved locally in this browser.";
          setTimeout(() => { snapStatus.textContent = ""; }, 2600);
        }
      });

      snapPrint?.addEventListener("click", () => window.print());
    }

    // Interactive Grocery Checklist (Appendix H, p. 75)
    const groceryGrid = document.getElementById("grocery-grid");
    const groceryCount = document.getElementById("grocery-count");
    const groceryCopy = document.getElementById("copy-grocery-btn");
    const groceryReset = document.getElementById("reset-grocery-btn");
    const GROC_KEY = "lf6m_grocery_v1";
    if (groceryGrid && DATA.groceryList) {
      let checked = {};
      try { checked = JSON.parse(localStorage.getItem(GROC_KEY) || "{}"); } catch (_) {}

      const updateCount = () => {
        const n = Object.values(checked).filter(Boolean).length;
        if (groceryCount) groceryCount.textContent = `${n} item${n === 1 ? "" : "s"} ticked. Adjust quantities to your household.`;
      };

      groceryGrid.innerHTML = DATA.groceryList.map((g, gi) => `
        <div class="grocery-group">
          <h4>${g.group}</h4>
          ${g.items.map((item, ii) => {
            const key = `${gi}-${ii}`;
            const isOn = !!checked[key];
            return `<label class="grocery-item${isOn ? " is-checked" : ""}">
              <input type="checkbox" data-gkey="${key}"${isOn ? " checked" : ""}>
              <span>${item}</span>
            </label>`;
          }).join("")}
        </div>
      `).join("");

      groceryGrid.querySelectorAll("input[type='checkbox']").forEach((cb) => {
        cb.addEventListener("change", () => {
          const key = cb.dataset.gkey;
          checked[key] = cb.checked;
          cb.closest(".grocery-item")?.classList.toggle("is-checked", cb.checked);
          try { localStorage.setItem(GROC_KEY, JSON.stringify(checked)); } catch (_) {}
          updateCount();
        });
      });

      groceryReset?.addEventListener("click", () => {
        checked = {};
        try { localStorage.removeItem(GROC_KEY); } catch (_) {}
        groceryGrid.querySelectorAll("input[type='checkbox']").forEach((cb) => {
          cb.checked = false;
          cb.closest(".grocery-item")?.classList.remove("is-checked");
        });
        updateCount();
      });

      groceryCopy?.addEventListener("click", async () => {
        const lines = [];
        DATA.groceryList.forEach((g, gi) => {
          lines.push(`\n${g.group.toUpperCase()}`);
          g.items.forEach((item, ii) => {
            lines.push(`[${checked[`${gi}-${ii}`] ? "x" : " "}] ${item}`);
          });
        });
        try {
          await navigator.clipboard.writeText(lines.join("\n").trim());
          groceryCopy.textContent = "Copied";
          setTimeout(() => { groceryCopy.textContent = "Copy"; }, 1800);
        } catch (_) {}
      });

      updateCount();
    }

    // Re-run reveal observer for dynamically injected cards
    document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => {
      el.classList.add("is-in");
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    hydrateConfig();
    initNav();
    initCheckoutModal();
    initRoadmap();
    initCalculator();
    initMealPlans();
    initAccordions();
    initGuidePage();
    initMotionAndRail();
  });
})();
