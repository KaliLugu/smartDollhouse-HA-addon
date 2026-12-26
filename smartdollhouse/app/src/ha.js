// Connexion à Home Assistant : authentification et API WebSocket.
// Trois façons de s'authentifier, dans cet ordre :
//  1. app servie par Home Assistant (/local/...) : on réutilise la session du frontend HA (localStorage "hassTokens") ;
//  2. connexion par la page de login de HA (flux OAuth, jetons gardés dans ce navigateur) ;
//  3. jeton d'accès longue durée collé dans les réglages.

const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

export const settings = {
  get() {
    const s = LS.get("sdh.settings") || {};
    return { hassUrl: s.hassUrl || defaultUrl(), token: s.token || "", demo: !!s.demo };
  },
  save(s) { LS.set("sdh.settings", s); },
};

// L'app est-elle affichée par Home Assistant lui-même (add-on en ingress, ou dossier /local) ?
export function servedByHA() {
  return location.pathname.includes("/api/hassio_ingress/") || location.pathname.startsWith("/local/")
    || (window.parent !== window && sameOriginParent());
}
function sameOriginParent() { try { return !!window.parent.location.href; } catch { return false; } }

function defaultUrl() {
  // servie par HA : même origine ; sinon l'adresse du serveur de la maison
  return servedByHA() ? location.origin : "http://192.168.1.55:8123";
}

const clientId = () => location.origin + "/";
const redirectUri = () => location.origin + location.pathname;

