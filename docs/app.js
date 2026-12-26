const $ = (s) => document.querySelector(s);
const main = $("main");
const root = document.documentElement;
function theme(dark) {
  root.classList.toggle("dark", dark);
  $("#theme").textContent = dark ? "☾" : "☼";
  $("#theme").title = dark ? "Switch to light" : "Switch to dark";
}
theme(
  (localStorage.mode ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) ===
    "dark",
);
$("#theme").onclick = () => {
  theme(!root.classList.contains("dark"));
  localStorage.mode = root.classList.contains("dark") ? "dark" : "light";
};
const parts = [
  [
    "Face tile",
    45,
    9,
    38,
    3,
    "The coloured surfaces show where each piece belongs.",
  ],
  [
    "Edge piece",
    28,
    32,
    21,
    24,
    "Each of the twelve edges carries two colours.",
  ],
  [
    "Corner piece",
    69,
    28,
    77,
    18,
    "Each corner belongs to three adjacent faces.",
  ],
  ["Core", 49, 46, 57, 28, "Six axes meet here, one for each face."],
  ["Spring", 76, 47, 83, 37, "Spring tension affects the feel of a turn."],
  [
    "Centre piece",
    63,
    73,
    74,
    79,
    "The centres define the colour of each face.",
  ],
  [
    "Centre cap",
    50,
    90,
    58,
    96,
    "Removing the cap exposes the tension adjustment.",
  ],
];
let disposePuzzle;
function home() {
  main.innerHTML = `<section class="home"><header><div><h1>Misha Magnusson</h1><p>Software engineer • Sweden</p></div>
 <div class="switch">${["Assembled", "Exploded", "X-ray"].map((s) => `<button>${s}</button>`).join("")}</div></header>
 <div class="stage grid"><div id="model"></div><div class="intro">I like taking things apart<br>to see how they work.<br><a class="link" href="#cv">View CV ↗</a></div></div></section>`;
  if (window.Puzzle && (disposePuzzle = Puzzle.mount($("#model"), parts)))
    return;
  // Static drawing and CSS puzzle for browsers without WebGL 2.
  const buttons = [...document.querySelectorAll(".switch button")];
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        buttons.forEach((btn) => btn.setAttribute("aria-pressed", btn === b));
        if (i === 1) exploded();
        else cube(i === 2);
      }),
  );
  buttons[1].click();
}
function exploded() {
  $("#model").innerHTML =
    `<div class="drawing"><img class="art" src="assets/cube.webp" alt="Exploded drawing of a puzzle cube">
 <svg class="leaders" aria-hidden="true">${parts.map(([, x, y, a, b]) => `<line x1="${x}%" y1="${y}%" x2="${a}%" y2="${b}%" stroke="currentColor"/><circle cx="${x}%" cy="${y}%" r="3" fill="currentColor"/>`).join("")}</svg>
 ${parts.map(([name, , , a, b], i) => `<button class="pin" aria-label="${name}" data-part="${i}" style="left:${a}%;top:${b}%">${i + 1}</button>`).join("")}</div>
 <div class="legend">${parts.map(([name], i) => `<button data-part="${i}"><span>${i + 1}</span>${name}</button>`).join("")}</div>
 <button class="info" hidden></button>`;
  const info = $(".info");
  let selected;
  function show(i) {
    info.hidden = i == null;
    if (i != null) info.textContent = parts[i][0] + " · " + parts[i][5];
    document
      .querySelectorAll("[data-part]")
      .forEach((b) => b.classList.toggle("on", b.dataset.part === i));
  }
  info.onclick = () => show((selected = undefined));
  document.querySelectorAll("[data-part]").forEach((b) => {
    const i = b.dataset.part;
    b.onmouseenter = () => show(i);
    b.onmouseleave = () => show(selected);
    b.onclick = () => show((selected = selected === i ? undefined : i));
  });
}
// Each sticker has a lattice position and a unit outward normal.
function cube(xray) {
  $("#model").innerHTML =
    `<div class="scene ${xray ? "xray" : ""}" tabindex="0" aria-label="Drag or use arrows to rotate cube"><div class="solid"></div></div>
 <div class="controls">${xray ? "Drag to rotate" : ["Mix", "Reset"].map((t) => `<button>${t}</button>`).join("")}</div>`;
  const solid = $(".solid"),
    scene = $(".scene");
  let pitch = -26,
    yaw = -38,
    stickers = [];
  const faces = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  function reset() {
    stickers = [];
    faces.forEach((n, c) => {
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const coords = [a, b];
          stickers.push({ p: n.map((v) => v || coords.pop()), n, c });
        }
    });
  }
  function turn(face) {
    const n = faces["RLDUFB".indexOf(face)],
      axis = n.findIndex(Boolean),
      dir = n[axis];
    function rotate(v) {
      const r = [...v],
        a = (axis + 1) % 3,
        b = (axis + 2) % 3;
      r[a] = -dir * v[b];
      r[b] = dir * v[a];
      return r;
    }
    for (const s of stickers)
      if (s.p[axis] === dir) {
        s.p = rotate(s.p);
        s.n = rotate(s.n);
      }
  }
  function orient() {
    solid.style.transform = `rotateX(${pitch}deg) rotateY(${yaw}deg)`;
  }
  function draw() {
    solid.innerHTML =
      stickers
        .map(({ p, n, c }) => {
          const [x, y, z] = p.map((v, i) => (v + n[i] * 0.5) * 100);
          return `<i style="background:${["#0646ed", "#ff8833", "#ffda52", "#f9f9f9", "#bac3ce", "#43b280"][c]};transform:translate3d(${x}%,${y}%,calc(var(--tile)*${z / 100})) rotateY(${n[0] * 90 + (n[2] < 0 ? 180 : 0)}deg) rotateX(${-n[1] * 90}deg)"></i>`;
        })
        .join("") + (xray ? "<b></b><b></b><b></b>" : "");
  }
  scene.onpointerdown = (e) => {
    scene.setPointerCapture(e.pointerId);
    scene.onpointermove = (m) => {
      yaw += m.movementX * 0.65;
      pitch -= m.movementY * 0.65;
      orient();
    };
  };
  scene.onlostpointercapture = () => (scene.onpointermove = null);
  scene.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    yaw += { ArrowLeft: -15, ArrowRight: 15 }[e.key] || 0;
    pitch += { ArrowUp: 15, ArrowDown: -15 }[e.key] || 0;
    orient();
  };
  document.querySelectorAll(".controls button").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.textContent === "Reset") reset();
        else if (b.textContent === "Mix")
          for (let i = 0; i < 20; i++)
            turn("RLDUFB"[Math.floor(Math.random() * 6)]);
        else turn(b.textContent);
        draw();
      }),
  );
  reset();
  orient();
  draw();
}
const projects = {
  rust: [
    "Rust benchmarks",
    "Rust benchmark extraction",
    "RUST / LSP / B.SC. THESIS",
    "How much of a Rust repository can I remove and still compile one function? I started my thesis with that question and no experience writing Rust.",
    "I used the Rust language server to follow dependencies and extract functions into standalone projects.",
    "The extracted code was over 99.4% smaller, but only 2.7% of the benchmarks compiled. Real repositories exposed language features my tool didn’t handle.",
    "Read the thesis",
    "https://thesis.mishamagnusson.com/",
    ["Rust repository", "Selected function", "Dependencies", "Benchmark"],
  ],
  chat: [
    "Intrachat",
    "Intrachat",
    "PYTHON / TCP / JUL–AUG 2025",
    "I wanted friends and families to choose who ran the server carrying their messages. I started out imagining a mobile app.",
    "I ran a Python server on my laptop. It accepted TCP connections, read JSON messages and routed each one by username.",
    "Building an offline queue taught me the difference between receiving a message on the server and delivering it to a person. Intrachat stayed a learning experiment.",
    "View source",
    "https://github.com/Michago6/intrachat",
    ["Sender", "Laptop server", "Offline queue", "Recipient"],
  ],
  farm: [
    "Harvest Valley",
    "Harvest Valley",
    "SCRATCH / 6 MONTHS / MS PAINT",
    "Inspired by Hay Day, I wanted a laid-back farming game I could play with friends. I started in August 2024. Each new feature made it feel more like a game I’d actually play.",
    "I built the game from scratch with visual blocks in Scratch, before AI coding tools were common. I drew every graphic by hand in MS Paint.",
    "The hardest part was the global leaderboard. TurboWarp’s cloud variables only accepted numbers, so I learned to pack everyone’s scores, IDs and display names into one integer.",
    "Play the game",
    "https://michago6.github.io/michagos-games/src/beta/beta1.2.html",
  ],
  media: [
    "Media pipeline",
    "Media pipeline",
    "AUTOMATION / GENERATIVE MEDIA",
    "I liked creating videos. I wanted to spend less time repeating the same production steps for every one.",
    "I connected script generation, asset gathering, animation and rendering. Prompts triggered image and video generation through an API.",
    "A video that used to take four hours or even days could be ready in about an hour. My videos earned hundreds of likes. The trick was deciding which creative choices to keep in human hands.",
    null,
    null,
    ["Script", "Generated assets", "Animation", "Render"],
  ],
};
function work(id) {
  if (!Object.hasOwn(projects, id)) id = "farm";
  const [, title, meta, why, how, lesson, link, url, steps] = projects[id];
  main.innerHTML = `<section><div class="tabs">${Object.entries(projects)
    .map(
      ([k, p]) =>
        `<a href="#work/${k}" ${k === id ? 'aria-current="page"' : ""}>${p[0]}</a>`,
    )
    .join("")}</div>
 <div class="split grid"><article class="copy"><div><h2>${title}</h2><p>${meta}</p></div>
 ${["The idea", "How I made it", "What I learned"].map((h, i) => `<div><h3>${h}</h3><p>${[why, how, lesson][i]}</p></div>`).join("")}
 ${
   id === "farm"
     ? `<details><summary>Inside the game</summary><p>Drive your tractor to gather wild seeds, grow crops and sell the harvest. Rare crops take longer but pay more. Spend the proceeds on tools, land and decorations. My little brother played for a month.</p>
 <p>I packaged the game as HTML with TurboWarp. Each new player appends an entry to the shared number. I encoded letters as pairs of digits (A = 01, a = 27) and wrote a bubble sort in Scratch to rank players locally.</p>
 <p>Separate save strings store layouts, skins and money. A check based on the string length and balance catches simple edits.</p></details>`
     : ""
 }
 ${link ? `<a class="link" href="${url}" rel="noreferrer" target="_blank">${link} ↗</a>` : ""}</article>
 <div class="figure">${steps ? flow(steps) : '<img class="art" src="assets/farm.webp" alt="Farm, tile grid and Scratch blocks shown in layers"><small>Concept illustration</small>'}</div></div></section>`;
}
function flow(steps) {
  return `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-label="Process diagram">${steps.map((s, i) => `<g transform="translate(200 ${52 + i * 95})"><path d="M-145 0L-85 -32H145L85 0Z M-145 0v15H85l60 -32v-15M85 0v15"/><path d="M-145 0H85V15H-145Z" fill="var(--blue)"/><text y="-11" fill="currentColor" stroke="none" text-anchor="middle" font-size="14">${s}</text>${i < 3 ? '<path stroke-dasharray="4" d="M0 16V63"/>' : ""}</g>`).join("")}</svg>`;
}
const internships = [
  "Visualised RadioNode performance with Perl and Gawk.",
  "Customised OpenSSL and OpenSSH in C.",
  "Investigated database inconsistencies with Python.",
];
// Use calendar months for durations and a single date for milestones.
const events = [
  {
    id: "scratch",
    name: "Scratch",
    title: "First Scratch project",
    role: "Programming",
    date: "10 Apr 2019",
    start: "2019-04-10",
    lines: [
      "My dad took me to a Scratch hackathon in Stockholm when I was twelve. At school I programmed LEGO Mindstorms robots with classmates for FIRST LEGO League.",
      "Those early experiments led to my first substantial Scratch project in 2019.",
    ],
  },
  {
    id: "school",
    name: "Technical Programme",
    title: "Westerlundska Gymnasiet",
    role: "Technical Programme",
    date: "Aug 2020 – Jun 2023",
    start: "2020-08",
    end: "2023-06",
    lines: [
      "I studied technology and received an academic scholarship for my work at school.",
    ],
  },
  {
    id: "degree",
    name: "Uppsala University",
    role: "B.Sc. in Computer Science",
    date: "Aug 2023 – Jun 2026",
    start: "2023-08",
    end: "2026-06",
    lines: [
      "Studied AI, cloud computing and cybersecurity across 180 credits.",
      "For my thesis I built a tool to extract Rust functions and their dependencies.",
    ],
  },
  {
    id: "award",
    name: "Maths award",
    title: "Award of Excellence",
    role: "Uppsala Mathematics Association",
    date: "Dec 2023",
    start: "2023-12",
    lines: [
      "I received the Award of Excellence in Introductory Mathematics during my first semester at Uppsala University.",
    ],
  },
  ...[2024, 2025].map((year) => ({
    id: year === 2024 ? "ericsson-2024" : "ericsson",
    name: "Ericsson",
    role: "Software Engineering Intern",
    date: `Jun – Aug ${year}`,
    start: `${year}-06`,
    end: `${year}-08`,
    lines: [
      year === 2024
        ? "I joined the RAN O&M Systems team to work on MoShell/AMOS, a tool for managing radio nodes."
        : "I returned to the RAN O&M Systems team for a second summer working on MoShell/AMOS.",
    ],
  })),
  {
    id: "teaching",
    name: "Teaching assistant",
    role: "Uppsala University",
    date: "Aug 2024 – Oct 2025",
    start: "2024-08",
    end: "2025-10",
    lines: [
      "Taught Information Technology and returned for another course offering.",
      "Also supported students in Program Design and Data Structures.",
    ],
  },
  {
    id: "farm",
    name: "Harvest Valley",
    role: "Multiplayer farming game",
    date: "Aug 2024 – Jan 2025",
    start: "2024-08",
    end: "2025-01",
    lines: [
      "I spent six months building a multiplayer farming game in Scratch and drawing every graphic by hand in MS Paint.",
      "I packed the global leaderboard into a single integer to work around the limits of TurboWarp’s cloud variables.",
    ],
    project: "farm",
  },
  {
    id: "chat",
    name: "Intrachat",
    role: "Self-hosted messaging",
    date: "28 Jul – 18 Aug 2025",
    start: "2025-07-28",
    end: "2025-08-18",
    project: "chat",
  },
  {
    id: "thesis",
    name: "Rust thesis",
    title: "Rust benchmarks",
    role: "Bachelor’s thesis",
    date: "Jun 2026",
    start: "2026-06",
    project: "rust",
  },
];
createTimeline(events);
function cvEntry(event) {
  const { id, role, date, name, title, lines, project } = event;
  const article = projects[project];
  const links = [];
  if (article) {
    links.push(`<a href="#work/${project}">Project story →</a>`);
    links.push(
      `<a href="${article[7]}" target="_blank" rel="noreferrer">${article[6]} ↗</a>`,
    );
  }
  if (id === "scratch")
    links.push(
      '<a href="https://scratch.mit.edu/projects/301250180/" target="_blank" rel="noreferrer">Open in Scratch ↗</a>',
    );

  const picture =
    id === "ericsson"
      ? tower()
      : id === "farm"
        ? '<img class="art" width="1" height="1" src="assets/farm.webp" alt="Concept drawing of the farm and its Scratch blocks">'
        : id === "thesis"
          ? flow(article[8])
          : "";

  return `<article id="entry-${id}" tabindex="-1">
    <div class="cv-date">${date}</div>
    <div class="cv-text">
      <h2>${title || name}</h2><h3>${role}</h3>
      ${(lines || article.slice(3, 5)).map((line) => `<p>${line}</p>`).join("")}
      ${id === "ericsson" ? `<p>Across both summers, I worked on three areas.</p><ul>${internships.map((t) => `<li>${t}</li>`).join("")}</ul>` : ""}
      ${id === "scratch" ? `<details class="robot">
        <summary><span>See the robot I built</span><span>Hide the robot</span></summary>
        <img src="assets/lego-robot.jpeg" loading="lazy" width="1599" height="1599" alt="My LEGO Mindstorms EV3 robot with two large wheels and a red front frame">
      </details>` : ""}
      ${links.length ? `<div class="cv-links">${links.join("")}</div>` : ""}
    </div>
    ${picture ? `<div class="cv-picture grid">${picture}</div>` : ""}
  </article>`;
}
function cv() {
  // Sort by the most recent month of each activity, then its start date.
  const newest = [...events].sort(
    (a, b) =>
      (b.end || b.start)
        .slice(0, 7)
        .localeCompare((a.end || a.start).slice(0, 7)) ||
      b.start.localeCompare(a.start),
  );
  main.innerHTML = `<section class="cv-page">
    <header>
      <img src="assets/headshot-suit.jpeg" alt="" width="96" height="96">
      <div><h1>Misha Magnusson</h1><p>Software engineer · Sweden</p></div>
      <a class="link" href="cv.pdf" download="Misha-Magnusson-CV.pdf">Download PDF ↓</a>
    </header>
    ${newest.map(cvEntry).join("")}
    <div class="cv-links"><a href="#contact">Get in touch ↗</a><button type="button">Back to top ↑</button></div>
  </section>`;
  $(".robot").ontoggle = ({currentTarget}) => {
    if (currentTarget.open) currentTarget.scrollIntoView({block:"nearest"});
  };
  $(".cv-page button").onclick = () => {
    main.scrollTop = 0;
    main.focus({ preventScroll: true });
  };
}
function tower() {
  return `<svg viewBox="0 0 300 300" class="diagram" stroke="currentColor" fill="none" stroke-width="1.7" aria-label="Radio tower">
 <path d="M5 240l125 -35 165 27-128 55Z M5 240v8l162 47 128-55v-8M167 287v8M150 5v235M125 241l20-200h10l20 200Z"/>
 ${[-1, 1]
   .map(
     (
       n,
     ) => `<g transform="translate(150 0) scale(${n} 1)"><rect x="14" y="28" width="13" height="62" rx="3" fill="var(--bg)"/><path d="M0 39h14M0 78h14M0 98h31v-8M0 101h31"/>
 ${[45, 60, 75].map((x) => `<path stroke="var(--blue)" stroke-width="3" d="M${x} ${60 - x * 0.72}q${x * 0.67} ${x * 0.72} 0 ${x * 1.44}"/>`).join("")}
 ${[0, 1, 2, 3, 4].map((i) => `<path d="M${11 + i * 3} ${102 + i * 28}H0l${14 + i * 3} 28"/>`).join("")}</g>`,
   )
   .join("")}
 <path fill="var(--bg)" d="M50 214l24-10 43 9v38l-23 10-44-11Z M50 214l44 10 23-11M94 224v37M58 249v-24l20 5v24"/></svg>`;
}
function about() {
  const greetings = [
    ["sv", "Hej, jag heter Misha."],
    ["fr", "Bonjour, je suis Misha."],
    ["en", "Hello, I’m Misha."],
    ["de", "Hallo, ich bin Misha."],
  ];
  main.innerHTML = `<section><header><h1 class="greeting" aria-label="Hello, I’m Misha.">
    ${greetings.map(([lang, phrase], i) => `<span aria-hidden="true" lang="${lang}" style="--step:${i}">${phrase}</span>`).join("")}
  </h1></header>
 <div class="split about"><div class="photo"><img alt="Misha Magnusson in a suit in front of an abstract painting" src="assets/headshot-suit.jpeg" width="970" height="971"></div>
 <div class="copy"><h3>I used to take things apart to find out how they worked. These days, I usually start by building something.</h3>
 <div><h3>First builds</h3><p>My dad took me to a Scratch hackathon in Stockholm. At school I built and programmed LEGO Mindstorms robots with classmates for FIRST LEGO League.</p></div>
 <div><h3>Uppsala Cubing</h3><p>I founded a student association for people who love solving puzzles. As chair, I also look after the less visible parts, from board meetings to bookkeeping.</p></div>
 <div><h3>At home</h3><p>I self-host services with Docker, experiment with local language models and work on something new I’ll share when it’s ready.</p></div>
 </div></div></section>`;
}
function contact() {
  main.innerHTML =
    '<section class="grid contact"><h1>Get in touch</h1><p>Want to talk about a project, a role or a puzzle?</p><a class="link" href="https://www.linkedin.com/in/misha-magnusson/" rel="noreferrer">Message me on LinkedIn ↗</a><a href="#cv">Explore my CV →</a></section>';
}
function route() {
  disposePuzzle?.();
  disposePuzzle = null;
  const [page, id] = location.hash.slice(1).split("/");
  const views = { index: home, work, about, cv, contact };
  const key = Object.hasOwn(views, page) ? page : "index";
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + key));
  document.body.classList.toggle("reading-cv", key === "cv");
  views[key](id);
  main.scrollTop = 0;
  const entry = key === "cv" && document.getElementById("entry-" + id);
  if (entry) entry.scrollIntoView({ block: "start" });
  (entry || main).focus({ preventScroll: true });
}
window.onhashchange = route;
route();
let clicks = 0;
$("#logo").onclick = () => {
  if (++clicks % 3 === 0) root.classList.toggle("print-blue");
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") root.classList.remove("print-blue");
  if (e.key === "?" && $(".switch")) {
    $(".switch button").click();
    $(".controls button").click();
  }
});
