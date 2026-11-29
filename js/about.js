document.addEventListener("DOMContentLoaded", function () {
  const counters = document.querySelectorAll("[data-count-up]");
  if (counters.length === 0) {
    return;
  }

  const numberFormatter = new Intl.NumberFormat("en");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showFinalValue(counter) {
    const target = Number(counter.dataset.countUp);
    counter.textContent = numberFormatter.format(target) + (counter.dataset.countSuffix || "");
  }

  function animateCounter(counter) {
    const target = Number(counter.dataset.countUp);
    const suffix = counter.dataset.countSuffix || "";
    const duration = 1100;
    const startTime = performance.now();

    function updateCounter(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * easedProgress);
      counter.textContent = numberFormatter.format(value) + suffix;

      if (progress < 1) {
        window.requestAnimationFrame(updateCounter);
      }
    }

    window.requestAnimationFrame(updateCounter);
  }

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach(showFinalValue);
    return;
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        animateCounter(entry.target);
      }
    });
  }, { threshold: 0.35 });

  counters.forEach(function (counter) {
    counter.textContent = "0" + (counter.dataset.countSuffix || "");
    observer.observe(counter);
  });
});
