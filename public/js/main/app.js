const q = (s) => document.querySelector(s),
  all = (s) => document.querySelectorAll(s);
const clamp = (v) => Math.max(0, Math.min(1, v)),
  stage = q(".stage"),
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
let tick,
  step = -1;
const smallScreen = matchMedia("(max-width: 900px), (pointer:coarse)").matches,
  poor =
    (navigator.deviceMemory || 8) <= 2 ||
    ((navigator.hardwareConcurrency || 8) <= 4 &&
      (navigator.deviceMemory || 4) <= 4) ||
    navigator.connection?.saveData,
  balanced = smallScreen && (navigator.deviceMemory || 8) <= 4;
const vtModels = (window.vtModels = {}),
  loads = new Map(),
  framesById = window.vtFrames;
const choice = "auto",
  engines = [];
let limited = poor,
  failed = false;
function full() {
  return !limited && !failed;
}
function statusMode() {
  document.body.classList.toggle("economy", !full());
}
statusMode();
function loadJS(src) {
  if (!loads.has(src))
    loads.set(
      src,
      new Promise((ok, fail) => {
        let node = document.createElement("script");
        node.src = src;
        node.onload = ok;
        node.onerror = fail;
        document.head.append(node);
      }),
    );
  return loads.get(src);
}
function refreshModes() {
  const anchor = document
    .elementFromPoint(innerWidth / 2, innerHeight / 2)
    ?.closest(".stage,section,footer");
  let old = anchor?.getBoundingClientRect(),
    frac = old
      ? Math.max(0, -old.top) / Math.max(1, old.height - innerHeight)
      : 0;
  statusMode();
  if (old) {
    let rect = anchor.getBoundingClientRect();
    scrollBy({
      top: rect.top - old.top + frac * (rect.height - old.height),
      behavior: "instant",
    });
  }
  engines.forEach((x) => x.update());
  dispatchEvent(new Event("scroll"));
}
function adaptive(el, create) {
  const box = el.querySelector("#viewport,#fanview,.toolview"),
    frames = framesById[box.id],
    pic = new Image();
  pic.className = "vtFrame";
  pic.alt = box.querySelector("img").alt;
  box.append(pic);
  box.classList.add("ready");
  el.classList.add("live");
  let render = null,
    near = false,
    prev = -1,
    job = 0,
    value = 0,
    bad = 0,
    count = 0,
    start = 0;
  function frame(t) {
    let pos = t * 12,
      n = Math.round(pos);
    if (n !== prev) {
      pic.src = frames[n];
      prev = n;
    }
  }
  function unload() {
    if (!render) return;
    if (render) {
      render.dispose();
      render = null;
    }
    box.classList.remove("interactive");
    frame(value);
  }
  let loading = false;
  async function update() {
    if (!near || !full()) {
      unload();
      return;
    }
    if (loading || render) return;
    loading = true;
    try {
      await Promise.all([
        loadJS("vendor/three.min.js"),
        loadJS(
          "js/scenes/" +
            ({
              fan: "renesa-prime-r5",
              drill: "bosch-gsb183-r5",
              heater: "popular-plus-r5",
            }[create] || create) +
            ".js",
        ),
      ]);
      if (!near || !full()) return;
      await new Promise(requestAnimationFrame);
      if (!near || !full()) return;
      render = vtModels[create]();
      render(value);
      box.classList.add("interactive");
      start = performance.now();
      bad = count = 0;
    } catch (e) {
      console.warn("Using lightweight views", e);
      failed = true;
      refreshModes();
    } finally {
      loading = false;
    }
  }
  engines.push({ update });
  new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      if (near) frame(value);
      update();
    },
    { rootMargin: "85% 0px 120%" },
  ).observe(el);
  if (el === stage) frame(0);
  return (t) => {
    value = t;
    if (!render) {
      if (near) frame(t);
      return;
    }
    render(t);
    if (choice === "auto" && smallScreen && t > 0.01 && t < 0.99) {
      let now = performance.now(),
        dt = now - start;
      start = now;
      if (dt > 0 && dt < 180) {
        count++;
        if (dt > 65) bad++;
        if (count >= 48) {
          if (bad >= 36) {
            limited = true;
            refreshModes();
          }
          count = bad = 0;
        }
      }
    }
  };
}
function flight(el) {
  let pin = el.querySelector(".pin"),
    v = pin.querySelector(".ready");
  if (!v) return 0;
  let bounds = el.getBoundingClientRect();
  if (bounds.top > innerHeight * 2.1 || bounds.bottom < -innerHeight) {
    v.style.visibility = "hidden";
    return 0;
  }
  v.style.visibility = "visible";
  if (innerHeight <= 550) {
    v.style.transform = "";
    return 0;
  }
  let r = el.getBoundingClientRect(),
    pr = pin.getBoundingClientRect(),
    top = parseFloat(getComputedStyle(pin).top),
    h = innerHeight,
    w = document.documentElement.clientWidth,
    fan = el.id === "fan" || el.id === "drill",
    mobile = w <= 800;
  let smooth = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    },
    p = clamp((top - r.top) / (r.height - pr.height)),
    lead = el !== stage ? h * 0.86 : Math.max(1, r.top + scrollY - top),
    enter = smooth(1 - (r.top - top) / lead),
    exit = smooth((p - 0.78) / 0.22),
    open = smooth(p / 0.35) * (1 - smooth((p - 0.45) / 0.33));
  let vw = v.offsetWidth,
    vh = v.offsetHeight,
    small = Math.min(0.45, (mobile ? 124 : 218) / vw),
    rad = vw * small * 0.5,
    fromX = fan ? rad + 20 : w - rad - 28,
    toX = fan ? w - rad - 24 : rad + 24,
    fromY = fan
      ? h * 0.71
      : Math.max(0, q(".hero").getBoundingClientRect().top) +
        vh * small * 0.5 +
        22,
    toY = h - vh * small * 0.52 - 24;
  let cx = pr.left + v.offsetLeft + vw / 2,
    cy = pr.top + v.offsetTop + vh / 2,
    midX = mobile ? w / 2 : w * 0.605,
    midY = mobile ? cy : pr.top + pr.height * 0.5;
  let x = fromX + (midX - fromX) * enter + (toX - midX) * exit,
    y = fromY + (midY - fromY) * enter + (toY - midY) * exit;
  if (el !== stage) y += Math.max(0, r.top - top - lead);
  y -= Math.max(0, top - pr.top);
  x +=
    Math.sin(enter * Math.PI) * (fan ? 1 : -1) * w * 0.062 +
    Math.sin(exit * Math.PI) * w * 0.035;
  let scale = small + (1 - small) * (enter - exit);
  v.style.transform = `translate3d(${x - cx}px,${y - cy}px,0) scale(${scale}) rotate(${(1 - enter - exit) * (fan ? 18 : -12)}deg)`;
  v.style.pointerEvents = enter > 0.95 && exit < 0.05 ? "auto" : "none";
  v.style.visibility =
    y + (vh * scale) / 2 < 0 || y - (vh * scale) / 2 > h ? "hidden" : "visible";
  let txt = pin.firstElementChild;
  txt.style.opacity = String(1 - 0.28 * smooth((p - 0.81) / 0.18));
  let tip = !v.classList.contains("interactive")
    ? "SCROLL TO EXPLORE"
    : p < 0.42
      ? "SCROLL TO DISASSEMBLE   /   DRAG TO ROTATE"
      : p < 0.78
        ? "SCROLL TO REASSEMBLE"
        : "ASSEMBLY COMPLETE";
  if (pin.dataset.tip !== tip) {
    pin.dataset.tip = tip;
    pin.querySelector(".hint").textContent = tip;
  }
  return open;
}
function progress() {
  return flight(stage);
}
function draw() {
  q("#bar").style.width =
    (100 * scrollY) / (document.documentElement.scrollHeight - innerHeight) +
    "%";
  if (reduced) return;
  let t = progress();
  if (tick) {
    tick(t);
    q(".meter b").style.width = 2 + 98 * t + "%";
    let k = t < 0.29 ? 0 : t < 0.69 ? 1 : 2;
    if (k !== step) {
      step = k;
      q(".index").textContent = `0${k + 1} / 03`;
      q("#part").innerHTML = [
        "Mini <br><em>Master I.</em>",
        "Copper <br><em>windings.</em>",
        "Rotor & <br><em>shaft.</em>",
      ][k];
      q("#desc").textContent = [
        "1 HP · 0.75 kW · Single phase. A self-priming regenerative pump with a finned frame and rear cooling fan.",
        "Current in the stator coils creates a magnetic field. Rewinding replaces damaged coils while preserving the winding pattern.",
        "Follow the shaft from the rotor to the spring-loaded seal and brass impeller. The internal layout is illustrative.",
      ][k];
      q("#part").animate(
        [
          { opacity: 0.35, transform: "translateY(14px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 210 },
      );
    }
  }
  if (scrollY > innerHeight * 1.4) return;
  let y = Math.min(scrollY, innerHeight);
  q(".owner").style.transform =
    `translate3d(0,${y * 0.15}px,0) scale(${1 + (0.085 * y) / innerHeight})`;
  all(".slide").forEach(
    (x) =>
      (x.style.transform = `translateY(${y * 0.23}px) scale(${1 + y * 0.00022})`),
  );
  q(".copy").style.transform = `translateY(${y * 0.09}px)`;
  all("figure").forEach((f) => {
    let r = f.getBoundingClientRect();
    f.firstChild.style.translate = `0 ${-22 * clamp((innerHeight - r.top) / (innerHeight + r.height))}%`;
  });
}
let pending = false;
onscroll = onresize = () => {
  if (!pending)
    requestAnimationFrame(() => {
      pending = false;
      draw();
    });
  pending = true;
};
if (!reduced) {
  let io = new IntersectionObserver((es) =>
    es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.animate(
          [
            { transform: "translateY(36px)", opacity: 0.6 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 380, easing: "cubic-bezier(.2,.75,.3,1)" },
        );
        io.unobserve(e.target);
      }
    }),
  );
  all(".reveal,.bench button,.yt a").forEach((x) => io.observe(x));
}
draw();
let n = 0;
all(".controls button").forEach(
  (b) =>
    (b.onclick = () => {
      n = 1 - n;
      all(".slide")[1].style.opacity = n;
      q(".controls b").textContent = "0" + (n + 1);
      q(".track div").style.marginLeft = n * 50 + "%";
      q("h1").innerHTML =
        (n
          ? "House wire fitting <br>& motor winding"
          : "Motor winding <br>& house wiring") + "<em>.</em>";
    }),
);
const enquiry = q("#contact form"),
  svc = q("#serviceChoice"),
  area = q("#customerArea"),
  problem = q("#issue"),
  result = q("#result"),
  msg = q("#result textarea"),
  wa = "https://wa.me/919307275353";
