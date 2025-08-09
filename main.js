import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

const screens = {
  s1: document.getElementById("screen-1"),
  s2: document.getElementById("screen-2"),
  s3: document.getElementById("screen-3"),
  hist: document.getElementById("screen-history"),
};

const buttons = {
  letters: document.getElementById("btn-letters"),
  write: document.getElementById("btn-write"),
  history: document.getElementById("btn-history"),
  send: document.getElementById("btn-send"),
  back3: document.getElementById("btn-back-from-3"),
  histBack: document.getElementById("btn-history-back"),
  fromDad: document.getElementById("btn-from-dad"),
};

const letterWrap = document.getElementById("letter-wrap");
const letterInput = document.getElementById("letter-input");
const historyList = document.getElementById("history-list");
const historyLetter = document.getElementById("history-letter");
const historyLetterContent = document.getElementById("history-letter-content");

const transitionCanvas = document.getElementById("transition-canvas");

let currentScreen = "s1";
let waveRenderer = null;

function setScreenBg(el) {
  const bg = el.getAttribute("data-bg");
  if (bg) {
    el.style.backgroundImage = `url('${bg}')`;
  }
}

[screens.s1, screens.s2, screens.s3, screens.hist].forEach(setScreenBg);

/* Navigation helper */
function showScreen(name, effect = "fade") {
  Object.values(screens).forEach((s) => s.classList.remove("visible"));
  if (name === "s2") {
    screens.s2.classList.add("visible");
    if (!waveRenderer) {
      waveRenderer = makeWaveBackground(
        document.getElementById("waves-canvas"),
        "./public/fondu.jpg"
      );
    }
    waveRenderer.start();
  } else if (waveRenderer) {
    waveRenderer.stop();
  }
  screens[name].classList.add("visible");
  currentScreen = name;
}

/* Local storage for letters */
const STORAGE_KEY = "letters_to_dad_list";

function loadLetters() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveLetters(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function addLetter(content) {
  const now = new Date();
  const stamp = now.toISOString();
  const display =
    now.toLocaleDateString() +
    " " +
    now.toLocaleTimeString([], { hour12: false });
  const list = loadLetters();
  list.unshift({ id: stamp, date: display, content });
  saveLetters(list);
}

function renderHistory() {
  const list = loadLetters();
  historyList.innerHTML = "";
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-item";
    empty.textContent = "No letters yet.";
    historyList.appendChild(empty);
    return;
  }
  list.forEach((item) => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.textContent = item.date;
    div.onclick = () => {
      showHistoryLetter(item);
    };
    historyList.appendChild(div);
  });
}

function showHistoryLetter(item) {
  historyLetterContent.textContent = item.content;
  historyLetter.classList.remove("hidden");
  historyLetter.scrollIntoView({ behavior: "smooth", block: "center" });
}

/* Auto-resize textarea */
function autoResizeTextarea(el) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}

/* Button handlers */
buttons.letters.addEventListener("click", async () => {
  // Wave transition from screen 1 -> screen 2
  await waveTransition(
    transitionCanvas,
    "./public/fondi.avif",
    "./public/fondu.jpg",
    1200
  );
  showScreen("s2");
});

buttons.write.addEventListener("click", () => {
  letterWrap.classList.remove("hidden");
  buttons.send.classList.remove("hidden");
  letterInput.focus();
});

letterInput.addEventListener("input", () => {
  autoResizeTextarea(letterInput);
});

buttons.send.addEventListener("click", () => {
  const text = (letterInput.value || "").trim();
  if (!text) {
    alert("Please write something before sending.");
    return;
  }
  addLetter(text);
  letterInput.value = "";
  autoResizeTextarea(letterInput);
  // Hide inputs
  letterWrap.classList.add("hidden");
  buttons.send.classList.add("hidden");
  // Fade transition to screen 3
  showScreen("s3", "fade");
});

buttons.back3.addEventListener("click", () => {
  showScreen("s1", "fade");
});