async function tokenRequest(hassUrl, body) {
  const r = await fetch(hassUrl + "/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  if (!r.ok) throw new Error("Échec de l'authentification (" + r.status + ")");
  const t = await r.json();
  return { ...t, expires: Date.now() + t.expires_in * 1000 };
}

// Renvoie une fonction qui fournit un jeton valide (rafraîchi si besoin), ou null s'il faut se connecter.
export async function getAuth(hassUrl, longLived) {
  if (longLived) return { kind: "token", token: async () => longLived };

  // 0. add-on dans la barre latérale : la page HA parente partage sa connexion (marche aussi dans l'app mobile HA)
  if (window.parent !== window && sameOriginParent() && window.parent.hassConnection) {
    try {
      const { auth } = await window.parent.hassConnection;
      return {
        kind: "ha-parent",
        token: async () => { if (auth.expired) await auth.refreshAccessToken(); return auth.accessToken; },
      };
    } catch {}
  }

  // 1. session du frontend HA, si même origine
  if (new URL(hassUrl).origin === location.origin) {
    const ht = LS.get("hassTokens");
    if (ht && ht.refresh_token) {
      let cur = ht;
      return {
        kind: "ha-session",
        token: async () => {
          if (Date.now() > (cur.expires || 0) - 30000) {
            const n = await tokenRequest(hassUrl, { grant_type: "refresh_token", refresh_token: cur.refresh_token, client_id: cur.clientId || clientId() });
            cur = { ...cur, access_token: n.access_token, expires: n.expires };
            LS.set("hassTokens", cur);
          }
          return cur.access_token;
        },
      };
    }
  }

  // 2. retour de la page de login de HA
  const q = new URLSearchParams(location.search);
  if (q.get("code") && q.get("state") === LS.get("sdh.oauthState")) {
    const t = await tokenRequest(hassUrl, { grant_type: "authorization_code", code: q.get("code"), client_id: clientId() });
    LS.set("sdh.tokens", { ...t, hassUrl });
    LS.del("sdh.oauthState");
    history.replaceState(null, "", redirectUri());
  }
  let cur = LS.get("sdh.tokens");
  if (cur && cur.hassUrl === hassUrl && cur.refresh_token) {
    return {
      kind: "oauth",
      token: async () => {
        if (Date.now() > cur.expires - 30000) {
          const n = await tokenRequest(hassUrl, { grant_type: "refresh_token", refresh_token: cur.refresh_token, client_id: clientId() });
          cur = { ...cur, access_token: n.access_token, expires: n.expires };
          LS.set("sdh.tokens", cur);
        }
        return cur.access_token;
      },
    };
  }
  return null;
}

export function startLogin(hassUrl) {
  const state = Math.random().toString(36).slice(2);
  LS.set("sdh.oauthState", state);
  const u = new URL(hassUrl + "/auth/authorize");
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", clientId());
  u.searchParams.set("redirect_uri", redirectUri());
  u.searchParams.set("state", state);
  location.href = u.toString();
}

export function logout() { LS.del("sdh.tokens"); }

// Client WebSocket : états en direct, registres (zones, appareils, entités), appels de services, données utilisateur.
export class HAClient {
  constructor(hassUrl, auth) {
    this.hassUrl = hassUrl.replace(/\/$/, "");
    this.auth = auth;
    this.states = new Map();
    this.areas = [];
    this.entityReg = new Map();
    this.deviceArea = new Map();
    this.listeners = { states: [], status: [], registry: [] };
    this.id = 1; this.pending = new Map(); this.retry = 1000;
    this.status = "idle";
  }
  on(ev, fn) { this.listeners[ev].push(fn); }
  emit(ev, arg) { this.listeners[ev].forEach(fn => fn(arg)); }
  setStatus(s, detail) { this.status = s; this.emit("status", { status: s, detail }); }

  async connect() {
    this.setStatus("connecting");
    const url = this.hassUrl.replace(/^http/, "ws") + "/api/websocket";
    const ws = new WebSocket(url);
    this.ws = ws;
    await new Promise((resolve, reject) => {
      ws.onmessage = async e => {
        const m = JSON.parse(e.data);
        if (m.type === "auth_required") ws.send(JSON.stringify({ type: "auth", access_token: await this.auth.token() }));
        else if (m.type === "auth_ok") { ws.onmessage = ev => this.handle(JSON.parse(ev.data)); resolve(); }
        else if (m.type === "auth_invalid") reject(new Error("Jeton refusé par Home Assistant"));
      };
      ws.onerror = () => reject(new Error("Impossible de joindre " + this.hassUrl));
    });
    ws.onclose = () => {
      this.setStatus("disconnected");
      this.pending.forEach(p => p.reject(new Error("Connexion perdue")));
      this.pending.clear();
      setTimeout(() => this.connect().catch(err => this.setStatus("error", err.message)), this.retry);
      this.retry = Math.min(this.retry * 2, 30000);
    };
    this.retry = 1000;
    await this.loadAll();
    this.setStatus("connected");
  }

  handle(m) {
    if (m.type === "result") {
      const p = this.pending.get(m.id); if (!p) return;
      this.pending.delete(m.id);
      m.success ? p.resolve(m.result) : p.reject(new Error(m.error?.message || "Erreur Home Assistant"));
    } else if (m.type === "event") {
      const ev = m.event;
      if (ev.event_type === "state_changed") {
        const { entity_id, new_state } = ev.data;
        if (new_state) this.states.set(entity_id, new_state); else this.states.delete(entity_id);
        this.emit("states", [entity_id]);
      } else if (/_registry_updated$/.test(ev.event_type)) {
        clearTimeout(this.regTimer);
        this.regTimer = setTimeout(() => this.loadRegistries().then(() => this.emit("registry")), 500);
      }
    }
  }

  send(msg) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, ...msg }));
    });
  }

  async loadRegistries() {
    const [areas, devices, entities] = await Promise.all([
      this.send({ type: "config/area_registry/list" }),
      this.send({ type: "config/device_registry/list" }),
      this.send({ type: "config/entity_registry/list" }),
    ]);
    this.areas = areas.map(a => ({ id: a.area_id, name: a.name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
    this.deviceArea = new Map(devices.map(d => [d.id, d.area_id]));
    this.entityReg = new Map(entities.map(e => [e.entity_id, e]));
  }

  async loadAll() {
    const states = await this.send({ type: "get_states" });
    this.states = new Map(states.map(s => [s.entity_id, s]));
    await this.loadRegistries();
    await this.send({ type: "subscribe_events", event_type: "state_changed" });
    for (const t of ["area_registry_updated", "device_registry_updated", "entity_registry_updated"]) {
      this.send({ type: "subscribe_events", event_type: t }).catch(() => {});
    }
    this.emit("registry");
    this.emit("states", [...this.states.keys()]);
  }

  areaOf(entityId) {
    const e = this.entityReg.get(entityId);
    if (!e) return null;
    return e.area_id || (e.device_id && this.deviceArea.get(e.device_id)) || null;
  }
  hidden(entityId) {
    const e = this.entityReg.get(entityId);
    return !!(e && (e.hidden_by || e.disabled_by || e.entity_category));
  }
  name(entityId) {
    const s = this.states.get(entityId);
    return s?.attributes?.friendly_name || entityId;
  }
  call(domain, service, data = {}) {
    return this.send({ type: "call_service", domain, service, service_data: data });
  }
  async getUserData(key) {
    try { return (await this.send({ type: "frontend/get_user_data", key })).value ?? null; } catch { return null; }
  }
  async setUserData(key, value) {
    try { await this.send({ type: "frontend/set_user_data", key, value }); return true; } catch { return false; }
  }
  cameraUrl(entityId) {
    const s = this.states.get(entityId);
    const tok = s?.attributes?.access_token;
    return tok ? `${this.hassUrl}/api/camera_proxy/${entityId}?token=${encodeURIComponent(tok)}&t=${Date.now()}` : null;
  }
}