const inMR = () => document.documentElement.lang === "mr";
function clearDraft() {
  result.hidden = true;
  msg.value = "";
  q("#wa").removeAttribute("href");
  problem.setCustomValidity("");
  q("#contactError").textContent = "";
  q("#contactQuick").href = wa;
  q("#dockWA").href = wa;
}
function selectService(id) {
  clearDraft();
  svc.value = id;
  requestAnimationFrame(() => problem.focus({ preventScroll: true }));
}
all("[data-service]").forEach((link) =>
  link.addEventListener("click", () => selectService(link.dataset.service)),
);
function compose() {
  const customer = q("#customerName").value.trim(),
    service = svc.selectedOptions[0].textContent.trim(),
    loc = area.value.trim(),
    details = problem.value.trim();
  return (
    inMR()
      ? [
          "नमस्कार वैष्णवी इलेक्ट्रिकल्स!",
          customer && `नाव: ${customer}`,
          `सेवा: ${service}`,
          `समस्या: ${details}`,
          loc && `परिसर: ${loc}`,
          "कृपया उपलब्ध वेळ आणि अंदाजे खर्च कळवा.",
        ]
      : [
          "Hello Vaishnavi Electricals!",
          customer && `Name: ${customer}`,
          `Service: ${service}`,
          `Problem: ${details}`,
          loc && `Area: ${loc}`,
          "Could you share your availability and an estimated cost?",
        ]
  )
    .filter(Boolean)
    .join("\n");
}
function syncMessage() {
  clearDraft();
  if (svc.value && problem.value.trim())
    q("#contactQuick").href = wa + "?text=" + encodeURIComponent(compose());
  q("#dockWA").href = q("#contactQuick").href;
}
enquiry.addEventListener("input", syncMessage);
enquiry.addEventListener("change", syncMessage);
function prepare() {
  if (!problem.value.trim()) {
    let err = inMR() ? "कृपया समस्या लिहा." : "Please describe the problem.";
    problem.setCustomValidity(err);
    q("#contactError").textContent = err;
  }
  if (!enquiry.reportValidity()) return false;
  msg.value = compose();
  q("#wa").href = wa + "?text=" + encodeURIComponent(msg.value);
  q("#result button").textContent = inMR() ? "संदेश कॉपी करा" : "Copy message";
  result.hidden = false;
  return true;
}
enquiry.onsubmit = (e) => {
  e.preventDefault();
  if (!prepare()) return;
  if (e.submitter?.id === "previewMessage") {
    result.scrollIntoView({ block: "center" });
    msg.focus({ preventScroll: true });
  } else q("#wa").click();
};
async function copyMsg(b) {
  msg.focus();
  msg.select();
  let ok = false;
  try {
    await navigator.clipboard.writeText(msg.value);
    ok = true;
  } catch {
    try {
      ok = document.execCommand("copy");
    } catch {}
  }
  b.textContent = ok
    ? inMR()
      ? "कॉपी झाले ✓"
      : "Copied ✓"
    : inMR()
      ? "वरचा संदेश कॉपी करा"
      : "Select and copy above";
}

