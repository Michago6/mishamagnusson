function createTimeline(events) {
  const ticks = document.querySelector(".ticks");
  const spans = document.querySelector(".spans");
  const today = new Date().toLocaleDateString("sv-SE");
  const first = 2019,
    last = Math.max(2026, Number(today.slice(0, 4)));
  const years = last - first + 1;
  // All dates use the same scale. Only the captions move away from busy years.
  function position(date, end = false) {
    const [y, m, d] = date.split("-").map(Number);
    const fraction = d
      ? (d - 1 + Number(end)) / new Date(Date.UTC(y, m, 0)).getUTCDate()
      : Number(end);
    return (100 * ((y - first) * 12 + m - 1 + fraction)) / (years * 12);
  }
  for (let i = 0; i < years; i++) {
    const tick = document.createElement("i");
    tick.style.left = (i * 100) / years + "%";
    tick.textContent = first + i;
    ticks.append(tick);
  }
  const below = new Set(["school", "award", "farm", "teaching", "chat", "media"]);
  const offsets = { degree: 43, "ericsson-2024": 70, award: 48, farm: 60, teaching: 72, chat: 83 };
  for (const event of [...events].sort((a, b) =>
    a.start.localeCompare(b.start),
  )) {
    const link = document.createElement("a");
    const start = position(event.start);
    const caption = offsets[event.id] ?? start;
    const end = event.ongoing ? today : event.end;
    const length = end ? position(end, true) - start : 0;
    link.href = "#cv/" + event.id;
    link.setAttribute("aria-label", event.name + " · " + event.date);
    link.className = "interval";
    link.classList.toggle("below", below.has(event.id));
    link.classList.toggle("late", caption > 82);
    link.classList.toggle("at-end", caption > 96);
    link.style.setProperty("--start", start + "%");
    link.style.setProperty("--caption", caption + "%");
    link.style.setProperty("--length", length + "%");
    const label = document.createElement("span");
    label.textContent = event.name;
    const date = document.createElement("small");
    date.textContent = event.date;
    const year = document.createElement("time");
    year.textContent = event.start.slice(0, 4);
    const leader = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    leader.setAttribute("viewBox", "0 0 100 100");
    leader.setAttribute("preserveAspectRatio", "none");
    leader.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(leader.namespaceURI, "path");
    path.setAttribute(
      "d",
      below.has(event.id) ? `M${start} 50V67H${caption}V71` : `M${start} 50V34H${caption}V30`,
    );
    leader.append(path);
    link.append(leader, document.createElement("i"), label, date, year);
    spans.append(link);
  }
}
