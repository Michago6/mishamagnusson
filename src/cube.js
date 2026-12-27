import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const vec = (...a) => new T.Vector3(...a);
const axes = [
  vec(1, 0, 0),
  vec(-1, 0, 0),
  vec(0, 1, 0),
  vec(0, -1, 0),
  vec(0, 0, 1),
  vec(0, 0, -1),
];
const up = axes[2],
  faces = "RLUDFB";
const ease = (t) => t * t * t * (10 + t * (-15 + 6 * t));

export function mount(host, parts) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  canvas.className = "viewport";
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Drag outside the cube or use arrows to rotate. Drag a piece to twist. Circle a centre to turn its face. R L U D F B turn faces. Shift reverses.",
  );
  const q = (s) => host.querySelector(s);
  host.innerHTML = `
 <div class="annotations">
 <svg class="leaders" aria-hidden="true">${parts.map(() => '<line stroke="currentColor"/><circle r="3" fill="currentColor"/>').join("")}</svg>
 ${parts.map(([name], i) => `<button class="pin" aria-label="${name}" data-part="${i}">${i + 1}</button>`).join("")}
 <div class="legend">${parts.map(([name], i) => `<button data-part="${i}"><span>${i + 1}</span>${name}</button>`).join("")}</div>
 <button class="info" hidden></button></div>
 <div class="controls"><span>Drag the background to rotate. Drag a piece to twist.</span><button class="mix">Mix</button><button class="reset">Reset</button></div>
 <button class="recenter" title="Reset viewing angle" aria-label="Reset viewing angle">↺</button>`;
  host.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 30;
  const model = new T.Group();
  scene.add(model, new T.HemisphereLight(0xffffff, 0xc0c9d6, 1.9));
  const light = new T.DirectionalLight(0xffffff, 2.1);
  light.position.set(-4, 7, 5);
  scene.add(light);
  const initial = new T.Quaternion().setFromEuler(new T.Euler(0.36, -0.56, 0));
  model.quaternion.copy(initial);
  const paint = (color) =>
    new T.MeshStandardMaterial({ color, roughness: 0.48 });
  const metal = paint(0x929eae),
    white = paint(0xfafafa),
    blue = paint(0x104df8);
  const outline = new T.MeshBasicMaterial({
    side: T.BackSide,
    color: 0x10131d,
  });
  const body = paint(0xdfe3e9),
    shellLine = outline.clone();
  const colors = [
    0x084bfa, 0x00b661, 0xd9dfe6, 0xffcf00, 0xee182f, 0xff7108,
  ].map(paint);
  const core = new T.SphereGeometry(0.37, 32, 20);
  const block = new RoundedBoxGeometry(0.978, 0.978, 0.978, 3, 0.108);
  const tile = new RoundedBoxGeometry(0.91, 0.14, 0.91, 3, 0.069);
  const cylinder = (r, h) => new T.CylinderGeometry(r, r, h, 22);
  const shaft = cylinder(0.084, 1.03),
    hub = cylinder(0.18, 0.22),
    washer = cylinder(0.205, 0.059);
  const path = Array.from({ length: 96 }, (_, i) => {
    const t = i / 95,
      a = t * Math.PI * 11;
    return vec(0.14 * Math.cos(a), 0.42 * (t - 0.5), 0.14 * Math.sin(a));
  });
  const coil = new T.TubeGeometry(new T.CatmullRomCurve3(path), 96, 0.026, 6);
  const pieces = [],
    anchors = [];
  const stem = new T.CylinderGeometry(0.13, 0.25, 0.32, 16),
    foot = new T.CylinderGeometry(0.2, 0.28, 0.14, 20);
  const screw = cylinder(0.175, 0.07),
    collar = cylinder(0.24, 0.055);
  const slot = new T.BoxGeometry(0.22, 0.012, 0.044);
  const joint = paint(0x8895a4);
  const targets = [];
  function mesh(parent, geo, mat, line = outline) {
    const item = new T.Mesh(geo, mat);
    parent.add(item);
    if (line) {
      const edge = new T.Mesh(geo, line);
      edge.renderOrder = -1;
      edge.scale.setScalar(1.012);
      item.add(edge);
    }
    return item;
  }
  anchors[3] = mesh(model, core, white);
  axes.forEach((v, i) => {
    const arm = new T.Group();
    model.add(arm);
    arm.quaternion.setFromUnitVectors(up, v);
    mesh(arm, shaft, metal).position.y = 0.8;
    mesh(arm, hub, blue).position.y = 0.46;
    for (const y of [0.65, 1.13]) mesh(arm, washer, white).position.y = y;
    const spring = mesh(arm, coil, metal, null);
    spring.position.y = 0.89;

    if (i === 0) anchors[4] = spring;
  });
  // Piece orientation carries both the sticker normals and the exposed centre cap.
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const home = vec(x, y, z),
          rank = home.lengthSq();
        if (!rank) continue;
        const group = new T.Group();
        model.add(group);
        const piece = { home, pos: home.clone(), group };
        pieces.push(piece);
        // A retaining foot sits behind each edge and corner while the layers separate.
        if (rank > 1) {
          const socket = (piece.socket = new T.Group());
          group.add(socket);
          socket.quaternion.setFromUnitVectors(
            up,
            home.clone().normalize().negate(),
          );
          socket.position.copy(home).multiplyScalar(-0.43);
          mesh(socket, stem, joint, shellLine).position.y = 0.13;
          mesh(socket, foot, joint, shellLine).position.y = 0.28;
        }
        const base = mesh(group, block, body, shellLine);
        base.userData = { piece };
        targets.push(base);
        if (rank === 1) {
          const fitting = new T.Group();
          group.add(fitting);
          fitting.quaternion.setFromUnitVectors(up, home);
          mesh(fitting, collar, joint, null).position.y = 0.487;
          mesh(fitting, screw, metal, null).position.y = 0.515;
          for (const angle of [0, Math.PI / 2]) {
            const notch = mesh(fitting, slot, body, null);
            notch.position.y = 0.55;
            notch.rotation.y = angle;
          }
          piece.fitting = fitting;
        }
        if (home.equals(vec(0, 1, 1))) anchors[1] = base;
        if (home.equals(vec(1, 1, 1))) anchors[2] = base;
        if (home.equals(vec(1, 0, 0))) anchors[5] = base;
        axes.forEach((v, i) => {
          if (v.dot(home) !== 1) return;
          const sticker = mesh(group, tile, colors[i], shellLine);
          sticker.userData = { piece, normal: v };
          targets.push(sticker);
          sticker.quaternion.setFromUnitVectors(up, v);
          sticker.position.copy(v).multiplyScalar(0.435);
          if (rank === 1) piece.cap = sticker;
          if (home.equals(vec(-1, 1, 1)) && i === 2) anchors[0] = sticker;
          if (home.equals(vec(0, -1, 0))) anchors[6] = sticker;
        });
      }
  let mode = 1,
    spread = 1,
    ghost = 0,
    transition,
    frame = 0,
    drag,
    returnView,
    turn,
    selected,
    focused;
  let width, height;
  const queue = [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = [...document.querySelectorAll(".switch button")];
  const controls = q(".controls"),
    annotations = q(".annotations"),
    info = q(".info");
  const pins = [...host.querySelectorAll(".pin")],
    lines = host.querySelectorAll("line"),
    dots = host.querySelectorAll("circle");
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function inspect(i) {
    focused = i;
    info.hidden = i == null;
    if (i != null) info.textContent = parts[i][0] + " · " + parts[i][5];
    host
      .querySelectorAll("[data-part]")
      .forEach((b) => b.classList.toggle("on", +b.dataset.part === i));
    invalidate();
  }
  host.querySelectorAll("[data-part]").forEach((b) => {
    const i = +b.dataset.part;
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse") inspect(i);
    };
    b.onpointerleave = () => inspect(selected);
    b.onclick = () => inspect((selected = selected === i ? undefined : i));
  });
  info.onclick = () => inspect((selected = undefined));
  function setMode(next) {
    if (drag) finish({ pointerId: drag.id });
    mode = next;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", mode === i));
    annotations.inert = mode !== 1;
    controls.inert = mode !== 0;
    annotations.classList.toggle("visible", mode === 1);
    controls.classList.toggle("visible", mode === 0);
    inspect((selected = undefined));
    transition = { from: spread, alpha: ghost, time: performance.now() };
    invalidate();
  }
  buttons.forEach((b, i) => (b.onclick = () => setMode(i)));
  setMode(1);
  transition = null;
  // All three interactions (drag, settle, shuffle) use the same starting pose.
  const quarter = Math.PI / 2;
  function layerAt(axis, index) {
    return {
      axis,
      layer: pieces
        .filter((p) => p.pos.dot(axis) === index)
        .map((piece) => ({
          piece,
          orientation: piece.group.quaternion.clone(),
        })),
    };
  }
  function rotateLayer(move, angle, commit = false) {
    const rotation = new T.Quaternion().setFromAxisAngle(move.axis, angle);
    for (const { piece, orientation } of move.layer) {
      piece.group.quaternion
        .copy(orientation)
        .premultiply(rotation)
        .normalize();
      piece.pos.copy(piece.home).applyQuaternion(piece.group.quaternion);
      if (commit) piece.pos.round();
    }
  }
  const mix = q(".mix");
  function stopDrag() {
    if (drag && canvas.hasPointerCapture(drag.id))
      canvas.releasePointerCapture(drag.id);
    drag = null;
  }
  q(".reset").onclick = () => {
    stopDrag();
    queue.length = 0;
    turn = null;
    mix.disabled = false;
    for (const p of pieces) {
      p.pos.copy(p.home);
      p.group.quaternion.identity();
    }
    invalidate();
  };
  mix.onclick = () => {
    if (drag || turn || queue.length) return;
    let previous;
    for (let i = 0; i < 20; i++) {
      let axis;
      do axis = axes[Math.floor(Math.random() * 6)];
      while (previous && previous.dot(axis) !== 0);
      previous = axis;
      queue.push({ axis, to: Math.random() < 0.5 ? quarter : -quarter });
    }
    mix.disabled = true;
    invalidate();
  };
  function orient(dx, dy) {
    returnView = null;
    const axis = vec(dy, dx, 0);
    const angle = axis.length();
    model.quaternion
      .premultiply(new T.Quaternion().setFromAxisAngle(axis.normalize(), angle))
      .normalize();
    invalidate();
  }
  const ray = new T.Raycaster();
  function pointerRay(e) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      camera,
    );
  }
  function pick(e) {
    pointerRay(e);
    const hit = ray.intersectObjects(targets, false)[0];
    if (!hit) return;
    const { piece, normal } = hit.object.userData;
    // A cap rotates around its own outward normal. Measure the grab offset
    // in the actual face plane so a tilted cap still behaves like a circle.
    if (piece.cap) {
      const axis = piece.pos.clone();
      const worldAxis = axis.clone().applyQuaternion(model.quaternion);
      const plane = new T.Plane().setFromNormalAndCoplanarPoint(
        worldAxis,
        hit.point,
      );
      const offset = hit.point
        .clone()
        .sub(model.position)
        .projectOnPlane(worldAxis);
      // A dead-centre grab has no angular leverage. Use a straight middle
      // slice swipe there, and when the cap is almost edge-on.
      if (
        offset.length() > model.scale.x * 0.095 &&
        Math.abs(worldAxis.z) > 0.06
      )
        return { cap: true, axis, worldAxis, plane, offset };
    }
    const face = normal ? normal.clone() : hit.face.normal.clone();
    face.applyQuaternion(piece.group.quaternion);
    const n = axes.reduce((a, b) => (a.dot(face) > b.dot(face) ? a : b));
    // Compare the two possible swipe directions in screen space, even after orbiting.
    return [axes[0], axes[2], axes[4]]
      .filter((a) => !a.dot(n))
      .map((axis) => {
        const tangent = axis.clone().cross(n).applyQuaternion(model.quaternion);
        const screen = new T.Vector2(tangent.x, -tangent.y);
        return {
          axis,
          index: piece.pos.dot(axis),
          direction: screen.normalize(),
        };
      });
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    returnView = null;
    const options = mode === 0 ? pick(e) : null;
    if (options && (turn || queue.length)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, options };
    canvas.setPointerCapture(e.pointerId);
  };
  function track(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const delta = new T.Vector2(e.clientX - drag.x, e.clientY - drag.y);
    if (!drag.options) {
      const k = 4 / Math.min(width, height);
      orient(delta.x * k, delta.y * k);
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (drag.options.cap) {
      const { axis, worldAxis, plane, offset } = drag.options;
      if (!drag.move) {
        if (delta.length() < 4) return;
        drag.move = layerAt(axis, 1);
        drag.angle = 0;
      }
      pointerRay(e);
      const current = ray.ray.intersectPlane(plane, vec());
      if (!current) return;
      current.sub(model.position).projectOnPlane(worldAxis);
      // Ignore crossings through the axis rather than flipping by 180°.
      const cross = offset.clone().cross(current).dot(worldAxis);
      const dot = offset.dot(current);
      const step = Math.atan2(cross, dot);
      if (
        Math.abs(step) < Math.PI * 0.85 &&
        current.length() > model.scale.x * 0.06
      )
        drag.angle += step;
      offset.copy(current);
      rotateLayer(drag.move, drag.angle);
      invalidate();
      return;
    }
    if (!drag.move) {
      if (delta.length() < 5) return;
      const [a, b] = drag.options;
      const chosen =
        Math.abs(a.direction.dot(delta)) > Math.abs(b.direction.dot(delta))
          ? a
          : b;
      drag.move = layerAt(chosen.axis, chosen.index);
      drag.direction = chosen.direction;
      drag.radius = 1.5 * model.scale.x;
    }
    drag.angle = delta.dot(drag.direction) / drag.radius;
    rotateLayer(drag.move, drag.angle);
    invalidate();
  }
  function finish(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.move) {
      const from = drag.angle,
        to = Math.round(from / quarter) * quarter;
      turn = {
        ...drag.move,
        from,
        to,
        time: performance.now(),
        duration: 100 + 110 * Math.abs(to - from),
      };
      invalidate();
    }
    stopDrag();
  }
  canvas.onpointermove = track;
  canvas.onpointerup = (e) => {
    track(e);
    finish(e);
  };
  canvas.onlostpointercapture = canvas.onpointercancel = finish;
  canvas.onkeydown = (e) => {
    if (drag || turn || queue.length) return;
    if (
      mode === 0 &&
      /^[rludfb]$/i.test(e.key) &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      queue.push({
        axis: axes[faces.indexOf(e.key.toUpperCase())],
        to: e.shiftKey ? quarter : -quarter,
      });
      invalidate();
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    orient(
      { ArrowLeft: -0.24, ArrowRight: 0.24 }[e.key] || 0,
      { ArrowUp: -0.24, ArrowDown: 0.24 }[e.key] || 0,
    );
  };
  q(".recenter").onclick = () => {
    returnView = { from: model.quaternion.clone(), time: performance.now() };
    invalidate();
  };
  function labels() {
    const placed = [];
    const compact = width < 640;
    anchors.forEach((obj, i) => {
      const p = obj.getWorldPosition(vec()).project(camera);
      const x = ((p.x + 1) * width) / 2,
        y = ((1 - p.y) * height) / 2;
      let a, b;
      for (let j = 0; j < 20; j++) {
        const angle = [-2.2, -1.2, -0.8, -1.9, 0.75, 0.3, 0.4][i] + j * 2.4;
        const length = (compact ? 27 : 61) + Math.floor(j / 6) * 14;
        a = x + Math.cos(angle) * length;
        b = y + Math.sin(angle) * length;
        if (
          a > 15 &&
          a < width - 15 &&
          b > 15 &&
          b < height - 15 &&
          !placed.some(
            ([u, v]) => Math.hypot(u - a, v - b) < (compact ? 32 : 44),
          )
        )
          break;
      }
      a = Math.max(15, Math.min(width - 15, a));
      b = Math.max(15, Math.min(height - 15, b));
      placed.push([a, b]);
      pins[i].style.left = a + "px";
      pins[i].style.top = b + "px";
      lines[i].setAttribute("x1", x);
      lines[i].setAttribute("y1", y);
      lines[i].setAttribute("x2", a);
      lines[i].setAttribute("y2", b);
      dots[i].setAttribute("cx", x);
      dots[i].setAttribute("cy", y);
      lines[i].style.color = dots[i].style.color =
        focused === i ? "var(--blue)" : "";
    });
  }
  function render(now) {
    frame = 0;
    if (!width || !height) return;
    const progress = (anim, duration) =>
      reduce.matches
        ? 1
        : Math.max(0, Math.min(1, (now - anim.time) / duration));
    if (transition) {
      const t = ease(progress(transition, 850));
      spread = T.MathUtils.lerp(transition.from, Number(mode === 1), t);
      ghost = T.MathUtils.lerp(transition.alpha, Number(mode === 2), t);
      if (t === 1) transition = null;
    }
    if (returnView) {
      const t = ease(progress(returnView, 440));
      model.quaternion.slerpQuaternions(returnView.from, initial, t);
      if (t === 1) returnView = null;
    }
    if (!turn && queue.length) {
      const { axis, to } = queue.shift();
      turn = { ...layerAt(axis, 1), from: 0, to, time: now, duration: 165 };
    }
    if (turn) {
      const t = progress(turn, turn.duration);
      const f = turn.from === 0 ? ease(t) : 1 - (1 - t) ** 3;
      rotateLayer(turn, T.MathUtils.lerp(turn.from, turn.to, f), t === 1);
      if (t === 1) {
        turn = null;
        mix.disabled = queue.length > 0;
      }
    }
    const dark = document.documentElement.matches(".dark,.print-blue");
    const ink = dark ? 0xe1e7f2 : 0x10131d;
    outline.color.set(ink);
    shellLine.color.set(ink);
    body.color.set(dark ? 0x343946 : 0x262933);
    for (const m of [body, shellLine, ...colors]) {
      const transparent = ghost > 0;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.depthWrite = !transparent;
        m.needsUpdate = true;
      }
      m.opacity =
        1 - ghost * (m === shellLine ? 0.965 : m === body ? 0.984 : 0.91);
    }
    // An orthographic lens keeps the drawing's parallel edges parallel.
    const compact = width < 640;
    const distance = vec().setScalar(1 + spread * 1.12);
    for (const p of pieces) {
      p.group.position.copy(p.pos).multiply(distance);
      if (p.socket) {
        p.socket.visible = spread > 0.01;
        p.socket.scale.setScalar(spread);
      }
      if (p.cap) {
        // Recess the screw as the cap seats. Its tip at 0.556 must stay
        // behind the cap's inner surface (0.365 + 0.47 * spread).
        const recess = Math.max(0, 0.21 - 0.4 * spread);
        p.fitting.position.copy(p.home).multiplyScalar(-recess);
        p.fitting.visible = spread > 0.1;
        p.cap.position.copy(p.home).multiplyScalar(0.435 + spread * 0.47);
      }
    }
    // Fit the projected bounding box even with the long axis pointing vertically.
    const extent = distance.clone().addScalar(0.53);
    const matrix = new T.Matrix4().makeRotationFromQuaternion(
      model.quaternion,
    ).elements;
    const radius = (k) =>
      Math.abs(matrix[k]) * extent.x +
      Math.abs(matrix[k + 4]) * extent.y +
      Math.abs(matrix[k + 8]) * extent.z;
    const size = Math.min(
      width / (compact ? 4.6 + 2.9 * spread : 5.4 + 2.4 * spread),
      height / (5.6 + 2.7 * spread),
      (width * (compact ? 0.485 : 0.46)) / radius(0),
      (height * 0.456) / radius(1),
    );
    model.scale.setScalar(size);
    model.position.set(
      compact ? 0 : width * 0.024,
      compact ? 0 : height * 0.025,
      0,
    );
    camera.position.z = width + height;
    camera.far = 2 * camera.position.z;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (mode === 1) labels();
    if (transition || returnView || turn || queue.length) invalidate();
  }
  const resize = new ResizeObserver(() => {
    width = host.clientWidth;
    height = host.clientHeight;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(width, height, false);
    invalidate();
  });
  resize.observe(host);
  const theme = new MutationObserver(invalidate);
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    theme.disconnect();
    const resources = new Set();
    model.traverse((o) => {
      if (o.isMesh) {
        resources.add(o.geometry);
        resources.add(o.material);
      }
    });
    resources.forEach((o) => o.dispose());
    renderer.dispose();
  };
}
