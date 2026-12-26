window.vtModels["motor"] = function build() {
  const T = THREE,
    box = q("#viewport"),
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
  const red = mat(0xe41516, 0.31, 0.29),
    ebony = mat(0x13181c, 0.23, 0.47),
    cer = mat(0xf5eee0, 0.12),
    gold = mat(0xe7ac40, 0.84, 0.29);
  iron.color.set(0x155ec7);
  iron.metalness = 0.42;
  iron.roughness = 0.35;
  let grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  let ctx = grain.getContext("2d"),
    texdata = ctx.createImageData(256, 256);
  for (let j = 0; j < texdata.data.length; j += 4) {
    let n = 120 + Math.random() * 28;
    texdata.data.set([n, n, n, 255], j);
  }
  ctx.putImageData(texdata, 0, 0);
  let surface = new T.CanvasTexture(grain);
  surface.wrapS = surface.wrapT = T.RepeatWrapping;
  surface.repeat.set(3, 2);
  iron.bumpMap = surface;
  iron.bumpScale = 0.005;
  function shell(g, w, h, d, r, m, x, y, z) {
    let p = new T.Shape();
    p.moveTo(-w / 2 + r, -h / 2);
    for (let [a, b] of [
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ]) {
      let u = (a * w) / 2,
        v = (b * h) / 2;
      p.lineTo(u - (a === -b ? a * r : 0), v - (a === b ? b * r : 0));
      p.quadraticCurveTo(
        u,
        v,
        u - (a === b ? a * r : 0),
        v - (a === -b ? b * r : 0),
      );
    }
    return mesh(
      g,
      new T.ExtrudeGeometry(p, {
        depth: d,
        bevelThickness: 0.022,
        bevelSize: 0.022,
        bevelSegments: 3,
      }),
      m,
      x,
      y,
      z - d / 2,
    );
  }
  function nameplate(g, x, y, z, w, h, label, side) {
    let c = document.createElement("canvas");
    c.width = 768;
    c.height = 352;
    let k = c.getContext("2d");
    k.fillStyle = label ? "#161a24" : "#155eb3";
    k.fillRect(0, 0, 768, 352);
    k.fillStyle = "#edf3ff";
    k.font = "bold 104px Arial";
    k.textAlign = "center";
    k.fillText("Crompton", 384, label ? 110 : 213);
    if (label) {
      k.fillRect(24, 136, 720, 5);
      k.font = "bold 58px Arial";
      k.fillText("MINI MASTER I", 384, 221);
      k.font = "43px Arial";
      k.fillText("1 HP   •   0.75 kW   •   1 PH", 384, 301);
    }
    let t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    let a = mesh(
      g,
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map: t, roughness: 0.43 }),
      x,
      y,
      z,
    );
    a.rotation.y = side;
  }
  function section(z, d, start, span = 0.36) {
    let a = group(main);
    a.position.z = z;
    split(a, 0, 0, d, start, span);
    return a;
  }
  function boltSet(g, n, r, z, d, delay) {
    radial(g, n, (a, i) => {
      a.rotation.z += pi / n;
      let b = group(a);
      b.position.set(0, r, z);
      cyl(b, 0.075, 0.077, 0, steel, 6);
      cyl(b, 0.044, 0.23, -0.15, zinc, 16);
      for (let j = 0; j < 6; j++)
        ring(b, 0.044, 0.005, -0.13 - j * 0.023, steel);
      let w = ring(a, 0.074, 0.014, z - 0.052, zinc);
      w.position.y = r;
      split(b, 0, 0.14, d, delay + i * 0.024, 0.22, pi * 5);
      split(w, 0, 0.07, d * 0.47, delay + i * 0.024 + 0.08, 0.18);
    });
  }
  function vertical(g, r1, r2, h, x, y, z, m, n = 48) {
    return mesh(g, new T.CylinderGeometry(r1, r2, h, n), m, x, y, z);
  }
  function hole(g, r, z, m) {
    let geo = new T.RingGeometry(0.21, r, 64);
    let a = mesh(g, geo, m, 0, 0, z);
    a.material.side = T.DoubleSide;
  }
  // Finned frame, foot rails and rating plate
  sleeve(body, 1.02, 2.03, 0, iron);
  for (let d of [-1, 1]) {
    ring(body, 1.018, 0.045, d * 0.988, iron);
    block(body, d * 0.78, -1.16, 0, 0.51, 0.17, 1.89, iron);
    block(body, d * 0.74, -0.87, 0, 0.16, 0.56, 1.35, iron);
    for (let z of [-0.79, 0.79])
      vertical(body, 0.07, 0.07, 0.012, d * 0.86, -1.07, z, black);
  }
  radial(body, 40, (a, i) => {
    if (i > 4 && i < 36) block(a, 0, 1.068, 0, 0.037, 0.122, 1.91, iron);
  });
  block(body, 1.14, 0, 0, 0.04, 0.58, 0.98, zinc);
  nameplate(body, 1.163, 0, 0, 0.93, 0.53, true, pi / 2);
  for (let z of [-0.44, 0.44])
    for (let y of [-0.22, 0.22]) {
      let a = cyl(body, 0.026, 0.043, z, steel);
      a.rotation.y = pi / 2;
      a.position.set(1.166, y, z);
    }
  // Junction box, capacitor, thermal protector and leads
  let tray = group(body);
  tray.position.y = 1.18;
  shell(tray, 1.044, 0.11, 1.61, 0.04, iron, 0, -0.205, 0);
  for (let i of [-1, 1]) {
    block(tray, i * 0.52, 0, 0, 0.058, 0.44, 1.66, iron);
    block(tray, 0, 0, i * 0.81, 1.04, 0.44, 0.055, iron);
  }
  let gland = cyl(tray, 0.119, 0.23, -0.55, ebony, 10);
  gland.position.x = 0.57;
  gland.rotation.y = pi / 2;
  let lid = group(tray);
  shell(lid, 1.12, 0.155, 1.73, 0.07, red, 0, 0.328, 0);
  shell(lid, 0.93, 0.047, 1.44, 0.02, red, 0, 0.435, 0);
  split(lid, 0, 1.04, 0, 0.13, 0.34);
  for (let i of [-1, 1]) {
    let screw = vertical(
      tray,
      0.049,
      0.049,
      0.23,
      0.526,
      0.389,
      i * 0.54,
      steel,
      6,
    );
    split(screw, 0, 1.39, 0, 0.025, 0.3);
  }
  let cap = group(tray);
  cap.position.set(-0.21, 0.037, 0);
  cyl(cap, 0.185, 1.18, 0, cer);
  ring(cap, 0.182, 0.012, 0.569, dark);
  split(cap, -0.12, 0.55, 0, 0.31, 0.31);
  let terms = group(tray);
  terms.position.set(0.21, 0.012, 0.18);
  block(terms, 0, 0, 0, 0.375, 0.11, 0.77, ebony);
  for (let d of [-1, 1]) {
    for (let j of [-1, 0, 1])
      vertical(terms, 0.048, 0.048, 0.13, 0.086 * d, 0.096, j * 0.235, gold, 6);
    loom(
      terms,
      [
        [
          [0.08 * d, 0.15, -0.235],
          [0.11 * d, 0.151, -0.43],
          [0.027 * d, 0.1, -0.61],
          [0, -0.22, -0.75],
        ],
      ],
      0.022,
      d === 1 ? hot : blueWire,
    );
  }
  split(terms, 0.25, 0.54, 0, 0.41, 0.32);
  block(stator, 0, 0.876, 0.44, 0.23, 0.131, 0.34, lead);
  // Motor internals
  sleeve(stator, 0.957, 1.37, 0, dark);
  for (let i = 0; i < 34; i++)
    ring(stator, 0.951, 0.011, -0.66 + i * 0.04, zinc);
  radial(stator, 24, (a, i) => {
    block(a, 0, 0.746, 0, 0.085, 0.3, 1.357, dark);
    block(a, 0.054, 0.739, 0, 0.012, 0.233, 1.4, paper);
    if (i % 2) return;
    let paths = [];
    for (let j = 0; j < 9; j++) {
      let r = 0.716 + j * 0.022,
        w = 0.258 + 0.004 * j,
        h = 0.71 + j * 0.011;
      paths.push([
        [-w, r, -0.62],
        [-w, r, 0.62],
        [-w * 0.64, r + 0.03, h],
        [0, r + 0.045, h + 0.042],
        [w * 0.64, r + 0.03, h],
        [w, r, 0.62],
        [w, r, -0.62],
        [0, r + 0.04, -h - 0.04],
      ]);
    }
    loom(a, paths, 0.011, i % 4 ? cu : enamel, true);
    for (let side of [-1, 1]) {
      let tie = ring(a, 0.114, 0.015, 0, paper);
      tie.rotation.y = pi / 2;
      tie.position.set(0, 0.834, side * 0.784);
    }
    split(a, 0, 0.45, 0, 0.72 + i * 0.003, 0.2);
  });
  cyl(rotor, 0.56, 1.33, 0, dark);
  cyl(rotor, 0.129, 3.68, 0.17, steel);
  radial(rotor, 30, (a) => {
    block(a, 0, 0.557, 0, 0.034, 0.014, 1.3, zinc).rotation.y = 0.067;
  });
  for (let d of [-1, 1]) {
    cyl(rotor, 0.568, 0.086, d * 0.69, zinc);
    let race = bearingRace(rotor, d * 0.93, 0.294);
    split(race, 0, 0, d * 0.23, 0.72, 0.24);
    let lip = ring(rotor, 0.24, 0.051, d * 1.014, ebony);
    split(lip, 0, 0, d * 0.31, 0.69, 0.22);
  }
  block(rotor, 0, 0.125, 1.78, 0.05, 0.036, 0.233, zinc);
  // Rear end bracket, blower, vented red shroud
  let back = section(-1.09, -4.26, 0.27);
  cyl(back, 1.025, 0.12, 0, iron);
  ring(back, 0.95, 0.06, -0.08, iron);
  cyl(back, 0.38, 0.19, -0.083, iron);
  let blower = section(-1.36, -4.74, 0.21);
  cyl(blower, 0.82, 0.048, 0, ebony);
  cyl(blower, 0.21, 0.18, 0, dark);
  radial(blower, 11, (a) =>
    block(a, 0, 0.535, -0.09, 0.041, 0.57, 0.14, ebony),
  );
  let hood = section(-1.433, -5.16, 0.09, 0.41);
  sleeve(hood, 1.09, 0.66, 0, red);
  ring(hood, 1.063, 0.038, -0.328, red);
  ring(hood, 1.085, 0.019, 0.325, red);
  for (let i = 1; i <= 11; i++) ring(hood, 0.094 * i, 0.019, -0.35, red);
  radial(hood, 12, (a) => block(a, 0, 0.564, -0.353, 0.028, 0.96, 0.036, red));
  cyl(hood, 0.184, 0.038, -0.35, red);
  for (let i of [-1, 1]) {
    let screw = cyl(hood, 0.05, 0.17, 0.16, steel, 6);
    screw.rotation.y = pi / 2;
    screw.position.x = i * 1.08;
    split(screw, i * 0.38, 0, 0, 0.02, 0.25);
  }
  // Pump adaptor and spring-loaded mechanical seal
  let adaptor = section(1.11, 1.91, 0.4, 0.4);
  cyl(adaptor, 1.032, 0.18, 0, iron);
  cyl(adaptor, 0.745, 0.17, 0.149, iron);
  ring(adaptor, 0.99, 0.049, 0.104, iron);
  let seal = section(1.431, 2.27, 0.32, 0.46);
  cyl(seal, 0.259, 0.075, -0.066, cer);
  ring(seal, 0.238, 0.043, -0.117, ebony);
  cyl(seal, 0.2, 0.12, 0.042, ebony);
  let spiral = [];
  for (let i = 0; i <= 90; i++)
    spiral.push([
      0.168 * Math.cos(i * 0.349),
      0.168 * Math.sin(i * 0.349),
      0.08 + i * 0.0021,
    ]);
  loom(seal, [spiral], 0.016, steel);
  ring(seal, 0.169, 0.023, 0.268, steel);
  let imp = section(1.812, 2.897, 0.28, 0.41);
  cyl(imp, 0.542, 0.078, 0, gold);
  radial(imp, 42, (a) => block(a, 0, 0.55, 0, 0.031, 0.156, 0.138, gold));
  cyl(imp, 0.189, 0.18, 0, gold);
  ring(imp, 0.434, 0.015, 0.048, brass);
  cyl(imp, 0.115, 0.091, 0.143, steel, 6);
  let gasket = section(1.925, 3.23, 0.29);
  ring(gasket, 0.731, 0.028, 0, ebony);
  // Regenerative pump body with offset suction casting and delivery boss
  let pump = section(1.933, 3.8, 0.16, 0.46);
  cyl(pump, 0.766, 0.88, 0, iron);
  ring(pump, 0.756, 0.026, 0.41, iron);
  cyl(pump, 0.603, 0.075, 0.47, iron);
  ring(pump, 0.545, 0.036, 0.5, iron);
  boltSet(pump, 3, 0.68, 0.504, 0.54, 0.005);
  for (let side of [-1, 1]) {
    let boss = group(pump);
    boss.position.set(side * 0.416, 0.46, 0.02);
    if (side < 0) boss.rotation.z = 0.82;
    vertical(boss, 0.495, 0.305, 0.883, 0, 0.42, 0, iron);
    vertical(boss, 0.507, 0.495, 0.174, 0, 0.917, 0, iron);
    vertical(boss, 0.326, 0.326, 0.171, 0, 1.053, 0, iron);
    let plug = vertical(boss, 0.283, 0.276, 0.065, 0, 1.167, 0, red);
    split(plug, 0, 0.52, 0, 0.03, 0.29);
    vertical(boss, 0.247, 0.247, 0.008, 0, 1.143, 0, black);
    for (let x of [-0.418, 0.418]) {
      let screw = vertical(boss, 0.064, 0.064, 0.098, x, 1.053, 0, iron, 6);
      split(screw, 0, 0.245, 0, 0.09, 0.2);
    }
  }
  nameplate(pump, 0.41, 1.071, 0.488, 0.648, 0.222, false, 0);
  const pivot = group(scene);
  pivot.add(main);
  main.position.set(0, -0.18, -0.31);
  split(body, 0, 0, -3.42, 0.37, 0.42);
  split(stator, 0, 0, -1.13, 0.53, 0.4);
  split(rotor, 0, 0, 1.075, 0.43, 0.4);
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
    tick(progress());
  }
  function paint() {
    let v = last;
    let a = -0.94 - 0.49 * v + angle + az + 2 * pi * v;
    main.rotation.set(0.26 + 0.16 * Math.sin(v * pi), a, -0.08 + 0.16 * v);
    main.position.set(0, 0, 0);
    main.position.copy(
      new T.Vector3(0, -0.16, -0.3 + 0.58 * v).applyEuler(main.rotation),
    );
    pivot.scale.setScalar(1.31 / (1 + 1.52 * v + 0.69 * Math.sin(pi * v)));
    R.render(scene, cam);
  }
  function tick(t) {
    if (locked && last >= 0) {
      if (t > 0.01) return;
      locked = false;
      buttons[1].textContent = "Hold";
    }
    if (Math.abs(last - t) < 0.0006) return;
    last = t;
    moves.forEach((f) => f(t));
    blower.rotation.z = rotor.rotation.z = imp.rotation.z = 2 * pi * t;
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
