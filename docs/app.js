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
 <div class="switch">${["Assembled", "Exploded"].map((s) => `<button>${s}</button>`).join("")}</div></header>
 <div class="stage grid"><div id="model"></div><div class="intro">I like taking things apart<br>to see how they work.<br><a class="link" href="#cv">View my CV →</a></div></div></section>`;
  if (window.Puzzle && (disposePuzzle = Puzzle.mount($("#model"), parts)))
    return;
  // Static drawing and CSS puzzle for browsers without WebGL 2.
  const buttons = [...document.querySelectorAll(".switch button")];
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        buttons.forEach((btn) => btn.setAttribute("aria-pressed", btn === b));
        if (i === 1) exploded();
        else cube();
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
function cube() {
  $("#model").innerHTML =
    `<div class="scene" tabindex="0" aria-label="Drag or use arrows to rotate cube"><div class="solid"></div></div>
 <div class="controls">${["Mix", "Reset"].map((t) => `<button>${t}</button>`).join("")}</div>`;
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
        .join("");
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
const stories = {
  rust: {
    tools: "RUST / LSP / B.SC. THESIS",
    why: "How much of a Rust repository can I remove and still compile one function? I started my thesis with that question and no experience writing Rust.",
    how: "I used the Rust language server to follow dependencies and extract functions into standalone projects.",
    lesson: "The extracted code was over 99.4% smaller, but only 2.7% of the benchmarks compiled. Real repositories exposed language features my tool didn’t handle.",
    link: "Read the thesis",
    url: "https://thesis.mishamagnusson.com/",
    steps: [
      "Rust repository",
      "Selected function",
      "Dependencies",
      "Benchmark"
    ]
  },
  chat: {
    tools: "PYTHON / TCP / JUL–AUG 2025",
    why: "I wanted friends and families to choose who ran the server carrying their messages. I started out imagining a mobile app.",
    how: "I ran a Python server on my laptop. It accepted TCP connections, read JSON messages and routed each one by username.",
    lesson: "Building an offline queue taught me the difference between receiving a message on the server and delivering it to a person. Intrachat stayed a learning experiment.",
    link: "View source",
    url: "https://github.com/Michago6/intrachat",
    steps: [
      "Sender",
      "Laptop server",
      "Offline queue",
      "Recipient"
    ]
  },
  farm: {
    tools: "SCRATCH / 6 MONTHS / MS PAINT",
    why: "Inspired by Hay Day, I wanted a laid-back farming game I could play with friends. I started in August 2024. Each new feature made it feel more like a game I’d actually play.",
    how: "I built the game from scratch with visual blocks in Scratch, before AI coding tools were common. I drew every graphic by hand in MS Paint.",
    lesson: "The hardest part was the global leaderboard. TurboWarp’s cloud variables only accepted numbers, so I learned to pack everyone’s scores, IDs and display names into one integer.",
    link: "Play the game",
    url: "https://michago6.github.io/michagos-games/src/beta/beta1.2.html"
  },
  media: {
    tools: "AUTOMATION / GENERATIVE MEDIA",
    why: "I liked creating videos. I wanted to spend less time repeating the same production steps for every one.",
    how: "I used language models to write structured scripts. The pipeline generated narration with text-to-speech, requested images and video clips through an API, then animated and rendered the result.",
    lesson: "A video that used to take four hours or even days could be ready in about an hour. My videos earned hundreds of likes. The trick was deciding which creative choices to keep in human hands.",
    steps: [
      "Script",
      "Generated assets",
      "Animation",
      "Render"
    ]
  }
};
function flow(steps) {
  return `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-label="Process diagram">${steps.map((s, i) => `<g transform="translate(200 ${52 + i * 95})"><path d="M-145 0L-85 -32H145L85 0Z M-145 0v15H85l60 -32v-15M85 0v15"/><path d="M-145 0H85V15H-145Z" fill="var(--blue)"/><text y="-11" fill="currentColor" stroke="none" text-anchor="middle" font-size="14">${s}</text>${i < 3 ? '<path stroke-dasharray="4" d="M0 16V63"/>' : ""}</g>`).join("")}</svg>`;
}
const homeServer = {
  id: "home-server",
  name: "Home server",
  categories: "Projects",
  role: "Self-hosting",
  date: "Ongoing",
  lines: [
    "I bought a scrappy second-hand PC for $40, upgraded it to 8 TB of storage and turned it into a home server for my photos and files.",
    "I run Immich in Docker to organise photos and use Syncthing to keep folders in sync. Tailscale lets me reach the server when I’m away from home.",
    "Running services I use every day gives me practice with containers, file synchronisation and private networking.",
  ],
};

// Use calendar months for durations and a single date for milestones.
const events = [
  {
    id: "scratch",
    categories: "Projects",
    name: "Scratch",
    title: "First Scratch project",
    link: "Open in Scratch",
    url: "https://scratch.mit.edu/projects/301250180/",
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
    categories: "Education",
    name: "Technical Programme",
    title: "Westerlundska Gymnasiet",
    role: "Technical Programme",
    date: "Aug 2020 – Jun 2023",
    start: "2020-08",
    end: "2023-06",
    lines: [
      "I studied technology and received a SEK 1,000 academic scholarship from Sparbanken.",
    ],
  },
  {
    id: "degree",
    categories: "Education",
    name: "Uppsala University",
    role: "B.Sc. in Computer Science · 180 credits · GPA 4.29 / 5.00",
    link: "View study plan",
    url: "https://www.uu.se/en/study/outline?query=3337",
    date: "Aug 2023 – Jun 2026",
    start: "2023-08",
    end: "2026-06",
    lines: [
      "I studied programming, data structures, computer architecture, operating systems and mathematics. I chose AI, cloud computing and cybersecurity as my electives.",
      "My coursework also covered database design, computer networks, logic, automata theory and the semantics of programming languages.",
      "For my thesis I built a tool to extract Rust functions and their dependencies.",
    ],
  },
  {
    id: "award",
    categories: "Education",
    name: "Maths award",
    title: "Award of Excellence",
    role: "Uppsala Mathematics Association",
    date: "6 Dec 2023",
    start: "2023-12-06",
    lines: [
      "I received the Award of Excellence in Introductory Mathematics during my first semester at Uppsala University.",
    ],
  },
  {
    id: "ericsson-2024",
    name: "Ericsson",
    categories: "Employment",
    role: "Software Engineering Intern",
    date: "Jun – Aug 2024",
    start: "2024-06",
    end: "2024-08",
    lines: [
      "I joined the RAN O&M Systems team to work on MoShell/AMOS. I built graphs in Perl and Gawk that let engineers see short peaks in radio performance data that 15-minute averages hid.",
      "For some measurements, I could plot a sample every six seconds. I also built views of radio interference and antenna measurements to help engineers spot cabling problems.",
      "I wrote a Python script that grouped duplicate database inconsistencies across radio nodes so engineers could review each distinct issue once. I also adapted OpenSSL and OpenSSH in C.",
    ],
  },
  {
    id: "ericsson",
    name: "Ericsson",
    categories: "Employment",
    role: "Software Engineering Intern",
    date: "23 Jun – 28 Aug 2025",
    start: "2025-06-23",
    end: "2025-08-28",
    lines: [
      "I returned to the MoShell/AMOS team and sped up downloads by reusing one TLS session for multiple files. I also fixed a problem that stopped large batches of performance files from producing results.",
      "Running the same command twice could draw the same network with different cable lengths. I fixed the Perl layout code and extended the diagrams to show connections to indoor radio units.",
      "I fixed a bug in Gawk’s C code so pressing Ctrl+C cancelled the running command without closing the entire session. I reported the issue to the Gawk maintainers.",
    ],
  },
  {
    id: "teaching",
    categories: "Employment",
    name: "Teaching assistant",
    role: "Uppsala University",
    date: "Aug 2024 – Oct 2025",
    start: "2024-08",
    end: "2025-10",
    lines: [
      "I led introductory seminars in Information Technology (1DT051) and returned for a second course offering. I also held code reviews and supported students in Program Design and Data Structures (1DL201).",
    ],
  },
  {
    id: "farm",
    categories: "Projects",
    name: "Harvest Valley",
    role: "Multiplayer farming game",
    date: "Aug 2024 – Jan 2025",
    start: "2024-08",
    end: "2025-01",
    lines: [
      "I made a farming game for friends, complete with hand-drawn graphics and a global leaderboard stored in a single number.",
    ],
    project: "farm",
  },
  {
    id: "chat",
    categories: "Projects",
    name: "Intrachat",
    role: "Self-hosted messaging",
    date: "28 Jul – 18 Aug 2025",
    start: "2025-07-28",
    end: "2025-08-18",
    lines: ["I built a Python messaging prototype that lets a group run its own server and queue messages for offline recipients."],
    project: "chat",
  },
  {
    id: "thesis",
    categories: "Projects Education",
    name: "Rust thesis",
    title: "Rust benchmarks",
    role: "Bachelor’s thesis",
    date: "Jun 2026",
    start: "2026-06",
    lines: ["I built a tool that extracts a Rust function and its dependencies from a larger repository to create a standalone benchmark."],
    project: "rust",
  },
  {
    id: "media", name: "Media pipeline", role: "Automated video production",
    categories: "Projects", project: "media",
    date: "26 Sep – 8 Dec 2026",
    start: "2026-09-26",
    end: "2026-12-08",
    lines: ["I automated repetitive production tasks so I could spend more time on the creative decisions behind each video. In December I moved on to another project."],
  },
  {
    id: "cubing",
    name: "Uppsala Cubing",
    role: "Founder and chairman",
    categories: "Leadership",
    date: "6 Oct 2023 – Present",
    start: "2023-10-06",
    ongoing: true,
    lines: [
      "I founded Uppsala Cubing so students could meet and solve Rubik’s Cubes together. I still chair the association. We meet regularly and had 39 members in December 2026.",
      "I run board meetings and divide the work among board members. We receive public funding through Sverok, so I also make sure we keep accurate accounts and records of our decisions.",
    ],
    meetup: "https://discord.gg/xGV8G5yFjY",
    link: "Uppsala Cubing on Sverok",
    url: "https://ebas.sverok.se/forening/UppsalaCubing",
  },
];
createTimeline(events);

// The demo keeps the original letter codes and fills the remaining slots through 99.
const encoderAlphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 " +
  Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i))
    .filter(c => !/[a-z0-9]/i.test(c)).join("") +
  "åäö€";

function projectDetails(project) {
  const {tools,why,how,lesson} = stories[project];
  return `<p class="tech">${tools}</p>
    <h4>Why I started</h4><p>${why}</p>
    <h4>How I built it</h4><p>${how}</p>
    <h4>What I learned</h4><p>${lesson}</p>
    ${project==="farm"?`<h4>Inside the game</h4>
    <p>Drive your tractor to gather wild seeds, grow crops and sell the harvest. Rare crops take longer but pay more. Spend the proceeds on tools, land and decorations. My little brother played for a month.</p>
    <p>I packaged the game as HTML with TurboWarp. Each new player appends an entry to the shared number. I encoded letters as pairs of digits (A = 01, a = 27) and wrote a bubble sort in Scratch to rank players locally.</p>
    <div class="encoder">
      <label for="encoder-name">Try encoding a name</label>
      <input id="encoder-name" maxlength="14" value="Misha" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="encoder-hint">
      <output for="encoder-name"></output>
      <small id="encoder-hint">This demo uses codes 01–99 for A–Z, a–z, digits, spaces, keyboard symbols, å, ä, ö and €.</small>
    </div>
    <p>Separate save strings store layouts, skins and money. A check based on the string length and balance catches simple edits.</p>`:""}`;
}

function experienceEntry(event, selected) {
  const {id,role,date,name,title,lines,project,categories} = event;
  const story = stories[project];
  const picture = id==="home-server" ?
    '<img src="assets/storage-upgrade.webp" width="1440" height="1918" loading="lazy" alt="Me upgrading the storage in my second-hand PC to 8 TB">' :
    id==="cubing" ? '<img src="assets/uppsala-cubing.png" width="2000" height="1500" alt="Uppsala Cubing Kubklubb logo">' :
    id==="ericsson" ? tower() :
    project==="farm" ? '<img width="960" height="432" src="assets/harvest-valley-icon.png" alt="Harvest Valley logo with two farmers and a red barn">' :
    story?.steps ? flow(story.steps) : "";
  let body = lines.slice(1).map(line=>`<p>${line}</p>`).join("");
  let toggle = "More details";
  if(story){
    body=projectDetails(project);
    toggle="Explore project";
  } else if (id.startsWith("ericsson")){
    toggle="What I worked on";
  } else if (id === "home-server") {
    toggle="Explore project";
  } else if (id === "award") {
    body = '<img class="entry-photo" src="assets/maths-award.webp" loading="lazy" width="1280" height="934" alt="Uppsala Mathematics Association certificate recognising Misha Magnusson’s outstanding results in introductory mathematics on 6 December 2023.">';
    toggle = "See the award";
  } else if (id === "school") {
    body = '<img class="entry-photo" src="assets/scholarship.webp" loading="lazy" width="961" height="1280" alt="Sparbanken i Enköping scholarship certificate awarding Misha Magnusson SEK 1,000 on 2 June 2023 for curiosity, analytical thinking and a positive influence on classmates.">';
    toggle = "See the scholarship";
  } else if(id==="scratch"){
    body+='<img class="entry-photo" src="assets/lego-robot.jpeg" loading="lazy" width="1599" height="1599" alt="My LEGO Mindstorms EV3 robot with two large wheels and a red front frame">';
    toggle="See the robot I built";
  }
  const {link, url} = story || event;
  return `<article id="entry-${id}" data-categories="${categories}" tabindex="-1">
    <div class="cv-date">${date}</div>
    <div class="cv-text">
      <h2>${title||name}</h2><h3>${role}</h3>
      <p>${lines[0]}</p>
      <div class="cv-links">
        ${body?`<button aria-controls="story-${id}" aria-expanded="${id===selected}">${toggle}</button>`:""}
        ${event.meetup ? `<a href="${event.meetup}" target="_blank" rel="noreferrer">Meetups on Discord ↗</a>` : ""}
        ${url?`<a href="${url}" target="_blank" rel="noreferrer">${link} ↗</a>`:""}
      </div>
      ${body?`<div class="story" id="story-${id}" ${id===selected?"":"inert"}><div>${body}</div></div>`:""}
    </div>
    ${picture?`<div class="cv-picture grid">${picture}</div>`:""}
  </article>`;
}
function experience(selected) {
  const newest = [...events].sort((a,b)=>
    Number(!!b.ongoing) - Number(!!a.ongoing) ||
    (b.end || b.start).slice(0,7).localeCompare((a.end || a.start).slice(0,7)) ||
    b.start.localeCompare(a.start));
  const filters=["All","Employment","Projects","Education","Leadership"];
  main.innerHTML=`<section class="cv-page">
    <header>
      <img src="assets/headshot-suit.jpeg" alt="" width="96" height="96">
      <div><h1>CV</h1><p>Misha Magnusson · Software engineer</p></div>
      <a class="link" href="cv.pdf" download="Misha-Magnusson-CV.pdf">Download CV ↓</a>
    </header>
    <div class="tabs" role="group" aria-label="Filter CV">${filters.map(f=>`<button aria-pressed="${f==="All"}">${f}</button>`).join("")}</div>
    ${newest.map(e=>experienceEntry(e,selected)).join("")}
    ${experienceEntry(homeServer, selected)}
    <div class="cv-links"><a href="#contact">Get in touch ↗</a><button type="button">Back to top ↑</button></div>
  </section>`;
  const tabs=main.querySelectorAll(".tabs button");
  const entries=main.querySelectorAll("article");
  for(const tab of tabs)tab.onclick=()=>{
    for(const button of tabs)button.setAttribute("aria-pressed",button===tab);
    const filter=tab.textContent;
    for(const entry of entries){
      entry.hidden=filter!=="All"&&!entry.dataset.categories.split(" ").includes(filter);
    }
    if(selected)history.replaceState(null,"","#cv");
  };
  for(const button of main.querySelectorAll("[aria-controls]")){
    const panel=document.getElementById(button.getAttribute("aria-controls"));
    button.onclick=()=>{
      const opening=panel.inert;
      panel.inert=!opening;
      button.setAttribute("aria-expanded", opening);
      if (opening && main.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom < 180) {
        button.scrollIntoView({
          block: "center",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      }
      if (!opening && panel.id === "story-" + selected) {
        history.replaceState(null, "", "#cv");
      }
    };
  }
  const input = $("#encoder-name");
  const output = $(".encoder output");
  input.oninput = () => {
    const codes = [];
    for (const character of input.value.normalize("NFC")) {
      const code = encoderAlphabet.indexOf(character) + 1;
      if (!code) {
        output.textContent = `Unsupported character: ${character}`;
        return;
      }
      codes.push(String(code).padStart(2, "0"));
    }
    output.textContent = codes.join(" ") || "Enter a name";
  };
  input.oninput();
  $(".cv-page > .cv-links button").onclick=()=>{
    main.scrollTop=0;
    main.focus({preventScroll:true});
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
 <div><h3>Uppsala Cubing</h3><p>I founded a student association for people who love solving puzzles. As chair, I also look after the less visible parts, from board meetings to bookkeeping.</p></div>
 <div><h3>At home</h3><p>I run a <a class="server-link" href="#cv/home-server">home server</a> and experiment with local language models. I use AI-assisted coding on personal projects, including one I’ll share when it’s ready.</p></div>
 </div></div></section>`;
}
function contact() {
  main.innerHTML =
    '<section class="grid contact"><h1>Get in touch</h1><p>Want to talk about a project, a role or a puzzle?</p><a class="link" href="https://www.linkedin.com/in/misha-magnusson/" rel="noreferrer">Message me on LinkedIn ↗</a><a href="#cv">View my CV →</a></section>';
}
function route() {
  disposePuzzle?.();
  disposePuzzle = null;
  let [page, id] = location.hash.slice(1).split("/");
  // Preserve old project and Experience bookmarks.
  if(page==="work" || page==="experience" || page==="cv"){
    page="cv";
    if(id==="rust")id="thesis";
  }
  const views = { index: home, cv: experience, about, contact };
  const key = Object.hasOwn(views, page) ? page : "index";
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + key));
  document.body.classList.toggle("reading-experience", key === "cv");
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