all("nav").forEach((nav) => (nav.onclick = () => nav.classList.remove("open")));
q("header button").onclick = () => q("nav").classList.toggle("open");
all(".bench button").forEach((btn) => (btn.onclick = () => openShot(btn)));
q("#zoom").onclick = () => q("#zoom").close();
q("#result button").onclick = function () {
  copyMsg(this);
};

const build = "motor";

try {
  if (!reduced) {
    tick = adaptive(stage, build);
    stage.classList.add("live");
    q(".hint").textContent = "SCROLL TO DISASSEMBLE   /   DRAG TO ROTATE";
    draw();
  }
} catch (err) {
  console.warn(err);
}
if (!tick) {
  q("#part").innerHTML = "Copper <em>windings.</em>";
  q("#desc").textContent =
    "The copper coils create a magnetic field that drives the rotor. Rewinding replaces damaged coils.";
  q(".index").remove();
  q(".meter").remove();
}
const buildFan = "fan";
const fs = q("#fan");
function fprogress() {
  return flight(fs);
}
if (!reduced) {
  try {
    const ft = adaptive(fs, buildFan);
    fs.classList.add("live");
    q("#fan .hint").textContent = "SCROLL TO DISASSEMBLE / DRAG TO ROTATE";
    let prev = -1;
    function renderFan() {
      if (fs.getBoundingClientRect().top > innerHeight * 2.1) return;
      let t = fprogress();
      ft(t);
      q("#fan .meter b").style.width = 2 + 98 * t + "%";
      let k = t < 0.3 ? 0 : t < 0.67 ? 1 : 2;
      if (k !== prev) {
        prev = k;
        q("#fp").innerHTML = [
          "Renesa <em>Prime.</em>",
          "Blade <em>set.</em>",
          "Motor <em>core.</em>",
        ][k];
        q("#fd").textContent = [
          "Remote edition with three aluminium blades and LED speed indicators.",
          "Each blade attaches to the rotating housing. A bent blade or loose fixing can cause a wobble.",
          "The controller switches the stator coils in sequence. Rotor magnets carry the blades around the fixed shaft.",
        ][k];
      }
    }
    addEventListener("scroll", renderFan);
    addEventListener("resize", renderFan);
    document.fonts.ready.then(() => {
      renderFan();
      draw();
    });
    renderFan();
  } catch (e) {
    console.warn(e);
  }
}
if (!fs.classList.contains("live"))
  q("#fd").textContent = "Atomberg Renesa Prime BLDC · 1200 mm";
