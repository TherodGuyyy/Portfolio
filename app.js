// Two small helpers: copy the email address, and mark the section being read in the menu.
(function () {
  const status = document.getElementById("copy-status");
  const button = document.getElementById("copy-email");
  const link = document.getElementById("email-link");
  if (button && link && status) {
    button.addEventListener("click", async () => {
      const address = link.textContent.trim();
      try {
        await navigator.clipboard.writeText(address);
        status.textContent = "Copied";
      } catch (error) {
        if (!(error instanceof DOMException) && !(error instanceof TypeError)) throw error;
        status.textContent = "Could not copy. Select the address and copy it.";
      }
      window.setTimeout(() => { status.textContent = ""; }, 3000);
    });
  }
  const links = Array.from(document.querySelectorAll('nav a[href^="#"]'));
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const seen = new Map();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
    let best = null;
    for (const section of sections) if ((seen.get(section.id) || 0) > (best ? seen.get(best.id) : 0)) best = section;
    for (const a of links) {
      if (best && a.getAttribute("href") === "#" + best.id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    }
  }, { rootMargin: "-20% 0px -50% 0px", threshold: [0, 0.1, 0.5, 1] });
  sections.forEach((s) => observer.observe(s));
})();