buttons.history.addEventListener("click", () => {
  renderHistory();
  showScreen("hist", "fade");
});

buttons.histBack.addEventListener("click", () => {
  showScreen("s1", "fade");
  historyLetter.classList.add("hidden");
});

buttons.fromDad.addEventListener("click", () => {
  const msg = `Querido Fede,

Espero que estes bien, no he sabido mucho de vos ultimamente pero siempre estas presente en mi mente y siempre espero que salgas adelante.

Lamento haberte culpado de cosas que nunca fueron tu culpa, y me disculpo por atribuirte los problemas que yo no supe como solucionar en el momento, fui duro con vos pero tambien sos el mas fuerte de mis hijos y tambien sos el que se forzo a estar para la familia en los momentos que no estuve. Hubieron muchas cosas que faltaron en tu infancia y cause muchas heridas y remordimiento pero nunca dejaste de ser un nene especial, con una vision increible y con ideas que algun dia llegaran muy lejos.

No te sientas mal por nuestra distancia, hay cosas que debo solucionar antes de poder tener contacto con mis hijos, pero soy un hombre grande y trabajo en ello todos los dias, es algo duro para mi, pero me motiva saber que algun dia se llegara a un fin con este quilombo.

Recuerda que sos un nene muy bueno, y no te sientas mal si algunas veces sientes que heredaste lo peor de tus viejos, tenes partes de nosotros (incluyendo lo bueno que ves en nosotros) y sobre todo, tenes tu esencia de persona que brilla, suena grande, se esfuerza y cumplira sus suenos. Estoy seguro que los demas pueden verlo.

No te preocupes por mi, despues hablaremos!

PDTA: Cuida a Pyt por mi

Tu viejo, Gustavo`;
  historyLetterContent.textContent = msg; // textContent is correct with pre-wrap
  historyLetter.classList.remove("hidden");
});

/* Initialize */
document.addEventListener("DOMContentLoaded", () => {
  showScreen("s1");
  autoResizeTextarea(letterInput);
});

/* --------------------- Waves: background for screen 2 --------------------- */

