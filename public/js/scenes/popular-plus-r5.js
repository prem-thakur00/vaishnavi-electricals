window.vtModels["heater"] = function build() {
  const T = THREE,
    box = q("#heaterview"),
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
    navy = mat(0x014c69, 0.28, 0.38),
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
  const enamelBlue = mat(0x20435a, 0.17, 0.28),
    foam = mat(0xe7cf97, 0.05, 0.87),
    jacket = unit("White metal jacket", -3.37, 0.51, 0, 0.25, 0.38),
    ins = unit("PUF insulation", -1.07, 0.25, 0, 0.37, 0.35),
    tank = unit("Glass lined tank", 1.08, 0.38, 0, 0.47, 0.38),
    cap = unit("Top cap", -3.37, 1.14, 0, 0.22, 0.43),
    base = unit("Control cover", 2.47, -0.82, 0, 0.13, 0.33),
    element = unit("Tubular element", 2.82, 0, 0.18, 0.39, 0.38),
    flange = unit("Mounting flange", 2.78, -0.52, 0.15, 0.22, 0.32);
  function wall(g, r, h, y, m, arc = 2 * pi) {
    let a = mesh(
      g,
      new T.CylinderGeometry(
        r,
        r,
        h,
        96,
        1,
        true,
        arc === 2 * pi ? 0 : 1.82,
        arc,
      ),
      m,
      0,
      y,
      0,
    );
    m.side = T.DoubleSide;
    return a;
  }
  wall(jacket, 1.24, 3, 0.184, white);
  for (let y of [-1.32, 1.672]) rim(jacket, 1.23, 0.022, y, ivory);
  mesh(cap, new T.SphereGeometry(1.238, 80, 24), white, 0, 1.671, 0).scale.y =
    0.085;
  rim(cap, 1.227, 0.015, 1.68, ivory);
  badge(jacket, "BAJAJ", 0.807, 0.222, 0, 1.113, 1.247, 0, "#13161c");
  let pattern = document.createElement("canvas");
  pattern.width = 145;
  pattern.height = 118;
  let pc = pattern.getContext("2d"),
    pixels = pc.createImageData(145, 118),
    raw = atob(
      "+/r6+vz8/P39/f7+/f39/f39/f39/f7+/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f38/P39/fv5+fv6+vr8/Pz9/f3+/v39/f39/f39/f3+/v////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/Pz9/f37+vr7+vr6/Pz8/f39/v79/f39/f39/f39//7//////v/+///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/fz8/f39+/r6+vr6+fz8/P39/f39/f39/f39/f38/Pz+/f39/v78/v3//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f39/f39/f36+fv6+vr8/Pz9/f39/f39/f39/f39/Pv7///+//z8/f79//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/f39/f39+vn7+vr6/Pz8/f39/f39/f39/f39/f38+/39/v/+/vz9/P/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/f39/f39/fr5+/v7+vz8/P39/f39/f39/f39/f39/fz7/tii9f///v7//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f39/f39/f36+fz7+/v8/Pz9/f39/f39/f39/f39/f38/P3yUUC6/P/6//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/f39/f39+vn8+/v7/Pz8/Pz8/f39/f39/f39/f39/v38/7UcIm7g///9//7+/////////v/+//7+/////////v39//7////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/fz8/Pz8/Pr6/Pv7+/z8/Pz8/P39/f39/f39/f39/v7+///xSUMvL7P///7+/f7///////7////9/P7//vn8/vv6/f3//////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f38/Pz8+/v6+vz7+/v8/Pz8/Pz9/f39/f39/f39/f7+/v///mY2VUQgkPv+/fz+///////+/v/+/P///////////vv8/f////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/Pz8/Pv7+vr8+/v7/Pz8/Pz8/f39/f39/f39/f3+/v7///6SLVBNTR2F//z9/////////f/////v1K2akI6Zren//Pz////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/fz8/Pz7+/r6/Pv7+/z8/Pz8/P39/f39/f39/f39/v7+////sTJMTU5OHaL//f//////////98KASDQsLTI2KBnX//v//////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f38/Pz8+/v6+vz7+/v8/Pz8/Pz9/f39/f39/f39/f7+/v///8o1SElOT0Mw1v7+////////wFguMD1FT1BPVB+Y/v79/v////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/Pz8/Pv7+vr8/Pv6/Pz8/f39/f39/f39/f39/f3+/v7////XOkdNTEtSLH/9//37/f/lch87SlFPTU5NVR1r/fv+/v3////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/fz8/Pz7+/v7/Pz7+vz8/P39/f39/f39/f39/f39/v7+////2DhITkxJUD5K8f/9/P/bSSVOTUxORkRCRCBa7v7+/P3//////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f38/Pz8+/v7+/z8+/r8/Pz9/f39/f39/f39/f39/f7+/v///9c1SU1NTE5IOOP/+v/YODZTUEtDMkI/QUOP9v/+/f7+/v////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/Pz8/Pv7+/v8/Pv6/Pz8/f39/f39/f39/f39/f3+/v7////AMUtOTEtKSzLX/v3bOzZTTk4/Srzc2tvv//7+/v79/f7////////////////////////////////////////////////////////////////////////////////////////////+/f3+/v7+/v38/Pz7+/v7/Pz7+vz8/P39/f39/f39/f39/f39/v7+////iDNOTktKTEk33//sTDBNTktPLKL///////39/f77//z+/////////////////////////////////////////////////////////////////////////////////////////////v39/v7+/v79/Pz8+/v7+/z8+/r7/f39/Pz8/f79/v/////+/v79/v/++1w8Uk9LS1BBRvH/hSFVS0xKR0Hh/////v/9/v/+/v7//v////////////////////////////////////////////////////////////////////////////////////////////79/f7+/v7+/fz8/Pv7+/v8/Pv5+/3+/f39/vz///706+nz/f/9/Pv9/ulAQ1FKTUpQOl370C5NTktLUDJm/P3+///////////////////////////////////////////////////////////////////////////////////////////////////////////+/f3+/v7+/v39/Pv6+vv6/Pz7+fv8/fv4////88Z+SD5FSXHE/v37/v7WOEZKS0tMTi6V/m4uVEpLS08roP/5/////////////////////////////////////////////////////////////////////////////////////////////////////////////v39/v7+/v79/fz7+vr7+vz8+/n6/vv74oGSjlYxMDtESEExJZT+/v7/5z1CTk9KTE4rxuMzRUtQS09ILeL///7///////////////////////////////////////////////////////////////////////////////////////////////////////////79/f7+/v7+/f38+/r6+/r8/Pv5/vz6+vuWHxxBSFFLT01LUEUan//9//5WNlJKTExGSeuYJ1FLS0xSIIr9+/r////////////////////////////////////////////////////////////////////////////////////////////////////////////+/f3+/v7+/v39/Pv6+vv6/Pz7+fr++v39/9JHJ0lNUEpKS0pURjHk//3/sxxMT0tONXL/UD1QSU1QJFvu/v79/v///////////////////////////////////////////////////////////////////////////////////////////////////////////v39/v7+/v79/fz7+vr7+vr6+/z7/P38/Pv/7oYwKDEyMjIzLzwsfv38/PyKIk5MTiiozi5LT1JFIV7x///////////5/v////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/Pz8+/v7+vn6+vv9/Pz8/Pz7+v//36iapq+5w7dlKBux//v//4gqU0s26ocwUksqKY73///+5My9tbnf//3+///////////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/fz8/Pv7+/r5+vr7/fz8/Pz8/Pv8/P//////////9awvIOP/+//1Wjs8buM7STszddn/9MuSYEY5MzYvN5n+/////////////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f39/fz8/Pv6+fr6+/38/Pz8/P39+/3//vz9/v7+/P//51go2P/9/7csMcumMUFXy8ylbkQsLTtFSElKS0Ieo/////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/f38/Pz8+vn6+vv9/Pz8/Pz8/f39/P3+/v///f/+/f/3XSzh//7fOEXbWzZJekkaFyYtNS8xP0tMT05QNSLs///////////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/f39/f38/Pr5+vr7/f38/Pz8/f38/v3+///+/fz+/v3///1nI9j/8T9o4iIuNDRrr87r5Na7jFMtMjw7MDqT+v///////////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f3+/f39/Pz6+fr6+/7+/f39/Pz9/v78/f39/f7+/v//////+1Un3Pg3jZVSysbf/////v/////uvIFTWJPe//////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/f39/fz8+vn6+vv+/v39/fz8/f7+/P39/f3+/v7////////pODbXOLZWrv////3+//v9////////8/X///3////////////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/f39/fz8/Pr5+vr7/v79/f38/P3+/vz9/f39/v7+///////9/8EeUEC9SuP//vz7/v////Tk1OD9//7+/Pz7/v///////////////////////////////////////////////////////////////////////////////////////////////////v39/f39/f39/fz8/Pz6+fr6+/7+/f39/Pz9/v78/f39/f7+/v////////38aidDlVT2/f3+//3eoWg6KSUkUrH6//z+/f////////////////////////////////////////////////////////////////////////////////////////////////////79/f39/f39/Pz8/Pv7+vn6+vv+/v39/fz8/f7+/P39/f3////////////7/9MvSYB2/f/+/8VhGyJJgpekhzcNZ/D//Pz////////////////////////////////////////////////////////////////////////////////////////////////////+/f39/f39/fz8/Pv7+/r5+vn8/f39/Pz8+/3+/v38/P3/9NHDzOX+///////zUj5nmP//720aPpvZ9f/////snQ5p+/7+/////////////////////////////////////////////////////////////////////////////////////////////////////v39/v7+/v79+/z6+/v6+vr5/P39/fz8/Pz++v79/v7rfi4cESg6aOD///7//Hg1Oqn/1jscmfX////9/v////+wEKb///////////////////////////////////////////////////////////////////////////////////////////////////////79/f7+/v7+/fv8+vv7+vr7+f39/f38/Pz6+/39/P/cRGGtw5Q7LRh7//3///+XMzCq0CQ30v/+/v7+/v/////9/2w38v/////////////////////////////////////////////////////////////////////////////////////////////////////+/f3+/v7+/v37/Pr7+/r6+/r9/v39/Pz8+/z9/P3rUJz+////21kdpf/9////nTJHZDI96v/8/fv+//23cV+5///EFcn//////////////////////////////////////////////////////////////////////////////////////////////////////v39/v7+/v79+/z6+/v6+vv6/f79/fz8/Pr8/f3+iZD//f36/f/uyff8/P/+/5IzVjMv3f/7/Pv//v+DEzYuH8L/4zOQ//7///////////////////////////////////////////////////////////////////////////////////////////////////79/f7+/v7+/fv8+vv7+vr8+v3+/f38/Pz8+v7/6Fzf//n4+v3+/////f7+/f+GOE8puv/9/f3++/+pFFRQUTZo/PI8gP/+///////////////////////////////////////////////////////////////////////////////////////////////////+/f3+/v7+/v37/Pr7+/r6/Pr9/v39/f39/fz8/89z/f77+/z+///////+/f/8dTktev/+/v3+/P7vO07hNk1HO+nzPYb//////////////////////////////////////////////////////////////////////////////////////////////////////v7+/f39/f38/Pz8+/v7+vz6/f39/f39/fz7/P+/dP/9/Pn8/v////////7/9mIzOt7//f/9/P7/xRuo/UchGWb74Sqm//////////////////////////////////////////////////////////////////////////////////////////////////////7+/v39/f39/Pz8/Pv7+/r7+vz9/f39/f3+/fr/1m73/v79/fv////////+//FTHZL/+/z//v7+/8IXsf/Ua4jn/6Yi5//////////////////////////////////////////////////////////////////////////////////////////////////////+/v79/f39/fz8/Pz7+/v6+/n8/P39/f39+/z8/+VZ3P/6+/3+///////+/P/qQyje/f38//3+///SHWH5/////+0ybf7+/////////////////////////////////////////////////////////////////////////////////////////////////////v7+/f39/f38/Pz8+/v7+vv5/Pz9/f39/f38/f38e57/+v38/v///////v3/5Chc//38/f3+/v7+9FkVjPP//N9eH9P/+v////////////////////////////////////////////////////////////////////////////////////////////////////////39/f39/Pz8/Pv7+/r8+/z8/P38/f77+/77/9ZE1//8/f39/f7+/v79/9oWnf///f///vz8/v/KJhJYh3QrG63///79//7+/////////////////////////v///f7////t//////3++////////////////////////////////v/+/v3+//////jjz8XJqL3+/P39/f38+/v7+vr6/Pz8/Pv9+/3+/Pz++fz/nEbO///+/P38/P79/v/DGsv////////+/v3+/89hMCAxXMj//f7+/v79/fz7//////////////////////7++/38+qBaS1uS2v////39//////////////////////////////79+f3+///mqnpaQTo1IzK2//z9/f39/Pv7+/r6+vz8/Pz7/fv9/v38+/z8//+OKILX//////38/v//qizl/////////v7//f3///Dd7P///////////f78/v/////////////////////9/v38/6cTP0U6JDCC7v/9/f/////////////////////////////+/P3//vaWMykvPUtOMUDc/vz8/f39/fz7+/v6+vr8/Pz8+/37/f78+/3///XEkUkoOH/O+//9/f79/5027f///////f77+/3///7337WZgHqChZS55P3/+v7//////////////////////f7+/v+sFjExSFBHJk3k//z///////////////////////////////79//hpIUBOTU1QPTbe/vr8/P39/f38+/v7+vr6/Pz8/Pv9+/3+/Pv/9aA2J0pSTUgtLVq49//+/v+VL+b///////z//v//6rp8SDMsJjA1MC8uLDFly/3+//////////////////////3+/v3++7afiFgvPlMvOef////////////////////////////////7/vt4IE1QS0tOSSjM//v8/Pz9/f39/Pv7+/r6+vz8/Pz7/fv9/v3/0U8pk7pmJCwxNisaHGXX////jiLh///////+///nkUcrMj1ET1JSTU5OT0tHMyKw/////////////////////////f39/v7////vtFMkUS1k9//////////////////////////////++//OKUlOSkxMUSiT//38/vz8/f39/fz7+/v6+vr7/Pz8/fv6/P7/tiyD8sgqO5PCy8mwe0MPKrT//5Ea1//+/fz+/+yUPxooLzI3NDI8T1FLTktIT1I/Ltv//f7//P7////////////////+///////////3liZKJKL//vz+/f3//////////////////////P78ezFRTEpMTjhO+vv6//79/f39/fz8/Pv7+/v7+/z8/P37+/r/szy7/9cdVun////////nmiQTr/+UEsb/+fv5/8dKFx5WirbAxLmOVCk7UklNUUlDUDJg9/39/P3///////////////////////////////+2Kz855v7+/v39//////////////////////779UVBT05LTk4tvP/+/P78/f39/f38/Pz7+/v7+/z8/P36+vb+2T7G//xYLOD//fv8+/z9///BJx3IqBGo//z9/qskEVGz8P////////KzRC9VSU5TbThKLaT/+/r9/v////////////////////////////v7/6IoLY3/+/78/v///////////////////////9AwTExLT04+YfP/+/7+/f39/f39/Pz8+/v7+/v8/P39/Pv8+GSs///HFWj5/fn5+/78/f38/8cUTbodhv/++54XG5Pz//7+/vz9+/3//+JROlBMPnupNzQxyf//+/3////////////////////////////+/vv7cCdC5P/+/v7///////////////////////+aKU1MS0xPLZT//v/8+/z9/f39/fz8/Pv7+/v7/P39/fv//79l/P7/nB9t+v77/f39/fz+/vz/oRhiN3L//7MZJKz///z9/f3+/f///v3/xC5OTk0ubslEFie8+v7///////////////////////////////z9/983Iqn//v3/////////////////////////eTZRTkxKTSy9//78/f37/f39/f38/Pz7+/v6+vz9/f78+/yLt//++3kuUej+/f39/f/++/z9//hgMDte/9kpGrf//vz+/f7+/P///vz9/904Rk5NTyVu7Z9cWOX9/v/////////+//7+//////7///3+//77/P3/lBVt+/79////////////////////////705AS0tMUTxA8P/8/v76/P7+/f39+/z8+/v7+vr8/f39+vvvdND///VqNzDP//r9+v3///z8/f//yDA6WPppDZL/+/z8/v////////39/vzcKUpRTEpUIZ7/++76/f7//////vz+/v7+/v38/v78/v/9/P7+/v/8/OUpPez//v7//////////////////////9UxSkxNUVEbmv/8/f75+/z8//3+/Pz8/fv6/Pv6/P39/f3/8Xrd//78ezU2W/X9/P/xpq/3/vr7/v9kKF/CGFL4//z+/P//+eXi5fb///39+nMbPlJQUEUz2v/8//z+//////77/f/+/f3//////fz+/f/8/v79/vz+dBfS///+//////////////////////++MU9PQDYfd/n+/Pz8//78+/z+/v37/P37+vz7+vz9/f36//Fx1f/8/6UmVSp68//fVyAYjf/8/fz+vS1WYCLI//z+/v/mmGNDP0ldm+3//f70kUAlL05RKob8/vz9/////////f7+/v/3vaCqz////vr9/f7+//z+/7kRrP///f//////////////////////rTdLMD5lqf3//v//++v1/////f79+/z9+/r8+/r8/f39/f39eWj+//3gNUJVLFR0RjBRQDnl/f7+/+tKQzBd+/39/++NKRAeLykkKig9r//+///tsmAnS0NB7v/8/v///////v7+//+xPBwvKh9Nvf7//v/+/v7+/v/dJ4z//////////////////////////pErLYfn+//9///tmlpLTGip9v/8/fz8/fv6/Pv6/P39/f77/8kWnP77/68ZRlI+NUROTkM85v/9/f75bjU1q//8/9FRCTCNwNXWuHIzMB6d/v3+////oi9NMcz//v3+//////79/f+eETS19+WpTRF07v/9/Pz+////8DyA//3///////////////////////heGcL////+//KsRik7RkE1Ilnj//z8/P37+vz7+vz9/f39/fv6ZzHp//r+nyEyS05MTUsYgfz+//36/6IrO9b//8IrEmvc///////6wz41Jbb//f7+//+XLC+u//3+/////////v/KHDLJ//78//WpGE7v//39/v/+//pLef/9/////////////////v3+///lGIv////54Jk9ER4wQk9OUFEqVOj//Pz9+/v7+vz8/f39+/z+/eS4+vr8/P/HazUsMy8yd/T+/f/+/v/KK07o/8AoHoD///3+/f78///UQDI47P///P3/7E0dqf///v///////v/5czM4rP/+/P7//80iWf3///78/P/7UXv//v////////////////v7/f3/kDr09syTUjFGb5amlU0oRlBMUzFU7f/8/Pn7/Pr8/P39/f39/Pz///36+/v8//7Wuay11v///f7//v//3yxa9tYwJWf6/v3+/v/7/P79/5swKZn/+/79//5pF77//f3/////////7ENFSDHJ//v7/v7/0CSa//3+/P3//U6K//7///////////////79/P7++T2CoD0nXJ3R9v/////qhisuTUhSLEm5+ff5/Pv6/Pz9/f39+/38/P3+/f39/f3+///////+///9/v39/9onbfhMLTzg//79/f7+//39/P/sQjxG7f78/f39bCPn///9/////////9k6SE85MNf/+/3+//+zJ9j//fz///VDrf/8/f/////////////+/f/7/6gwOSB22/3///7//v39///TajAuNjszTsf9+fz7+vz8/f39/vn+/P38/P38+/z8/fr7/fv9//z8/v/9/f/UK36ZKy6d//39/v3+/v7++//991g3MMX//Pn//UlO+////////////v/UOElNUSty/fz9/v///1F8//78/v/cONf+/fz//////////////v78/+pEI0TF///+/Pr9//z9/fz9///Vvb/J5vj4+/v8/fr8/P39/fz9/P39/vv+/f39//v+/f3+/f79/v39////1zpNRkFE8f///v/9//3+/v39/fhSPDWs///9/t0Xqv///f//////////5ztGTUszdfz+//79/P+vMO///v7/uzny/vz////////////+/v/+/f59CVfw//79//7+/vz9/f/+/v/+/////////Pz9+vj6/Pz+/v39/f39/v79/f39/fz8/P39/f///////v3//95CPEkvhv/+///////////+/f/OMkg1lf/+/fxmXPT+//39//////////diOE1LLrP//f7+/f//3SvM//v9/3xs/P7//////////v7//f38/P/BDUjx/////v7////////////+/v39/f39/Pz8/Pv7+/v8/v79/f39/f7+/f39/f38/P39/f7///////7+/v7xTkJML7///f/////++v/9///7YzFPMJ3//f/Ye+j///3+/v////////r/rCJRRkXp//z7/v/+//FFqP/9/fMzs//9/v7////////++/77/P/KITfc//3+//7+/////////////v79/f39/fz8/Pz7+/v7/P7+/f39/f3+/v39/f39/P39/f7+/////////f7+/2E4TUHX///////////9//LCYjNTSzG6///9+P7//v38//7+//////79/PtcK0ZP7P/7/f38/v/0SJb//P6yP+7///3+///////9/f35/v/EJBfJ//39/v7///////////////7+/f39/f38/Pz8+/v7+/z+/v39/f39/v79/f39/f39/v7+/v////////z+//+DMEdA3f//////////2IhQLjdOUEUx0f78+/37+/79/vz+/////////v//4UQlNT+E/f3+/v7/80ei//v6RpP//v/+/v///////Pz+//+8LRau//3+//7+///////////////+/v39/f39/Pz8/Pv7+/v8/v79/f39/f7+/f39/f39/f7+/v////////79//3/sixKOdP//v//////nSgqQExRTVMuaf7//v79/v78/v7++/7///////z9/P/rh15Hl/79/f7+/+MxwP7/ozf2/v7+/v7////////8//yfIxeX//3+///9/f///////////////v79/f39/fz8/Pz7+/v7/P79/P39/f3+/v39/f39/f39/v7+///////////+/98xRTXC//79/f//wRxFU0lNSk9KIsr///7//////v7///7////////+/f/////4/v/+/f/+//++HuT/5i6u///9/vz//v7+//////R6JCyT/////v79/v7//v7//v39/////v7+/f39/f39/fz7+vr8+/z+/fz9/f39/v79/f39/f39/f7+/v/////////////8ZTkvlf/8/f3//24yUklNTk5NI47//v/////////////////////////////////////7/f7/clj8+VVi/v/+/v/9/Pz//f79/8xQKUBwy9Lg7v////3//Pz+/v7+/f3///7+/v39/f39/f38+/r6/Pv8/v38/f39/f7+/f39/f39/f3+/v7//////////////7grOFT0/f38//9oOVFKTk9NH3r3/vz+///////////////////////////////////9+f386iuv/3pF7v/+/f79+/38/v//8pcwNk5CMBYcI0J4svP//v/8//3+//7+///+/v79/f39/f39/Pv6+vz7/P79/P39/f3+/v39/f39/f39/v7+///////////////tTD8vyP///f7+rx1ITks0Ior7/v79/////////////////////////////////////vz5/3RJ94Aq0////f///v76///5ukwdLTM5V2t3dmZNIxY0ku///Pz++/79/////v7+/f39/f39/fz7+vr8+/z+/fz9/f39/v79/f39/f39/f7+/v///////////////7MnNGz+/f3+/Pt7JS0xW8n///v//v////////////////////////////////////79/7ky03gcwf/8/v79//////G3WBAYTIa53Pn/////+uW0ZBo4qv39+/7+//////7+/v39/f39/f38+/r6/Pv8/v38/f39/f7+/f39/f39/f3+/v7///////////////75Xiwzx//9//3+/NC/0vb/+/39/f///////////////////////////////////////983kl4ewP/+/f/////825ZGDyBovOb////+/vz9/P3+//rRSg146//+/f3////+/v79/f39/f39/Pv6+vz7+v38+vv8/v/+/f39/f39/f39/v7+/////////////////943M0fk//79/v///////fz8///u1c7Y+P////7++/7+/v/+/v3+/v3+//7++v/9/8s+QExC3P//+PPm2MSMUx4ORJbe//////////////////7///J/BkHe//z+/v/+/v39/f39/f39/fz7+vr8+/r9/Pr7/P7//v39/f39/f39/f7+/v/////////////+/P7/uyUjYOz///7+/f/9/f3//++dUzo1PEen+v/9//3+/////////v78/f7++v///KkvOE86fYyBgXJdSTIaDyJptO7///39///////////////+/fr//o0JPd3/+/7//v79/f39/f39/f38+/r6/Pv6/fz6+/z+//79/f39/f39/f3+/v7///////////////78/v+rKRxOy////v3/////8atFJD1POCWBwfr9/f/////++Pj8//////7////4zWUmR1NOUz8tKSIfIilGaqfj/f//+f3+/v///////////////f39/f//hAZK7f7+//7+/f39/f39/f39/Pv6+vz7+v38+vv8/v/+/f39/f39/f39/v7+///////////////8/f/9/8RHFSF6w+n8+/DQmk4fNU1CJz69///////pvpptWk5NVmKLr77Lx76fYB0UNDUuLypAcouZn7LL7f/////9/v78//3///////////////7///z9//pmBID//v/+/v39/f39/f39/fz7+vr8+/r9/Pr7/P7//v39/f39/f39/f7+/v///////////////fr+/v//5JU7ExMwSUQwGw4kQUJASozq//7//MtzLxYmRmKAiXtkOxoVMTokECdYhKCnqaSAW0Zgr+j///39//z8/v79/v3////////////////+/P38/P//3jYbwP///v79/f39/f39/f38+/r6/Pv7/Pz6/Pz+//79/f39/f39/f3+/v7//////////////v7//////v//7rSPbF9mfJSuytnd4vj///z/3GsSD1Sf4v////////rFcSk4Z6Db/v////////zJfSEaeNT///z//v3+/v79/v/+/v///////////f7+/v///f+fFF31/v3+/P39/f39/f39/Pv6+vz7/Pv7+v39/f7+/v39/f39/f39/f39//////////////////////////////37/P///////////f//ri0HT771///8/fr+/f3+/v60I43///7+///////////aYAcwqP/9/Pz9/v7//v79/f78/f///////////////vz/5jsoxv7+//v9/f39/f39/fz7+vr8+/z7+/v9/f3+/v79/f39/f39/f39/f///////////////////////////////////v78/vz+/Pz4hwokq/X///z+/vz9/v///////9Izkf/6/f7////////7//uKICCC+//6/v7+//7//v39+/z+//////////////7+/P+GEoH//v3+/f39/f39/f38+/r6/Pv7+/z8/f39/v7+/f39/f39/f39/f3//////////////////////////////v////////79/v7+iwJE1P/+/f79/v78/+2ui4qa3v//zCHH//z9/////////P3//Y4iNor///7//f3+/P///////////////////////f7/xhpW/P79//39/f39/f39/Pv6+vz7+/z8/P39/f7+/v39/f39/f39/f39//////////////////////////////7+/fz+///8/f3/oARZ8P7+/fv+/f7//LA8JTQ2JSeO9/+TTvj//v///////vz+/v/8Y1F7nP78/f/8/v/sxaCh3v///////////////v7//+s0Ne3//Pz7/f39/f39/fz7+vr8+/v8/P39/f3+/v79/f39/f39/f39/f/////////////////////////////9/v/+/v79/P7/zBc+6P/+/v79+vz//6EfOlBETtVgAHD05z3a//7////////9/v77/+Ipm3HL//7+//ajRy8vJDjf//////////////79//7xUSfZ//38/v39/f39/f38+/r6/Pv6/P39/f39/f39/f39/f39/f3+/v7//////////////////////////////v//////+/3/8lIVv//+//78/f7+/9QoQ1JOIYH/8X167/95qf/+/v79/f7//v///v//hUjNcfz9//BkIT9ITk8poOHc8f///f7//f7+/v//+GEk1v/+///9/f39/fz9/fv6/Pz7+/39/f39/f39/f39/f39/f39/v7+///////////////////////////////////////+/7ASbf78/f79/v/+//96Lkg0IUrd/v7///7/iZH//P7//vz7/////////+EpxoO+//dlJFJNS09QPignITmH7P/+/v38/v78//tiItv////9/f39/f38/f37+vz8+/v9/f79/f39/f39/f39/f39/f7+/v////////////////////////////////////79+/tTFcb//f37/v/+/v/1WzQ8crDo//v6/v/9/4We//3+/v39/v7///////78QZXXiP26Jk1NSUxIKE+fzcqULEDV//79/f78/v/6XSfo//3+/P39/f39/P39+/r8/Pv7/P3+/f39/f39/f39/f39/f3+/v7//////////////////////////////////////P3SHUry//3//vz+/f//8k4xxv////z9/v/+//pry//7/fz+//3+///////8/mR9+9DxZjVQTlE+MZr0/////+5eLuD/+/79/v7/9kg5+P39/fv9/f39/fz9/fv6/Pz7/Pz9/v39/f39/f39/f39/f39/v7+////////////////////////////////////////kReD/f7+/P79/v/9/v5fNev/+v/+/f7+/v/TRev///3///z+/v/////+/P98a///6ThCTFFCML7//f3+/fz/7ztk+v79/v/8/+gpX//+//37/f39/f38/f37+vz8+/z8/f79/f39/f39/f39/f39/f7+/v//////////////////////////////////////+Fwctv/+/v7+/v7+/f3/qBDJ//3+/v7+/fz/gn7/74tdivD+//////////7/cnv//8oxSUxKKL3///7///v+/f+kF9X//v/+/P/LEZb//v79/v39/f39/P39+/r8/Pv8/v79/P3+/v38/f39/f39/f7+/////////////////////////////////////////98/L8f///////////////U+Tf7//vz+/P//vjjm9WIeNht5+v79/v/////+/lWR//+zLU1QKZP/+vv///79/f7/yRXB//38/Pv/ixXP/////v79/f39/fz8/Pz7+/v7/P7+/fz9/v79/P39/f39/f3+/v/////////////////////////////////////////NMzXQ////////////////2zhf5f/////5qzrH/6gfUVlCOOb//v7+/v7+/vU4uv//ry5QO0fy/v3+vVvN//r9/4YU0v/9/P3/8TlM8f////3+/f39/f38/Pz8+/v7+/z+/v38/f7+/fz9/f39/f39/v7///////////////////////////////////////7/tCg52f///////////////v/kVDB2oKmjZU3H//5qNFMtEnH7/f7+/v7+/f+pPfP9/7gpTSuc//v+/WEcNs7//90mV/P////5/68Oqf///v39/v39/f39/Pz8/Pv7+/v8/v79/P3+/v38/f39/f39/f7+/////////////////////////////////////////5wwPdL////////////////+//rGi2xxerTx///9aDdHdpXq//n9//79/f/zQIX/+v/ZNkU70P/+/v5bPkI9ucU4FcP////8/+8/OfT+//7+/v39/f39/fz8/Pz7+/v7/P7+/fz9/v79/P39/f39/f3+/v////////////////////////////////////////92GBu6///////////////+/fv9///+/P////36/osXcP///v/+/v/+/f7/cDH1/v3/9E02Qdn//vz/rRlAOR4OKLH//vv+//+GCb7//v7+///+/f39/f38/Pz8+/v7+/z9/f39/f39/f39/f39/f39/f7+/v/////////////////////////////////////8bz2P6P/////////////////9/v7+///+/f/++//VHULv//7+/v3+///1ghe8//39//2PIjnL//z//f6gSURVh93//Pv9/f+9EXn7//7+///+/f7+/f39/Pz8/Pv7/Pv8/f39/f39/f39/f39/f39/f3+/v7////////////////////////////////////+/O/1/////////////////////////////////////6QLY+f///////nISRGr//7/+f7/71IUfv7+/Pz8//bz+P///Pr5+P/AGFP1//39/v///v3+/v39/fz8/Pz7+/z7/P39/f39/f39/f39/f39/f39/v7+/////////////////////////////////////v///v/8/v////////////////////////////z9/v//qxkyltnr26FaEy6x//79/f3+///bPhGk///+/f///f/++/3+/f+xGUPq//36/f7///79/v79/f38/Pz8+/v8+/z9/f39/f39/f39/f39/f39/f7+/v/////////////////////////////////////8/vz+/f/////////////////////////////9//7+///deC4uLCchOobk//z7//75//38/91JDIry///7/v78/P///dpiEV/t/vj9/P3+///+/f7+/f39/Pz8/Pv7/Pv8/f39/f39/f39/f39/f39/f3+/v7////////////////////////////////////+//37/v///////////////////////////////vz6//3////yy7q72fr///3///78/v/7/vz/6oQQQKXb//////jasWoVJ5n///39/fz+/v///v3+/v39/fz8/Pz7+/z7/P39/f39/f39/f39/f39/f39/v7+/////////////////////////////////////v7+/vv///////////////////////////////37/P7+/f3////////9/P37/P79/v79/f38+/3/ymUcLEhfa19GJhYthOP///79/P79/v7///79/v79/f38/Pz8+/v8+/z8/f39/f39/v79/f39/f39/v7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////3aR5Wz1Eb5C67/////7///////////////39/f39/Pz7+/v6+/v8/P39/f39/f7+/f39/f39/f7+///////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/f////vv9P/////+/fz+///////////////9/f39/fz8+/v7+/v7/Pz9/f39/f3+/v39/f39/f3+/v/////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/v7+/v7////+/f7//f3+/v///////////////f39/f38/Pz7+/v7+/z8/f39/f39/v79/f39/f39/v7//////////////////////////////////////////////////////////////////////////////////////////////////////////////////v7+/f7//v39/v////79/v7///////////////39/f39/f38/Pz7+/v8/P39/f39/f7+/f39/f39/f7+///////////////////////////////////////////////////////////////////////////////////////////////////////////////////9/f/+/v/9/f/+/f3//v7+///////////////9/f39/f39/Pz8/Pv7/Pz9/f39/f3+/v39/f39/f3+/v/////////////////////////////////////////////////////////////////////////////////////////////////////////////////+///+/v/////+/f7//v///////////////////f3+/f39/f38/P37+/z8/f39/f39/f39/f39/f39/v7////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/vz+//79/f39/f39+/v8/P39/f39/f39/f39/f39/f7+/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v78/v/+/f39/f39/fv7/Pz9/f39/f39/f39/f39/f3+/v////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////7+/P7//v39/f39/f37+w==",
    );
  for (let i = 0; i < raw.length; i++) {
    pixels.data.set(
      [25, 25, 29, Math.max(0, (239 - raw.charCodeAt(i)) * 1.4)],
      i * 4,
    );
  }
  pc.putImageData(pixels, 0, 0);
  let tex = new T.CanvasTexture(pattern);
  mesh(
    jacket,
    new T.PlaneGeometry(1.215, 1.005),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    0,
    -0.555,
    1.252,
  );
  for (let d of [-1, 1]) {
    let bracket = soft(
      jacket,
      0.48 * d,
      0.821,
      -1.176,
      0.31,
      0.722,
      0.092,
      zinc,
      0.046,
    );
    split(bracket, 0, 0.16, -0.45, 0.12, 0.27);
    screw(jacket, 0.48 * d, 0.923, -1.28, 0, pi, 0.085);
  }
  wall(ins, 1.168, 2.82, 0.16, foam, 4.53);
  wall(ins, 1.02, 2.82, 0.16, foam, 4.53);
  for (let y of [-1.25, 1.57]) {
    let a = mesh(
      ins,
      new T.RingGeometry(1.02, 1.168, 64, 1, 1.82, 4.53),
      foam,
      0,
      y,
      0,
    );
    a.rotation.x = -pi / 2;
  }
  wall(tank, 0.972, 2.498, 0.16, chrome, 4.49);
  wall(tank, 0.938, 2.498, 0.16, enamelBlue, 4.49);
  for (let d of [-1, 1]) {
    let a = mesh(
      tank,
      new T.SphereGeometry(0.97, 48, 18),
      zinc,
      0,
      0.16 + 1.25 * d,
      0,
    );
    a.scale.y = 0.149;
    rim(tank, 0.963, 0.023, 0.16 + 1.25 * d, steel);
  }
  vert(base, 1.013, 0.907, 0.396, 0, -1.526, 0, white);
  soft(base, 0, -1.52, 0.99, 1.241, 0.375, 0.092, ink, 0.065);
  let dial = group(base);
  dial.position.set(0.246, -1.513, 1.088);
  cyl(dial, 0.16, 0.153, 0, steel);
  cyl(dial, 0.135, 0.045, 0.087, white);
  block(dial, 0, 0.079, 0.114, 0.018, 0.073, 0.008, dark);
  split(dial, 0, 0, 0.484, 0.07, 0.23, pi);
  for (let i = 0; i <= 18; i++) {
    let a = group(base);
    a.position.set(0.246, -1.513, 1.064);
    a.rotation.z = -1.5 + i / 6;
    block(a, 0, 0.183, 0, 0.018, 0.015, 0.017, i < 9 ? red : blue);
  }
  for (let d of [-1, 1]) {
    let lamp = cyl(base, 0.036, 0.047, 1.061, d === 1 ? scarlet : ice);
    lamp.position.x = -0.236;
    lamp.position.y = -1.52 + d * 0.065;
    split(lamp, 0, 0, 0.183, 0.16, 0.26);
  }
  vert(flange, 0.561, 0.561, 0.098, 0, -1.253, 0, zinc);
  let seal = rim(flange, 0.481, 0.052, -1.176, ebonyB());
  function ebonyB() {
    return ink;
  }
  split(seal, 0, 0.252, 0, 0.47, 0.22);
  for (let i = 0; i < 8; i++) {
    let a = group(flange);
    a.rotation.y = (pi * i) / 4;
    screw(a, 0, -1.323, 0.488, pi / 2, 0, 0.03 * i, 0.361);
  }
  for (let d of [-1, 1]) {
    let leg = group(element);
    tube(
      leg,
      [
        [d * 0.218, -1.301, -0.136],
        [d * 0.218, 0.56, -0.136],
        [d * 0.218, 0.7, 0],
        [d * 0.218, 0.56, 0.136],
        [d * 0.218, -1.301, 0.136],
      ],
      0.056,
      cu,
    );
    for (let j of [-1, 1]) {
      vert(leg, 0.077, 0.077, 0.167, d * 0.218, -1.274, j * 0.136, ivory);
      vert(leg, 0.059, 0.059, 0.086, d * 0.218, -1.401, j * 0.136, brass, 6);
    }
    split(leg, 0.054 * d, 0.32, 0, 0.5, 0.33);
    let port = unit("Pipe", 0.64 + 0.56 * d, -1.155, 0.43, 0.12 + d * 0.036);
    let x = 0.694 * d;
    vert(port, 0.085, 0.085, 0.89, x, -1.53, 0, steel);
    vert(port, 0.138, 0.138, 0.125, x, -1.765, 0, d > 0 ? blue : red);
    for (let j = 0; j < 6; j++)
      rim(port, 0.087, 0.009, -1.854 - 0.024 * j, dark).position.x = x;
    if (d > 0) {
      vert(port, 0.165, 0.165, 0.258, x, -2.096, 0, brass, 6);
      let a = cyl(port, 0.063, 0.278, 0.16, brass);
      a.position.set(x, -2.086, 0.16);
      split(a, 0, 0, 0.185, 0.48, 0.19);
    }
  }
  let anode = unit("Magnesium rod", 1.94, 0.47, 0.32, 0.53);
  vert(anode, 0.092, 0.092, 1.978, 0.397, -0.156, 0, zinc);
  vert(anode, 0.126, 0.126, 0.122, 0.397, -1.157, 0, brass, 6);
  let thermostat = unit(
    "Thermostat and thermal cutout",
    3.43,
    -0.317,
    -0.3,
    0.35,
  );
  vert(thermostat, 0.041, 0.041, 1.342, 0, -0.626, 0, brass);
  soft(thermostat, 0, -1.421, 0, 0.342, 0.216, 0.464, lead, 0.047);
  for (let d of [-1, 1]) {
    vert(thermostat, 0.039, 0.039, 0.058, 0.108 * d, -1.553, 0, brass);
    tube(
      thermostat,
      [
        [0.108 * d, -1.55, 0],
        [0.25 * d, -1.47, 0.27],
        [0.22 * d, -1.32, 0.117],
      ],
      0.022,
      d > 0 ? hot : blueWire,
    );
  }
  badge(base, "POWER", 0.143, 0.043, -0.238, -1.465, 1.089);
  badge(base, "HEAT", 0.129, 0.043, -0.238, -1.612, 1.089);
  let emblem = block(jacket, -0.473, 1.113, 1.241, 0.102, 0.102, 0.012, dark);
  emblem.rotation.z = 0.785;
  let flangeSeal = rim(base, 0.991, 0.013, -1.341, dark);
  split(flangeSeal, 0, 0.138, 0, 0.2, 0.225);
  let relief = unit("Pressure relief mechanism", 1.52, -1.13, 0.44, 0.18);
  for (let i = 0; i < 9; i++) {
    let loop = rim(relief, 0.061, 0.009, -2.14 + i * 0.025, steel);
    loop.position.x = 0.693;
    split(loop, 0.39, -i * 0.016, 0.171, 0.49 + i * 0.019, 0.19);
  }
  let fuse = unit("Thermal limiter", 2.455, -0.56, 0.76, 0.341);
  block(fuse, 0, -1.377, 0.15, 0.181, 0.138, 0.113, rubber);
  for (let i of [-1, 1]) {
    block(fuse, 0.122 * i, -1.377, 0.15, 0.066, 0.039, 0.031, brass);
    screw(fuse, 0.124 * i, -1.383, 0.193, 0, 0, 0.34, 0.189);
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
      -0.052 + 0.33 * v,
      angle + az + 2 * pi * v + (-0.153 + 0.312 * v),
      0,
    );
    main.scale.setScalar(1.48 - 0.76 * v);
    main.position.set(0, 0.254 * v, 0);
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
