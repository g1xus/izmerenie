(function () {
  const header = document.getElementById("header");
  const burger = document.getElementById("burger");
  const nav = document.getElementById("nav");
  const heroPlay = document.getElementById("heroPlay");

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (burger && header && nav) {
    burger.addEventListener("click", () => {
      const open = !header.classList.contains("nav-open");
      header.classList.toggle("nav-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        header.classList.remove("nav-open");
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Открыть меню");
      });
    });
  }

  if (heroPlay) {
    heroPlay.addEventListener("click", () => {
      console.info("[Измерение] Видео: подключите URL в main.js");
    });
  }

  /* Кольцо текста: каждая буква на точке пути — работает в Safari iOS (textPath+textLength там багуют) */
  (function initHeroPlayOrbitChars() {
    const path = document.getElementById("heroPlayTextPath");
    const container = document.getElementById("heroPlayOrbitChars");
    const phrase = "ПОСМОТРИТЕ КАК ПРОИЗВОДИТСЯ МЕБЕЛЬ ЗА 1 МИН • ";
    const NS = "http://www.w3.org/2000/svg";

    if (!path || !container) return;

    function tangentAngleAt(dist, pathLen) {
      const delta = Math.max(0.35, pathLen * 0.003);
      const d0 = Math.max(0, dist - delta);
      const d1 = Math.min(pathLen - 0.001, dist + delta);
      const p0 = path.getPointAtLength(d0);
      const p1 = path.getPointAtLength(d1);
      return (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
    }

    function renderOrbitChars() {
      let pathLen;
      try {
        pathLen = path.getTotalLength();
      } catch (_) {
        return;
      }
      if (!pathLen) return;

      const chars = Array.from(phrase);
      const n = chars.length;
      container.replaceChildren();

      for (let i = 0; i < n; i += 1) {
        const ch = chars[i];
        const t = (i + 0.5) / n;
        const dist = t * pathLen;
        const p = path.getPointAtLength(dist);
        const angle = tangentAngleAt(dist, pathLen);

        const te = document.createElementNS(NS, "text");
        te.setAttribute("class", "hero__play-orbit-char");
        te.setAttribute("x", "0");
        te.setAttribute("y", "0");
        te.setAttribute("text-anchor", "middle");
        te.setAttribute("dominant-baseline", "central");
        te.setAttribute(
          "transform",
          `translate(${p.x.toFixed(3)}, ${p.y.toFixed(3)}) rotate(${angle.toFixed(2)})`
        );
        te.textContent = ch;
        container.appendChild(te);
      }
    }

    function scheduleRender() {
      renderOrbitChars();
    }

    scheduleRender();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        scheduleRender();
        requestAnimationFrame(() => {
          scheduleRender();
          requestAnimationFrame(scheduleRender);
        });
      });
    }
    window.addEventListener("resize", scheduleRender, { passive: true });
    if (heroPlay && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(scheduleRender);
      ro.observe(heroPlay);
    }
  })();

  /* ——— Калькулятор кухни ——— */
  const QUIZ_STEPS = [
    {
      title: "Планировка кухни",
      hint: "Выберите вариант, который ближе к вашему помещению — от этого зависит разброс по материалам и фурнитуре.",
      name: "layout",
    },
    {
      title: "Длина нижнего ряда",
      hint: "Ориентировочная длина рабочей зоны по стене — для прикидки корпусов и столешницы.",
      name: "length",
    },
    {
      title: "Материал фасадов",
      hint: "Разные покрытия по-разному влияют на итоговую стоимость гарнитура.",
      name: "facade",
    },
    {
      title: "Техника",
      hint: "Встроенная техника и ниши под неё меняют глубину модулей и фурнитурные решения.",
      name: "tech",
    },
  ];

  const ESTIMATE_BASE = 185000;
  const ESTIMATE_LAYOUT = { straight: 1, g: 1.12, u: 1.28, island: 1.22 };
  const ESTIMATE_LENGTH = { s: 0.88, m: 1, l: 1.14, xl: 1.32 };
  const ESTIMATE_FACADE = { mdf: 1, plastic: 0.92, enamel: 1.18, wood: 1.38, acrylic: 1.12 };
  const ESTIMATE_TECH = { built: 42000, separate: 0, unknown: 15000 };

  function computeEstimate() {
    const layout = document.querySelector('input[name="layout"]:checked')?.value;
    const length = document.querySelector('input[name="length"]:checked')?.value;
    const facade = document.querySelector('input[name="facade"]:checked')?.value;
    const tech = document.querySelector('input[name="tech"]:checked')?.value;
    if (!layout || !length || !facade || !tech) return null;
    const mid =
      ESTIMATE_BASE *
        ESTIMATE_LAYOUT[layout] *
        ESTIMATE_LENGTH[length] *
        ESTIMATE_FACADE[facade] +
      ESTIMATE_TECH[tech];
    const min = Math.round((mid * 0.88) / 1000) * 1000;
    const max = Math.round((mid * 1.12) / 1000) * 1000;
    return { min, max };
  }

  const openBtn = document.getElementById("openCalcModal");
  const modal = document.getElementById("calcModal");
  const backdrop = document.getElementById("calcModalBackdrop");
  const closeBtn = document.getElementById("calcModalClose");
  const panel = document.getElementById("calcModalPanel");
  const bodyQuiz = document.getElementById("calcModalBodyQuiz");
  const bodyLead = document.getElementById("calcModalBodyLead");
  const bodyTimer = document.getElementById("calcModalBodyTimer");
  const stepIndicator = document.getElementById("calcStepIndicator");
  const quizTitle = document.getElementById("calcQuizTitle");
  const quizHint = document.getElementById("calcQuizHint");
  const stepEls = () => document.querySelectorAll(".calc-step");
  const btnBack = document.getElementById("calcBtnBack");
  const btnNext = document.getElementById("calcBtnNext");
  const leadForm = document.getElementById("calcLeadForm");
  const timerDisplay = document.getElementById("calcTimerDisplay");
  const timerCloseBtn = document.getElementById("calcTimerClose");

  let quizStep = 0;
  let timerId = null;
  let timerRemaining = 180;

  function formatMmSs(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function resetModalState() {
    stopTimer();
    quizStep = 0;
    timerRemaining = 180;
    if (timerDisplay) timerDisplay.textContent = formatMmSs(180);
    document.querySelectorAll('.calc-modal input[type="radio"]').forEach((el) => {
      el.checked = false;
    });
    if (leadForm) leadForm.reset();
    stepEls().forEach((el, i) => {
      el.hidden = i !== 0;
    });
    if (bodyQuiz) bodyQuiz.hidden = false;
    if (bodyLead) bodyLead.hidden = true;
    if (bodyTimer) bodyTimer.hidden = true;
    updateQuizChrome();
    if (btnBack) btnBack.disabled = true;
    if (btnNext) btnNext.textContent = "Далее";
  }

  function updateQuizChrome() {
    const meta = QUIZ_STEPS[quizStep];
    if (stepIndicator) stepIndicator.textContent = `Шаг ${quizStep + 1} из ${QUIZ_STEPS.length}`;
    if (quizTitle) quizTitle.textContent = meta.title;
    if (quizHint) quizHint.textContent = meta.hint;
    stepEls().forEach((el, i) => {
      el.hidden = i !== quizStep;
    });
    if (btnBack) btnBack.disabled = quizStep === 0;
    if (btnNext) btnNext.textContent = quizStep === QUIZ_STEPS.length - 1 ? "Рассчитать" : "Далее";
  }

  function showView(view) {
    if (!panel) return;
    if (view === "quiz") {
      if (bodyQuiz) bodyQuiz.hidden = false;
      if (bodyLead) bodyLead.hidden = true;
      if (bodyTimer) bodyTimer.hidden = true;
      panel.setAttribute("aria-labelledby", "calcQuizTitle");
    } else if (view === "lead") {
      if (bodyQuiz) bodyQuiz.hidden = true;
      if (bodyLead) bodyLead.hidden = false;
      if (bodyTimer) bodyTimer.hidden = true;
      panel.setAttribute("aria-labelledby", "calcLeadTitle");
      const nameInput = document.getElementById("calcLeadName");
      if (nameInput) nameInput.focus();
    } else if (view === "timer") {
      if (bodyQuiz) bodyQuiz.hidden = true;
      if (bodyLead) bodyLead.hidden = true;
      if (bodyTimer) bodyTimer.hidden = false;
      panel.setAttribute("aria-labelledby", "calcTimerHeading");
    }
  }

  function openModal() {
    if (!modal) return;
    resetModalState();
    modal.removeAttribute("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const firstRadio = modal.querySelector('.calc-step[data-calc-step="0"] input[type="radio"]');
    if (firstRadio) firstRadio.focus();
    else if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal) return;
    stopTimer();
    modal.setAttribute("hidden", "");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (openBtn) openBtn.focus();
  }

  function currentStepSelected() {
    const name = QUIZ_STEPS[quizStep].name;
    return Boolean(document.querySelector(`input[name="${name}"]:checked`));
  }

  if (openBtn && modal) {
    openBtn.addEventListener("click", openModal);
  }

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (backdrop) backdrop.addEventListener("click", closeModal);

  if (btnNext) {
    btnNext.addEventListener("click", () => {
      if (!currentStepSelected()) {
        btnNext.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 280 });
        return;
      }
      if (quizStep < QUIZ_STEPS.length - 1) {
        quizStep += 1;
        updateQuizChrome();
        return;
      }
      showView("lead");
    });
  }

  if (btnBack) {
    btnBack.addEventListener("click", () => {
      if (quizStep <= 0) return;
      quizStep -= 1;
      updateQuizChrome();
    });
  }

  if (leadForm) {
    leadForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("calcLeadName")?.value?.trim();
      const phone = document.getElementById("calcLeadPhone")?.value?.trim();
      if (!name || !phone) return;
      console.info("[Измерение] Заявка калькулятора", { name, phone, estimate: computeEstimate() });
      showView("timer");
      timerRemaining = 180;
      if (timerDisplay) timerDisplay.textContent = formatMmSs(timerRemaining);
      stopTimer();
      timerId = window.setInterval(() => {
        timerRemaining -= 1;
        if (timerDisplay) timerDisplay.textContent = formatMmSs(Math.max(0, timerRemaining));
        if (timerRemaining <= 0) stopTimer();
      }, 1000);
      if (timerCloseBtn) timerCloseBtn.focus();
    });
  }

  if (timerCloseBtn) timerCloseBtn.addEventListener("click", closeModal);

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !modal || modal.hasAttribute("hidden")) return;
    closeModal();
  });
})();
