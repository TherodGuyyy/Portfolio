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

// Simulation: shows how Ajar behaves when a source breaks or sends bad data.
// It is a model with example numbers, not a live connection.
(function () {
  const root = document.getElementById("sim");
  if (!root) return;
  const rows = Array.from(root.querySelectorAll(".sim-row"));
  const stages = Object.fromEntries(Array.from(root.querySelectorAll(".stage")).map((s) => [s.dataset.stage, s]));
  const siteLine = root.querySelector(".site-line");
  const status = document.getElementById("sim-status");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MIN_JOBS = 5;
  let timers = [];

  const broken = () => rows.filter((row) => row.querySelector(".src").getAttribute("aria-pressed") === "true");
  const later = (fn, ms) => { if (reduceMotion) fn(); else timers.push(window.setTimeout(fn, ms)); };
  const clearTimers = () => { timers.forEach((t) => window.clearTimeout(t)); timers = []; };

  function clearRun() {
    clearTimers();
    for (const row of rows) { const lane = row.querySelector(".lane"); lane.classList.remove("go", "fail"); }
    for (const stage of Object.values(stages)) stage.classList.remove("on", "stopped");
  }

  function setState(row, isBroken) {
    const button = row.querySelector(".src");
    button.setAttribute("aria-pressed", String(isBroken));
    row.querySelector(".src-state").textContent = isBroken ? "Failed: 429" : "Working";
  }

  function send(lane, className) {
    lane.style.setProperty("--travel", Math.max(lane.clientWidth - 10, 20) + "px");
    lane.classList.remove("go", "fail");
    void lane.offsetWidth; // restart the animation
    lane.classList.add(className);
  }

  function run(mode) {
    clearRun();
    const down = broken();
    for (const row of rows) send(row.querySelector(".lane"), down.includes(row) ? "fail" : "go");
    later(() => stages.collect.classList.add("on"), 900);
    later(() => stages.rules.classList.add("on"), 1150);
    later(() => finish(mode, down), 1400);
  }

  function finish(mode, down) {
    if (mode === "bad") {
      stages.site.classList.add("stopped");
      siteLine.textContent = "Run stopped. The old site stays up.";
      status.textContent = "Every source sent data in the wrong shape. The collector checked each record, kept none, and fewer than " + MIN_JOBS + " jobs survived. So the run stops on purpose, and visitors keep seeing the last good version. The failure is logged with its own error code.";
      return;
    }
    const total = rows.reduce((sum, row) => sum + Number(row.dataset.jobs), 0);
    const kept = Math.round(total * 0.8);
    stages.site.classList.add("on");
    siteLine.textContent = kept + " jobs published";
    if (down.length === 0) {
      status.textContent = "All five sources answered. " + total + " adverts came in, the rules dropped " + (total - kept) + ", and " + kept + " are on the site.";
    } else if (down.length === rows.length) {
      status.textContent = "Every source failed. Each one retried after 2, 4 and 8 seconds, gave up, and kept its last good copy, so the site shows the last good jobs instead of going empty.";
    } else {
      const names = down.map((row) => row.querySelector(".src-name").textContent);
      const first = down[0];
      status.textContent = names.join(" and ") + " failed with a 429. " + (down.length === 1 ? "It" : "Each") + " retried after 2, 4 and 8 seconds, gave up, and kept its last good copy (" + first.dataset.jobs + " jobs, " + first.dataset.age + " old). The other sources were not slowed down. " + kept + " jobs are on the site.";
    }
  }

  for (const row of rows) {
    row.querySelector(".src").addEventListener("click", () => {
      setState(row, row.querySelector(".src").getAttribute("aria-pressed") !== "true");
      run("normal");
    });
  }
  document.getElementById("sim-run").addEventListener("click", () => run("normal"));
  document.getElementById("sim-bad").addEventListener("click", () => run("bad"));
  document.getElementById("sim-reset").addEventListener("click", () => {
    for (const row of rows) setState(row, false);
    run("normal");
  });

  // One round plays by itself when the panel first comes into view.
  const start = () => run("normal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const watcher = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { watcher.disconnect(); window.setTimeout(start, 400); }
    }, { threshold: 0.4 });
    watcher.observe(root);
  } else {
    start();
  }
})();
