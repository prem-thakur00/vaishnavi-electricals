window.vtModels["drill"] = function build() {
  const T = THREE,
    box = q("#drillview"),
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
    gloss = mat(0x161619, 0.48, 0.17),
    white = mat(0xf3f4f2, 0.13, 0.29),
    navy = mat(0x14628d, 0.28, 0.38),
    scarlet = mat(0xe21c1d, 0.26, 0.32),
    board = mat(0x106344, 0.26),
    ice = new T.MeshBasicMaterial({ color: 0x57baff });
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
  const caseL = unit("Left housing", -1.54, 0.66, -0.24, 0.21),
    caseR = unit("Right housing", 1.53, 1.06, -0.74, 0.25),
    gear = unit("Two-speed gearbox", 0, 0, 0.924, 0.29),
    chuck = unit("Keyless chuck", 0, 0, 2.18, 0.124),
    torque = unit("Torque ring", 0, 0, 1.41, 0.22),
    battery = unit("Battery pack", 0, -0.69, 0, 0.06),
    power = unit("DC motor", 0, 0.18, -0.9, 0.44),
    trigger = unit("Trigger switch", 0, -0.06, 0.56, 0.42);
  for (let d of [-1, 1]) {
    let side = d === 1 ? caseR : caseL;
    let barrel = mesh(
      side,
      new T.CylinderGeometry(0.651, 0.651, 1.91, 64, 1, true, 0, pi),
      navy,
      0,
      0,
      -0.55,
    );
    barrel.rotation.x = pi / 2;
    barrel.rotation.y = d < 0 ? pi : 0;
    navy.side = T.DoubleSide;
    function mould(path, depth, ox, material) {
      let shape = new T.Shape();
      for (let [i, [z, y]] of path.entries())
        i ? shape.lineTo(-z, y) : shape.moveTo(-z, y);
      shape.closePath();
      let piece = mesh(
        side,
        new T.ExtrudeGeometry(shape, {
          depth,
          bevelThickness: 0.028,
          bevelSize: 0.037,
          bevelSegments: 4,
        }),
        material,
        ox,
        0,
        0,
      );
      piece.rotation.y = pi / 2;
      return piece;
    }
    mould(
      [
        [0.31, -0.38],
        [0.15, -0.77],
        [-0.075, -0.88],
        [-0.18, -1.09],
        [-0.244, -1.65],
        [-0.18, -1.9],
        [0.32, -2.01],
        [0.58, -2.168],
        [-1.025, -2.168],
        [-1.07, -2.02],
        [-0.88, -1.84],
        [-0.819, -1.46],
        [-0.792, -1.14],
        [-0.807, -0.86],
        [-0.903, -0.671],
        [-1.3, -0.49],
      ],
      0.318,
      d > 0 ? 0.009 : -0.327,
      navy,
    );
    mould(
      [
        [-0.45, -0.6],
        [-0.63, -1.01],
        [-0.717, -1.25],
        [-0.797, -0.968],
        [-1.04, -0.6],
      ],
      0.017,
      d > 0 ? 0.355 : -0.372,
      ink,
    );
    mould(
      [
        [-0.245, -1.16],
        [-0.581, -1.21],
        [-0.641, -1.683],
        [-0.56, -1.82],
        [-0.328, -1.82],
      ],
      0.013,
      d > 0 ? 0.351 : -0.364,
      rubber,
    );
    for (let i = 0; i < 3; i++)
      tube(
        side,
        [
          [d * 0.394, -0.59, -0.63 - i * 0.084],
          [d * 0.394, -0.74, -0.581 - i * 0.084],
          [d * 0.394, -0.973, -0.55 - i * 0.084],
        ],
        0.012,
        lead,
      );
    soft(side, d * 0.207, -2.136, -0.21, 0.37, 0.266, 1.407, navy, 0.055);
    soft(side, d * 0.595, 0.071, -0.465, 0.1, 0.514, 1.348, navy, 0.046);
    badge(
      side,
      "BOSCH",
      0.86,
      0.276,
      0.673 * d,
      0.119,
      -0.365,
      (d * pi) / 2,
      "#ff3735",
    );
    badge(
      side,
      "PROFESSIONAL",
      0.661,
      0.109,
      0.674 * d,
      -0.07,
      -0.365,
      (d * pi) / 2,
    );
    for (let j = 0; j < 6; j++)
      block(
        side,
        0.631 * d,
        0.214 - j * 0.089,
        -1.206,
        0.044,
        0.041,
        0.305,
        ink,
      ).rotation.x = -0.075;
    for (let [i, y, z] of [
      [0, 0.212, 0.122],
      [1, -0.215, 0.122],
      [2, 0.202, -0.974],
      [3, -0.21, -0.974],
      [4, -1.82, -0.62],
      [5, -2.092, 0.26],
    ])
      screw(
        side,
        d * (i < 4 ? 0.635 : 0.394),
        y,
        z,
        0,
        (d * pi) / 2,
        i * 0.032,
        0.52,
      );
  }
  let tail = unit("Rear ventilation cover", 0, 0.13, -1.73, 0.17);
  cyl(tail, 0.636, 0.2, -1.578, ink);
  ring(tail, 0.6, 0.046, -1.68, rubber);
  radial(tail, 20, (a) => block(a, 0, 0.417, -1.69, 0.041, 0.284, 0.025, dark));
  soft(trigger, 0, -0.84, -0.106, 0.39, 0.469, 0.395, scarlet, 0.053);
  soft(trigger, 0, -0.821, 0.105, 0.39, 0.383, 0.148, scarlet, 0.041);
  soft(trigger, 0, -0.495, -0.15, 0.91, 0.131, 0.2, scarlet, 0.033);
  soft(trigger, 0, -0.538, 0.19, 0.162, 0.094, 0.065, white, 0.019);
  let select = soft(main, 0, 0.648, -0.4, 0.295, 0.063, 0.49, scarlet, 0.033);
  split(select, 0, 0.73, 0, 0.16, 0.3);
  for (let d of [-1, 1])
    tube(
      main,
      [
        [d * 0.092, -2.22, -0.43],
        [d * 0.12, -1.31, -0.51],
        [d * 0.121, -0.91, -0.16],
        [d * 0.18, -0.382, -0.86],
      ],
      0.029,
      d === 1 ? hot : lead,
    );
  soft(battery, 0, -2.48, -0.138, 1.21, 0.423, 1.814, rubber, 0.104);
  soft(battery, 0, -2.265, -0.138, 1.01, 0.162, 1.614, ink, 0.06);
  soft(battery, 0, -2.323, 0.771, 0.634, 0.193, 0.189, scarlet, 0.043);
  badge(battery, "18V  Li-ion", 1.21, 0.273, 0.662, -2.489, -0.13, pi / 2);
  let pcb = unit("Battery management", 0, -0.37, 0, 0.43, 0.26, battery);
  block(pcb, 0, -2.49, -0.11, 1.076, 0.039, 1.412, board);
  chips(pcb, 0.175, -2.462);
  for (let j = -2; j <= 2; j++) {
    let cell = group(battery);
    cell.position.set(0, -2.591, j * 0.302 - 0.123);
    cyl(cell, 0.141, 1.08, 0, mat(0x267a82, 0.43)).rotation.y = pi / 2;
    let tip = cyl(cell, 0.093, 0.033, 0, steel);
    tip.rotation.y = pi / 2;
    tip.position.x = 0.55;
    split(cell, 0, -0.639, 0.143 * j, 0.464 + j * 0.044, 0.32);
  }
  cyl(power, 0.425, 1.04, -0.612, dark);
  radial(power, 12, (a, i) => {
    let paths = [];
    for (let j = 0; j < 5; j++) {
      let r = 0.39 + 0.019 * j;
      paths.push([
        [-0.072, r, -1.071],
        [0, r, -1.144],
        [0.072, r, -1.071],
        [0.072, r, -0.138],
        [0, r, -0.065],
        [-0.072, r, -0.138],
      ]);
    }
    loom(a, paths, 0.009, cu, true);
    split(a, 0, 0.128, 0, 0.746 + i * 0.006, 0.17);
  });
  cyl(power, 0.079, 1.82, -0.536, steel);
  radial(power, 18, (a) => block(a, 0, 0.174, -1.231, 0.046, 0.055, 0.206, cu));
  for (let d of [-1, 1]) {
    let brush = block(power, d * 0.26, 0, -1.231, 0.175, 0.13, 0.106, ink);
    split(brush, 0.44 * d, 0, 0, 0.58, 0.25);
  }
  let race = bearingRace(power, 0.01, 0.23);
  split(race, 0, 0, 0.255, 0.56, 0.28);
  function cog(g, r, n, x, y, z, m) {
    let a = group(g);
    a.position.set(x, y, z);
    cyl(a, r, 0.127, 0, m);
    radial(a, n, (c) => block(c, 0, r, 0, 0.033, 0.047, 0.115, m));
    cyl(a, 0.033, 0.168, 0, black);
    return a;
  }
  for (let k = 0; k < 2; k++) {
    let layer = group(gear);
    layer.position.z = 0.088 + 0.231 * k;
    split(layer, 0, 0.91 * k, -0.16 + 0.28 * k, 0.53 + k * 0.062, 0.29);
    ring(layer, 0.491, 0.053, 0, steel);
    cog(layer, 0.117, 12, 0, 0, 0, brass);
    for (let i = 0; i < 3; i++) {
      let x = Math.sin((i * 2 * pi) / 3),
        y = Math.cos((i * 2 * pi) / 3);
      let wheel = cog(layer, 0.163, 18, x * 0.293, y * 0.293, 0, zinc);
      split(wheel, x * 0.072, y * 0.072, 0.085, 0.66 + 0.03 * i, 0.21, pi);
    }
    cyl(layer, 0.43, 0.043, -0.086, dark);
  }
  let collar = unit("Impact selector", 0, 0, 0.54, 0.33);
  cyl(collar, 0.643, 0.206, 0.427, ink);
  ring(collar, 0.638, 0.015, 0.352, red);
  cyl(torque, 0.592, 0.4, 0.733, ink);
  radial(torque, 20, (a, i) => {
    block(a, 0, 0.595, 0.753, 0.072, 0.042, 0.32, rubber);
    badge(a, String(i + 1), 0.115, 0.113, 0, 0.629, 0.738, 0, "#fff", -pi / 2);
  });
  let impact = unit("Ratchet discs", 0, 0, 1.77, 0.28);
  for (let d of [-1, 1]) {
    let a = group(impact);
    cyl(a, 0.373, 0.05, 0.913 + 0.084 * d, steel);
    radial(
      a,
      24,
      (b) =>
        (block(
          b,
          0,
          0.297,
          0.914 + 0.046 * d,
          0.048,
          0.108,
          0.056,
          zinc,
        ).rotation.y = 0.29),
    );
    split(a, 0, 0, 0.078 * d, 0.56, 0.25);
  }
  cyl(chuck, 0.473, 0.788, 1.413, ink);
  radial(chuck, 42, (a) =>
    block(a, 0, 0.47, 1.422, 0.031, 0.036, 0.72, rubber),
  );
  ring(chuck, 0.458, 0.019, 1.06, zinc);
  let taper = mesh(
    chuck,
    new T.CylinderGeometry(0.305, 0.476, 0.319, 56),
    ink,
    0,
    0,
    1.888,
  );
  taper.rotation.x = pi / 2;
  ring(chuck, 0.462, 0.013, 1.764, dark);
  ring(chuck, 0.304, 0.026, 1.994, steel);
  radial(chuck, 3, (a, i) => {
    let jaw = block(a, 0, 0.104, 2.021, 0.106, 0.105, 0.292, steel);
    jaw.rotation.x = 0.29;
    split(jaw, 0, 0.21, 0.32, 0.17 + i * 0.06, 0.24);
  });
  let bit = unit("Driver bit", 0, 0, 2.744, 0);
  cyl(bit, 0.068, 0.36, 2.198, steel, 6);
  block(bit, 0, 0, 2.398, 0.113, 0.028, 0.132, zinc);
  moves.push(
    (t) => (chuck.rotation.z = bit.rotation.z = pi * 3 * clamp(t * 6)),
  );
  for (let sign of [-1, 1]) {
    let side = sign > 0 ? caseR : caseL;
    let crest = ring(side, 0.094, 0.009, 0.092, zinc);
    crest.position.set(sign * 0.677, 0.105, 0.172);
    crest.rotation.y = (sign * pi) / 2;
    badge(side, "H", 0.116, 0.139, sign * 0.691, 0.105, 0.172, (sign * pi) / 2);
    badge(
      side,
      "GSB 183-LI",
      0.515,
      0.076,
      sign * 0.681,
      -0.173,
      -0.456,
      (sign * pi) / 2,
    );
    for (let j = 0; j < 4; j++) {
      let a = block(
        side,
        sign * 0.549,
        -0.28 + j * 0.16,
        -1.356,
        0.044,
        0.071,
        0.195,
        ink,
      );
      a.rotation.x = 0.31;
    }
    let v = block(side, sign * 0.241, -1.992, -0.419, 0.2, 0.261, 0.733, navy);
    v.rotation.x = 0.167;
    soft(
      battery,
      sign * 0.628,
      -2.65,
      -0.113,
      0.024,
      0.055,
      1.624,
      scarlet,
      0.014,
    );
  }
  for (let d of [-1, 1]) {
    let shell = d > 0 ? caseR : caseL;
    for (let i = 0; i < 3; i++)
      tube(
        shell,
        [
          [0.528 * d, 0.35, -1.22 + 0.12 * i],
          [0.655 * d, 0.095, -1.293 + 0.12 * i],
          [0.63 * d, -0.142, -1.22 + 0.12 * i],
          [0.55 * d, -0.34, -1.107 + 0.12 * i],
        ],
        0.037,
        ink,
      );
    block(shell, 0.362 * d, -0.665, -0.164, 0.083, 0.073, 0.303, red);
  }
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
    main.rotation.set(
      -0.16 + 0.51 * v,
      angle + az + 2 * pi * v + (-1.22 - 0.145 * v),
      0,
    );
    main.scale.setScalar(1.16 - 0.45 * v);
    main.position.set(0.52 * Math.cos(az + 2 * pi * v), 1.09, 0);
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