function makeWaveBackground(canvas, imageUrl) {
  let renderer, scene, camera, mesh, running = false, frameId = 0;
  const clock = new THREE.Clock();

  function start() {
    if (running) return;
    running = true;
    if (!renderer) init();
    onResize();
    animate();
    window.addEventListener("resize", onResize);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frameId);
    window.removeEventListener("resize", onResize);
  }

  function init() {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const geo = new THREE.PlaneGeometry(2, 2, 1, 1);
    const uniforms = {
      uTime: { value: 0 },
      uTex: { value: null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTexRatio: { value: 1 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uTime;
        uniform sampler2D uTex;
        uniform vec2 uResolution;
        uniform float uTexRatio;
        varying vec2 vUv;

        vec2 coverUv(vec2 uv, vec2 res, float texRatio) {
          float screenRatio = res.x / res.y;
          vec2 scale = vec2(1.0);
          vec2 offset = vec2(0.0);
          if (screenRatio > texRatio) {
            scale.y = screenRatio / texRatio;
            offset.y = (scale.y - 1.0) * 0.5;
          } else {
            scale.x = texRatio / screenRatio;
            offset.x = (scale.x - 1.0) * 0.5;
          }
          vec2 uv2 = uv * scale - offset;
          return uv2;
        }

        void main() {
          float t = uTime * 0.7;
          vec2 uv = vUv;
          float amp = 0.015;
          float w1 = sin((uv.y * 10.0) + t) * amp;
          float w2 = sin((uv.y * 18.0) - t * 1.4) * amp * 0.6;
          float w3 = sin((uv.x * 12.0) + t * 0.8) * amp * 0.5;
          vec2 offset = vec2(w1 + w2, w3);

          vec2 suv = coverUv(uv + offset, uResolution, uTexRatio);
          vec3 col = texture2D(uTex, clamp(suv, 0.0, 1.0)).rgb;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const loader = new THREE.TextureLoader();
    loader.load(
      imageUrl,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        mat.uniforms.uTex.value = tex;
        mat.uniforms.uTexRatio.value = tex.image.width / tex.image.height;
      },
      undefined,
      (err) => {
        console.error("Failed to load background image:", err);
      }
    );
  }

  function onResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (mesh) {
      mesh.material.uniforms.uResolution.value.set(w, h);
    }
  }

  function animate() {
    if (!running) return;
    frameId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    mesh.material.uniforms.uTime.value = t;
    renderer.render(scene, camera);
  }

  return { start, stop };
}

/* -------------- Wave transition overlay (screen1 -> screen2) -------------- */

async function waveTransition(canvas, fromUrl, toUrl, duration = 1200) {
  return new Promise((resolve) => {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const geo = new THREE.PlaneGeometry(2, 2, 1, 1);
    const uniforms = {
      uTime: { value: 0 },
      uProg: { value: 0 },
      uFrom: { value: null },
      uTo: { value: null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uFromRatio: { value: 1 },
      uToRatio: { value: 1 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        uniform float uProg;
        uniform sampler2D uFrom;
        uniform sampler2D uTo;
        uniform vec2 uResolution;
        uniform float uFromRatio;
        uniform float uToRatio;

        vec2 coverUv(vec2 uv, vec2 res, float texRatio) {
          float screenRatio = res.x / res.y;
          vec2 scale = vec2(1.0);
          vec2 offset = vec2(0.0);
          if (screenRatio > texRatio) {
            scale.y = screenRatio / texRatio;
            offset.y = (scale.y - 1.0) * 0.5;
          } else {
            scale.x = texRatio / screenRatio;
            offset.x = (scale.x - 1.0) * 0.5;
          }
          vec2 uv2 = uv * scale - offset;
          return uv2;
        }

        void main() {
          float p = smoothstep(0.0, 1.0, uProg);

          float amp = 0.035 * (1.0 - abs(0.5 - p) * 2.0);
          vec2 uv = vUv;
          float w = sin(uv.y * 16.0 + p * 6.2831) * amp;
          float w2 = sin(uv.y * 32.0 - p * 9.0) * amp * 0.6;
          vec2 offset = vec2(w + w2, 0.0);

          vec2 uvFrom = coverUv(uv + offset, uResolution, uFromRatio);
          vec2 uvTo = coverUv(uv - offset, uResolution, uToRatio);

          vec3 cFrom = texture2D(uFrom, clamp(uvFrom, 0.0, 1.0)).rgb;
          vec3 cTo = texture2D(uTo, clamp(uvTo, 0.0, 1.0)).rgb;

          vec3 color = mix(cFrom, cTo, p);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });

    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const loader = new THREE.TextureLoader();
    let loaded = 0;
    function done() {
      loaded += 1;
      if (loaded === 2) start();
    }

    loader.load(
      fromUrl,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        uniforms.uFrom.value = tex;
        uniforms.uFromRatio.value = tex.image.width / tex.image.height;
        done();
      },
      undefined,
      done
    );

    loader.load(
      toUrl,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        uniforms.uTo.value = tex;
        uniforms.uToRatio.value = tex.image.width / tex.image.height;
        done();
      },
      undefined,
      done
    );

    function onResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w, h);
    }

    function start() {
      canvas.classList.remove("hidden");
      onResize();
      window.addEventListener("resize", onResize);

      const t0 = performance.now();
      const run = () => {
        const t = performance.now() - t0;
        const p = Math.min(1, t / duration);
        uniforms.uProg.value = p;
        renderer.render(scene, camera);
        if (p < 1) {
          requestAnimationFrame(run);
        } else {
          window.removeEventListener("resize", onResize);
          canvas.classList.add("hidden");
          resolve();
        }
      };
      run();
    }
  });
}