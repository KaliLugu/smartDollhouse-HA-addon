// Maquette 3D de la maison (chambre + couloir), extraite de chambre.html.
// Repère pièce : x = largeur (0 = mur du lit), z = profondeur (0 = mur d'entrée de la chambre), y = hauteur. Mètres.
// buildHouse(THREE, scene) construit la scène et renvoie le registre des objets, des pièces et des murs.

const W = 2.7, D = 3.6, H = 2.5;
const DW = D + 0.5; // fond des renfoncements à étagères de part et d'autre de la porte-fenêtre
const HX0 = 1.3, HX1 = 4.1, HZ0 = -2.4; // couloir de l'étage, derrière le mur d'entrée ; calé pour que le fond du placard soit aligné sur le mur du lit

export const DEVICES = [
  { id: "pc", name: "PC fixe (NZXT H6 Flow blanc)", cat: "net", conn: "Ethernet ou Wi-Fi", power: "≈ 300–450 W en jeu", on: true,
    note: "Boîtier blanc vitré sous le bureau gaming, côté fenêtre, 3 ventilateurs RGB dans l'angle avant. Candidat au Wake-on-LAN et au suivi de conso." },
  { id: "ultrawide", name: "Écran incurvé ultra-large (≈ 49\")", cat: "mains", conn: "DisplayPort vers le PC", power: "≈ 50–80 W", on: true,
    note: "Sur bras, contre le mur du lit, face à la chaise." },
  { id: "screen2", name: "Écran secondaire 23,6\" incurvé", cat: "mains", conn: "HDMI / DP vers le PC", power: "≈ 20–30 W", on: true,
    note: "Juste à gauche de l'ultra-large, dans l'angle élargi du bureau, tourné d'environ 50° vers la chaise." },
  { id: "vertical", name: "Écran vertical sur bras", cat: "mains", conn: "HDMI / DP vers le PC", power: "≈ 25–40 W", on: false,
    note: "Sur le même bras double que l'écran 23,6\", pincé au bord de 1 m du bureau. Sert à regarder depuis le lit : dalle côté lit, légèrement orientée vers l'oreiller, presque derrière le bras du micro." },
  { id: "laptop", name: "ThinkPad (portable)", cat: "net", conn: "Wi-Fi", power: "≈ 45–65 W en charge", on: false,
    note: "Fermé sur le bureau gaming, sous le casque." },
  { id: "mic", name: "Micro sur bras articulé", cat: "mains", conn: "USB (probable)", power: "≈ 2 W", on: false,
    note: "Pince à l'extrémité du bureau, dans l'angle élargi côté lit." },
  { id: "printer", name: "Imprimante 3D Elegoo Centauri Carbon", cat: "net", conn: "Wi-Fi + écran tactile", power: "≈ 100 W moyen, pics ≈ 350 W", on: true,
    note: "Sous l'établi, à droite (côté meuble blanc). Suivi d'impression à distance possible, coupure automatique en fin de job via prise connectée." },
  { id: "workscreen", name: "Microscope numérique Tomlov (écran 7\")", cat: "mains", conn: "Autonome (carte SD)", power: "≈ 5–10 W", on: true,
    note: "Sur un bras articulé type bras d'écran, fixé au bord droit de l'établi (côté meuble blanc), au-dessus du tapis." },
  { id: "arm", name: "Caméra Logitech sur bras", cat: "mains", conn: "USB", power: "≈ 2 W", on: true,
    note: "Sur un bras en face du tapis de soudure, à peu près au milieu, pour filmer le plan de travail." },
  { id: "solder", name: "Station de soudage Yofuly 8786D", cat: "mains", conn: "Aucune", power: "jusqu'à ≈ 700 W (air chaud)", on: false,
    note: "Petite station 2 en 1 : fer à souder et air chaud. Derrière le tapis de soudure, juste à gauche de la caméra. Une prise connectée avec coupure automatique serait une bonne sécurité." },
  { id: "crt", name: "Moniteur cathodique Dell", cat: "mains", conn: "VGA / péritel via adaptateur", power: "≈ 70–100 W", on: false,
    note: "Écran des consoles rétro (≈ 34 × 33 cm au sol), dans le coin du meuble blanc, tourné vers le lit." },
  { id: "gamecube", name: "GameCube", cat: "mains", conn: "Sortie vidéo vers le CRT", power: "≈ 20 W", on: false, note: "Sur l'étagère blanche, à côté du CRT." },
  { id: "xbox360", name: "Xbox 360", cat: "net", conn: "Ethernet (Wi-Fi en option)", power: "≈ 90–180 W", on: false, note: "Debout sur la commode." },
  { id: "ps2", name: "PlayStation 2", cat: "mains", conn: "Sortie vidéo", power: "≈ 45 W", on: false, note: "Debout, étagère haute du meuble blanc, tout à droite." },
  { id: "wii", name: "Wii", cat: "net", conn: "Wi-Fi", power: "≈ 18 W", on: false, note: "Couchée, étagère haute du meuble blanc, entre la Nintendo 64 et la Mega Drive 2." },
  { id: "n64", name: "Nintendo 64", cat: "mains", conn: "Sortie vidéo", power: "≈ 10 W", on: false, note: "Étagère haute du meuble blanc, tout à gauche." },
  { id: "megadrive", name: "Mega Drive 2", cat: "mains", conn: "Sortie vidéo", power: "≈ 10 W", on: false, note: "Étagère haute du meuble blanc, à gauche de la PS2." },
  { id: "snes", name: "Super Nintendo", cat: "mains", conn: "Sortie vidéo", power: "≈ 10 W", on: false, note: "Posée sur le PC rétro." },
  { id: "nes", name: "NES", cat: "mains", conn: "Sortie vidéo", power: "≈ 10 W", on: false, note: "Étagère basse du meuble blanc." },
  { id: "retropc", name: "PC rétro beige", cat: "mains", conn: "VGA", power: "≈ 80–150 W", on: false, note: "Couché, étagère basse du meuble blanc." },
  { id: "lamp", name: "Suspension plafond", cat: "todo", conn: "Interrupteur mural", power: "≈ 10 W (LED)", on: true,
    note: "Remplacer l'ampoule par une ampoule connectée (E27) suffit à la piloter." },
  { id: "radiator", name: "Radiateur en fonte", cat: "todo", conn: "Aucune", power: "Chauffage central (probable)", on: false,
    note: "Sur le mur droit, derrière l'établi. Une tête thermostatique connectée suffit à le piloter." },
  { id: "hall-lamp", name: "Suspension du couloir", cat: "todo", conn: "Interrupteur mural", power: "≈ 10 W (LED)", on: false,
    note: "Boule nervurée blanche au centre du couloir, à mi-chemin entre le mur de la chambre et le mur du fond. Ampoule connectée, ou détecteur de présence pour l'allumer en passant." },
  { id: "window", name: "Porte-fenêtre du balcon", cat: "todo", conn: "Aucune", power: "—", on: false, stateLabels: ["Fermée", "Ouverte"],
    note: "Un capteur d'ouverture permettrait de couper le chauffage quand elle est ouverte." },
];

