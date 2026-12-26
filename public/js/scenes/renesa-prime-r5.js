window.vtModels["fan"] = function build() {
  const T = THREE,
    box = q("#fanview"),
    R = new T.WebGLRenderer({ alpha: true, antialias: true }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.1, 80),
    pi = Math.PI;
  R.setPixelRatio(
    Math.min(devicePixelRatio, choice === "full" ? 1.8 : balanced ? 1.05 : 1.6),
  );
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.22;
  const room = new T.Scene();
  room.background = new T.Color(0x555963);
  for (let [x, y, z, v] of [
    [1, 4, 1, 6],
    [-3, 1, 3, 4],
    [3, 0, -4, 9],
    [-2, -3, -4, 2],
    [4, -2, 2, 1],
  ]) {
    let panel = new T.Mesh(
      new T.PlaneGeometry(3, 6),
      new T.MeshBasicMaterial({
        color: new T.Color(v, v, v),
        side: T.DoubleSide,
      }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  let envGen = new T.PMREMGenerator(R),
    envMap = envGen.fromScene(room, 0.035);
  scene.environment = envMap.texture;
  envGen.dispose();
  room.children.forEach((x) => {
    x.geometry.dispose();
    x.material.dispose();
  });
  function group(parent) {
    let g = new T.Group();
    parent.add(g);
    return g;
  }
  let main = group(scene),
    body = group(main),
    rotor = group(main),
    cover = group(main),
    stator = group(main);
  function mat(color, metalness = 0.86, roughness = 0.28) {
    return new T.MeshStandardMaterial({ color, metalness, roughness });
  }
  const steel = mat(0xbfc6cb, 0.96, 0.19),
    iron = mat(0x174778, 0.78, 0.35),
    black = mat(0x11151a),
    cu = mat(0xe66b24, 0.95, 0.21),
    brass = mat(0xb07a44),
    dark = mat(0x59626a);
  function mesh(g, geo, m, x = 0, y = 0, z = 0) {
    let a = new T.Mesh(geo, m);
    a.position.set(x, y, z);
    g.add(a);
    return a;
  }
  function cyl(g, r, h, z, m, n = 64) {
    let a = mesh(g, new T.CylinderGeometry(r, r, h, n), m, 0, 0, z);
    a.rotation.x = pi / 2;
    return a;
  }
  function ring(g, r, w, z, m) {
    return mesh(g, new T.TorusGeometry(r, w, 10, 80), m, 0, 0, z);
  }
  function block(g, x, y, z, a, b, c, m) {
    return mesh(g, new T.BoxGeometry(a, b, c), m, x, y, z);
  }
  function radial(g, n, f) {
    for (let i = 0; i < n; i++) {
      let a = group(g);
      a.rotation.z = (i * 2 * pi) / n;
      f(a, i);
    }
  }
  function sleeve(g, r, l, z, m) {
    let a = mesh(g, new T.CylinderGeometry(r, r, l, 80, 1, true), m, 0, 0, z);
    a.rotation.x = pi / 2;
    m.side = T.DoubleSide;
  }
  const moves = [];
  function split(a, x, y, z, start, span = 0.21, spin = 0) {
    let p = a.position.clone(),
      r = a.rotation.z;
    moves.push((t) => {
      let k = clamp((t - start) / span);
      k = k * k * (3 - 2 * k);
      a.position.set(p.x + x * k, p.y + y * k, p.z + z * k);
      a.rotation.z = r + spin * k;
    });
  }
  function hardware(g, z, n, r, delay) {
    radial(g, n, (a, i) => {
      let bolt = group(a);
      bolt.position.set(0, r, z);
      cyl(bolt, 0.08, 0.08, 0, steel, 6);
      cyl(bolt, 0.036, 0.23, -0.145, dark, 16);
      for (let j = 0; j < 5; j++)
        ring(bolt, 0.036, 0.006, -0.12 - j * 0.032, steel);
      let w = ring(a, 0.074, 0.015, z - 0.06, brass);
      w.position.y = r;
      split(bolt, 0, 0.53, 0.57, delay + i * 0.019, 0.16, 6.28);
      split(w, 0, 0.25, 0.25, delay + 0.09 + i * 0.019, 0.14);
    });
  }
  function bearing(g, z, side, start) {
    let a = group(g);
    a.position.z = z;
    ring(a, 0.31, 0.038, 0, steel);
    ring(a, 0.175, 0.035, 0, steel);
    radial(a, 9, (v, i) => {
      mesh(v, new T.SphereGeometry(0.054, 14, 10), steel, 0, 0.243, 0);
      split(v, 0, 0.19, 0, 0.81 + i * 0.009, 0.11);
    });
    split(a, 0, side * 1.22, side * 0.35, start, 0.23);
  }
  const heater = 0;
  let green = mat(0x008778, 0.34),
    rubber = mat(0x181c20, 0.15, 0.47),
    red = mat(0xc12311, 0.24),
    blue = mat(0x004ac7),
    ivory = mat(0xf8f4e8, 0.17),
    chrome = mat(0xbec4ca, 0.92, 0.26);
  function tube(g, points, w, m) {
    mesh(
      g,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        48,
        w,
        10,
        false,
      ),
      m,
    );
  }
  function part(x, y, z, t) {
    let a = group(main);
    split(a, x, y, z, t, 0.27);
    return a;
  }
  function loom(g, paths, r, m, closed = false) {
    let pos = [],
      nor = [],
      idx = [];
    for (let pts of paths) {
      let tubeGeo = new T.TubeGeometry(
          new T.CatmullRomCurve3(
            pts.map((p) => new T.Vector3(...p)),
            closed,
          ),
          Math.max(16, pts.length * 3),
          r,
          6,
          false,
        ),
        off = pos.length / 3;
      pos.push(...tubeGeo.attributes.position.array);
      nor.push(...tubeGeo.attributes.normal.array);
      for (let n of tubeGeo.index.array) idx.push(off + n);
      tubeGeo.dispose();
    }
    let buf = new T.BufferGeometry();
    buf.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    buf.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    buf.setIndex(idx);
    return mesh(g, buf, m);
  }
  let enamel = mat(0xb64618, 0.72, 0.26),
    paper = mat(0xffe1ac, 0.08, 0.63),
    lead = mat(0x23252a, 0.18),
    hot = mat(0xb62513, 0.24),
    blueWire = mat(0x123e99, 0.26),
    zinc = mat(0xa0aaae, 0.76, 0.34);
  function bearingRace(g, z, r) {
    let unit = group(g);
    unit.position.z = z;
    ring(unit, r, 0.033, 0, zinc);
    ring(unit, r - 0.129, 0.028, 0, dark);
    radial(unit, 12, (v) =>
      mesh(v, new T.SphereGeometry(0.047, 12, 8), steel, 0, r - 0.064, 0),
    );
    return unit;
  }
  const ink = mat(0x101216, 0.26, 0.32),
    gloss = mat(0x08090b, 0.38, 0.21),
    white = mat(0xf3f4f2, 0.13, 0.29),
    navy = mat(0x014c69, 0.28, 0.38),
    scarlet = mat(0xe21c1d, 0.26, 0.32),
    board = mat(0x106344, 0.26),
    ice = new T.MeshBasicMaterial({ color: 0x159dff });
  function unit(label, x, y, z, t, d = 0.26, g = main) {
    let a = group(g);
    a.name = label;
    split(a, x, y, z, t, d);
    return a;
  }
  function vert(g, r, R, h, x, y, z, m, n = 64) {
    return mesh(g, new T.CylinderGeometry(r, R, h, n), m, x, y, z);
  }
  function rim(g, r, w, y, m) {
    let a = ring(g, r, w, 0, m);
    a.rotation.x = pi / 2;
    a.position.y = y;
    return a;
  }
  function soft(g, x, y, z, w, h, l, m, r = 0.05) {
    let s = new T.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    for (let [a, b] of [
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ]) {
      let u = (a * w) / 2,
        v = (b * h) / 2;
      s.lineTo(u - (a === -b ? a * r : 0), v - (a === b ? b * r : 0));
      s.quadraticCurveTo(
        u,
        v,
        u - (a === b ? a * r : 0),
        v - (a === -b ? b * r : 0),
      );
    }
    return mesh(
      g,
      new T.ExtrudeGeometry(s, {
        depth: l,
        bevelThickness: r * 0.45,
        bevelSize: r * 0.45,
        bevelSegments: 3,
      }),
      m,
      x,
      y,
      z - l / 2,
    );
  }
  function badge(g, label, w, h, x, y, z, ry = 0, color = "#fff", rx = 0) {
    let c = document.createElement("canvas");
    c.width = 768;
    c.height = 192;
    let k = c.getContext("2d");
    k.fillStyle = color;
    k.font = "bold 147px Arial";
    k.textAlign = "center";
    k.fillText(label, 384, 148, 745);
    let tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    let a = mesh(
      g,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: tx,
        transparent: true,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
    a.rotation.set(rx, ry, 0);
    return a;
  }
  function screw(g, x, y, z, rx, ry, at, len = 0.43) {
    let holder = group(g);
    holder.position.set(x, y, z);
    holder.rotation.set(rx, ry, 0);
    let a = group(holder);
    cyl(a, 0.05, 0.046, 0, zinc, 16);
    for (let i = 0; i < 2; i++)
      block(a, 0, 0, 0.024, 0.012, 0.066, 0.003, ink).rotation.z = (i * pi) / 2;
    cyl(a, 0.023, 0.171, -0.101, steel, 12);
    for (let j = 0; j < 6; j++) ring(a, 0.024, 0.004, -0.05 - j * 0.022, dark);
    split(a, 0, 0, len, at, 0.22, pi * 6);
    split(
      ring(holder, 0.045, 0.009, -0.03, steel),
      0,
      0,
      len * 0.45,
      at + 0.09,
      0.21,
    );
  }
  function chips(g, w, y) {
    for (let i = -2; i <= 2; i++) {
      let a = block(g, i * w, 0.04 + y, 0, 0.081, 0.065, 0.145, ink);
      for (let j of [-1, 1])
        block(g, i * w, y + 0.02, 0.079 * j, 0.083, 0.023, 0.024, zinc);
      split(a, 0, 0.17, 0, 0.68 + 0.016 * i, 0.23);
    }
  }
  const upper = unit("Suspension", 0, 0.71, 0, 0.21),
    rotating = group(main),
    rotorCup = unit("Outer rotor", 0, 0.52, 0, 0.46, 0.32, rotating),
    bottom = unit("Lower cover", 0, -1.41, 0, 0.14, 0.45, rotating),
    control = unit("BLDC control board", 0, -0.79, 0, 0.35),
    core = group(main);
  vert(upper, 0.046, 0.046, 1.34, 0, 0.992, 0, gloss);
  let bell = mesh(
    upper,
    new T.LatheGeometry(
      [
        [0.099, 1.38],
        [0.153, 1.421],
        [0.221, 1.517],
        [0.278, 1.638],
        [0.302, 1.731],
        [0.282, 1.79],
      ].map((p) => new T.Vector2(...p)),
      64,
    ),
    gloss,
  );
  gloss.side = T.DoubleSide;
  rim(upper, 0.146, 0.012, 1.422, dark);
  rim(upper, 0.282, 0.02, 1.79, gloss);
  vert(upper, 0.107, 0.278, 0.34, 0, 0.44, 0, gloss);
  rim(upper, 0.257, 0.025, 0.265, edgeMat());
  function edgeMat() {
    return mat(0x31343b, 0.5);
  }
  for (let i of [-1, 1]) {
    let a = block(upper, 0.106 * i, 1.82, 0, 0.038, 0.26, 0.134, steel);
    split(a, i * 0.22, 0.26, 0, 0.32, 0.28);
    screw(upper, i * 0.135, 1.86, 0, 0, (i * pi) / 2, 0.14);
  }
  for (let i = 0; i < 3; i++)
    tube(
      main,
      [
        [0.013 * i, 0.72, 0],
        [0.03 * i, 0.27, 0],
        [0.11 + i * 0.026, 0.06, 0.076],
        [0.18 + i * 0.026, -0.27, 0.12],
      ],
      0.011,
      [red, blueWire, lead][i],
    );
  vert(core, 0.071, 0.071, 0.69, 0, 0.05, 0, steel);
  for (let d of [-1, 1]) {
    let a = bearingRace(main, 0, 0.218);
    a.rotation.x = pi / 2;
    a.position.y = d * 0.164;
    split(a, 0, d * 0.26, 0, 0.48, 0.25);
  }
  vert(rotorCup, 0.45, 0.59, 0.095, 0, 0.169, 0, gloss);
  vert(rotorCup, 0.591, 0.591, 0.225, 0, 0.021, 0, gloss);
  rim(rotorCup, 0.585, 0.011, 0.135, dark);
  radialY(
    16,
    (a, i) => {
      block(a, 0, 0, 0.527, 0.181, 0.154, 0.046, i % 2 ? dark : zinc);
      split(a, 0, 0.085, 0.29, 0.55 + i * 0.009, 0.27);
    },
    rotating,
  );
  function radialY(n, f, g = main) {
    for (let j = 0; j < n; j++) {
      let a = group(g);
      a.rotation.y = (j * 2 * pi) / n;
      f(a, j);
    }
  }
  radialY(12, (a, i) => {
    block(a, 0, 0, 0.309, 0.102, 0.133, 0.322, dark);
    block(a, 0, 0, 0.452, 0.205, 0.17, 0.05, steel);
    let p = [];
    for (let j = 0; j < 11; j++) {
      let z = 0.217 + j * 0.019;
      p.push([
        [-0.075, -0.08, z],
        [0, -0.111, z],
        [0.075, -0.08, z],
        [0.075, 0.08, z],
        [0, 0.111, z],
        [-0.075, 0.08, z],
      ]);
    }
    let bundle = loom(a, p, 0.0096, i % 2 ? enamel : cu, true);
    split(bundle, 0, -0.25, 0.042, 0.7 + i * 0.006, 0.22);
    split(a, 0, 0, 0.142, 0.56 + i * 0.013, 0.22);
  });
  vert(control, 0.425, 0.425, 0.036, 0, -0.162, 0, board);
  chips(control, 0.124, -0.15);
  for (let d of [-1, 1])
    vert(control, 0.062, 0.062, 0.128, 0.21 * d, -0.231, 0.185, ink);
  radialY(
    6,
    (a, i) => {
      block(a, 0, -0.194, 0.32, 0.062, 0.038, 0.05, ceramic());
      screw(a, 0, -0.219, 0.356, pi / 2, 0, 0.33 + i * 0.022, 0.28);
    },
    control,
  );
  function ceramic() {
    return ivory;
  }
  vert(bottom, 0.59, 0.547, 0.135, 0, -0.159, 0, gloss);
  vert(bottom, 0.546, 0.456, 0.042, 0, -0.246, 0, ink);
  rim(bottom, 0.447, 0.012, -0.273, dark);
  radialY(
    6,
    (a, i) => {
      vert(a, 0.031, 0.031, 0.015, 0, -0.276, 0.204, ice);
      screw(a, 0, -0.24, 0.503, pi / 2, 0, 0.025 * i, 0.295);
    },
    bottom,
  );
  badge(bottom, "atomberg", 0.358, 0.082, 0, -0.273, 0, 0, "#c6c8cf", pi / 2);
  radialY(
    3,
    (a, i) => {
      let blade = unit(
        "Blade " + (i + 1),
        0,
        -0.1,
        0.64,
        0.16 + i * 0.089,
        0.34,
        a,
      );
      let s = new T.Shape();
      s.moveTo(-0.171, 0.47);
      s.lineTo(0.17, 0.47);
      s.bezierCurveTo(0.206, 0.61, 0.26, 0.76, 0.258, 1.03);
      s.lineTo(0.336, 3.02);
      s.bezierCurveTo(0.34, 3.24, 0.21, 3.31, -0.024, 3.31);
      s.lineTo(-0.272, 3.31);
      s.quadraticCurveTo(-0.318, 3.3, -0.32, 3.21);
      s.lineTo(-0.244, 0.849);
      s.closePath();
      let v = mesh(
        blade,
        new T.ExtrudeGeometry(s, {
          depth: 0.021,
          bevelSize: 0.008,
          bevelThickness: 0.008,
          bevelSegments: 2,
        }),
        gloss,
      );
      v.rotation.order = "ZXY";
      v.rotation.x = pi / 2;
      v.rotation.z = -0.102;
      let fold = block(
        blade,
        -0.18,
        -0.004,
        2.02,
        0.109,
        0.019,
        2.41,
        mat(0x242629, 0.52, 0.19),
      );
      fold.rotation.y = -0.031;
      fold.rotation.z = -0.102;
      block(blade, 0, 0.006, 0.569, 0.245, 0.095, 0.24, ink);
      for (let j of [-1, 1])
        screw(
          blade,
          0.091 * j,
          -0.044,
          0.732,
          pi / 2,
          0,
          0.063 * i + 0.024 * j + 0.028,
          0.49,
        );
    },
    rotating,
  );
  moves.push(
    (t) =>
      (rotating.rotation.y =
        1.58 + 7.5 * (1 - Math.pow(1 - clamp(t / 0.31), 3))),
  );
  let handset = unit("Remote", 0.41, 0.16, 0, 0.28);
  handset.position.set(0, 0, 0);
  let device = group(handset);
  device.position.set(-1.72, -1.55, 0.64);
  device.rotation.set(0.73, 0.13, 0.52);
  soft(device, 0, 0, 0, 0.427, 1.11, 0.102, ink, 0.065);
  for (let n = 0; n < 12; n++) {
    let k = cyl(device, 0.043, 0.012, 0.089, n === 0 ? scarlet : dark);
    k.position.x = ((n % 3) - 1) * 0.118;
    k.position.y = 0.396 - Math.floor(n / 3) * 0.143;
  }
  badge(device, "atomberg", 0.29, 0.069, 0, -0.334, 0.091);
  let coverRemote = soft(
    device,
    0,
    -0.16,
    -0.083,
    0.368,
    0.641,
    0.023,
    rubber,
    0.03,
  );
  split(coverRemote, 0, -0.34, -0.44, 0.34, 0.27);
  for (let n of [-1, 1]) {
    let cell = vert(device, 0.062, 0.062, 0.55, n * 0.084, -0.148, 0, zinc);
    split(cell, n * 0.061, 0, -0.29, 0.47, 0.27);
  }
  const remotePC = group(device);
  block(remotePC, 0, 0, -0.022, 0.386, 0.98, 0.035, board);
  split(remotePC, 0.527, 0.25, -0.183, 0.48, 0.29);
  for (let k of [-1, 1]) {
    screw(device, k * 0.151, 0.46, 0.065, 0, 0, 0.112, 0.22);
    screw(device, k * 0.151, -0.46, 0.065, 0, 0, 0.158, 0.22);
  }
  let lens = vert(bottom, 0.06, 0.06, 0.02, 0, -0.282, 0, gloss);
  split(lens, 0, -0.25, 0, 0.42, 0.3);
  rim(bottom, 0.349, 0.008, -0.271, zinc);
  let az = 0,
    locked = false,
    spin = false,
    zoom = 1,
    frame = 0,
    stamp = 0;
  const panel = box.parentNode,
    toolbar = document.createElement("div");
  toolbar.className = "inspect";
  toolbar.innerHTML =
    '<button>360°</button><button>Hold</button><button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button><button>Reset</button>';
  panel.appendChild(toolbar);
  const buttons = toolbar.querySelectorAll("button");
  function loop(now) {
    if (!spin) return;
    if (now - stamp > 15) {
      az += Math.min(60, now - stamp) * 0.00135;
      stamp = now;
      paint();
    }
    frame = requestAnimationFrame(loop);
  }
  function run(val) {
    spin = val;
    buttons[0].textContent = spin ? "Pause" : "360°";
    cancelAnimationFrame(frame);
    if (spin) frame = requestAnimationFrame(loop);
  }
  buttons[0].onclick = () => run(!spin);
  buttons[1].onclick = () => {
    locked = !locked;
    buttons[1].textContent = locked ? "Release" : "Hold";
    if (!locked) window.dispatchEvent(new Event("scroll"));
  };
  function magnify(z) {
    zoom = Math.min(2.2, Math.max(0.7, z));
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
    paint();
  }
  buttons[2].onclick = () => magnify(zoom - 0.2);
  buttons[3].onclick = () => magnify(zoom + 0.2);
  buttons[4].onclick = () => {
    run(false);
    az = angle = 0;
    locked = false;
    buttons[1].textContent = "Hold";
    magnify(1);
    window.dispatchEvent(new Event("scroll"));
  };
  const visibility = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && spin) run(false);
  });
  visibility.observe(box);
  let drag = false,
    start = 0,
    angle = 0;
  box.onpointerdown = (e) => {
    drag = true;
    start = e.clientX;
    box.setPointerCapture(e.pointerId);
  };
  box.onpointermove = (e) => {
    if (drag) {
      angle += (e.clientX - start) * 0.009;
      start = e.clientX;
      paint();
    }
  };
  box.onpointerup = box.onpointercancel = () => (drag = false);
  box.ondblclick = () => {
    angle = 0;
    paint();
  };
  let last = -2;
  function size() {
    let w = box.clientWidth,
      h = box.clientHeight;
    cam.aspect = w / h;
    cam.position.z = 11.3 / Math.min(cam.aspect / 1.48, 1);
    cam.updateProjectionMatrix();
    R.setSize(w, h);
    last = -2;
    tick(0);
  }
  function paint() {
    let v = last;
    main.rotation.set(-0.69 + 0.31 * v, angle + az + 2 * pi * v + 0, 0);
    main.scale.setScalar(1.14 - 0.19 * v);
    main.position.set(0, -0.28, 0);
    R.render(scene, cam);
  }
  function tick(t) {
    if (locked && last >= 0) {
      if (t > 0.01) return;
      locked = false;
      buttons[1].textContent = "Hold";
    }
    if (Math.abs(last - t) < 0.0001) return;
    last = t;
    moves.forEach((fn) => fn(t));
    paint();
  }
  size();
  box.appendChild(R.domElement);
  box.classList.add("ready");
  const obs = new ResizeObserver(size);
  obs.observe(box);
  tick.dispose = () => {
    run(false);
    obs.disconnect();
    visibility.disconnect();
    box.onpointermove =
      box.onpointerdown =
      box.onpointerup =
      box.onpointercancel =
      box.ondblclick =
        null;
    toolbar.remove();
    scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        o.material.map?.dispose();
        o.material.bumpMap?.dispose();
        o.material.dispose();
      }
    });
    envMap.dispose();
    R.domElement.remove();
    R.dispose();
    R.forceContextLoss();
  };
  return tick;
};
