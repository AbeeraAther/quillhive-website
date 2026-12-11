// Quillhive - interactive 3D honeycomb for the home hero.
// Cells rise toward the pointer, ripples spread on click/tap, drag to rotate.
import * as THREE from "three";

const stage = document.querySelector(".hero-stage");
const canvas = document.getElementById("hive3d");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = window.matchMedia("(max-width: 900px)").matches;

function fail() { stage && stage.classList.add("no-webgl"); if (canvas) canvas.style.display = "none"; }

try { init(); } catch (e) { console.warn("3D hero disabled:", e); fail(); }

function init() {
  if (!canvas || !stage) return;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  // ---- lights
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0xb9ad80, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(9, 16, 7);
  sun.castShadow = !small;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0015;
  scene.add(sun);

  // ---- honeycomb layout (axial coords, pointy along z)
  const R = small ? 6 : 8;
  const S = 1;                       // cell circumradius spacing
  const seeded = mulberry32(7);
  const cells = [];
  for (let q = -R; q <= R; q++) {
    for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) {
      const x = Math.sqrt(3) * (q + r / 2) * S;
      const z = 1.5 * r * S;
      const d = Math.hypot(x, z);
      // organic edge: drop some outer cells
      const edge = R * 1.5 * (0.78 + 0.22 * Math.sin(Math.atan2(z, x) * 3 + 1.3));
      if (d > edge) continue;
      cells.push({ x, z, d, h: 0, base: 0.25 + seeded() * 0.35 });
    }
  }

  // ---- colours (brand)
  const C = {
    ivory: new THREE.Color("#efe8d0"),
    khaki: new THREE.Color("#c9bd8f"),
    sand: new THREE.Color("#ddd3ae"),
    hive: new THREE.Color("#1c74a8"),
    ink: new THREE.Color("#16234c"),
  };
  const geo = new THREE.CylinderGeometry(0.9, 0.9, 1, 6, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 });
  const mesh = new THREE.InstancedMesh(geo, mat, cells.length);
  mesh.castShadow = mesh.receiveShadow = !small;
  cells.forEach((c, i) => {
    const roll = seeded();
    let col = roll < 0.42 ? C.ivory : roll < 0.72 ? C.sand : roll < 0.86 ? C.khaki : roll < 0.96 ? C.hive : C.ink;
    if (c.d < 1.2) col = C.hive;                                    // centre cell
    c.color = col;
    mesh.setColorAt(i, col);
  });
  mesh.instanceColor.needsUpdate = true;

  // thin top outlines for the crisp "drawn" look
  const edgeGeo = new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.9, 0.9, 0.001, 6, 1));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x0b1430, transparent: true, opacity: 0.12 });
  const edges = new THREE.Group();
  const edgeLines = cells.map(c => { const l = new THREE.LineSegments(edgeGeo, edgeMat); l.position.set(c.x, 0, c.z); edges.add(l); return l; });

  const hive = new THREE.Group();
  hive.add(mesh, edges);
  scene.add(hive);

  // invisible ground that receives shadow softly
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.08 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = !small;
  hive.add(ground);

  // ---- interaction state
  const pointer = new THREE.Vector2(9, 9);
  const target = new THREE.Vector3(999, 0, 999);  // pointer in hive-local space
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
  let hovering = false;
  let rotY = -0.35, rotVel = 0, dragging = false, lastX = 0, dragDist = 0;
  const ripples = [];
  let scrollK = 0;

  function toLocal(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(plane, hit)) return null;
    return hive.worldToLocal(hit);
  }

  canvas.addEventListener("pointermove", e => {
    const p = toLocal(e.clientX, e.clientY);
    if (p) { target.copy(p); hovering = true; }
    if (dragging) { const dx = e.clientX - lastX; rotVel = dx * 0.0045; rotY += rotVel; dragDist += Math.abs(dx); lastX = e.clientX; }
  });
  canvas.addEventListener("pointerleave", () => { hovering = false; });
  canvas.addEventListener("pointerdown", e => { dragging = true; dragDist = 0; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointerup", e => {
    dragging = false;
    if (dragDist < 6) { const p = toLocal(e.clientX, e.clientY); if (p) addRipple(p.x, p.z, 1.2); }
    if (e.pointerType !== "mouse") hovering = false;
  });

  function addRipple(x, z, amp = 0.8) { ripples.push({ x, z, t: 0, amp }); if (ripples.length > 6) ripples.shift(); }

  window.addEventListener("scroll", () => {
    const r = stage.getBoundingClientRect();
    scrollK = Math.min(Math.max(-r.top / (r.height || 1), 0), 1);
  }, { passive: true });

  // ---- sizing
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = (R * 1.5 + 1) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = fit * 0.82 / Math.min(camera.aspect, 1.15) * (camera.aspect < 1 ? 1.1 : 1);
    camera.position.set(0, dist * 0.78, dist * 0.62);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---- animation
  const dummy = new THREE.Object3D();
  const clock = new THREE.Clock();
  let visible = true, nextAuto = 1.2, intro = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) clock.getDelta(); }).observe(stage);

  function update(dt, time) {
    intro = Math.min(intro + dt * 0.55, 1);
    const introE = 1 - Math.pow(1 - intro, 3);

    if (!dragging) { rotVel *= 0.94; rotY += rotVel + dt * 0.05; }
    hive.rotation.y = rotY;
    hive.rotation.x = scrollK * 0.35;
    hive.position.y = -scrollK * 3;

    // idle: when no pointer, a soft spot wanders across the hive
    if (!hovering) {
      target.set(Math.sin(time * 0.35) * 5, 0, Math.cos(time * 0.27) * 4);
    }
    nextAuto -= dt;
    if (nextAuto <= 0) {
      const c = cells[Math.floor(Math.random() * cells.length)];
      addRipple(c.x, c.z, 0.55); nextAuto = 3.5 + Math.random() * 2;
    }
    ripples.forEach(r => (r.t += dt));
    while (ripples.length && ripples[0].t > 5) ripples.shift();

    cells.forEach((c, i) => {
      const dx = c.x - target.x, dz = c.z - target.z;
      const near = Math.exp(-(dx * dx + dz * dz) / (hovering ? 7 : 10));
      let h = c.base + near * (hovering ? 2.6 : 1.6) + Math.sin(time * 0.8 + c.x * 0.4 + c.z * 0.3) * 0.08;
      for (const r of ripples) {
        const d = Math.hypot(c.x - r.x, c.z - r.z);
        const front = r.t * 7;
        const env = Math.exp(-Math.pow(d - front, 2) / 3) * Math.exp(-r.t * 0.6);
        h += env * r.amp * 1.6;
      }
      // intro: cells grow outward from the centre
      const grow = Math.min(Math.max(introE * 1.6 - c.d / (R * 1.6), 0), 1);
      h = Math.max(h * grow, 0.02);
      c.h += (h - c.h) * Math.min(dt * 9, 1);

      dummy.position.set(c.x, 0, c.z);
      dummy.scale.set(1, c.h, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      edgeLines[i].position.y = c.h + 0.002;
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  if (reduced) {
    // static composition: a gentle mound, no motion
    intro = 1; hovering = false;
    target.set(1.5, 0, 0.5);
    for (let k = 0; k < 60; k++) update(1 / 30, 2);
    renderer.render(scene, camera);
    new ResizeObserver(() => { resize(); renderer.render(scene, camera); }).observe(canvas);
    return;
  }

  renderer.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    update(dt, clock.elapsedTime);
    renderer.render(scene, camera);
  });
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
