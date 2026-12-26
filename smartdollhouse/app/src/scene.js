// Scène 3D : rendu, caméra, navigation entre pièces, sélection d'objets, repères.
import { buildHouse, DEVICES, ROOM_BOUNDS, DIMS } from "./house.js";

const THREE = window.THREE;

export function createScene(stage, canvas, overlay) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const bg = () => { scene.background = new THREE.Color(getComputedStyle(stage).backgroundColor && getComputedStyle(stage).backgroundColor !== "rgba(0, 0, 0, 0)" ? getComputedStyle(stage).backgroundColor : "#e3e8ee"); };
  bg(); matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", bg);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 60);
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.minDistance = 0.4;
  controls.maxDistance = 16;
  controls.screenSpacePanning = true;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(1.5, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  scene.add(sun);

  const house = buildHouse(THREE, scene);
  const { root, groups, fx, walls, hwalls, consts } = house;
  const { W, DW, HX0, HX1, HZ0, PX1, PZ0 } = consts;

  // Pièce de chaque objet, d'après le centre de sa boîte
  const boxes = {}, objects = [];
  const local = new THREE.Vector3();
  for (const d of DEVICES) {
    const g = groups[d.id];
    if (!g) continue;
    const b = new THREE.Box3().setFromObject(g);
    boxes[d.id] = b;
    b.getCenter(local); root.worldToLocal(local);
    const room = Object.entries(ROOM_BOUNDS).find(([, r]) => local.x >= r.x0 && local.x <= r.x1 && local.z >= r.z0 && local.z <= r.z1);
    objects.push({ id: d.id, name: d.name, note: d.note, room: room ? room[0] : "chambre" });
  }

  // Vues : maison entière et une vue par pièce, calculées depuis les limites des pièces
  const toWorld = (x, y, z) => root.localToWorld(new THREE.Vector3(x, y, z));
  const views = {};
  const viewFor = (b, height) => {
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, size = Math.max(b.x1 - b.x0, b.z1 - b.z0);
    const target = toWorld(cx, 0.6, cz);
    // depuis le coin bas-droit (côté couloir, mur droit) : les murs masqués laissent voir l'intérieur
    const pos = toWorld(cx + size * 0.75, height ?? size * 1.25 + 1.2, cz - size * 0.95);
    return { pos, target };
  };
  for (const [id, b] of Object.entries(ROOM_BOUNDS)) views[id] = viewFor(b);
  views.maison = viewFor({ x0: 0, x1: HX1, z0: PZ0, z1: DW }, 7.2);

  let tween = null;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function flyTo(name) {
    const v = views[name] || views.maison;
    if (reduceMotion) { camera.position.copy(v.pos); controls.target.copy(v.target); return; }
    tween = { from: { pos: camera.position.clone(), target: controls.target.clone() }, to: v, t: 0 };
  }
  function focusObject(id) {
    const b = boxes[id]; if (!b) return;
    const c = new THREE.Vector3(); b.getCenter(c);
    const dir = camera.position.clone().sub(controls.target);
    const dist = Math.min(Math.max(dir.length(), 1.6), 3.2);
    const pos = c.clone().add(dir.normalize().multiplyScalar(dist));
    tween = reduceMotion ? null : { from: { pos: camera.position.clone(), target: controls.target.clone() }, to: { pos, target: c }, t: 0 };
    if (reduceMotion) { camera.position.copy(pos); controls.target.copy(c); }
  }
  camera.position.copy(views.maison.pos); controls.target.copy(views.maison.target);

  // Sélection
  const selBox = new THREE.Box3Helper(new THREE.Box3(), 0x2f7cf6);
  selBox.visible = false; scene.add(selBox);
  function select(id) {
    if (id && boxes[id]) { selBox.box.copy(boxes[id]).expandByScalar(0.02); selBox.visible = true; }
    else selBox.visible = false;
    pinEls.forEach((el, pid) => el.classList.toggle("sel", pid === id));
  }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const isVisible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  function pickAt(ev) {
    const r = canvas.getBoundingClientRect();
    mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(root.children, true).filter(h => isVisible(h.object));
    for (const h of hits) {
      let o = h.object;
      while (o && o !== root) { if (o.userData.deviceId) return o.userData.deviceId; o = o.parent; }
      return null;
    }
    return null;
  }
  let pickCb = () => {}, down = null;
  canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; tween = null; });
  canvas.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    pickCb(pickAt(e));
  });
  canvas.addEventListener("pointermove", e => {
    if (e.buttons) return;
    canvas.style.cursor = pickAt(e) ? "pointer" : "grab";
  });

  // Repères HTML au-dessus des objets
  const pinEls = new Map();
  function setPins(list) { // [{ id, label, state: "on"|"off"|"none"|"link", visible }]
    const keep = new Set();
    for (const p of list) {
      keep.add(p.id);
      let el = pinEls.get(p.id);
      if (!el) {
        el = document.createElement("button");
        el.type = "button"; el.className = "pin";
        el.addEventListener("click", () => pickCb(p.id));
        overlay.appendChild(el); pinEls.set(p.id, el);
      }
      el.dataset.state = p.state;
      el.title = p.label; el.setAttribute("aria-label", p.label);
      el.hidden = !p.visible;
    }
    for (const [id, el] of pinEls) if (!keep.has(id)) { el.remove(); pinEls.delete(id); }
  }

  function setObjectOn(id, on) { if (fx[id]) fx[id](on); }

  // Boucle
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1); camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  const tmp = new THREE.Vector3();
  function frame() {
    if (tween) {
      tween.t = Math.min(1, tween.t + 0.05);
      const k = 1 - Math.pow(1 - tween.t, 3);
      camera.position.lerpVectors(tween.from.pos, tween.to.pos, k);
      controls.target.lerpVectors(tween.from.target, tween.to.target, k);
      if (tween.t >= 1) tween = null;
    }
    controls.update();
    // maison de poupée : on masque les murs entre la caméra et l'intérieur
    const c = root.worldToLocal(camera.position.clone()), cx = c.x, cz = c.z;
    walls.left.visible = cx > 0; walls.right.visible = cx < W;
    walls.near.visible = true; walls.far.visible = cz < DW;
    hwalls.west.visible = cx > HX0; hwalls.east.visible = cx < HX1; hwalls.south.visible = cz > HZ0;
    hwalls.end.visible = cz > PZ0; hwalls.side.visible = cx < PX1 || cz > HZ0;
    const p = fx._pivot; if (p) p.rotation.y += (p.userData.target - p.rotation.y) * (reduceMotion ? 1 : 0.12);
    renderer.render(scene, camera);
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const [id, el] of pinEls) {
      if (el.hidden) continue;
      const b = boxes[id]; if (!b) continue;
      tmp.set((b.min.x + b.max.x) / 2, b.max.y + 0.05, (b.min.z + b.max.z) / 2).project(camera);
      el.style.visibility = tmp.z > 1 ? "hidden" : "visible";
      el.style.transform = `translate(${((tmp.x + 1) / 2 * w).toFixed(1)}px, ${((1 - tmp.y) / 2 * h).toFixed(1)}px)`;
    }
    requestAnimationFrame(frame);
  }
  frame();

  return {
    objects, flyTo, focusObject, select, setPins, setObjectOn,
    onPick(cb) { pickCb = cb; },
  };
}

export { DEVICES, DIMS };