export function buildHouse(THREE, scene) {
  // Miroir en x : depuis l'entrée, le mur du lit (x = 0) est à gauche.
  const root = new THREE.Group();
  root.scale.x = -1;
  root.position.set(W / 2, 0, -D / 2);
  scene.add(root);

  const matCache = {};
  function mat(c) {
    if (typeof c === "object") return c;
    return matCache[c] || (matCache[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  }
  function B(x0, x1, y0, y1, z0, z1, c, parent = root) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat(c));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function Cyl(x, y0, y1, z, r, c, parent = root, seg = 20) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, seg), mat(c));
    m.position.set(x, (y0 + y1) / 2, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function screenMat(color) {
    return new THREE.MeshStandardMaterial({ color: 0x0c0d10, emissive: color, emissiveIntensity: 0, roughness: 0.4 });
  }
  const groups = {};
  const fx = {};
  function dev(id) {
    const g = new THREE.Group();
    g.userData.deviceId = id;
    root.add(g);
    groups[id] = g;
    return g;
  }
  function legs(x0, x1, z0, z1, h, c, g, t = 0.04) {
    B(x0, x0 + t, 0, h, z0, z0 + t, c, g); B(x1 - t, x1, 0, h, z0, z0 + t, c, g);
    B(x0, x0 + t, 0, h, z1 - t, z1, c, g); B(x1 - t, x1, 0, h, z1 - t, z1, c, g);
  }

  // Sol et murs
  const T = 0.08;
  B(-T, W + T, -0.04, 0, -T, DW + T, 0xcdb79a);
  for (let z = 0.2; z < D; z += 0.2) B(0, W, 0, 0.001, z - 0.002, z, 0xbba487);
  const walls = { left: new THREE.Group(), right: new THREE.Group(), near: new THREE.Group(), far: new THREE.Group() };
  Object.values(walls).forEach(g => root.add(g));
  const WALL = 0xf1eee8;
  B(-T, 0, 0, H, -T, DW + T, WALL, walls.left);
  B(W, W + T, 0, H, -T, DW + T, WALL, walls.right);
  // mur d'entrée avec porte (coin droit, à côté de l'interrupteur)
  B(-T, 1.85, 0, H, -T, 0, WALL, walls.near);
  B(2.65, 3.3, 0, H, -T, 0, WALL, walls.near);
  B(4.0, HX1 + T, 0, H, -T, 0, WALL, walls.near);
  B(3.3, 4.0, 2.04, H, -T, 0, WALL, walls.near); // porte au chat, côté couloir
  B(1.85, 2.65, 2.04, H, -T, 0, WALL, walls.near);
  B(1.87, 2.63, 0, 2.02, -0.05, -0.02, 0x6b4f3a, walls.near);
  Cyl(1.95, 0.98, 1.0, 0, 0.02, 0x9a9a9a, walls.near);
  // mur fenêtre
  // porte-fenêtre dans le plan du mur ; de chaque côté, un renfoncement de 50 cm avec étagères
  B(-T, 0.93, 0, H, DW, DW + T, WALL, walls.far);
  B(1.77, W + T, 0, H, DW, DW + T, WALL, walls.far);
  B(0.93, 0.95, 0, H, D, DW + T, WALL, walls.far);
  B(1.75, 1.77, 0, H, D, DW + T, WALL, walls.far);
  B(0.95, 1.75, 2.2, H, D, D + T, WALL, walls.far);
  // plinthes
  B(0, 0.012, 0, 0.06, 0, D, 0xffffff); B(W - 0.012, W, 0, 0.06, 0, D, 0xffffff);

  // ---------- Mobilier ----------
  // Lit 90×190, tête côté entrée
  {
    const g = new THREE.Group(); root.add(g);
    g.position.z = -0.11; // tête contre le mur d'entrée, pour laisser 1,60 m au bureau
    B(0.02, 0.94, 0.28, 0.33, 0.15, 2.1, 0x1d1d1f, g);
    legs(0.02, 0.94, 0.15, 2.1, 0.33, 0x1d1d1f, g, 0.03);
    B(0.03, 0.93, 0.33, 0.52, 0.17, 2.08, 0x3d5fae, g);
    B(0.02, 0.94, 0.33, 0.95, 0.12, 0.15, 0x1d1d1f, g);
    B(0.1, 0.85, 0.52, 0.64, 0.2, 0.55, 0x5b7cc9, g);
    B(0.05, 0.9, 0.52, 0.6, 0.9, 1.6, 0x34509a, g);
  }
  // Bureau gaming noir (1,60 m) le long du mur du lit : 65 cm de profondeur, 1 m au bout côté lit
  {
    const g = new THREE.Group(); root.add(g);
    // plateau : 65 cm de profondeur, élargi à 1 m au bout côté lit, raccord arrondi
    const top = new THREE.Shape();
    top.moveTo(0.02, -1.99); top.lineTo(1.0, -1.99); top.lineTo(1.0, -2.4);
    for (let i = 1; i <= 16; i++) {
      const a = -Math.PI / 2 - i / 16 * Math.PI / 2;
      top.lineTo(1.0 + 0.35 * Math.cos(a), -(2.75 + 0.35 * Math.sin(a)));
    }
    top.lineTo(0.65, -3.59); top.lineTo(0.02, -3.59); top.lineTo(0.02, -1.99);
    const topGeo = new THREE.ExtrudeGeometry(top, { depth: 0.03, bevelEnabled: false });
    topGeo.rotateX(-Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, mat(0x202022));
    topMesh.position.y = 0.72; topMesh.castShadow = topMesh.receiveShadow = true; g.add(topMesh);
    B(0.3, 0.62, 0.75, 0.753, 3.0, 3.5, 0x8e1f22, g);
    B(0.32, 0.6, 0.753, 0.755, 3.02, 3.48, 0x161616, g);
    [[0.02, 1.99], [0.94, 1.99], [0.02, 3.55], [0.59, 3.55], [0.59, 2.75]]
      .forEach(([x, z]) => B(x, x + 0.04, 0, 0.72, z, z + 0.04, 0x202022, g));

  }
  // Chaise de bureau, tournée vers le bureau
  {
    const g = new THREE.Group(); root.add(g);
    g.position.set(1.05, 0, 3.1);
    g.rotation.y = Math.PI / 2 - 0.25;
    Cyl(0, 0.02, 0.45, 0, 0.025, 0xdcdcdc, g);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      const m = B(-0.02, 0.02, 0.02, 0.05, 0, 0.3, 0xeeeeee, g);
      m.geometry.translate(0, 0, -0.15);
      m.position.set(0, 0.035, 0); m.rotation.y = a;
    }
    B(-0.25, 0.25, 0.45, 0.53, -0.24, 0.24, 0x8f9194, g);
    B(-0.23, 0.23, 0.53, 1.25, 0.22, 0.27, 0xb9bbbe, g);
    B(-0.18, 0.18, 1.25, 1.42, 0.25, 0.29, 0xf2f2f2, g);
  }
  // Étagère murale (canettes, boîtes GPU) au-dessus du lit/bureau
  {
    const g = new THREE.Group(); root.add(g);
    B(0, 0.26, 1.72, 1.75, 1.85, 3.45, 0xbcb6ad, g);
    const cols = [0x4ea3d8, 0xa6d36a, 0xe8e8e8, 0xd9a33a, 0x222222, 0xe07aa6, 0x6ad0c9, 0xf1d14d];
    let i = 0;
    for (let z = 1.9; z < 2.7; z += 0.075) Cyl(0.08, 1.75, 1.91, z, 0.033, cols[i++ % cols.length], g, 12);
    for (let z = 1.9; z < 2.6; z += 0.075) Cyl(0.17, 1.75, 1.91, z, 0.033, cols[(i += 3) % cols.length], g, 12);
    B(0.03, 0.24, 1.75, 1.86, 2.72, 2.98, 0xe8e8e8, g);
    B(0.03, 0.24, 1.75, 1.88, 2.99, 3.3, 0xf4f4f4, g);
    for (let z = 3.31; z < 3.44; z += 0.07) Cyl(0.12, 1.75, 1.91, z, 0.033, 0x2c6e2c, g, 12);
  }
  // Table de nuit noire carrée (40 × 40 cm), à côté de la tête de lit
  {
    const g = new THREE.Group(); root.add(g);
    legs(1.01, 1.39, 0.03, 0.41, 0.08, 0x1c1c1e, g, 0.03);
    B(1.01, 1.39, 0.08, 0.43, 0.03, 0.4, 0x1c1c1e, g);
    B(1.0, 1.4, 0.43, 0.45, 0.02, 0.42, 0x2a2a2d, g);
    for (const y of [0.095, 0.265]) {
      B(1.022, 1.378, y, y + 0.155, 0.4, 0.41, 0x3a3b3f, g);
      B(1.15, 1.25, y + 0.085, y + 0.097, 0.41, 0.42, 0xb8b8b8, g);
    }
  }
  // Poubelle carrée grillagée, ouverte sur le dessus (26 × 26 × 30 cm)
  {
    const g = new THREE.Group(); root.add(g);
    const x0 = 1.02, x1 = 1.28, z0 = 2.12, z1 = 2.38, t = 0.006, c = 0x2a2a2a, line = 0x4a4a4c;
    B(x0, x1, 0, 0.01, z0, z1, c, g);
    B(x0, x0 + t, 0, 0.29, z0, z1, c, g); B(x1 - t, x1, 0, 0.29, z0, z1, c, g);
    B(x0, x1, 0, 0.29, z0, z0 + t, c, g); B(x0, x1, 0, 0.29, z1 - t, z1, c, g);
    // rebord
    B(x0 - 0.004, x0 + 0.01, 0.285, 0.3, z0 - 0.004, z1 + 0.004, line, g); B(x1 - 0.01, x1 + 0.004, 0.285, 0.3, z0 - 0.004, z1 + 0.004, line, g);
    B(x0, x1, 0.285, 0.3, z0 - 0.004, z0 + 0.01, line, g); B(x0, x1, 0.285, 0.3, z1 - 0.01, z1 + 0.004, line, g);
    // grillage
    for (let i = 1; i < 9; i++) B(x0 - 0.001, x1 + 0.001, i * 0.032, i * 0.032 + 0.002, z0 - 0.001, z0, line, g), B(x0 - 0.001, x1 + 0.001, i * 0.032, i * 0.032 + 0.002, z1, z1 + 0.001, line, g),
      B(x0 - 0.001, x0, i * 0.032, i * 0.032 + 0.002, z0, z1, line, g), B(x1, x1 + 0.001, i * 0.032, i * 0.032 + 0.002, z0, z1, line, g);
    for (let i = 1; i < 8; i++) { const d = i * 0.0325;
      B(x0 + d, x0 + d + 0.002, 0, 0.29, z0 - 0.001, z0, line, g); B(x0 + d, x0 + d + 0.002, 0, 0.29, z1, z1 + 0.001, line, g);
      B(x0 - 0.001, x0, 0, 0.29, z0 + d, z0 + d + 0.002, line, g); B(x1, x1 + 0.001, 0, 0.29, z0 + d, z0 + d + 0.002, line, g); }
  }
  // Établi bois le long du mur droit, devant le radiateur
  {
    const g = new THREE.Group(); root.add(g);
    B(1.98, 2.58, 0.72, 0.75, 2.36, 3.5, 0xc8a878, g);
    B(2.02, 2.45, 0.75, 0.752, 2.4, 3.0, 0x2f6fb5, g);
    legs(1.98, 2.58, 2.36, 3.5, 0.72, 0x1f1f1f, g);
    B(2.1, 2.3, 0.752, 0.8, 2.5, 2.7, 0xe0662a, g);
  }
  // Meuble blanc à cases (consoles), 78 cm de large, 60 cm de profondeur comme l'établi
  {
    const g = new THREE.Group(); root.add(g);
    const Wt = 0xf6f6f4;
    B(2.1, 2.7, 0, 0.03, 1.52, 2.3, Wt, g);
    B(2.1, 2.7, 0.38, 0.4, 1.52, 2.3, Wt, g);
    B(2.1, 2.7, 0.76, 0.79, 1.52, 2.3, Wt, g);
    B(2.1, 2.7, 0, 0.79, 1.52, 1.54, Wt, g);
    B(2.1, 2.7, 0, 0.79, 2.28, 2.3, Wt, g);
    B(2.68, 2.7, 0, 0.79, 1.52, 2.3, Wt, g);
  }
  // Commode noire en tissu
  {
    const g = new THREE.Group(); root.add(g);
    B(2.4, 2.7, 0, 0.82, 0.45, 1.5, 0x26272a, g);
    const rows = [[0.05, 0.27], [0.3, 0.52], [0.55, 0.78]];
    rows.forEach(([y0, y1]) => {
      B(2.392, 2.4, y0, y1, 0.48, 0.96, 0x4a4b4f, g);
      B(2.392, 2.4, y0, y1, 0.99, 1.47, 0x4a4b4f, g);
    });
    B(2.43, 2.68, 0.82, 0.94, 0.85, 1.25, 0x8a6a45, g);
  }
  // Drapeaux et posters
  {
    const g = new THREE.Group(); root.add(g);
    // drapeau US 150 × 90 cm suspendu à la verticale comme le drapeau FR (bandes verticales, étoiles en haut à gauche), à côté du setup
    B(0.05, 0.95, 0.83, 2.33, D - 0.05, D - 0.04, 0xb22234, g);
    for (let k = 0; k < 6; k++) B(0.05 + (2 * k + 1) * 0.0692, 0.05 + (2 * k + 2) * 0.0692, 0.83, 2.33, D - 0.051, D - 0.045, 0xf5f5f5, g);
    B(0.05, 0.05 + 7 * 0.0692, 1.73, 2.33, D - 0.054, D - 0.05, 0x3c3b6e, g);
    B(0.03, 0.95, 2.35, 2.37, D - 0.06, D - 0.04, 0xf2f2f2, g); // tringle
    // drapeau FR 150 × 90 cm suspendu à la verticale (bandes horizontales), du cadre de la fenêtre vers le mur droit
    B(1.76, 2.66, 1.83, 2.33, D - 0.05, D - 0.04, 0x2b4ea2, g);
    B(1.76, 2.66, 1.33, 1.83, D - 0.05, D - 0.04, 0xf4f4f4, g);
    B(1.76, 2.66, 0.83, 1.33, D - 0.05, D - 0.04, 0xd6332b, g);
    B(1.78, W, 2.35, 2.37, D - 0.06, D - 0.04, 0xf2f2f2, g); // tringle
    B(0.002, 0.008, 1.15, 1.72, 1.05, 1.47, 0x3f8f4a, g);
    B(W - 0.008, W - 0.002, 1.25, 1.9, 0.5, 0.92, 0x4b8fd6, g);
    B(W - 0.008, W - 0.002, 1.25, 1.9, 0.98, 1.42, 0xc07a35, g);
    B(W - 0.008, W - 0.002, 1.25, 1.9, 1.48, 2.0, 0x5aa0d8, g);
    B(W - 0.008, W - 0.002, 1.35, 1.8, 3.15, 3.42, 0x2a2a2a, g);
    B(1.2, 1.6, 1.25, 1.85, 0.002, 0.008, 0xd9493a, g);
    B(0.002, 0.008, 1.95, 2.3, 2.85, 3.12, 0x3f7fd0, g);
    B(0.002, 0.008, 1.95, 2.3, 3.15, 3.42, 0xf0c63a, g);
  }

  // ---------- Appareils ----------
  // PC fixe sous le bureau
  {
    const g = dev("pc");
    // NZXT H6 Flow blanc : 415 (prof.) × 287 (larg.) × 435 mm (haut.), façade vers la chaise,
    // vitres à l'avant et côté lit, angle avant droit coupé avec 3 ventilateurs de 120 mm
    const White = 0xf4f5f6, Mesh = 0xc9cdd1;
    const x0 = 0.12, x1 = 0.535, z0 = 3.22, z1 = 3.507, cx = 0.428, cz = 3.4;
    const plate = (y, h, c) => {
      const s = new THREE.Shape();
      [[x0, z0], [x1, z0], [x1, cz], [cx, z1], [x0, z1]].forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
      const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, mat(c));
      m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m);
    };
    plate(0.02, 0.025, White);
    plate(0.415, 0.02, White);
    B(x0 + 0.03, 0.42, 0.434, 0.4355, z0 + 0.03, cz - 0.02, Mesh, g);
    [[x0 + 0.02, z0 + 0.02], [x1 - 0.05, z0 + 0.02], [x0 + 0.02, z1 - 0.05], [cx - 0.05, z1 - 0.05]]
      .forEach(([x, z]) => B(x, x + 0.03, 0, 0.02, z, z + 0.03, White, g));
    B(x0, x0 + 0.01, 0.045, 0.415, z0, z1, White, g);
    B(x0 + 0.01, cx, 0.045, 0.415, cz, z1, White, g);
    // vitres
    const glass = new THREE.MeshStandardMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false });
    B(x0 + 0.01, x1, 0.045, 0.415, z0, z0 + 0.004, glass, g).castShadow = false;
    B(x1 - 0.004, x1, 0.045, 0.415, z0 + 0.004, cz, glass, g).castShadow = false;
    // composants (schématiques)
    const glow = screenMat(0x3a7bff);
    B(0.15, 0.4, 0.12, 0.4, cz - 0.008, cz, 0x2b2e33, g);
    B(0.14, 0.42, 0.16, 0.21, z0 + 0.05, cz - 0.01, 0xe9ebee, g);
    B(0.15, 0.41, 0.18, 0.19, z0 + 0.046, z0 + 0.05, glow, g);
    B(0.21, 0.29, 0.27, 0.35, cz - 0.06, cz - 0.008, 0xe9ebee, g);
    B(0.22, 0.28, 0.28, 0.34, cz - 0.064, cz - 0.06, glow, g);
    // angle avant droit : panneau ajouré et ventilateurs
    const corner = new THREE.Group();
    corner.position.set((x1 + cx) / 2, 0, (cz + z1) / 2);
    corner.rotation.y = Math.PI / 4;
    g.add(corner);
    B(-0.075, 0.075, 0.045, 0.415, -0.004, 0, Mesh, corner);
    for (let i = 0; i < 3; i++) for (const z of [-0.012, 0.002]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.005, 10, 36), glow);
      ring.position.set(0, 0.107 + i * 0.123, z); corner.add(ring);
      const hub = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), mat(White));
      hub.position.set(0, 0.107 + i * 0.123, z); if (z < 0) hub.rotation.y = Math.PI; corner.add(hub);
    }

    fx.pc = on => glow.emissiveIntensity = on ? 1.1 : 0;
  }
  // Écran ultra-large incurvé, face à la pièce, contre le mur du lit
  {
    const g = dev("ultrawide");
    const R = 1.0, cx = 0.2 + R, cz = 3.09, y = 1.12, h = 0.34;
    const sm = screenMat(0x8fa6c8); sm.side = THREE.BackSide;
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 32, 1, true, -Math.PI / 2 - 0.5, 1.0), sm);
    scr.position.set(cx, y, cz); g.add(scr);
    // coque : arc mince derrière la dalle
    const arc = new THREE.Shape();
    arc.absarc(0, 0, R + 0.03, Math.PI - 0.505, Math.PI + 0.505, false);
    arc.absarc(0, 0, R + 0.002, Math.PI + 0.505, Math.PI - 0.505, true);
    const shellGeo = new THREE.ExtrudeGeometry(arc, { depth: h + 0.02, bevelEnabled: false, curveSegments: 32 });
    shellGeo.rotateX(-Math.PI / 2);
    const shell = new THREE.Mesh(shellGeo, mat(0x161616));
    shell.position.set(cx, y - h / 2 - 0.01, cz); shell.castShadow = true; g.add(shell);
    B(0.14, 0.2, 0.755, 0.97, cz - 0.03, cz + 0.03, 0x2a2a2a, g);
    fx.ultrawide = on => sm.emissiveIntensity = on ? 0.9 : 0;
  }
  // Bras d'écran articulé : suite de segments horizontaux avec une rotule à chaque coude
  function screenArm(pts, y, g) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az);
      const m = B(-0.016, 0.016, -0.014, 0.014, -l / 2, l / 2, 0x2a2a2c, g);
      m.position.set((ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az);
      if (i < pts.length - 1) Cyl(bx, y - 0.025, y + 0.025, bz, 0.021, 0x2a2a2c, g);
    }
  }
  // Écran 23,6" dans l'angle élargi du bureau, tourné vers la chaise
  {
    const g = dev("screen2");
    const sm = screenMat(0xb5c0d0);
    const a = B(-0.015, 0.015, -0.165, 0.165, -0.272, 0.272, 0x161616, g); a.position.set(0.535, 1.12, 2.41); a.rotation.y = -0.85;
    const s = B(-0.002, 0.002, -0.147, 0.147, -0.261, 0.261, sm, g); s.position.set(0.5455, 1.12, 2.422); s.rotation.y = -0.85;
    screenArm([[0.62, 2.03], [0.47, 2.2], [0.522, 2.395]], 1.12, g);
    fx.screen2 = on => sm.emissiveIntensity = on ? 0.8 : 0;
  }
  // Écran vertical sur bras au bout du bureau
  {
    const g = dev("vertical");
    const sm = screenMat(0xc8d2e0);
    // poteau pincé au bord de 1 m du bureau (côté lit), commun aux deux écrans
    B(0.58, 0.66, 0.69, 0.78, 1.985, 2.06, 0x2a2a2c, g);
    Cyl(0.62, 0.78, 1.32, 2.03, 0.02, 0x2a2a2a, g);
    screenArm([[0.62, 2.03], [0.72, 2.12], [0.845, 1.985]], 1.25, g);
    // dalle vers le lit, pivotée de 11° pour viser l'oreiller
    const a = B(-0.18, 0.18, -0.31, 0.31, -0.02, 0.02, 0x141414, g); a.position.set(0.84, 1.25, 1.96); a.rotation.y = Math.PI + 0.19;
    const s = B(-0.165, 0.165, -0.29, 0.29, -0.002, 0.002, sm, g); s.position.set(0.8358, 1.25, 1.9384); s.rotation.y = Math.PI + 0.19;
    fx.vertical = on => sm.emissiveIntensity = on ? 0.8 : 0;

  }
  {
    const g = dev("laptop");
    B(0.25, 0.48, 0.755, 0.775, 2.85, 3.18, 0x1e1e22, g);
  }
  {
    const g = dev("mic");
    // pince à l'extrémité de l'aile (coin côté lit), bras qui revient vers la place assise
    Cyl(0.95, 0.75, 1.12, 2.03, 0.012, 0x222222, g);
    B(0.93, 0.98, 0.69, 0.78, 2.0, 2.06, 0x222222, g);
    const boom = B(-0.012, 0.012, -0.012, 0.012, -0.28, 0.28, 0x222222, g);
    boom.position.set(0.86, 1.1, 2.29); boom.rotation.y = Math.atan2(0.82 - 0.95, 2.55 - 2.03); boom.rotation.x = 0.12;
    Cyl(0.78, 0.98, 1.08, 2.56, 0.028, 0x111111, g);

  }
  // Imprimante 3D sous l'établi, à droite quand on lui fait face (40×40×48 cm)
  {
    const g = dev("printer");
    B(2.05, 2.45, 0, 0.48, 2.42, 2.82, 0x1b1b1d, g);
    const sm = screenMat(0x3fa0ff);
    B(2.045, 2.05, 0.04, 0.36, 2.45, 2.79, new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.15, transparent: true, opacity: 0.7 }), g);
    B(2.045, 2.05, 0.38, 0.46, 2.45, 2.59, sm, g);
    fx.printer = on => sm.emissiveIntensity = on ? 1.2 : 0;
  }
  // Microscope numérique Tomlov (écran 7")
  {
    const g = dev("workscreen");
    const sm = screenMat(0x4aa8e8);
    // bras articulé type bras d'écran, pincé au bord droit de l'établi (côté meuble blanc)
    const Arm = 0x3a3c40;
    B(2.2, 2.28, 0.69, 0.78, 2.345, 2.405, Arm, g);
    Cyl(2.24, 0.78, 1.06, 2.385, 0.018, 0xb8b8b8, g);
    const seg = (ax, az, bx, bz, y) => {
      const l = Math.hypot(bx - ax, bz - az);
      const m = B(-0.016, 0.016, -0.014, 0.014, -l / 2, l / 2, Arm, g);
      m.position.set((ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az);
    };
    seg(2.24, 2.385, 2.5, 2.61, 1.02);
    Cyl(2.5, 1.0, 1.07, 2.61, 0.022, Arm, g);
    seg(2.5, 2.61, 2.28, 2.905, 1.05);
    // tête du microscope : objectif au-dessus du tapis, écran incliné vers l'utilisateur
    Cyl(2.28, 0.98, 1.08, 2.905, 0.028, 0x141414, g);
    Cyl(2.28, 0.9, 0.98, 2.905, 0.018, 0x141414, g);
    const head = new THREE.Group();
    head.position.set(2.27, 1.14, 2.905); head.rotation.z = -0.3; g.add(head);
    B(-0.012, 0.012, -0.06, 0.06, -0.095, 0.095, 0x141414, head);
    B(-0.015, -0.012, -0.045, 0.05, -0.083, 0.083, sm, head);
    fx.workscreen = on => sm.emissiveIntensity = on ? 0.9 : 0;
  }
  // Caméra Logitech sur bras, en face du tapis de soudure, centrée dessus
  {
    const g = dev("arm");
    const lm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xdfefff, emissiveIntensity: 0 });
    B(2.51, 2.57, 0.75, 0.77, 2.69, 2.75, 0x333333, g);
    Cyl(2.54, 0.77, 1.33, 2.72, 0.012, 0x555555, g);
    B(2.36, 2.55, 1.32, 1.34, 2.71, 2.73, 0x555555, g);
    Cyl(2.36, 1.28, 1.34, 2.72, 0.01, 0x555555, g);
    const cam = new THREE.Group();
    cam.position.set(2.36, 1.27, 2.72); cam.rotation.z = -0.45; g.add(cam);
    B(-0.02, 0.02, -0.018, 0.018, -0.05, 0.05, 0x111111, cam);
    Cyl(0, -0.034, -0.016, 0, 0.016, 0x2c3a4a, cam);
    B(-0.004, 0.004, -0.021, -0.018, 0.028, 0.036, lm, cam); // voyant
    fx.arm = on => lm.emissiveIntensity = on ? 1.2 : 0;
  }
  // Station de soudage Yofuly 8786D (fer + air chaud), derrière le tapis, à gauche de la caméra
  {
    const g = dev("solder");
    const sm = screenMat(0xff4a2a);
    B(2.46, 2.58, 0.75, 0.85, 2.79, 2.91, 0x15171c, g);
    // façade : un afficheur et un bouton par outil
    for (const z of [2.82, 2.88]) {
      B(2.457, 2.46, 0.807, 0.835, z - 0.022, z + 0.022, sm, g);
      B(2.45, 2.46, 0.77, 0.788, z - 0.009, z + 0.009, 0x9a9da3, g);
    }
    // pistolet à air chaud sur son support, contre le flanc gauche
    B(2.505, 2.545, 0.815, 0.825, 2.91, 2.96, 0x55585e, g);
    Cyl(2.525, 0.8, 0.92, 2.94, 0.014, 0x24262b, g);
    Cyl(2.525, 0.76, 0.8, 2.94, 0.008, 0xb8b8b8, g);
    // fer à souder incliné dans son support
    B(2.48, 2.56, 0.75, 0.762, 2.985, 3.045, 0x24262b, g);
    const iron = new THREE.Group();
    iron.position.set(2.52, 0.795, 3.015); iron.rotation.z = 0.6; g.add(iron);
    Cyl(0, -0.035, 0.035, 0, 0.014, 0x9a9da3, iron);
    Cyl(0, 0.035, 0.13, 0, 0.009, 0x2459a8, iron);
    fx.solder = on => sm.emissiveIntensity = on ? 1.0 : 0;
  }
  // CRT Dell : un quart du dessus du meuble blanc, dans le coin côté lit, tourné vers le lit
  {
    const g = dev("crt");
    const tube = new THREE.Group();
    tube.position.set(2.33, 0.79, 1.755); tube.rotation.y = -0.42; g.add(tube);
    B(-0.165, -0.115, 0, 0.33, -0.17, 0.17, 0x26272a, tube);
    B(-0.115, 0.06, 0, 0.32, -0.16, 0.16, 0x1f2022, tube);
    B(0.06, 0.165, 0.02, 0.27, -0.12, 0.12, 0x1f2022, tube);
    const sm = screenMat(0x9ab8a8);
    B(-0.169, -0.165, 0.05, 0.305, -0.145, 0.145, sm, tube);
    for (let i = 0; i < 4; i++) B(-0.17, -0.165, 0.018, 0.028, 0.0 + i * 0.026, 0.016 + i * 0.026, 0x4a4b50, tube);
    B(-0.171, -0.165, 0.014, 0.032, -0.14, -0.118, 0x55565c, tube);
    for (let i = 0; i < 9; i++) B(-0.1 + i * 0.016, -0.094 + i * 0.016, 0.32, 0.3215, -0.11, 0.11, 0x0c0c0d, tube);
    fx.crt = on => sm.emissiveIntensity = on ? 0.9 : 0;
  }
  { const g = dev("retropc"); g.position.set(-0.2, 0, -0.03); B(2.31, 2.68, 0.03, 0.22, 1.59, 1.96, 0xe3dcc6, g); }
  // ---------- Consoles ----------
  // Chacune est construite en cm dans son propre repère, à ses dimensions réelles :
  // X = droite vue de face, Y = haut, Z = vers l'avant (façade à Z = 0, le corps va vers Z négatif).
  {
    const INK = 0x0d0d0f;
    const unit = (id, x, y, z) => {
      const g = dev(id), k = new THREE.Group();
      k.position.set(x, y, z); k.rotation.y = Math.PI / 2; k.scale.set(0.01, 0.01, -0.01);
      g.add(k); return k;
    };
    const add = (geo, c, k) => { const m = new THREE.Mesh(geo, mat(c)); m.castShadow = m.receiveShadow = true; k.add(m); return m; };
    const rr = (x0, x1, y0, y1, r) => {
      const s = new THREE.Shape(); r = Math.min(r, (x1 - x0) / 2 - 0.001, (y1 - y0) / 2 - 0.001);
      s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0);
      s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2);
      s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI);
      s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5); return s;
    };
    const ext = (s, d, b) => {
      const geo = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 10 });
      geo.translate(0, 0, b); return geo;
    };
    // bloc à plan arrondi (r) et arêtes adoucies (b)
    const slab = (x0, x1, y0, y1, z0, z1, r, b, c, k) => {
      const geo = ext(rr(x0 + b, x1 - b, -z1 + b, -z0 - b, r), y1 - y0, b);
      geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); return add(geo, c, k);
    };
    // plaque verticale à coins arrondis, tournée vers l'avant
    const plate = (x0, x1, y0, y1, z0, z1, r, c, k, b = 0) => {
      const geo = ext(rr(x0 + b, x1 - b, y0 + b, y1 - b, r), z1 - z0, b);
      geo.translate(0, 0, z0); return add(geo, c, k);
    };
    // profil latéral [z, y] lissé, étiré en largeur
    const prof = (pts, x0, x1, b, c, k) => {
      const s = new THREE.Shape(); s.moveTo(-pts[0][0], pts[0][1]);
      s.splineThru(pts.slice(1).map(([z, y]) => new THREE.Vector2(-z, y)));
      const geo = ext(s, x1 - x0, b); geo.rotateY(Math.PI / 2); geo.translate(x0, 0, 0); return add(geo, c, k);
    };
    const disc = (x, y0, y1, z, r, c, k) => { const m = add(new THREE.CylinderGeometry(r, r, y1 - y0, 48), c, k); m.position.set(x, (y0 + y1) / 2, z); return m; };
    const knob = (x, y, z0, z1, r, c, k) => { const m = add(new THREE.CylinderGeometry(r, r, z1 - z0, 32), c, k); m.rotation.x = Math.PI / 2; m.position.set(x, y, (z0 + z1) / 2); return m; };
    const led = (id, color) => { const m = screenMat(color); fx[id] = on => m.emissiveIntensity = on ? 1.4 : 0; return m; };

    { // GameCube : 15 × 11 × 15 cm (+ poignée)
      const k = unit("gamecube", 2.22, 0.79, 2.215), V = 0x4b3f8f;
      slab(-7.5, 7.5, 0.4, 11, -15, 0, 0.9, 0.35, V, k);
      [[-5.5, -13], [5.5, -13], [-5.5, -2], [5.5, -2]].forEach(([x, z]) => disc(x, 0, 0.5, z, 0.9, 0x2a2450, k));
      disc(0, 10.9, 11.03, -8.2, 6.3, 0x30275c, k); disc(0, 10.9, 11.06, -8.2, 6.12, 0x4f4394, k); disc(0, 10.9, 11.09, -8.2, 2.3, 0x8b8b97, k);
      disc(-5.6, 10.9, 11.2, -1.6, 0.75, 0xa6a6b0, k); disc(5.6, 10.9, 11.2, -1.6, 0.75, 0xa6a6b0, k);
      slab(-0.9, 0.9, 10.9, 11.06, -1.5, -1, 0.2, 0, led("gamecube", 0xff8a2a), k);
      plate(-6.1, 6.1, 1.1, 7.1, -0.1, 0.25, 0.6, 0xd6d8dc, k);
      [-4.35, -1.45, 1.45, 4.35].forEach(x => { knob(x, 5.3, 0.2, 0.42, 1.15, 0x9a9ca6, k); knob(x, 5.3, 0.4, 0.45, 0.85, INK, k); });
      [-3, 3].forEach(x => { plate(x - 2.3, x + 2.3, 1.8, 3.4, 0.2, 0.3, 0.2, 0xb4b6bd, k); plate(x - 1.9, x + 1.9, 2.15, 3.05, 0.28, 0.33, 0.1, INK, k); });
      slab(-6.4, -5.2, 7.6, 9, -17, -14.8, 0.3, 0.1, 0x2f2a55, k); slab(5.2, 6.4, 7.6, 9, -17, -14.8, 0.3, 0.1, 0x2f2a55, k);
      slab(-6.4, 6.4, 7.6, 9, -17, -15.9, 0.4, 0.2, 0x2f2a55, k);
    }
    { // Xbox 360 debout : 8,3 × 30,9 × 25,8 cm, flancs creusés
      const k = unit("xbox360", 2.42, 0.82, 1.4);
      const waist = i => {
        const s = new THREE.Shape(), a = 4.15 - i, h = 30.9 - i;
        s.moveTo(-a, i); s.lineTo(a, i); s.quadraticCurveTo(a - 1.5, 15.45, a, h); s.lineTo(-a, h); s.quadraticCurveTo(-a + 1.5, 15.45, -a, i); return s;
      };
      const body = ext(waist(0.35), 25.2, 0.35); body.translate(0, 0, -25.8); add(body, 0xe9e9e5, k);
      const face = ext(waist(0.55), 0.6, 0.2); face.translate(0, 0, -0.6); add(face, 0xf3f3f0, k);
      plate(-2.05, -0.75, 10.4, 26.2, -0.1, 0.15, 0.3, 0xb9bdc1, k, 0.05);
      plate(-1.8, -1.0, 8.9, 9.7, -0.1, 0.12, 0.3, 0xc9ccce, k);
      [11, 15.2].forEach(y => plate(0.55, 1.9, y, y + 3.6, -0.1, 0.1, 0.25, 0xd9dbd8, k));
      knob(0, 5, -0.1, 0.12, 2.0, 0xc8cbcd, k); knob(0, 5, 0, 0.18, 1.75, led("xbox360", 0x5fd03a), k); knob(0, 5, 0, 0.26, 1.35, 0xdfe1e2, k);
      plate(-0.7, 0.7, 27.4, 29.4, -0.1, 0.08, 0.3, 0x3a3c40, k);
      for (let i = 0; i < 9; i++) slab(-2.6, 2.6, 30.85, 30.95, -23.5 + i * 2.1, -22.6 + i * 2.1, 0.4, 0, 0x9a9d9b, k);
    }
    { // PlayStation 2 debout sur socle : 7,8 × 30,1 × 18,2 cm, deux blocs décalés
      const k = unit("ps2", 2.15, 0.4, 1.585), N = 0x19191c;
      slab(-4.1, 4.1, 0, 0.9, -17, -1.2, 0.8, 0.25, 0x27459a, k);
      slab(-3.9, 0.35, 0.8, 30.9, -18.2, 0, 0.25, 0.12, N, k);
      slab(0.2, 0.8, 1, 30.7, -17.8, -1.1, 0.1, 0, INK, k);
      slab(0.7, 3.9, 0.8, 30.9, -18.2, -0.5, 0.25, 0.12, N, k);
      for (let i = 0; i < 5; i++) plate(-3.6 + i * 0.32, -3.45 + i * 0.32, 1.4, 14, -0.1, 0.05, 0.05, 0x2c2c31, k);
      plate(-3.3, -0.5, 15.8, 29.6, -0.1, 0.12, 0.15, 0x232327, k); plate(-0.95, -0.8, 16.4, 29, 0.1, 0.16, 0.05, 0x55555d, k);
      knob(-1.2, 14.6, -0.1, 0.15, 0.42, led("ps2", 0x38e07a), k); knob(-2.6, 14.6, -0.1, 0.15, 0.42, 0x3a6fd0, k);
      [3.2, 10].forEach(y => {
        plate(1.75, 3.45, y, y + 5, -0.6, -0.35, 0.5, 0x3b3b41, k); plate(2.0, 3.2, y + 0.4, y + 4.6, -0.4, -0.3, 0.35, INK, k);
        plate(0.95, 1.45, y + 0.4, y + 4.6, -0.6, -0.35, 0.1, INK, k);
      });
      [18, 20].forEach(y => plate(1.6, 3.1, y, y + 0.7, -0.6, -0.35, 0.1, INK, k));
      for (let i = 0; i < 12; i++) slab(3.85, 3.95, 3 + i * 2.2, 3.5 + i * 2.2, -16, -3, 0, 0, 0x2c2c31, k);
    }
    { // Wii couchée : 15,7 × 4,4 × 21,5 cm
      const k = unit("wii", 2.15, 0.4, 1.9325);
      slab(-7.6, 7.6, 0, 0.5, -21.2, -0.3, 0.3, 0.1, 0xa4a8ad, k);
      slab(-7.85, 7.85, 0.4, 4.4, -21.5, 0, 0.35, 0.22, 0xf6f7f8, k);
      plate(-4.9, 6.4, 2.75, 3.15, -0.1, 0.05, 0.19, led("wii", 0x4ab8ff), k); plate(-4.7, 6.2, 2.87, 3.03, 0, 0.07, 0.07, INK, k);
      plate(-3.2, 4.2, 1.0, 2.0, -0.1, 0.04, 0.15, 0xe3e6e9, k);
      knob(-6.4, 2.95, -0.1, 0.1, 0.45, 0xe1e4e7, k); knob(-6.4, 1.6, -0.1, 0.1, 0.28, 0xd2d6da, k); knob(6.0, 1.5, -0.1, 0.1, 0.28, 0xd2d6da, k);
    }
    { // Nintendo 64 : 26 × 7,3 × 19 cm, coque lissée d'un seul tenant, dos bombé et quatre ports en façade
      const k = unit("n64", 2.15, 0.4, 2.145);
      const shellMat = new THREE.MeshStandardMaterial({ color: 0x46474d, roughness: 0.5 });
      const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      const top = (x, z) => 4.7 + 2.6 * (1 - ss(5.2, 7.4, Math.abs(x))) * ss(-1, -8.6, z) * (1 - ss(-12.5, -19, z));
      const N = 160, R = 40, S = 10, pos = [], idx = [];
      const rim = a => { // contour : rectangle très arrondi, façade légèrement ondulée autour des ports
        const c = Math.cos(a), s = Math.sin(a), e = 0.29;
        const x = 13 * Math.sign(c) * Math.pow(Math.abs(c), e), zc = 9.2 * Math.sign(s) * Math.pow(Math.abs(s), e);
        const front = ss(6.5, 9, zc) * (1 - ss(11.6, 13, Math.abs(x)));
        return [x, zc + front * 0.18 * Math.cos((x - 2.9) / 5.8 * Math.PI * 2)];
      };
      for (let j = 0; j <= R + S; j++) for (let i = 0; i <= N; i++) {
        const [rx, rz] = rim(i / N * Math.PI * 2);
        const t = j <= R ? Math.sin(j / R * Math.PI / 2) : 1 - 0.07 * Math.pow((j - R) / S, 2);
        const x = rx * t, z = -9.5 + rz * t;
        pos.push(x, j <= R ? 2.2 + (top(x, z) - 2.2) * Math.pow(1 - Math.pow(t, 9), 1 / 2.6) : 2.2 - 1.8 * (j - R) / S, z);
      }
      for (let j = 0; j < R + S; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      shellMat.side = THREE.DoubleSide;
      add(geo, shellMat, k);
      [[-10, -3], [10, -3], [-10, -16], [10, -16]].forEach(([x, z]) => disc(x, 0, 0.6, z, 1.1, 0x26272b, k));
      // ports manette (d'après photo de face) : disque gris clair, prise en demi-lune, 3 broches
      [-7.0, -4.0, 4.0, 7.0].forEach(x => {
        knob(x, 2.85, -1.2, -0.06, 1.3, 0x2b2c30, k); knob(x, 2.85, -1.2, 0.0, 1.12, 0xb4b6bb, k); knob(x, 2.85, -1.2, 0.04, 0.8, INK, k);
        plate(x - 0.85, x + 0.85, 2.0, 2.62, 0.0, 0.07, 0.05, 0xb4b6bb, k);
        for (const dx of [-0.32, 0, 0.32]) knob(x + dx, 2.82, 0.0, 0.1, 0.09, 0xd2d4d8, k);
      });
      plate(-0.3, 0.3, 1.35, 1.6, -0.9, 0.08, 0.1, led("n64", 0xff3b2a), k);
      // fenêtre du logo, rouge sombre, sur l'avant de la bosse centrale
      plate(-3.2, 3.2, 3.3, 4.75, -0.1, 0.06, 0.4, 0x3a0d0f, k);
      // éléments posés sur la coque, inclinés selon sa pente
      const onTop = (x, z, w, d, r, h, c) => {
        const y = top(x, z), p = new THREE.Group();
        p.position.set(x, y, z); p.rotation.x = -Math.atan2(top(x, z + 0.4) - top(x, z - 0.4), 0.8);
        k.add(p); slab(-w / 2, w / 2, -0.25, h, -d / 2, d / 2, r, Math.min(0.06, h / 2), c, p);
      };
      onTop(0, -2.3, 6.4, 3.4, 0.6, 0.05, 0x3a0d0f);           // fenêtre du logo (partie inclinée)
      onTop(0, -13, 13.4, 2.8, 0.6, 0.06, 0x232428);           // fente cartouche
      onTop(0, -13, 12.4, 2.0, 0.3, 0.08, 0x8f9096);           // volets gris de la fente
      onTop(0, -13, 0.12, 2.0, 0, 0.1, 0x6f7075);
      for (let x = -4.55; x <= 4.56; x += 0.65) {              // grille d'aération en demi-cercle
        const len = 0.8 + 2.1 * Math.sqrt(Math.max(0, 1 - (x / 4.9) ** 2));
        onTop(x, -10.3 + len / 2, 0.32, len, 0.12, 0.05, 0x17181b);
      }
      onTop(0, -2.6, 6.8, 4.2, 0.5, 0.07, 0x3a3b40);           // trappe Memory Expansion
      onTop(0, -4.5, 1.2, 0.5, 0.1, 0.1, 0x2f3034);
      onTop(-7.1, -3.1, 2.4, 4.0, 1.0, 0.05, 0x2b2c30); onTop(-7.1, -3.1, 1.7, 3.2, 0.8, 0.3, 0x3a3b40);   // marche
      onTop(7.4, -3.0, 2.4, 3.6, 1.1, 0.05, 0x2b2c30); onTop(7.4, -3.0, 1.7, 2.8, 0.8, 0.25, 0x3a3b40);    // reset

    }
    { // Mega Drive 2 : 22 × 5,9 × 21,2 cm, coque compacte à dessus arrondi, médaillon central
      const k = unit("megadrive", 2.15, 0.4, 1.74), N = 0x1d1d20;
      [[-8.5, -3], [8.5, -3], [-8.5, -18.5], [8.5, -18.5]].forEach(([x, z]) => disc(x, 0, 0.5, z, 0.9, INK, k));
      slab(-10.8, 10.8, 0.35, 2.9, -21, -0.35, 2.2, 0.3, 0x141416, k);
      slab(-11, 11, 2.7, 4.9, -21.2, 0, 2.6, 0.75, N, k);
      slab(-9.6, 9.6, 4.6, 5.3, -20.4, -4.4, 3.4, 0.35, 0x222226, k);
      disc(0, 5.1, 5.6, -12, 7.3, N, k); disc(0, 5.5, 5.75, -12, 6.8, 0x2a2a2f, k);
      slab(-6, 6, 5.6, 5.95, -13.7, -10.3, 0.5, 0.1, INK, k);
      plate(-5.4, 5.4, 5.7, 11.3, -12.9, -11.1, 0.9, 0x111113, k, 0.2); plate(-4.2, 4.2, 7, 10.5, -11.15, -11.05, 0.3, 0xa8322d, k);
      // marche et reset, à gauche ; voyant
      slab(-8.9, -6.5, 4.8, 5.15, -3.5, -1.7, 0.5, 0.12, 0x3b3b41, k); slab(-5.6, -3.2, 4.8, 5.15, -3.5, -1.7, 0.5, 0.12, 0x3b3b41, k);
      slab(-0.6, 0.6, 4.85, 4.98, -2.9, -2.4, 0.15, 0, led("megadrive", 0xff3b2a), k);
      // deux ports manette
      [1.2, 6.6].forEach(x => {
        plate(x - 2.2, x + 2.2, 0.85, 2.75, -0.6, -0.2, 0.5, 0x45454b, k); plate(x - 1.75, x + 1.75, 1.15, 2.45, -0.3, -0.15, 0.45, INK, k);
        for (let i = 0; i < 5; i++) knob(x - 1.2 + i * 0.6, 2.05, -0.3, -0.1, 0.1, 0xb9bbc0, k);
        for (let i = 0; i < 4; i++) knob(x - 0.9 + i * 0.6, 1.55, -0.3, -0.1, 0.1, 0xb9bbc0, k);
      });
    }
    { // Super Nintendo (modèle européen) : 20 × 7,2 × 24,2 cm
      const k = unit("snes", 2.16, 0.22, 1.745), G = 0xc6c3c4;
      slab(-10, 10, 0.3, 4.1, -24.2, 0, 1.6, 0.45, G, k);
      slab(-9.7, 9.7, 3.9, 5.5, -23.8, -1.2, 2.4, 0.6, 0xcfcccd, k);
      prof([[-4.4, 5], [-6, 6.1], [-9, 7], [-13, 7.2], [-18, 6.7], [-21.4, 5.2], [-21.4, 4.4], [-12, 4.3], [-4.4, 5]], -6.9, 6.9, 0.4, 0xbbb8ba, k);
      slab(-6.6, 6.6, 6.8, 7.35, -14.2, -11.2, 0.5, 0.1, 0x6d6b72, k);
      plate(-6.3, 6.3, 7, 12, -13.7, -11.7, 1.3, 0x8f8e95, k, 0.3); plate(-4.4, 4.4, 8, 11.3, -11.75, -11.65, 0.3, 0x3f7fc4, k);
      slab(-2.2, 2.2, 6.2, 7.1, -8.7, -6.5, 0.4, 0.15, 0x7f7d85, k);
      [-8.3, 8.3].forEach(x => { slab(x - 0.9, x + 0.9, 5.4, 5.55, -10.4, -5.6, 0.4, 0, 0x8e8c92, k); slab(x - 0.7, x + 0.7, 5.4, 6.1, x < 0 ? -10 : -8, x < 0 ? -8 : -6, 0.3, 0.1, 0x6d6b72, k); });
      plate(-8.6, 8.6, 0.8, 3.2, -0.1, 0.1, 0.5, 0x8b898f, k);
      [-4.2, 4.2].forEach(x => { plate(x - 3.3, x + 3.3, 1.2, 2.8, 0.05, 0.18, 0.75, 0x4d4c52, k); for (let i = 0; i < 7; i++) knob(x - 2.4 + i * 0.8 + (i > 3 ? 0.2 : -0.2), 2, 0.1, 0.24, 0.22, 0xe3e3e6, k); });
      plate(-0.5, 0.5, 3.45, 3.7, -0.1, 0.03, 0.1, led("snes", 0xff3b2a), k);
    }
    { // NES : 25,6 × 8,9 × 20,3 cm, socle foncé en retrait
      const k = unit("nes", 2.17, 0.03, 2.143);
      prof([[-1.6, 0.3], [-0.5, 2.2], [-0.2, 4.2], [-10, 4.3], [-20.1, 4.2], [-19.8, 2.2], [-18.8, 0.3], [-10, 0.25], [-1.6, 0.3]], -12.4, 12.4, 0.15, 0x7f7d7a, k);
      slab(-12.5, 12.5, 4.1, 4.6, -20, -0.5, 0.1, 0, INK, k);
      slab(-12.8, 12.8, 4.5, 8.9, -20.3, 0, 0.25, 0.12, 0xd3cfc4, k);
      plate(-12.2, 3.4, 4.9, 8.6, -0.1, 0.14, 0.12, 0xc8c3b6, k); plate(-8.2, -0.8, 4.95, 5.25, 0.1, 0.2, 0.1, 0x6d6a64, k);
      plate(4.2, 9.2, 4.6, 8.8, -0.1, 0.05, 0.05, 0x26262a, k);
      slab(4.2, 9.2, 8.85, 8.93, -20, -0.15, 0, 0, 0x9b978d, k);
      for (let i = 0; i < 8; i++) slab(4.4 + i * 0.6, 4.7 + i * 0.6, 8.9, 8.98, -19.6, -0.5, 0, 0, 0x4a4844, k);
      [-10.4, -7].forEach(x => plate(x, x + 2.8, 1.5, 2.9, -0.7, 0.05, 0.15, 0x3a3a3e, k));
      plate(-11.6, -11.1, 1.9, 2.4, -0.7, -0.15, 0.1, led("nes", 0xff3b2a), k);
      [2.6, 7.2].forEach(x => { plate(x, x + 3.2, 0.9, 3.6, -1.2, -0.05, 0.2, 0x5a5957, k); plate(x + 0.4, x + 2.8, 1.2, 3.3, -0.4, 0, 0.5, INK, k); });
    }
    { // PC rétro : lecteurs, bouton, voyant, grille
      const g = groups.retropc;
      const port = (x0, x1, y, z, r, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 20), mat(c)); m.position.set((x0 + x1) / 2, y, z); m.rotation.z = Math.PI / 2; g.add(m); };
      B(2.306, 2.31, 0.045, 0.205, 1.605, 1.945, 0xd6ceb6, g);
      B(2.302, 2.306, 0.15, 0.192, 1.62, 1.77, 0xe6e0cd, g); B(2.3, 2.302, 0.169, 0.172, 1.63, 1.76, 0x4a463d, g);
      B(2.302, 2.306, 0.108, 0.135, 1.64, 1.75, 0xe6e0cd, g); B(2.3, 2.302, 0.12, 0.124, 1.65, 1.74, 0x3a362f, g); B(2.299, 2.302, 0.111, 0.116, 1.655, 1.67, 0x8a8474, g);
      port(2.3, 2.306, 0.17, 1.915, 0.012, 0xbdb59d);
      B(2.303, 2.306, 0.14, 0.145, 1.905, 1.92, led("retropc", 0x4be06a), g);
      for (let i = 0; i < 6; i++) B(2.304, 2.306, 0.06 + i * 0.012, 0.065 + i * 0.012, 1.8, 1.925, 0x6d675a, g);
    }
  }
  // Suspension
  const lampLight = new THREE.PointLight(0xffe2b8, 0, 7, 1.6);
  {
    const g = dev("lamp");
    const x = 1.35, z = 1.8;
    Cyl(x, 2.3, H, z, 0.004, 0xffffff, g);
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf5efe2, emissive: 0xffe2b8, emissiveIntensity: 0, side: THREE.DoubleSide });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 32, 1, true), shadeMat);
    shade.position.set(x, 2.2, z); g.add(shade);
    lampLight.position.set(x, 2.1, z); root.add(lampLight);
    fx.lamp = on => { lampLight.intensity = on ? 1.1 : 0; shadeMat.emissiveIntensity = on ? 0.8 : 0; };
  }
  // Radiateur
  {
    const g = dev("radiator");
    // radiateur en fonte sur le mur droit, derrière l'établi
    const rm = new THREE.MeshStandardMaterial({ color: 0x8f8a80, emissive: 0xff5a2a, emissiveIntensity: 0, roughness: 0.6 });
    for (let z = 2.75; z < 3.35; z += 0.05) B(W - 0.1, W - 0.03, 0.12, 0.86, z, z + 0.035, rm, g);
    fx.radiator = on => rm.emissiveIntensity = on ? 0.35 : 0;
  }
  // Porte-fenêtre (charnière côté droit)
  {
    const g = dev("window");
    B(0.95, 1.75, 2.13, 2.2, D, D + 0.06, 0xffffff, g);
    B(0.95, 1.01, 0, 2.2, D, D + 0.06, 0xffffff, g);
    B(1.69, 1.75, 0, 2.2, D, D + 0.06, 0xffffff, g);
    B(0.95, 1.75, 0, 0.1, D, D + 0.06, 0xffffff, g); // seuil
    B(0.95, 1.75, 2.2, 2.48, D - 0.04, D, 0xf4f4f2, g); // coffre de volet roulant
    const pivot = new THREE.Group(); pivot.position.set(1.69, 0, D + 0.03); g.add(pivot);
    const sash = new THREE.Group(); pivot.add(sash);
    B(-0.68, 0, 0.1, 2.13, -0.025, 0.025, 0xffffff, sash);
    B(-0.62, -0.06, 0.2, 2.07, -0.01, 0.01, new THREE.MeshStandardMaterial({ color: 0x9cc4e4, transparent: true, opacity: 0.35, roughness: 0.05 }), sash);
    sash.children[1].castShadow = false;
    B(-0.65, -0.62, 1.0, 1.15, -0.05, 0.03, 0xffffff, sash); // poignée
    fx.window = on => pivot.userData.target = on ? -1.1 : 0;
    pivot.userData.target = 0;
    fx._pivot = pivot;
  }
  B(0.95, 1.75, 0, 0.01, D + 0.06, D + 1.0, 0x8b8f93);
  B(0.95, 1.75, 0.9, 0.93, D + 0.98, D + 1.0, 0x4a4d50);
  // Renfoncements de 50 cm de part et d'autre de la porte-fenêtre, derrière les drapeaux, avec étagères
  {
    const g = new THREE.Group(); root.add(g);
    const Wt = 0xf0eee8;
    const shelves = (x0, x1) => [1.35, 1.65, 1.95, 2.25].forEach(y => B(x0, x1, y, y + 0.02, D + 0.02, DW, Wt, g));
    const can = (x, y, z, c) => Cyl(x, y, y + 0.16, z, 0.033, c, g, 12);
    // à gauche (derrière le drapeau US) : canettes et quelques boîtes, seule la partie près de la fenêtre est visible sur les photos
    shelves(0.0, 0.93);
    [0.62, 0.7, 0.78, 0.86].forEach((x, i) => can(x, 1.97, DW - 0.12, [0x222222, 0x2c6e2c, 0x222222, 0xd9a33a][i]));
    [0.68, 0.76, 0.84].forEach((x, i) => can(x, 1.67, DW - 0.12, [0x2c6e2c, 0x4ea3d8, 0x222222][i]));
    B(0.5, 0.62, 1.67, 1.85, DW - 0.25, DW - 0.05, 0x2f5fb0, g);
    // à droite (derrière le drapeau FR) : figurine en haut, petits objets et boîtes près du mur droit
    shelves(1.77, W);
    B(2.56, 2.62, 2.27, 2.42, DW - 0.2, DW - 0.14, 0x3a3a3c, g); Cyl(2.59, 2.42, 2.46, DW - 0.17, 0.025, 0x3a3a3c, g, 10);
    B(2.5, 2.53, 1.97, 2.22, DW - 0.25, DW - 0.22, 0xb0242a, g); B(2.55, 2.66, 1.97, 2.06, DW - 0.3, DW - 0.1, 0x2a2a2c, g);
    B(2.52, 2.64, 1.67, 1.78, DW - 0.28, DW - 0.12, 0xd9822b, g);
    B(2.5, 2.6, 1.37, 1.45, DW - 0.3, DW - 0.15, 0xd8cdb4, g); B(2.6, 2.67, 1.37, 1.42, DW - 0.25, DW - 0.15, 0xefefef, g);

  }

  const hdev = id => { const g = new THREE.Group(); g.userData.hallId = id; root.add(g); return g; };
  // ---------- Couloir de l'étage (de l'autre côté du mur d'entrée) ----------
  // Repère identique à la chambre : le palier occupe x HX0 → HX1, z HZ0 → 0.
  // D'après la vidéo et les photos : passage d'environ 1 m le long du mur des chambres, grande trémie au sud
  // bordée d'un garde-corps en angle, escalier à marches tournantes le long d'un mur arrondi,
  // et au sud-ouest un petit couloir (x HX0 → PX1, z PZ0 → HZ0) qui longe la trémie jusqu'à un mur du fond.
  const PX1 = 2.1, PZ0 = -3.4;
  const hwalls = { west: new THREE.Group(), east: new THREE.Group(), south: new THREE.Group(), end: new THREE.Group(), side: new THREE.Group() };
  Object.values(hwalls).forEach(g => root.add(g));
  const OX0 = 2.0, OZ1 = -1.0, CR = 0.9, CX = HX1 - CR, CZ = HZ0 + CR; // trémie : x OX0 → HX1, z HZ0 → OZ1, angle sud-est arrondi (rayon CR)
  const opening = (path) => {
    path.moveTo(OX0, -OZ1); path.lineTo(HX1, -OZ1); path.lineTo(HX1, -CZ);
    path.absarc(CX, -CZ, CR, 0, Math.PI / 2, false);
    path.lineTo(OX0, -HZ0); path.lineTo(OX0, -OZ1);
    return path;
  };
  {
    // sol en L percé de la trémie
    const fs = new THREE.Shape();
    fs.moveTo(HX0 - T, -(PZ0 - T)); fs.lineTo(PX1 + T, -(PZ0 - T)); fs.lineTo(PX1 + T, -(HZ0 - T)); fs.lineTo(HX1 + T, -(HZ0 - T));
    fs.lineTo(HX1 + T, 0); fs.lineTo(HX0 - T, 0); fs.lineTo(HX0 - T, -(PZ0 - T));
    fs.holes.push(opening(new THREE.Path()));
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.04, bevelEnabled: false, curveSegments: 24 });
    fg.rotateX(-Math.PI / 2); fg.translate(0, -0.04, 0);
    const fm = new THREE.Mesh(fg, mat(0xc9b393)); fm.receiveShadow = true; root.add(fm);
    // cage d'escalier sous le sol (parois seulement)
    const sg = new THREE.ExtrudeGeometry(opening(new THREE.Shape()), { depth: 2.7, bevelEnabled: false, curveSegments: 24 });
    sg.rotateX(-Math.PI / 2); sg.translate(0, -2.74, 0);
    const shaft = new THREE.Mesh(sg, [new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshStandardMaterial({ color: WALL, side: THREE.BackSide, roughness: 0.9 })]);
    root.add(shaft);
    // mur ouest, depuis la chambre : placard à rideau, tableau aux fleurs, porte fermée au fond en face de la porte de la chambre aux rideaux jaunes
    B(HX0 - T, HX0, 0, H, PZ0 - T, -3.25, WALL, hwalls.west);
    B(HX0 - T, HX0, 0, H, -2.55, -1.25, WALL, hwalls.west);
    B(HX0 - T, HX0, 0, H, -0.5, -T, WALL, hwalls.west); // pan de mur entre la chambre et le placard
    B(HX0 - T, HX0, 2.04, H, -3.25, -2.55, WALL, hwalls.west);
    B(HX0 - T, HX0, 2.04, H, -1.25, -0.5, WALL, hwalls.west);
    // petit couloir : mur du fond, mur est avec la porte de la chambre aux rideaux jaunes
    B(HX0 - T, PX1 + T, 0, H, PZ0 - T, PZ0, WALL, hwalls.end);
    B(PX1, PX1 + T, 0, H, PZ0 - T, -3.25, WALL, hwalls.side);
    B(PX1, PX1 + T, 0, H, -2.55, HZ0, WALL, hwalls.side);
    B(PX1, PX1 + T, 2.04, H, -3.25, -2.55, WALL, hwalls.side);
    // palier : mur sud derrière la trémie, mur est, angle arrondi
    B(PX1, CX, 0, H, HZ0 - T, HZ0, WALL, hwalls.south);
    B(HX1, HX1 + T, 0, H, CZ, 0, WALL, hwalls.east);
    const curve = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, H, 32, 1, true, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: WALL, side: THREE.BackSide, roughness: 0.9 }));
    curve.position.set(CX, H / 2, CZ); hwalls.south.add(curve);
    B(HX1 - 0.012, HX1, 0, 0.06, OZ1, 0, 0xffffff, hwalls.east);
    B(HX0, PX1, 0, 0.06, PZ0, PZ0 + 0.012, 0xffffff, hwalls.end);
    // mur du fond : tableau noir et blanc, interrupteur double
    B(1.52, 1.82, 1.5, 1.88, PZ0, PZ0 + 0.015, 0x161616, hwalls.end);
    B(1.54, 1.8, 1.52, 1.86, PZ0 + 0.015, PZ0 + 0.017, 0x9a9a9a, hwalls.end);
    B(1.76, 1.9, 1.05, 1.12, PZ0, PZ0 + 0.012, 0xe8e8e4, hwalls.end);
  }
  {
    // escalier : 15 marches tournantes qui descendent le long du mur est, de l'angle arrondi puis du mur sud
    const g = hdev("hall-stairs");
    const W2 = 0.4, off = W2 + 0.02, L1 = OZ1 - CZ, Lr = CR - off;
    const seg = [-L1 + 0.0, (Math.PI / 2) * Lr, CX - OX0 - 0.05].map(Math.abs);
    const total = seg[0] + seg[1] + seg[2];
    const at = (s) => { // point de la ligne de foulée et normale vers le mur
      if (s <= seg[0]) return { x: HX1 - off, z: OZ1 - s, nx: 1, nz: 0 };
      s -= seg[0];
      if (s <= seg[1]) { const a = s / Lr; return { x: CX + Lr * Math.cos(a), z: CZ - Lr * Math.sin(a), nx: Math.cos(a), nz: -Math.sin(a) }; }
      s -= seg[1];
      return { x: CX - s, z: HZ0 + off, nx: 0, nz: -1 };
    };
    const N = 15, rise = 2.7 / N;
    const inner = [], outer = [];
    for (let i = 0; i <= N; i++) {
      const p = at(total * i / N);
      inner.push([p.x - p.nx * W2, p.z - p.nz * W2]); outer.push([p.x + p.nx * (W2 + 0.02), p.z + p.nz * (W2 + 0.02)]);
    }
    for (let i = 0; i < N; i++) {
      const s = new THREE.Shape(), q = [inner[i], outer[i], outer[i + 1], inner[i + 1]];
      s.moveTo(q[0][0], -q[0][1]); q.slice(1).forEach(([x, z]) => s.lineTo(x, -z)); s.lineTo(q[0][0], -q[0][1]);
      const tg = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
      tg.rotateX(-Math.PI / 2); tg.translate(0, -rise * (i + 1) + 0.0, 0);
      const m = new THREE.Mesh(tg, mat(0xb9773f)); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    // garde-corps de l'escalier côté vide : poteaux blancs et main courante qui descend
    let prev = null;
    for (let i = 0; i <= N; i += 1) {
      const [x, z] = inner[Math.min(i, N)], y = -rise * i + 0.04;
      Cyl(x, y, y + 0.9, z, 0.008, 0xe8e8e6, g, 6);
      if (prev) {
        const [px, pz, py] = prev, l = Math.hypot(x - px, z - pz, y - py);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, l, 6), mat(0x2b2b2e));
        r.position.set((x + px) / 2, (y + py) / 2 + 0.9, (z + pz) / 2);
        r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x - px, y - py, z - pz).normalize()); g.add(r);
      }
      prev = [x, z, y];
    }
    // garde-corps du palier en angle : main courante bois, barreaux blancs
    const TOP = inner[0][0] - 0.02;
    const rails = [[[OX0, OZ1], [TOP, OZ1]], [[OX0, OZ1], [OX0, HZ0]]];
    rails.forEach(([[x0, z0], [x1, z1]]) => {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.11);
      for (let k = 0; k <= n; k++) Cyl(x0 + (x1 - x0) * k / n, 0, 0.9, z0 + (z1 - z0) * k / n, 0.009, 0xeeeeec, g, 6);
      const hr = B(-0.025, 0.025, -0.02, 0.02, -l / 2, l / 2, 0x3a2a22, g);
      hr.position.set((x0 + x1) / 2, 0.92, (z0 + z1) / 2); hr.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    });
    Cyl(OX0, 0, 0.96, OZ1, 0.03, 0x3a2a22, g); Cyl(TOP, 0, 0.96, OZ1, 0.03, 0x3a2a22, g);
  }
  {
    // porte au chat : pièce voisine, à droite de la porte de la chambre
    const g = hdev("hall-catdoor"); g.position.x = 0.4;
    B(2.92, 3.58, 0, 2.02, -0.075, -0.045, 0xf1f0ec, g);
    B(2.9, 2.92, 0, 2.04, -0.09, -T, 0x8fa3b3, g); B(3.58, 3.6, 0, 2.04, -0.09, -T, 0x8fa3b3, g); B(2.9, 3.6, 2.02, 2.04, -0.09, -T, 0x8fa3b3, g);
    B(3.18, 3.26, 1.42, 1.56, -0.08, -0.075, 0x2a2a2c, g);
    B(2.97, 3.05, 1.0, 1.02, -0.11, -0.075, 0xc9c9c9, g);
  }
  {
    // porte fermée de la chambre aux rideaux jaunes, à gauche au fond du petit couloir
    const g = hdev("hall-westdoor");
    B(PX1 - 0.01, PX1 + 0.09, 0, 2.04, -3.27, -3.25, 0x8fa3b3, g); B(PX1 - 0.01, PX1 + 0.09, 0, 2.04, -2.55, -2.53, 0x8fa3b3, g);
    B(PX1 - 0.01, PX1 + 0.09, 2.02, 2.04, -3.27, -2.53, 0x8fa3b3, g);
    B(PX1 + 0.02, PX1 + 0.05, 0, 2.02, -3.25, -2.55, 0xf1f0ec, g);
    B(PX1 - 0.02, PX1 + 0.02, 1.0, 1.02, -2.68, -2.6, 0xc9c9c9, g);
  }
  {
    // porte fermée, à droite au fond du petit couloir, en face de la porte de la chambre aux rideaux jaunes
    const g = hdev("hall-enddoor");
    B(HX0 + 0.03, HX0 + 0.06, 0, 2.02, -3.23, -2.57, 0xf1f0ec, g);
    B(HX0 - 0.01, HX0 + 0.09, 0, 2.04, -3.27, -3.25, 0x8fa3b3, g); B(HX0 - 0.01, HX0 + 0.09, 0, 2.04, -2.55, -2.53, 0x8fa3b3, g);
    B(HX0 - 0.01, HX0 + 0.09, 2.02, 2.04, -3.27, -2.53, 0x8fa3b3, g);
    B(HX0 + 0.06, HX0 + 0.1, 1.0, 1.02, -2.68, -2.6, 0xc9c9c9, g);
  }
  {
    // placard derrière le rideau (motif triangles bleu-vert), vide : étagères côté sud, penderie côté nord
    const g = hdev("hall-closet");
    // l'intérieur continue derrière le pan de mur, jusqu'au mur de la chambre (zi)
    const z0 = -1.25, z1 = -0.5, zi = -T, x0 = HX0 - 1.3, Wd = 0xf4f3ef;
    B(HX0 - 0.09, HX0 + 0.01, 0, 2.04, z0 - 0.02, z0 + 0.004, 0x8fa3b3, g); B(HX0 - 0.09, HX0 + 0.01, 0, 2.04, z1 - 0.004, z1 + 0.02, 0x8fa3b3, g);
    B(HX0 - 0.09, HX0 + 0.01, 2.02, 2.04, z0 - 0.02, z1 + 0.02, 0x8fa3b3, g);
    // rideau tiré sur la moitié sud de l'ouverture
    B(HX0 - 0.05, HX0 - 0.03, 0.03, 1.98, z0 + 0.02, z0 + 0.33, 0xe8ebea, g);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) if ((r + c) % 2 === 0) B(HX0 - 0.03, HX0 - 0.028, 0.08 + r * 0.21, 0.2 + r * 0.21, z0 + 0.04 + c * 0.1, z0 + 0.11 + c * 0.1, 0x3f8f96, g);
    B(HX0 - 0.06, HX0 - 0.04, 1.99, 2.0, z0, z1, 0xbdbdbd, g); // tringle
    // caisson du placard : fond, côtés, plafond
    B(x0 - T, x0, 0, 2.3, z0 - T, zi, WALL, g);
    B(x0, HX0 - T, 0, 2.3, z0 - T, z0, WALL, g);
    B(x0 - T, HX0 - T, 0, 2.3, zi - 0.004, zi, WALL, g);
    B(x0, HX0 - T, -0.001, 0, z0, zi, 0xc9b393, g);
    // étagères côté sud (profondeur 40 cm), du sol à 2 m
    [0.25, 0.6, 0.95, 1.3, 1.65, 2.0].forEach(y => B(x0, HX0 - T - 0.02, y, y + 0.02, z0, z0 + 0.4, Wd, g));
    B(HX0 - T - 0.04, HX0 - T - 0.02, 0, 2.0, z0 + 0.38, z0 + 0.4, Wd, g); // montant avant
    // penderie côté nord
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, HX0 - T - 0.05 - x0, 10), mat(0xbdbdbd));
    rod.rotation.z = Math.PI / 2; rod.position.set((x0 + HX0 - T - 0.05) / 2, 1.85, zi - 0.28); g.add(rod);
  }

  {
    // tableau aux fleurs, mur ouest, juste avant la porte fermée
    const g = hdev("hall-picture");
    B(HX0, HX0 + 0.015, 1.42, 1.82, -2.42, -2.0, 0x161616, g);
    B(HX0 + 0.015, HX0 + 0.017, 1.44, 1.8, -2.4, -2.02, 0xe6dcc2, g);
    [[-2.3, 1.68], [-2.14, 1.66]].forEach(([z, y]) => { B(HX0 + 0.017, HX0 + 0.019, y - 0.05, y + 0.05, z - 0.05, z + 0.05, 0x5a3b26, g); B(HX0 + 0.017, HX0 + 0.019, 1.48, y - 0.05, z - 0.004, z + 0.004, 0x3f8f4a, g); });
  }
  {
    // suspension boule nervurée du couloir : à mi-chemin entre le mur du fond (deux portes face à face) et le mur de la chambre,
    // au milieu du passage entre le mur du placard et le garde-corps
    const g = dev("hall-lamp"), lx = (HX0 + OX0) / 2, lz = (PZ0 - T) / 2;
    Cyl(lx, 2.2, H, lz, 0.004, 0xffffff, g);
    const lm = new THREE.MeshStandardMaterial({ color: 0xf3f1ec, emissive: 0xfff0d8, emissiveIntensity: 0, roughness: 0.6 });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), lm); globe.scale.y = 1.25; globe.position.set(lx, 2.02, lz); g.add(globe);
    const hl = new THREE.PointLight(0xffe8c8, 0, 5, 1.6); hl.position.set(lx, 1.9, lz); g.add(hl);
    fx["hall-lamp"] = on => { hl.intensity = on ? 0.8 : 0; lm.emissiveIntensity = on ? 0.8 : 0; };
  }


  DEVICES.forEach(d => fx[d.id] && fx[d.id](d.on));
  root.updateMatrixWorld(true);
  const consts = { W, D, H, DW, HX0, HX1, HZ0, PX1, PZ0, OX0 };
  return { root, groups, fx, walls, hwalls, consts };
}

export const ROOM_BOUNDS = {
  chambre: { x0: 0, x1: W, z0: 0, z1: DW },
  couloir: { x0: HX0 - 1.3, x1: HX1, z0: -3.4, z1: 0 },
};
export const DIMS = { W, D, H, DW, HX0, HX1, HZ0 };
