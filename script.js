const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

if (menuButton && navigation) {
  const closeMenu = () => {
    menuButton.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  };

  menuButton.addEventListener("click", () => {
    const isExpanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isExpanded));
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!navigation.contains(event.target) && !menuButton.contains(event.target)) {
      closeMenu();
    }
  });
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const revealTargets = document.querySelectorAll(
  ".hero-copy, .hero-art, .section-heading-row, .about-copy > p, .about-copy > .inline-link, .profile-data-visual, .about-profile-card, .skill-card, .project-card, .education-card, .certification-panel, .contact-grid > div:first-child, .contact-details"
);

function addTiltInteraction(element, { axis, maxX, maxY, baseX = 0, baseY = 0 }) {
  if (!element || reducedMotion || !finePointer) {
    return;
  }

  const reset = () => {
    element.style.setProperty(`--${axis}-rotate-x`, `${baseX}deg`);
    element.style.setProperty(`--${axis}-rotate-y`, `${baseY}deg`);
    element.style.setProperty("--pointer-x", "50%");
    element.style.setProperty("--pointer-y", "50%");
  };

  element.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      return;
    }

    const bounds = element.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
    const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
    element.style.setProperty(`--${axis}-rotate-x`, `${baseX - y * maxX}deg`);
    element.style.setProperty(`--${axis}-rotate-y`, `${baseY + x * maxY}deg`);
    element.style.setProperty("--pointer-x", `${(x + 0.5) * 100}%`);
    element.style.setProperty("--pointer-y", `${(y + 0.5) * 100}%`);
  }, { passive: true });

  element.addEventListener("pointerleave", reset);
  reset();
}

if (!reducedMotion && "IntersectionObserver" in window) {
  document.body.classList.add("motion-ready");

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealTargets.forEach((target) => {
    target.dataset.reveal = "";
    revealObserver.observe(target);
  });
}

const sectionLinks = Array.from(
  document.querySelectorAll('.navigation a[href^="#"]:not(.nav-resume)')
);
const sections = sectionLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter((section) => section instanceof HTMLElement);

