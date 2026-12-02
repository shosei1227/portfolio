document.documentElement.classList.add("is-js");

document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header */
  const header = document.querySelector(".js_header");
  if (header) {
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* hamburger */
  const hamburger = document.querySelector(".js_hamburger");
  const navigation = document.querySelector(".js_navigation");
  const body = document.querySelector(".js_body");
  if (hamburger && navigation && body) {
    const setMenu = (open) => {
      hamburger.classList.toggle("is-active", open);
      navigation.classList.toggle("is-active", open);
      body.classList.toggle("is-active", open);
      hamburger.setAttribute("aria-expanded", String(open));
      hamburger.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    };
    hamburger.addEventListener("click", () => {
      setMenu(!hamburger.classList.contains("is-active"));
    });
    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && hamburger.classList.contains("is-active")) {
        setMenu(false);
        hamburger.focus();
      }
    });
    window.matchMedia("(min-width: 1080px)").addEventListener("change", (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* kv slideshow */
  const slides = document.querySelectorAll(".js_slide");
  if (slides.length > 1 && !reduceMotion) {
    let current = 0;
    setInterval(() => {
      slides[current].classList.remove("is-active");
      current = (current + 1) % slides.length;
      slides[current].classList.add("is-active");
    }, 6000);
  }

  /* fade in */
  const fades = document.querySelectorAll(".js_fade");
  if (fades.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      fades.forEach((el) => el.classList.add("is-show"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-show");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px" }
      );
      fades.forEach((el) => observer.observe(el));
    }
  }

  /* tab */
  const tabs = document.querySelectorAll(".js_tab");
  const panels = document.querySelectorAll(".js_tab-panel");
  if (tabs.length && panels.length) {
    const openTab = (name) => {
      tabs.forEach((tab) => {
        const on = tab.dataset.tab === name;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.classList.toggle("is-active", panel.id === name);
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => {
        openTab(tab.dataset.tab);
        history.replaceState(null, "", "#" + tab.dataset.tab);
      });
      tab.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        next.click();
      });
    });
    const fromHash = () => {
      const name = location.hash.slice(1);
      if ([...tabs].some((tab) => tab.dataset.tab === name)) openTab(name);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
  }

  /* faq */
  const faqs = document.querySelectorAll(".js_faq");
  faqs.forEach((faq) => {
    const btn = faq.querySelector(".js_faq-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const open = faq.classList.toggle("is-active");
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  /* form */
  const form = document.querySelector(".js_form");
  if (form) {
    const summary = document.querySelector(".js_form-summary");
    const fields = form.querySelectorAll(".js_field");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isValid = (field) => {
      const input = field.querySelector(".js_input");
      if (!input) return true;
      const value = input.value.trim();
      switch (field.dataset.rule) {
        case "date": {
          if (!value) return false;
          const d = new Date(value + "T00:00:00");
          return !Number.isNaN(d.getTime()) && d >= today && d.getDay() !== 1;
        }
        case "select":
        case "text":
          return value !== "";
        case "tel":
          return /^0\d{9,10}$/.test(value.replace(/[-\s]/g, ""));
        case "email":
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        case "max":
          return value.length <= Number(input.dataset.max || 500);
        case "check":
          return input.checked;
        default:
          return true;
      }
    };

    const check = (field) => {
      const ok = isValid(field);
      field.classList.toggle("is-error", !ok);
      const input = field.querySelector(".js_input");
      if (input) input.setAttribute("aria-invalid", String(!ok));
      return ok;
    };

    fields.forEach((field) => {
      const input = field.querySelector(".js_input");
      if (!input) return;
      const eventName = input.type === "checkbox" || input.tagName === "SELECT" || input.type === "date" ? "change" : "blur";
      input.addEventListener(eventName, () => {
        check(field);
      });
      input.addEventListener("input", () => {
        if (field.classList.contains("is-error")) check(field);
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let firstError = null;
      fields.forEach((field) => {
        if (!check(field) && !firstError) firstError = field;
      });
      if (summary) summary.classList.toggle("is-active", Boolean(firstError));
      if (firstError) {
        const input = firstError.querySelector(".js_input");
        firstError.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        if (input) input.focus({ preventScroll: true });
        return;
      }
      window.location.href = form.getAttribute("action");
    });
  }
});
