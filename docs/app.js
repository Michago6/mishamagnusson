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
const jobs = {
  degree: [
    "Uppsala University",
    "B.Sc. in Computer Science",
    "Aug 2023 – Jun 2026",
    [[7, 35]],
    [
      "Studied AI, cloud computing and cybersecurity across 180 credits.",
      "Received the Uppsala Mathematics Association award for excellence in introductory mathematics in 2023.",
      "For my thesis I built a tool to extract Rust functions and their dependencies.",
    ],
  ],
  ericsson: [
    "Ericsson",
    "Software Engineering Intern",
    "Summers 2024 & 2025",
    [
      [17, 3],
      [29, 3],
    ],
    [
      "Visualised RadioNode performance with Perl and Gawk.",
      "Customised OpenSSL and OpenSSH in C.",
      "Investigated database inconsistencies with Python.",
    ],
  ],
  teaching: [
    "Teaching assistant",
    "Uppsala University",
    "Aug 2024 – Oct 2025",
    [[19, 15]],
    [
      "Taught Information Technology and returned for another course offering.",
      "Also supported students in Program Design and Data Structures.",
    ],
  ],
};
function cv(id) {
  if (!Object.hasOwn(jobs, id)) id = "ericsson";
  const [title, role, date, , lines] = jobs[id];
  main.innerHTML = `<section><header><h1>Interactive CV</h1><a class="link" href="cv.pdf" download="Misha-Magnusson-CV.pdf">Download PDF ↓</a></header>
 <div class="grid"><div class="chart"><div class="track"><div></div><span>2023<span>2024</span><span>2025</span><span>2026</span></span></div>
 ${Object.entries(jobs)
   .map(
     ([k, [name, label, , ranges]]) =>
       `<a class="track" href="#cv/${k}" ${k === id ? 'aria-current="page"' : ""}><div>${name}<small>${label}</small></div><span>${ranges.map(([start, duration]) => `<b style="left:${(start / 48) * 100}%;width:${(duration / 48) * 100}%">${duration === 3 ? "Jun–Aug" : jobs[k][2]}</b>`).join("")}</span></a>`,
   )
   .join("")}</div>
 <div class="split detail"><article class="copy"><div><h2>${title}</h2><p>${role} · ${date}</p></div>${lines.map((l) => `<p>${l}</p>`).join("")}${id === "degree" ? '<a class="link" href="#work/rust">Explore thesis ↗</a>' : ""}</article>
 ${id === "ericsson" ? tower() : flow(id === "degree" ? ["Computer science", "Rust research", "Thesis"] : ["Program design", "Algorithms", "Data structures"])}</div></div></section>`;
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
  main.innerHTML = `<section><header><h1>Hej, I’m Misha.</h1></header>
 <div class="split about"><div class="photo"><img alt="Misha Magnusson in a suit in front of an abstract painting" src="assets/headshot-suit.jpeg" width="970" height="971"></div>
 <div class="copy"><h3>I used to take things apart to find out how they worked. These days, I usually start by building something.</h3>
 <div><h3>First builds</h3><p>My dad took me to a Scratch hackathon in Stockholm. At school I built and programmed LEGO Mindstorms robots with classmates for FIRST LEGO League.</p></div>
 <div><h3>Uppsala Cubing</h3><p>I founded a student association for people who love solving puzzles. As chair, I also look after the less visible parts, from board meetings to bookkeeping.</p></div>
 <div><h3>At home</h3><p>I self-host services with Docker, experiment with local language models and work on something new I’ll share when it’s ready.</p></div>
 <div class="tabs">${["Hej", "Bonjour", "Hello", "Hallo"].map((s) => `<button>${s}</button>`).join("")}</div></div></div></section>`;
  const buttons = [...document.querySelectorAll(".tabs button")];
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        $("h1").textContent = [
          "Hej, jag heter Misha.",
          "Bonjour, je suis Misha.",
          "Hello, I’m Misha.",
          "Hallo, ich bin Misha.",
        ][i];
        buttons.forEach((el) => el.toggleAttribute("aria-current", el === b));
      }),
  );
  buttons[0].setAttribute("aria-current", "true");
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
  views[key](id);
  main.scrollTop = 0;
  main.focus({ preventScroll: true });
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