if ("IntersectionObserver" in window && sections.length > 0) {
  const setActiveSection = () => {
    const marker = window.innerHeight * 0.32;
    const activeSection = sections
      .filter((section) => {
        const bounds = section.getBoundingClientRect();
        return bounds.top <= marker && bounds.bottom > marker;
      })
      .sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height)[0];

    if (!activeSection) {
      return;
    }

    sectionLinks.forEach((link) => {
      if (link.getAttribute("href") === `#${activeSection.id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const sectionObserver = new IntersectionObserver(setActiveSection, {
    rootMargin: "-25% 0px -65% 0px"
  });

  sections.forEach((section) => sectionObserver.observe(section));
  window.addEventListener("scroll", setActiveSection, { passive: true });
  setActiveSection();
}

addTiltInteraction(document.querySelector(".hero-art"), {
  axis: "scene",
  maxX: 5,
  maxY: 6
});
addTiltInteraction(document.querySelector(".about-profile-card"), {
  axis: "profile",
  maxX: 3,
  maxY: 4,
  baseY: -3
});
document.querySelectorAll(".skill-card").forEach((card) => {
  addTiltInteraction(card, { axis: "skill", maxX: 4, maxY: 5 });
});
document.querySelectorAll(".project-card").forEach((card) => {
  addTiltInteraction(card, { axis: "card", maxX: 3, maxY: 3.5 });
});

{
  class PortfolioIntro {
    constructor(element) {
      this.element = element;
      this.canvas = element?.querySelector(".intro-canvas");
      this.skipButton = element?.querySelector(".intro-skip");
      this.skipToContentLink = document.querySelector(".skip-link");
      this.previousSkipTabIndex = this.skipToContentLink?.getAttribute("tabindex") ?? null;
      this.context = null;
      if (this.canvas) {
        try {
          this.context = this.canvas.getContext("2d");
        } catch (error) {
          console.warn("Portfolio intro skipped because the canvas context could not be created.", error);
        }
      }
      this.motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.particles = Array.from({ length: 210 }, (_, index) => {
        const vertical = 1 - 2 * (index + 0.5) / 210;
        const circleRadius = Math.sqrt(1 - vertical * vertical);
        const angle = index * Math.PI * (3 - Math.sqrt(5));

        return {
          x: Math.cos(angle) * circleRadius,
          y: vertical,
          z: Math.sin(angle) * circleRadius,
          angle,
          size: 0.65 + Math.random() * 0.8
        };
      });
      this.previousPositions = new Array(this.particles.length);
      this.width = 0;
      this.height = 0;
      this.pixelRatio = 1;
      this.pointerX = 0;
      this.pointerY = 0;
      this.startedAt = 0;
      this.frameId = 0;
      this.finishTimer = 0;
      this.hideTimer = 0;
      this.completeTimer = 0;
      this.finished = false;
      this.running = false;

      this.resize = this.resize.bind(this);
      this.render = this.render.bind(this);
      this.finish = this.finish.bind(this);
      this.onSkip = () => this.finish();
      this.onKeyDown = (event) => {
        if (event.key === "Escape") {
          this.finish();
        }
      };
      this.onPointerMove = (event) => {
        if (event.pointerType === "mouse") {
          this.pointerX = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
          this.pointerY = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
        }
      };
      this.onVisibilityChange = () => {
        if (document.visibilityState === "hidden") {
          this.finish();
        }
      };
      this.onMotionPreferenceChange = (event) => {
        if (event.matches) {
          this.finish();
        }
      };
    }

    start() {
      if (!this.element || this.motionPreference.matches) {
        return;
      }

      if (!this.canvas || !this.context) {
        console.warn("Portfolio intro skipped because Canvas 2D is unavailable.");
        return;
      }

      try {
        if (window.sessionStorage.getItem("heer-portfolio-intro-seen") === "1") {
          return;
        }
        window.sessionStorage.setItem("heer-portfolio-intro-seen", "1");
      } catch (error) {
        console.warn("Portfolio intro skipped because session storage is unavailable.", error);
        return;
      }

      this.running = true;
      this.element.hidden = false;
      this.skipToContentLink?.setAttribute("tabindex", "-1");
      document.body.classList.add("intro-sequence-active");
      this.resize();
      this.startedAt = performance.now();
      this.skipButton?.addEventListener("click", this.onSkip);
      document.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("resize", this.resize);
      window.addEventListener("pointermove", this.onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", this.onVisibilityChange);
      if (this.motionPreference.addEventListener) {
        this.motionPreference.addEventListener("change", this.onMotionPreferenceChange);
      } else {
        this.motionPreference.addListener(this.onMotionPreferenceChange);
      }
      this.finishTimer = window.setTimeout(this.finish, 3450);
      this.frameId = window.requestAnimationFrame(this.render);
    }

    resize() {
      if (!this.canvas || !this.context) {
        return;
      }

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      this.canvas.width = Math.round(this.width * this.pixelRatio);
      this.canvas.height = Math.round(this.height * this.pixelRatio);
      this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    }

    render(timestamp) {
      if (!this.running || !this.context) {
        return;
      }

      const context = this.context;
      const elapsed = (timestamp - this.startedAt) / 1000;
      const centerX = this.width * 0.5;
      const centerY = this.height * 0.455;
      const radius = Math.min(this.width * 0.13, this.height * 0.17, 116);
      const assembly = Math.min(1, elapsed / 1.45);
      const dissolve = Math.min(1, Math.max(0, (elapsed - 2.45) / 0.8));
      const dissolveEase = dissolve * dissolve;
      const mouseRotation = this.pointerX * 0.22;
      const rotation = elapsed * 0.24 + mouseRotation;
      const targetBounds = document.querySelector(".hero-art")?.getBoundingClientRect();
      const targetX = targetBounds
        ? Math.min(this.width * 0.82, Math.max(this.width * 0.18, targetBounds.left + targetBounds.width / 2))
        : centerX;
      const targetY = targetBounds
        ? Math.min(this.height * 0.72, Math.max(this.height * 0.28, targetBounds.top + targetBounds.height / 2))
        : centerY;

      context.clearRect(0, 0, this.width, this.height);

      const glow = context.createRadialGradient(centerX, centerY, 8, centerX, centerY, radius * 2.4);
      glow.addColorStop(0, `rgba(96, 165, 250, ${0.16 * (1 - dissolveEase)})`);
      glow.addColorStop(1, "rgba(96, 165, 250, 0)");
      context.fillStyle = glow;
      context.fillRect(centerX - radius * 2.4, centerY - radius * 2.4, radius * 4.8, radius * 4.8);

      const orbitAlpha = Math.max(0, (assembly * 0.55 + dissolveEase * 0.3) * (1 - dissolveEase));
      context.save();
      context.translate(centerX + (targetX - centerX) * dissolveEase, centerY + (targetY - centerY) * dissolveEase);
      context.rotate(rotation * 0.28);
      context.strokeStyle = `rgba(37, 99, 235, ${orbitAlpha})`;
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(0, 0, radius * 1.5, radius * 0.46, -0.42, 0, Math.PI * 2);
      context.stroke();
      context.rotate(1.05);
      context.strokeStyle = `rgba(96, 165, 250, ${orbitAlpha * 0.72})`;
      context.beginPath();
      context.ellipse(0, 0, radius * 1.23, radius * 0.58, 0.28, 0, Math.PI * 2);
      context.stroke();
      context.restore();

      const projectedParticles = this.particles.map((particle, index) => {
        const stagger = Math.min(1, Math.max(0, (assembly - index / this.particles.length * 0.18) / 0.82));
        const ease = stagger * stagger * (3 - 2 * stagger);
        const angle = particle.angle + (1 - ease) * 2.7 + rotation;
        const startRadius = radius * (1.7 + index % 4 * 0.08) * (1 - ease);
        const startX = Math.cos(angle) * startRadius;
        const startY = Math.sin(angle * 1.18) * startRadius;
        const curve = Math.sin(ease * Math.PI) * radius * 0.35;
        const localX = startX * (1 - ease) + particle.x * radius * ease + curve * (1 - ease);
        const localY = startY * (1 - ease) + particle.y * radius * ease - curve * 0.35 * (1 - ease);
        const localZ = particle.z * radius * ease;
        const rotatedX = localX * Math.cos(rotation) - localZ * Math.sin(rotation);
        const rotatedZ = localX * Math.sin(rotation) + localZ * Math.cos(rotation);
        const perspective = 420 / (420 - rotatedZ);
        const assembledX = centerX + rotatedX * perspective;
        const assembledY = centerY + (localY + this.pointerY * radius * 0.12) * perspective;
        const spread = 1 + dissolveEase * (1.5 + (index % 5) * 0.12);

        return {
          index,
          x: centerX + (assembledX - centerX) * spread + (targetX - centerX) * dissolveEase,
          y: centerY + (assembledY - centerY) * spread + (targetY - centerY) * dissolveEase,
          z: rotatedZ,
          size: particle.size * perspective * (1 - dissolveEase * 0.4),
          alpha: (0.28 + Math.max(0, (particle.z + 1) * 0.36)) * (1 - dissolveEase)
        };
      }).sort((a, b) => a.z - b.z);

      context.beginPath();
      projectedParticles.forEach((particle) => {
        const previous = this.previousPositions[particle.index];
        if (previous && particle.alpha > 0.025) {
          context.moveTo(previous.x, previous.y);
          context.lineTo(particle.x, particle.y);
        }
        this.previousPositions[particle.index] = { x: particle.x, y: particle.y };
      });
      context.strokeStyle = `rgba(59, 130, 246, ${0.14 * (1 - dissolveEase)})`;
      context.lineWidth = 0.75;
      context.stroke();

      projectedParticles.forEach((particle) => {
        if (particle.alpha <= 0.015) {
          return;
        }

        context.beginPath();
        context.fillStyle = `rgba(37, 99, 235, ${particle.alpha})`;
        context.shadowColor = "rgba(59, 130, 246, 0.72)";
        context.shadowBlur = 8 * (1 - dissolveEase);
        context.arc(particle.x, particle.y, Math.max(0.7, particle.size * 2.1), 0, Math.PI * 2);
        context.fill();
      });

      context.shadowBlur = 0;
      this.frameId = window.requestAnimationFrame(this.render);
    }

    finish() {
      if (!this.running || this.finished) {
        return;
      }

      this.finished = true;
      this.running = false;
      window.clearTimeout(this.finishTimer);
      window.cancelAnimationFrame(this.frameId);
      this.skipButton?.removeEventListener("click", this.onSkip);
      document.removeEventListener("keydown", this.onKeyDown);
      window.removeEventListener("resize", this.resize);
      window.removeEventListener("pointermove", this.onPointerMove);
      document.removeEventListener("visibilitychange", this.onVisibilityChange);
      if (this.motionPreference.removeEventListener) {
        this.motionPreference.removeEventListener("change", this.onMotionPreferenceChange);
      } else {
        this.motionPreference.removeListener(this.onMotionPreferenceChange);
      }

      const skipHadFocus = document.activeElement === this.skipButton;
      if (this.skipToContentLink) {
        if (this.previousSkipTabIndex === null) {
          this.skipToContentLink.removeAttribute("tabindex");
        } else {
          this.skipToContentLink.setAttribute("tabindex", this.previousSkipTabIndex);
        }
      }

      this.element.classList.add("is-exiting");
      document.body.classList.remove("intro-sequence-active");
      document.body.classList.add("intro-sequence-complete");

      if (skipHadFocus) {
        document.querySelector("#hero-title")?.focus({ preventScroll: true });
      }

      this.hideTimer = window.setTimeout(() => {
        this.element.hidden = true;
        this.element.classList.remove("is-exiting");
        this.context?.clearRect(0, 0, this.width, this.height);
        if (this.canvas) {
          this.canvas.width = 0;
          this.canvas.height = 0;
        }
        this.previousPositions.length = 0;
      }, 440);

      this.completeTimer = window.setTimeout(() => {
        document.body.classList.remove("intro-sequence-complete");
      }, 1050);
    }
  }

  const portfolioIntro = new PortfolioIntro(document.querySelector("#portfolio-intro"));
  portfolioIntro.start();
}