(() => {
  const build = "drill";
  if (reduced) return;
  const el = q("#drill");
  try {
    let run = adaptive(el, build);
    el.classList.add("live");
    function show() {
      if (el.getBoundingClientRect().top > innerHeight * 2.1) return;
      let t = flight(el);
      run(t);
      el.querySelector(".meter b").style.width = 2 + 98 * t + "%";
      let label = [
        "18 V battery · release catch · trigger",
        "13 mm keyless chuck · torque and impact rings",
        "Planet gears · armature · brush pair",
      ][Math.min(2, Math.floor(t * 3))];
      if (el.dataset.caption !== label) {
        el.dataset.caption = label;
        el.querySelector("p").textContent = label;
      }
    }
    addEventListener("scroll", show);
    addEventListener("resize", show);
    show();
  } catch (e) {
    console.warn(e);
  }
})();
(() => {
  const build = "heater";
  if (reduced) return;
  const el = q("#heater");
  try {
    let run = adaptive(el, build);
    el.classList.add("live");
    function show() {
      if (el.getBoundingClientRect().top > innerHeight * 2.1) return;
      let t = flight(el);
      run(t);
      el.querySelector(".meter b").style.width = 2 + 98 * t + "%";
      let label = [
        "Cold inlet · hot outlet · safety valve",
        "Dial · thermostat · gasket · flange",
        "PUF insulation · glass-lined tank · heating element · magnesium anode",
      ][Math.min(2, Math.floor(t * 3))];
      if (el.dataset.caption !== label) {
        el.dataset.caption = label;
        el.querySelector("p").textContent = label;
      }
    }
    addEventListener("scroll", show);
    addEventListener("resize", show);
    show();
  } catch (e) {
    console.warn(e);
  }
})();
function openShot(btn) {
  q("#zoom img").src = btn.firstChild.src;
  q("#zoom").showModal();
}
const words = window.vtMarathi;
const langChoice = { value: "en" },
  records = new WeakMap();
let marathi = false;
function convert(node) {
  if (node.nodeType === 3) {
    const raw = node.data,
      key = raw.trim();
    if (!marathi) {
      if (records.has(node)) {
        node.data = records.get(node);
        records.delete(node);
      }
    } else if (Object.hasOwn(words, key)) {
      records.set(node, raw);
      node.data = raw.replace(key, words[key]);
    }
    return;
  }
  if (node.nodeType !== 1 || node.matches("script,style,canvas,svg")) return;
  for (const child of node.childNodes) convert(child);
}
const watcher = new MutationObserver((rows) => {
  if (!marathi) return;
  for (const r of rows) for (const n of r.addedNodes) convert(n);
});
function localize() {
  all("[data-lang]").forEach((btn) =>
    btn.setAttribute(
      "aria-pressed",
      String(btn.dataset.lang === langChoice.value),
    ),
  );
  marathi = langChoice.value === "mr";
  document.documentElement.lang = marathi ? "mr" : "en";
  convert(document.body);
  convert(document.querySelector("title"));
  document.querySelector("#customerArea").placeholder = marathi
    ? "तुमचा परिसर किंवा गाव"
    : "Your area or village";
  document.querySelector("#contact textarea").placeholder = marathi
    ? "कोणतं काम करायचं आहे ते सांगा"
    : "Describe the work you need";
  all("#enquiry optgroup").forEach(
    (x, i) =>
      (x.label = (
        marathi
          ? ["मोटर आणि पंप", "पंखे", "वायरिंग आणि उपकरणे"]
          : ["Motors & pumps", "Fans", "Wiring & appliances"]
      )[i]),
  );
  syncMessage();
  try {
    localStorage.setItem("vtLang", langChoice.value);
  } catch {}
  requestAnimationFrame(() => dispatchEvent(new Event("scroll")));
}
try {
  if (localStorage.getItem("vtLang") === "mr") langChoice.value = "mr";
} catch {}
all("[data-lang]").forEach(
  (btn) =>
    (btn.onclick = () => {
      langChoice.value = btn.dataset.lang;
      localize();
    }),
);
localize();
watcher.observe(document.body, { childList: true, subtree: true });

all(".realRef").forEach(
  (btn) =>
    (btn.onclick = () => {
      openShot(btn);
      q("#zoom img").alt = btn.firstChild.alt;
    }),
);
