import { EXERCISES, GROUPS, groupOf } from "/exercises.js";
import { ANTERIOR, POSTERIOR } from "./anatomy.js";

/* =========================================================
   Utilidades
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const app = () => $("#app");

const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

const fmtDate = (ts) => new Date(ts).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const fmtDateLong = (ts) => new Date(ts).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
const fmtTime = (ts) => new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function fmtPace(secPerKm) {
  if (!secPerKm || !isFinite(secPerKm) || secPerKm > 3600) return "--:--";
  const m = Math.floor(secPerKm / 60), s = Math.round(secPerKm % 60);
  return `${m}:${String(s === 60 ? 59 : s).padStart(2, "0")}`;
}
const fmtKm = (km) => (km || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtNum = (n, d = 0) => (n || 0).toLocaleString("pt-BR", { maximumFractionDigits: d });
const parseNum = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const initials = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
const startOfWeek = (d = new Date()) => { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - day); return x.getTime(); };
const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1).getTime();

let toastTimer;
function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "show" + (error ? " error" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ""), 2800);
}

const ICON = {
  pulse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-6 4 12 2-6h6"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="4.5" r="2"/><path d="M9 21l3-6 3 2v5M6 12l3-4 4 1 2 4 3 1M10 15l-4 1"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3.5 5.2"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20a2 2 0 0 0 4 0"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
};

/* =========================================================
   API e sessão
   ========================================================= */
const session = {
  get token() { return LS.get("rs_token"); },
  get role() { return LS.get("rs_role"); },
  set(token, role) { LS.set("rs_token", token); LS.set("rs_role", role); },
  clear() { ["rs_token", "rs_role", "rs_data", "rs_logs", "rs_runs", "rs_faq", "rs_questions", "rs_assess", "rs_reacts"].forEach(LS.del);
    // limpa também a memória, para o próximo a entrar neste celular não ver dados do anterior
    Object.assign(state, { me: null, data: null, logs: [], runs: [], questions: [], assess: [], reacts: [], trainer: { students: null, cache: {} } });
  },
};

class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

async function api(path, { method = "GET", body, query } = {}) {
  const url = new URL("/api/" + path, location.origin);
  if (query) Object.entries(query).forEach(([k, v]) => v != null && url.searchParams.set(k, v));
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { "content-type": "application/json", ...(session.token ? { authorization: "Bearer " + session.token } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Sem conexão com a internet.", 0);
  }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    if (res.status === 401 && session.token && !path.includes("login")) {
      session.clear();
      toast("Sua sessão expirou. Entre novamente.", true);
      setTimeout(() => boot(), 300);
    }
    throw new ApiError(data?.error || "Algo deu errado.", res.status);
  }
  return data;
}

/* ----- fila offline: treinos e corridas salvos sem internet ----- */
// Cada item guarda de qual aluno é, e só sai da fila depois que o servidor confirma.
const outbox = {
  busy: false,
  list() { return LS.get("rs_outbox", []); },
  add(item) { const l = this.list(); l.push({ ...item, k: uid(), sid: state.data?.student?.id }); LS.set("rs_outbox", l); },
  mine() { const sid = state.data?.student?.id; return sid ? this.list().filter((x) => !x.sid || x.sid === sid) : []; },
  remove(it) { LS.set("rs_outbox", this.list().filter((x) => (it.k ? x.k !== it.k : JSON.stringify(x) !== JSON.stringify(it)))); },
  async flush() {
    if (this.busy || session.role !== "student" || !navigator.onLine) return;
    this.busy = true;
    let sent = 0;
    try {
      for (const it of this.mine()) {
        try { await api(it.path, { method: "POST", body: it.body }); this.remove(it); sent++; }
        catch (e) {
          if ([400, 404, 413, 422].includes(e.status)) this.remove(it); // o servidor recusou o registro
          else break; // sem internet, sessão encerrada ou erro do servidor: tenta de novo depois
        }
      }
    } finally { this.busy = false; }
    if (sent) {
      toast("Registros salvos offline foram enviados ✔");
      if (session.role === "student") refreshStudentData(true);
    }
  },
};
window.addEventListener("online", () => { outbox.flush(); render(); });
window.addEventListener("offline", () => render());

/* =========================================================
   Modal
   ========================================================= */
function openModal(html, { onMount, dismissable = true } = {}) {
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal-back"><div class="modal">${html}</div></div>`;
  const back = $(".modal-back", root);
  if (dismissable) back.addEventListener("click", (e) => { if (e.target === back) closeModal(); });
  onMount && onMount($(".modal", root));
}
function closeModal() { $("#modal-root").innerHTML = ""; }
function confirmDialog(title, text, okLabel = "Confirmar", danger = false) {
  return new Promise((resolve) => {
    openModal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>
      <div class="grid2" style="margin-top:18px"><button class="btn" data-no>Cancelar</button><button class="btn ${danger ? "danger" : "primary"}" data-yes>${esc(okLabel)}</button></div>`, {
      onMount(m) {
        $("[data-no]", m).onclick = () => { closeModal(); resolve(false); };
        $("[data-yes]", m).onclick = () => { closeModal(); resolve(true); };
      },
    });
  });
}

/* =========================================================
   Estado e rotas
   ========================================================= */
const state = {
  status: null,
  me: null,
  data: LS.get("rs_data"), // aluno: { student, workouts, runplans }
  logs: LS.get("rs_logs", []),
  runs: LS.get("rs_runs", []),
  faq: LS.get("rs_faq", null),
  questions: LS.get("rs_questions", []),
  trainer: { students: null, cache: {} },
  exvideos: LS.get("rs_exvideos", null),
  assess: LS.get("rs_assess", []),
  reacts: LS.get("rs_reacts", []),
};

function route() { return (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean); }
function go(path) { location.hash = "#/" + path; }
window.addEventListener("hashchange", () => render());

/* =========================================================
   Inicialização
   ========================================================= */
async function boot() {
  if (session.token) {
    if (session.role === "student") {
      if (state.data) render();
      try {
        const me = await api("me");
        state.me = me;
        await refreshStudentData();
        outbox.flush();
      } catch (e) {
        if (e.status === 0 && state.data) { render(); return; }
        if (e.status !== 401) render();
      }
      return;
    }
    try {
      state.me = await api("me");
      render();
    } catch (e) {
      if (e.status === 0) app().innerHTML = `<div class="auth"><img class="brand-logo" src="logo.png" alt="Silveira Personal trainer"><h1>Sem internet</h1><p class="sub">O painel do personal precisa de conexão.</p><button class="btn primary" onclick="location.reload()">Tentar de novo</button></div>`;
    }
    return;
  }
  try { state.status = await api("status"); } catch { state.status = { setup: true }; }
  renderAuth();
}

/* =========================================================
   Telas de acesso
   ========================================================= */
function renderAuth(mode) {
  closeModal();
  mode = mode || (state.status?.setup ? LS.get("rs_auth_mode", "student") : "setup");
  if (mode === "setup") {
    app().innerHTML = `<div class="auth">
      <img class="brand-logo" src="logo.png" alt="Silveira Personal trainer">
      <h1>Bem-vindo, personal!</h1>
      <p class="sub">Primeiro acesso: crie sua senha do painel.</p>
      <form class="stack" id="f">
        <label class="field"><span>Seu nome</span><input class="input" name="name" value="Ricardo Silveira" required></label>
        <label class="field"><span>Crie uma senha (mín. 8 caracteres)</span><input class="input" type="password" name="password" minlength="8" required autocomplete="new-password"></label>
        <button class="btn primary block xl">Criar painel</button>
      </form>
    </div>`;
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const r = await api("setup", { method: "POST", body: { name: fd.get("name"), password: fd.get("password") } });
        session.set(r.token, "trainer");
        location.hash = "#/alunos";
        await boot();
        recoveryCodeModal(r.recoveryCode);
      } catch (err) { toast(err.message, true); }
    };
    return;
  }
  if (mode === "trainer") {
    app().innerHTML = `<div class="auth">
      <img class="brand-logo" src="logo.png" alt="Silveira Personal trainer">
      <h1>Painel do personal</h1>
      <p class="sub">Entre com sua senha.</p>
      <form class="stack" id="f">
        <label class="field"><span>Senha</span><input class="input" type="password" name="password" required autocomplete="current-password"></label>
        <button class="btn primary block xl">Entrar</button>
      </form>
      <button class="switch-link" id="forgot">Esqueci minha senha</button>
      <button class="switch-link" id="sw">Sou aluno</button>
    </div>`;
    $("#forgot").onclick = recoverModal;
    $("#sw").onclick = () => { LS.set("rs_auth_mode", "student"); renderAuth("student"); };
    $("#f").onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("button", e.target); btn.disabled = true;
      try {
        const r = await api("login", { method: "POST", body: { password: new FormData(e.target).get("password") } });
        session.set(r.token, "trainer");
        location.hash = "#/alunos";
        boot();
      } catch (err) { toast(err.message, true); btn.disabled = false; }
    };
    return;
  }
  app().innerHTML = `<div class="auth">
    <img class="brand-logo" src="logo.png" alt="Silveira Personal trainer">
    <h1>Bem-vindo!</h1>
    <p class="sub">Digite o código que seu personal enviou.</p>
    <form class="stack" id="f">
      <input class="input code-input" name="code" maxlength="6" placeholder="------" autocomplete="one-time-code" autocapitalize="characters" required>
      <button class="btn primary block xl">Entrar</button>
    </form>
    <button class="switch-link" id="sw">Sou o personal</button>
  </div>`;
  const params = new URLSearchParams(location.search);
  if (params.get("codigo")) $("[name=code]").value = params.get("codigo").toUpperCase();
  $("#sw").onclick = () => { LS.set("rs_auth_mode", "trainer"); renderAuth("trainer"); };
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("button", e.target); btn.disabled = true;
    try {
      const r = await api("student-login", { method: "POST", body: { code: new FormData(e.target).get("code") } });
      session.set(r.token, "student");
      history.replaceState(null, "", "/#/treino");
      boot();
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  };
}

/* ----- senha do personal e código de recuperação ----- */
function recoverModal() {
  openModal(`<h2>Recuperar acesso</h2><p class="muted">Use o código de recuperação que você guardou e crie outra senha.</p>
    <form class="stack" id="rf">
      <label class="field"><span>Código de recuperação</span><input class="input" name="code" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off" required></label>
      <label class="field"><span>Senha nova (mín. 8 caracteres)</span><input class="input" type="password" name="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn primary block xl">Trocar senha e entrar</button>
      <button type="button" class="btn ghost block" id="cancel">Cancelar</button></form>`, {
    onMount(m) {
      $("#cancel", m).onclick = closeModal;
      $("#rf", m).onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target), btn = $("button", e.target); btn.disabled = true;
        try {
          const r = await api("recover", { method: "POST", body: { code: fd.get("code"), password: fd.get("password") } });
          session.set(r.token, "trainer");
          location.hash = "#/alunos";
          await boot();
          recoveryCodeModal(r.recoveryCode);
        } catch (err) { toast(err.message, true); btn.disabled = false; }
      };
    },
  });
}

function recoveryCodeModal(code) {
  openModal(`<h2>Guarde este código</h2><p class="muted">Se você esquecer a senha, é com ele que você volta a entrar. Ele só aparece agora e vale uma vez.</p>
    <div class="code-box" style="font-size:1.15rem;letter-spacing:1px;white-space:nowrap">${esc(code)}</div>
    <button class="btn block" id="copy" style="margin-top:16px">Copiar código</button>
    <button class="btn primary block xl" id="ok" style="margin-top:8px">Já guardei</button>`, {
    dismissable: false,
    onMount(m) {
      $("#ok", m).onclick = closeModal;
      $("#copy", m).onclick = async () => { try { await navigator.clipboard.writeText(code); toast("Código copiado ✔"); } catch { toast("Não foi possível copiar. Anote o código.", true); } };
    },
  });
}

function securityModal() {
  openModal(`<div class="row between"><h2 style="margin:0">Senha e segurança</h2><button class="icon-btn" id="x" aria-label="Fechar">✕</button></div>
    <form class="stack" id="pf" style="margin-top:14px"><h3>Trocar senha</h3>
      <label class="field"><span>Senha atual</span><input class="input" type="password" name="current" required autocomplete="current-password"></label>
      <label class="field"><span>Senha nova (mín. 8 caracteres)</span><input class="input" type="password" name="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn primary block">Salvar senha nova</button>
      <p class="muted small" style="margin:0">Os outros aparelhos com o painel aberto vão precisar entrar de novo.</p></form>
    <form class="stack" id="cf" style="margin-top:22px"><h3>Código de recuperação</h3>
      <p class="muted small" style="margin:0">Serve para entrar se você esquecer a senha. Gerar outro cancela o anterior.</p>
      <label class="field"><span>Senha atual</span><input class="input" type="password" name="current" required autocomplete="current-password"></label>
      <button class="btn block">Gerar código</button></form>`, {
    onMount(m) {
      $("#x", m).onclick = closeModal;
      const send = (form, path, done) => (form.onsubmit = async (e) => {
        e.preventDefault();
        const btn = $("button", form); btn.disabled = true;
        try { done(await api(path, { method: "POST", body: Object.fromEntries(new FormData(form)) })); }
        catch (err) { toast(err.message, true); btn.disabled = false; }
      });
      send($("#pf", m), "security/password", (r) => { session.set(r.token, "trainer"); closeModal(); toast("Senha trocada ✔"); });
      send($("#cf", m), "security/recovery", (r) => recoveryCodeModal(r.recoveryCode));
    },
  });
}

async function logout() {
  if (!(await confirmDialog("Sair do app?", "Você vai precisar do código (ou da senha) para entrar de novo.", "Sair"))) return;
  try { await api("logout", { method: "POST" }); } catch {}
  session.clear();
  LS.del("rs_active_workout");
  location.hash = "";
  boot();
}

/* =========================================================
   Render principal
   ========================================================= */
function render() {
  if (!session.token) return renderAuth();
  if (session.role === "trainer") return renderTrainer();
  return renderStudent();
}

function shell({ title, subtitle = "", back, actions = "", body, tabs, active, wide = false }) {
  const offline = !navigator.onLine ? `<div class="offline-bar">Sem internet — seus registros ficam salvos e são enviados depois</div>` : "";
  return `${offline}<header class="topbar">
      ${back ? `<button class="icon-btn" data-back aria-label="Voltar">${ICON.back}</button>` : ""}
      <div class="title"><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
      ${actions}
    </header>
    <main class="page ${wide ? "wide" : ""}">${body}</main>
    ${tabs ? `<nav class="tabbar">${tabs.map((t) => `<button data-tab="${t.id}" class="${active === t.id ? "active" : ""}">${t.icon}<span>${t.label}</span></button>`).join("")}</nav>` : ""}`;
}

function bindShell(backTo) {
  $$("[data-tab]").forEach((b) => (b.onclick = () => go(b.dataset.tab)));
  const bk = $("[data-back]");
  if (bk) bk.onclick = () => (backTo ? go(backTo) : history.back());
  const lo = $("[data-logout]");
  if (lo) lo.onclick = logout;
}

/* =========================================================
   ÁREA DO ALUNO
   ========================================================= */
const STUDENT_TABS = [
  { id: "treino", label: "Treino", icon: ICON.dumbbell },
  { id: "corrida", label: "Corrida", icon: ICON.run },
  { id: "exercicios", label: "Exercícios", icon: ICON.book },
  { id: "progresso", label: "Progresso", icon: ICON.chart },
  { id: "avaliacao", label: "Avaliação", icon: ICON.pulse },
  { id: "duvidas", label: "Dúvidas", icon: ICON.help },
];

async function refreshStudentData(silent = false) {
  try {
    const [data, logs, runs] = await Promise.all([api("my/data"), api("my/logs"), api("my/runs")]);
    state.data = data; state.logs = logs; state.runs = runs;
    LS.set("rs_data", data); LS.set("rs_logs", logs); LS.set("rs_runs", runs);
  } catch (e) {
    if (!silent && e.status !== 0 && e.status !== 401) toast(e.message, true);
  }
  render();
}

function pendingOf(kind) { return outbox.mine().filter((x) => x.path === `my/${kind}`).map((x) => ({ ...x.body, _pending: true })); }
function allLogs() { return [...pendingOf("logs"), ...(state.logs || [])].sort((a, b) => b.date - a.date); }
function allRuns() { return [...pendingOf("runs"), ...(state.runs || [])].sort((a, b) => b.date - a.date); }

function renderStudent() {
  if (!state.data) { app().innerHTML = `<div class="splash"><img class="brand-logo" src="logo.png" alt="Silveira Personal trainer"><p>Carregando seus treinos…</p></div>`; return; }
  if (runTracker.active) return renderRunLive();
  const r = route();
  const tab = r[0] || "treino";
  if (tab === "treino" && r[1]) return renderWorkoutSession(r[1]);
  if (tab === "corrida") return renderRunHome();
  if (tab === "exercicios") return renderLibraryPage();
  if (tab === "progresso") return renderStudentProgress();
  if (tab === "avaliacao") return renderStudentAssessment();
  if (tab === "duvidas") return renderStudentQuestions();
  return renderWorkoutList();
}

/* ----------------- Treino ----------------- */
function renderWorkoutList() {
  const { student, workouts } = state.data;
  const logs = allLogs();
  const weekCount = logs.filter((l) => l.date >= startOfWeek()).length;
  const active = LS.get("rs_active_workout");
  const first = (student.name || "").split(" ")[0];
  const body = `
    <div class="stats">
      <div class="stat"><b>${weekCount}</b><span>treinos na semana</span></div>
      <div class="stat"><b>${logs.length}</b><span>treinos no total</span></div>
      <div class="stat"><b>${fmtKm(allRuns().filter((x) => x.date >= startOfWeek()).reduce((a, x) => a + (x.distanceKm || 0), 0))}</b><span>km na semana</span></div>
    </div>
    ${active ? `<div class="card accent click" data-open="${esc(active.workoutId)}" style="margin-top:14px"><div class="row between"><div><span class="badge orange">Em andamento</span><h3 style="margin-top:6px">${esc(active.workoutName)}</h3><p class="muted small" style="margin:2px 0 0">Começou às ${fmtTime(active.started)}</p></div><span class="btn primary sm">Continuar</span></div></div>` : ""}
    <div class="section-title"><h2>Meus treinos</h2></div>
    ${workouts.length ? `<div class="list">${workouts.map((w, i) => {
      const last = logs.find((l) => l.workoutId === w.id);
      const groups = [...new Set(w.exercises.map((e) => e.group || groupOf(e.name)).filter(Boolean))].slice(0, 4);
      return `<div class="card click" data-open="${esc(w.id)}">
        <div class="row"><div class="avatar">${String.fromCharCode(65 + (i % 26))}</div>
        <div class="grow"><h3>${esc(w.name)}</h3><p class="muted small" style="margin:2px 0 0">${w.exercises.length} exercícios${groups.length ? " · " + esc(groups.join(", ")) : ""}</p>
        <p class="small" style="margin:4px 0 0;color:${last ? "#94cc63" : "var(--muted)"}">${last ? "Último: " + fmtDateLong(last.date) : "Ainda não realizado"}</p></div></div>
      </div>`;
    }).join("")}</div>` : `<div class="card empty">${ICON.dumbbell}<p>Seu personal ainda não montou seus treinos.<br>Assim que ele montar, eles aparecem aqui.</p></div>`}
    <div class="section-title"><h2>Últimos treinos</h2></div>
    ${logs.length ? `<div class="list">${logs.slice(0, 5).map(logCard).join("")}</div>` : `<p class="muted">Nenhum treino registrado ainda.</p>`}
  `;
  app().innerHTML = shell({ title: `Olá, ${first || "aluno"}!`, subtitle: "Bora treinar 💪", actions: `<button class="icon-btn" data-logout aria-label="Sair">${ICON.logout}</button>`, body, tabs: STUDENT_TABS, active: "treino" });
  bindShell();
  $$("[data-open]").forEach((el) => (el.onclick = () => go("treino/" + el.dataset.open)));
}

const FEELINGS = [
  ["😫", "Exausto"], ["😓", "Cansado"], ["😐", "Normal"], ["🙂", "Bem"], ["😄", "Muito bem"], ["🔥", "Voando"],
];

function logCard(l) {
  const vol = (l.sets || []).reduce((a, s) => a + (s.load || 0) * (s.reps || 0), 0);
  return `<div class="card tight"><div class="row between"><div class="grow"><h3>${esc(l.workoutName || "Treino")}</h3>
    <p class="muted small" style="margin:2px 0 0">${fmtDateLong(l.date)}${l.durationMin ? ` · ${Math.round(l.durationMin)} min` : ""}${vol ? ` · ${fmtNum(vol)} kg de volume` : ""}</p></div>
    ${l._pending ? `<span class="badge">Aguardando envio</span>` : l.rating != null ? `<span class="badge orange">Nota ${l.rating}</span>` : ""}</div>
    ${l.feeling || l.comment ? `<p class="small" style="margin:8px 0 0">${l.feeling ? esc(l.feeling) : ""}${l.comment ? ` — <span class="muted">${esc(l.comment)}</span>` : ""}</p>` : ""}
  </div>`;
}

/* ----- vídeos anexados do celular ----- */
const CHUNK = 3.5 * 1024 * 1024;
const memMedia = new Map();
function idb() {
  return new Promise((res, rej) => { try { const r = indexedDB.open("rs-media", 1); r.onupgradeneeded = () => r.result.createObjectStore("v"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
}
async function idbPut(k, v) { try { const db = await idb(); await new Promise((res, rej) => { const t = db.transaction("v", "readwrite"); t.objectStore("v").put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch { memMedia.set(k, v); } }
async function idbGet(k) { try { const db = await idb(); return await new Promise((res, rej) => { const r = db.transaction("v").objectStore("v").get(k); r.onsuccess = () => res(r.result || memMedia.get(k)); r.onerror = () => rej(r.error); }); } catch { return memMedia.get(k); } }
async function uploadVideo(file, onProg) {
  if (!file.type.startsWith("video/")) throw new Error("Escolha um arquivo de vídeo.");
  if (file.size > 150 * 1024 * 1024) throw new Error("Vídeo muito grande (máx. 150 MB). Corte ou grave mais curto.");
  if (window.DEMO) { const id = "d" + Math.random().toString(36).slice(2, 12); await idbPut(id, file); onProg?.(1); return "media:" + id; }
  const chunks = Math.ceil(file.size / CHUNK);
  const { id } = await api("media", { method: "POST", body: { name: file.name, type: file.type, size: file.size, chunks } });
  for (let i = 0; i < chunks; i++) {
    const part = file.slice(i * CHUNK, Math.min(file.size, (i + 1) * CHUNK));
    let ok = false;
    for (let tries = 0; tries < 3 && !ok; tries++) {
      try { const r = await fetch(`/api/media/${id}/${i}`, { method: "PUT", headers: { authorization: "Bearer " + session.token }, body: part }); ok = r.ok; } catch {}
    }
    if (!ok) throw new Error("O envio falhou. Confira a internet e tente de novo.");
    onProg?.((i + 1) / chunks);
  }
  return "media:" + id;
}
const mediaURLs = {};
async function mediaURL(ref) {
  const id = ref.slice(6);
  if (mediaURLs[id]) return mediaURLs[id];
  let blob;
  if (window.DEMO) blob = await idbGet(id);
  else {
    const meta = await api(`media/${id}`);
    const parts = [];
    for (let n = 0; n < meta.chunks; n++) { const r = await fetch(`/api/media/${id}/${n}`, { headers: { authorization: "Bearer " + session.token } }); if (!r.ok) throw new Error(); parts.push(await r.arrayBuffer()); }
    blob = new Blob(parts, { type: meta.type || "video/mp4" });
  }
  if (!blob) throw new Error("Vídeo não encontrado neste aparelho.");
  return (mediaURLs[id] = URL.createObjectURL(blob));
}
function hydrateMedia(root = document) {
  $$("video[data-media]:not([src])", root).forEach(async (v) => {
    const note = v.parentElement.querySelector(".vload");
    try { v.src = await mediaURL(v.dataset.media); note?.remove(); }
    catch (e) { if (note) note.textContent = e.message || "Não foi possível carregar o vídeo."; }
  });
}

function videoEmbed(url) {
  if (!url) return "";
  if (url.startsWith("media:")) return `<div class="video-box"><video controls playsinline preload="metadata" data-media="${esc(url)}"></video><div class="vload">Carregando vídeo…</div></div>`;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `<div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return `<div class="video-box"><video src="${esc(url)}" controls playsinline preload="metadata"></video></div>`;
  return `<div style="padding:0 16px 10px"><a href="${esc(url)}" target="_blank" rel="noopener">Ver vídeo do exercício ↗</a></div>`;
}

function lastSetsFor(exId, exName) {
  for (const l of allLogs()) {
    const s = (l.sets || []).filter((x) => x.exId === exId || x.name === exName);
    if (s.length) return s;
  }
  return [];
}

function renderWorkoutSession(workoutId) {
  if (!LIB) { loadLibrary().then(() => renderWorkoutSession(workoutId)).catch(() => { LIB = []; renderWorkoutSession(workoutId); }); }
  const w = state.data.workouts.find((x) => x.id === workoutId);
  if (!w) { go("treino"); return; }
  let active = LS.get("rs_active_workout");
  if (!active || active.workoutId !== w.id) {
    if (active && active.workoutId !== w.id) {
      // outro treino em andamento: mantém e mostra este só para visualizar até começar
    }
    active = active && active.workoutId === w.id ? active : null;
  }
  const started = !!active;
  const sets = active?.sets || {};
  const body = `
    ${w.notes ? `<div class="card" style="margin-bottom:12px"><p style="margin:0">${esc(w.notes)}</p></div>` : ""}
    ${!started ? `<button class="btn primary block xl" id="start" style="margin-bottom:14px">${ICON.play} Começar treino</button>` : `<div class="card tight row between" style="margin-bottom:12px"><span class="muted small">Treino em andamento desde ${fmtTime(active.started)}</span><span class="badge orange" id="elapsed"></span></div>`}
    <div class="list">${w.exercises.map((e, i) => {
      const prev = lastSetsFor(e.id, e.name);
      const nSets = e.sets || 3;
      const exSets = sets[e.id] || [];
      const done = exSets.filter((s) => s?.done).length;
      const allDone = started && done >= nSets;
      return `<div class="ex-card ${allDone ? "done" : ""}" data-ex="${esc(e.id)}">
        <div class="ex-head">${e.lib && LIB_BY_ID[e.lib] ? `<button class="thumb-btn" data-info="${esc(e.id)}" aria-label="Ver execução">${thumbHTML(LIB_BY_ID[e.lib], "thumb")}</button>` : `<div class="ex-num">${allDone ? "✓" : i + 1}</div>`}
          <div class="grow"><h3>${esc(e.name)}</h3>
            <div class="ex-meta"><span class="badge orange">${nSets} × ${esc(e.reps)}</span>${e.load ? `<span class="badge">${esc(e.load)} kg</span>` : ""}<span class="badge">Descanso ${e.rest}s</span>${e.group || groupOf(e.name) ? `<span class="badge">${esc(e.group || groupOf(e.name))}</span>` : ""}</div>
            ${e.notes ? `<p class="small muted" style="margin:8px 0 0">${esc(e.notes)}</p>` : ""}
          </div>
          <button class="icon-btn" data-info="${esc(e.id)}" aria-label="Como fazer">${ICON.play}</button>
        </div>
        <div class="video-slot" data-slot="${esc(e.id)}"></div>
        ${started ? `<div class="ex-body"><table class="set-table"><thead><tr><th>Série</th><th>Anterior</th><th>kg</th><th>Reps</th><th></th></tr></thead><tbody>
          ${Array.from({ length: nSets }, (_, si) => {
            const s = exSets[si] || {};
            const p = prev[si];
            const defLoad = s.load ?? (p?.load ?? (parseNum(e.load) ?? ""));
            const defReps = s.reps ?? (p?.reps ?? (parseInt(e.reps) || ""));
            return `<tr class="${s.done ? "done" : ""}"><td class="set-no">${si + 1}</td>
              <td class="prev">${p ? `${fmtNum(p.load, 1)}×${p.reps}` : "—"}</td>
              <td><input class="input" inputmode="decimal" data-load="${si}" value="${esc(defLoad)}"></td>
              <td><input class="input" inputmode="numeric" data-reps="${si}" value="${esc(defReps)}"></td>
              <td><button class="check ${s.done ? "on" : ""}" data-done="${si}" aria-label="Concluir série">${ICON.check}</button></td></tr>`;
          }).join("")}
        </tbody></table></div>` : ""}
      </div>`;
    }).join("")}</div>
    ${started ? `<button class="btn green block xl" id="finish" style="margin-top:18px">${ICON.check} Finalizar treino</button>
      <button class="btn ghost block" id="cancel" style="margin-top:8px">Descartar treino</button>` : ""}
  `;
  app().innerHTML = shell({ title: w.name, subtitle: `${w.exercises.length} exercícios`, back: true, body, tabs: STUDENT_TABS, active: "treino" });
  bindShell("treino");
  restTimer.mount();

  $$("[data-info]").forEach((b) => (b.onclick = () => {
    const e = w.exercises.find((x) => x.id === b.dataset.info);
    exerciseDetailModal(e.lib, { customVideo: e.video, name: e.name });
  }));

  if (!started) {
    $("#start").onclick = async () => {
      const cur = LS.get("rs_active_workout");
      if (cur && cur.workoutId !== w.id && !(await confirmDialog("Trocar de treino?", `Você tem o treino "${cur.workoutName}" em andamento. Ele será descartado.`, "Trocar", true))) return;
      LS.set("rs_active_workout", { workoutId: w.id, workoutName: w.name, started: Date.now(), sets: {}, id: uid() });
      ensureNotifyPermission();
      renderWorkoutSession(w.id);
    };
    return;
  }

  const tick = () => { const el = $("#elapsed"); if (el) el.textContent = fmtDur((Date.now() - active.started) / 1000); };
  tick(); clearInterval(window._elapsedT); window._elapsedT = setInterval(tick, 1000);

  const save = () => LS.set("rs_active_workout", active);
  $$("[data-ex]").forEach((card) => {
    const exId = card.dataset.ex;
    const e = w.exercises.find((x) => x.id === exId);
    active.sets[exId] = active.sets[exId] || [];
    const arr = active.sets[exId];
    $$("input[data-load], input[data-reps]", card).forEach((inp) => {
      inp.onfocus = () => inp.select();
      inp.oninput = () => {
        const si = +(inp.dataset.load ?? inp.dataset.reps);
        arr[si] = arr[si] || {};
        if (inp.dataset.load != null) arr[si].load = parseNum(inp.value); else arr[si].reps = parseInt(inp.value) || null;
        save();
      };
    });
    $$("[data-done]", card).forEach((btn) => (btn.onclick = () => {
      const si = +btn.dataset.done;
      const row = btn.closest("tr");
      arr[si] = arr[si] || {};
      arr[si].load = parseNum($("[data-load]", row).value);
      arr[si].reps = parseInt($("[data-reps]", row).value) || null;
      arr[si].done = !arr[si].done;
      save();
      const y = window.scrollY;
      if (arr[si].done) {
        if (navigator.vibrate) navigator.vibrate(30);
        const isLast = Object.keys(w.exercises).length && w.exercises.every((x) => (active.sets[x.id] || []).filter((s) => s?.done).length >= (x.sets || 3));
        if (!isLast && e.rest > 0) restTimer.start(e.rest, e.name);
      }
      renderWorkoutSession(w.id);
      window.scrollTo(0, y);
    }));
  });

  $("#cancel").onclick = async () => {
    if (!(await confirmDialog("Descartar treino?", "As séries marcadas neste treino serão perdidas.", "Descartar", true))) return;
    LS.del("rs_active_workout"); restTimer.stop(); clearInterval(window._elapsedT);
    renderWorkoutSession(w.id);
  };
  $("#finish").onclick = () => finishWorkoutModal(w, active);
}

function feedbackFields(defaultRating = null) {
  return `<p class="muted" style="margin:0 0 10px">Como foi seu desempenho? (0 a 5)</p>
    <div class="stars" id="stars">${[0, 1, 2, 3, 4, 5].map((n) => `<button type="button" data-r="${n}" class="${defaultRating === n ? "on" : ""}">${n}</button>`).join("")}</div>
    <p class="muted" style="margin:18px 0 10px">Como você se sentiu?</p>
    <div class="feelings" id="feel">${FEELINGS.map(([e, t]) => `<button type="button" data-f="${t}"><span>${e}</span>${t}</button>`).join("")}</div>
    <label class="field" style="margin-top:16px"><span>Comentário para o personal (opcional)</span><textarea class="input" id="cmt" placeholder="Ex.: senti o ombro no supino, a carga ficou leve…"></textarea></label>`;
}
function bindFeedback(m, fb) {
  $$("#stars button", m).forEach((b) => (b.onclick = () => { fb.rating = +b.dataset.r; $$("#stars button", m).forEach((x) => x.classList.toggle("on", x === b)); }));
  $$("#feel button", m).forEach((b) => (b.onclick = () => { fb.feeling = b.dataset.f; $$("#feel button", m).forEach((x) => x.classList.toggle("on", x === b)); }));
}

function finishWorkoutModal(w, active) {
  const doneSets = [];
  w.exercises.forEach((e) => (active.sets[e.id] || []).forEach((s, i) => { if (s?.done) doneSets.push({ exId: e.id, name: e.name, set: i + 1, load: s.load || 0, reps: s.reps || 0 }); }));
  const fb = { rating: null, feeling: "" };
  const mins = Math.round((Date.now() - active.started) / 60000);
  openModal(`<h2>Treino concluído! 🎉</h2>
    <div class="stats" style="margin-bottom:16px"><div class="stat"><b>${mins}</b><span>minutos</span></div><div class="stat"><b>${doneSets.length}</b><span>séries</span></div><div class="stat"><b>${fmtNum(doneSets.reduce((a, s) => a + s.load * s.reps, 0))}</b><span>kg de volume</span></div></div>
    ${feedbackFields()}
    <button class="btn green block xl" id="save" style="margin-top:16px">Salvar treino</button>`, {
    onMount(m) {
      bindFeedback(m, fb);
      $("#save", m).onclick = async () => {
        if (fb.rating == null) return toast("Escolha uma nota de 0 a 5.", true);
        const body = { id: active.id, workoutId: w.id, workoutName: w.name, date: active.started, durationMin: mins, rating: fb.rating, feeling: fb.feeling, comment: $("#cmt", m).value, sets: doneSets };
        $("#save", m).disabled = true;
        try {
          const saved = await api("my/logs", { method: "POST", body });
          state.logs = [saved, ...state.logs]; LS.set("rs_logs", state.logs);
          toast("Treino salvo! Seu personal vai ver seu feedback ✔");
        } catch (e) {
          if (e.status === 0) { outbox.add({ path: "my/logs", body }); toast("Sem internet: treino salvo no celular e será enviado depois."); }
          else { toast(e.message, true); $("#save", m).disabled = false; return; }
        }
        LS.del("rs_active_workout"); restTimer.stop(); clearInterval(window._elapsedT);
        closeModal(); go("treino");
      };
    },
  });
}

/* ----------------- Cronômetro de descanso ----------------- */
// Conta pelo horário de término: continua certo mesmo se o app for para segundo plano.
const restTimer = {
  get data() { return LS.get("rs_rest"); },
  start(seconds, label) {
    LS.set("rs_rest", { end: Date.now() + seconds * 1000, total: seconds, label, alerted: false });
    this.mount();
    this.scheduleNotify(seconds, label);
  },
  add(sec) { const d = this.data; if (!d) return; d.end += sec * 1000; d.total += sec; d.alerted = false; LS.set("rs_rest", d); this.update(); },
  stop() { LS.del("rs_rest"); $(".rest-bar")?.remove(); document.body.classList.remove("resting"); clearInterval(this.t); },
  mount() {
    const d = this.data;
    $(".rest-bar")?.remove();
    document.body.classList.remove("resting");
    if (!d) return;
    if (Date.now() - d.end > 60000) return this.stop();
    const el = document.createElement("div");
    el.className = "rest-bar";
    document.body.classList.add("resting");
    el.innerHTML = `<div class="time" id="rt-time">0:00</div><div class="grow"><div class="small muted" id="rt-label">Descanso · ${esc(d.label || "")}</div><div class="progress-line" style="margin-top:8px"><i id="rt-bar"></i></div></div>
      <button class="btn sm" id="rt-add">+15s</button><button class="btn sm primary" id="rt-skip">Pular</button>`;
    document.body.appendChild(el);
    $("#rt-add").onclick = () => this.add(15);
    $("#rt-skip").onclick = () => this.stop();
    clearInterval(this.t);
    this.t = setInterval(() => this.update(), 250);
    this.update();
  },
  update() {
    const d = this.data; const el = $(".rest-bar");
    if (!d || !el) return;
    const left = (d.end - Date.now()) / 1000;
    if (left <= 0) {
      el.classList.add("finished");
      $("#rt-time").textContent = "0:00";
      $("#rt-label").textContent = "Descanso acabou! Próxima série 💪";
      $("#rt-bar").style.width = "100%";
      if (!d.alerted) { d.alerted = true; LS.set("rs_rest", d); alarm(); }
      if (left < -20) this.stop();
      return;
    }
    $("#rt-time").textContent = fmtDur(Math.ceil(left)).replace(/^0/, "");
    $("#rt-bar").style.width = `${100 - (left / d.total) * 100}%`;
  },
  async scheduleNotify(seconds, label) {
    // Tenta avisar com notificação quando o descanso acaba (funciona melhor com o app instalado na tela inicial).
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.active && Notification?.permission === "granted") reg.active.postMessage({ type: "rest", seconds, label });
    } catch {}
  },
};
document.addEventListener("visibilitychange", () => { if (!document.hidden) { restTimer.update(); runTracker.onVisible(); } });

let audioCtx;
function unlockAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === "suspended") audioCtx.resume(); } catch {} }
document.addEventListener("pointerdown", unlockAudio, { passive: true });
function alarm() {
  if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 500]);
  try {
    unlockAudio();
    const t0 = audioCtx.currentTime;
    [0, 0.25, 0.5].forEach((dt, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "square"; o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.2);
      o.connect(g).connect(audioCtx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.22);
    });
  } catch {}
}
function ensureNotifyPermission() { try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch {} }

/* ----------------- Corrida ----------------- */
const RUN_TYPES = { corrida: "Corrida", caminhada: "Caminhada", bike: "Bike", esteira: "Esteira" };

function metFor(type, kmh) {
  if (type === "bike") return kmh < 16 ? 4 : kmh < 20 ? 6.8 : kmh < 25 ? 8 : 10;
  if (type === "caminhada") return kmh < 4 ? 2.8 : kmh < 5.5 ? 3.5 : 5;
  if (!kmh || kmh < 6.5) return 3.5;
  if (kmh < 8.5) return 7;
  if (kmh < 11) return 9.8;
  return 11.5;
}
function estimateCalories(type, km, sec, weight) {
  if (!weight || !sec) return null;
  const kmh = km / (sec / 3600);
  return Math.round(metFor(type, kmh) * weight * (sec / 3600));
}
function haversine(a, b) {
  const R = 6371000, toR = (x) => (x * Math.PI) / 180;
  const dLat = toR(b[0] - a[0]), dLon = toR(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const runTracker = {
  active: false, paused: false, watchId: null, wakeLock: null, map: null, line: null, marker: null,
  s: null, // { type, planId, planTitle, start, elapsedBefore, resumeAt, distM, path:[[lat,lon]], splits:[], lastPt, acc }
  begin(type, plan) {
    this.s = { id: uid(), type, planId: plan?.id || "", planTitle: plan?.title || "", start: Date.now(), elapsedBefore: 0, resumeAt: Date.now(), distM: 0, path: [], splits: [], lastPt: null, acc: null, segBreak: false };
    this.active = true; this.paused = false;
    this.persist();
    this.watch();
    this.lockScreen();
    unlockAudio();
    render();
  },
  restore() {
    const s = LS.get("rs_run_active");
    if (!s) return false;
    this.s = s; this.active = true; this.paused = !!s.pausedFlag;
    if (!this.paused) { this.watch(); this.lockScreen(); }
    return true;
  },
  persist() { if (this.s) LS.set("rs_run_active", { ...this.s, pausedFlag: this.paused }); },
  elapsed() { return this.s ? this.s.elapsedBefore + (this.paused ? 0 : (Date.now() - this.s.resumeAt) / 1000) : 0; },
  watch() {
    if (!("geolocation" in navigator)) { toast("Este celular não tem GPS disponível no navegador.", true); return; }
    this.clearWatch();
    this.watchId = navigator.geolocation.watchPosition((p) => this.onPos(p), (e) => this.onErr(e), { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  },
  clearWatch() { if (this.watchId != null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; },
  onErr(e) {
    this.s && (this.s.acc = -1);
    if (e.code === 1) toast("Permita o acesso à localização para marcar a corrida.", true);
    this.updateUI();
  },
  onPos(p) {
    if (!this.s || this.paused) return;
    const { latitude, longitude, accuracy } = p.coords;
    this.s.acc = accuracy;
    const pt = [+latitude.toFixed(6), +longitude.toFixed(6)];
    const t = p.timestamp || Date.now();
    if (accuracy > 30) { this.updateUI(); return; } // sinal fraco: ignora
    const last = this.s.lastPt;
    if (last && !this.s.segBreak) {
      const d = haversine(last.pt, pt);
      const dt = Math.max(0.5, (t - last.t) / 1000);
      const speed = d / dt;
      const maxSpeed = this.s.type === "bike" ? 25 : 9; // m/s — acima disso é salto de GPS
      if (speed > maxSpeed) { this.updateUI(); return; }
      if (d < Math.max(3, accuracy / 3)) { this.updateUI(); return; } // parado / ruído
      const beforeKm = Math.floor(this.s.distM / 1000);
      this.s.distM += d;
      const afterKm = Math.floor(this.s.distM / 1000);
      if (afterKm > beforeKm) {
        const el = this.elapsed();
        const prevTotal = this.s.splits.reduce((a, x) => a + x, 0);
        this.s.splits.push(Math.round(el - prevTotal));
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      }
    }
    this.s.segBreak = false;
    this.s.lastPt = { pt, t };
    this.s.path.push(pt);
    if (this.s.path.length % 5 === 0) this.persist();
    this.updateUI(true);
  },
  async lockScreen() {
    try { if ("wakeLock" in navigator) { this.wakeLock = await navigator.wakeLock.request("screen"); } } catch {}
  },
  releaseLock() { try { this.wakeLock?.release(); } catch {} this.wakeLock = null; },
  onVisible() { if (this.active && !this.paused) { this.lockScreen(); this.s.segBreak = true; this.watch(); this.updateUI(); } },
  pause() {
    this.s.elapsedBefore = this.elapsed(); this.paused = true; this.clearWatch(); this.releaseLock(); this.persist(); renderRunLive();
  },
  resume() {
    this.s.resumeAt = Date.now(); this.paused = false; this.s.segBreak = true; this.watch(); this.lockScreen(); this.persist(); renderRunLive();
  },
  stop() { this.clearWatch(); this.releaseLock(); this.active = false; clearInterval(this.uiT); LS.del("rs_run_active"); },
  updateUI(newPoint = false) {
    if (!this.s) return;
    const el = this.elapsed(), km = this.s.distM / 1000;
    const set = (id, v) => { const x = document.getElementById(id); if (x) x.textContent = v; };
    set("rl-km", fmtKm(km));
    set("rl-time", fmtDur(el));
    set("rl-pace", fmtPace(km > 0.05 ? el / km : 0));
    const lastSplitAt = this.s.splits.reduce((a, x) => a + x, 0);
    const curKmDist = km - this.s.splits.length;
    set("rl-curpace", fmtPace(curKmDist > 0.05 ? (el - lastSplitAt) / curKmDist : 0));
    const w = state.data?.student?.weight;
    const cal = estimateCalories(this.s.type, km, el, w);
    set("rl-cal", cal != null ? fmtNum(cal) : "—");
    const dot = $("#rl-gps"), txt = $("#rl-gpstxt");
    if (dot) {
      const a = this.s.acc;
      dot.className = "gps-dot " + (a == null ? "" : a < 0 || a > 30 ? "bad" : "ok");
      txt.textContent = a == null ? "Procurando GPS…" : a < 0 ? "GPS indisponível" : a > 30 ? `Sinal fraco (±${Math.round(a)} m)` : `GPS ok (±${Math.round(a)} m)`;
    }
    if (newPoint && this.map && window.L) {
      const p = this.s.path;
      this.line.setLatLngs(p);
      const last = p[p.length - 1];
      this.marker.setLatLng(last);
      this.map.panTo(last, { animate: true });
    }
  },
};

function renderRunHome() {
  const { student, runplans } = state.data;
  const runs = allRuns();
  const wk = runs.filter((r) => r.date >= startOfWeek()), mo = runs.filter((r) => r.date >= startOfMonth());
  const sum = (arr, k) => arr.reduce((a, x) => a + (x[k] || 0), 0);
  const body = `
    <div class="card green">
      <div class="row between"><div><h2>Pronto para correr?</h2><p class="muted small" style="margin:4px 0 0">Mantenha o app aberto e a tela ligada durante a corrida.</p></div></div>
      <div class="chips" style="margin:14px 0 12px" id="rtype">${["corrida", "caminhada", "bike"].map((t, i) => `<button class="chip ${i === 0 ? "active" : ""}" data-t="${t}">${RUN_TYPES[t]}</button>`).join("")}</div>
      <button class="btn green block xl" id="go">${ICON.play} Iniciar</button>
      <button class="btn ghost block" id="manual" style="margin-top:8px">${ICON.plus} Registrar manualmente (esteira, sem GPS…)</button>
    </div>
    ${!student.weight ? `<div class="card tight" style="margin-top:12px"><p class="small" style="margin:0 0 8px">Informe seu peso para calcular as calorias gastas.</p><div class="row"><input class="input grow" id="wt" inputmode="decimal" placeholder="Peso em kg"><button class="btn primary" id="wtsave">Salvar</button></div></div>` : ""}
    ${runplans.length ? `<div class="section-title"><h2>Treinos de corrida do personal</h2></div><div class="list">${runplans.map((p) => {
      const done = runs.filter((r) => r.planId === p.id).length;
      return `<div class="card"><div class="row between"><div class="grow"><h3>${esc(p.title)}</h3>${p.description ? `<p class="muted small" style="margin:4px 0 0;white-space:pre-line">${esc(p.description)}</p>` : ""}
        <p class="small" style="margin:6px 0 0">${p.targetKm ? `<span class="badge green">${fmtNum(p.targetKm, 1)} km</span> ` : ""}${done ? `<span class="badge">Feito ${done}×</span>` : ""}</p></div>
        <button class="btn green sm" data-plan="${esc(p.id)}">Iniciar</button></div></div>`;
    }).join("")}</div>` : ""}
    <div class="section-title"><h2>Seu volume</h2></div>
    <div class="stats">
      <div class="stat"><b>${fmtKm(sum(wk, "distanceKm"))}</b><span>km na semana</span></div>
      <div class="stat"><b>${fmtKm(sum(mo, "distanceKm"))}</b><span>km no mês</span></div>
      <div class="stat"><b>${fmtNum(sum(mo, "calories"))}</b><span>kcal no mês</span></div>
    </div>
    <div class="section-title"><h2>Histórico</h2></div>
    ${runs.length ? `<div class="list">${runs.slice(0, 30).map((r) => runCard(r)).join("")}</div>` : `<div class="card empty">${ICON.run}<p>Nenhuma atividade ainda. Sua primeira corrida vai aparecer aqui.</p></div>`}
  `;
  app().innerHTML = shell({ title: "Corrida e cardio", subtitle: "GPS, ritmo e calorias", body, tabs: STUDENT_TABS, active: "corrida" });
  bindShell();
  let type = "corrida";
  $$("#rtype .chip").forEach((c) => (c.onclick = () => { type = c.dataset.t; $$("#rtype .chip").forEach((x) => x.classList.toggle("active", x === c)); }));
  $("#go").onclick = () => startRunFlow(type, null);
  $$("[data-plan]").forEach((b) => (b.onclick = () => startRunFlow("corrida", runplans.find((p) => p.id === b.dataset.plan))));
  $("#manual").onclick = () => manualRunModal();
  if ($("#wtsave")) $("#wtsave").onclick = () => saveWeight(parseNum($("#wt").value));
  $$("[data-run]").forEach((c) => (c.onclick = () => runDetailModal(runs.find((r) => (r.key || r.id) === c.dataset.run), "my/runs/")));
}

async function saveWeight(w) {
  if (!w || w < 20 || w > 300) return toast("Digite um peso válido em kg.", true);
  try {
    const s = await api("my/profile", { method: "PUT", body: { weight: w } });
    state.data.student = s; LS.set("rs_data", state.data);
    toast("Peso salvo ✔"); render();
    return true;
  } catch (e) { toast(e.message, true); }
}

function startRunFlow(type, plan) {
  if (!state.data.student.weight) {
    openModal(`<h2>Qual é o seu peso?</h2><p class="muted">Usamos para estimar as calorias gastas.</p>
      <input class="input" id="w" inputmode="decimal" placeholder="Peso em kg" style="margin:10px 0 14px">
      <button class="btn primary block xl" id="ok">Salvar e começar</button><button class="btn ghost block" id="skip" style="margin-top:8px">Começar sem calorias</button>`, {
      onMount(m) {
        $("#ok", m).onclick = async () => { if (await saveWeight(parseNum($("#w", m).value))) { closeModal(); runTracker.begin(type, plan); } };
        $("#skip", m).onclick = () => { closeModal(); runTracker.begin(type, plan); };
      },
    });
    return;
  }
  runTracker.begin(type, plan);
}

function runCard(r) {
  const pace = r.distanceKm > 0 ? r.durationSec / r.distanceKm : 0;
  return `<div class="card tight click" data-run="${esc(r.key || r.id)}"><div class="feed-item"><div class="dot-kind corrida">${ICON.run}</div>
    <div class="grow"><div class="row between"><h3>${esc(RUN_TYPES[r.type] || "Corrida")}${r.planTitle ? ` · ${esc(r.planTitle)}` : ""}</h3>${r._pending ? `<span class="badge">Aguardando envio</span>` : r.manual ? `<span class="badge">Manual</span>` : ""}</div>
    <p class="muted small" style="margin:2px 0 0">${fmtDateLong(r.date)} · ${fmtTime(r.date)}</p>
    <p style="margin:6px 0 0;font-weight:700">${fmtKm(r.distanceKm)} km · ${fmtDur(r.durationSec)} · ${fmtPace(pace)} /km${r.calories ? ` · ${fmtNum(r.calories)} kcal` : ""}${r.steps ? ` · ${fmtNum(r.steps)} passos` : ""}</p></div></div></div>`;
}

function renderRunLive() {
  const t = runTracker, s = t.s;
  const body = `<div class="run-live">
    <div class="row between small"><span><span class="gps-dot" id="rl-gps"></span><span id="rl-gpstxt">Procurando GPS…</span></span><span class="badge green">${esc(RUN_TYPES[s.type])}${s.planTitle ? " · " + esc(s.planTitle) : ""}</span></div>
    <div class="run-big"><b id="rl-km">0,00</b><span>quilômetros</span></div>
    <div class="stats"><div class="stat"><b id="rl-time">00:00</b><span>tempo</span></div><div class="stat"><b id="rl-pace">--:--</b><span>ritmo médio /km</span></div><div class="stat"><b id="rl-cal">—</b><span>kcal</span></div></div>
    <div class="stats two"><div class="stat"><b id="rl-curpace">--:--</b><span>ritmo do km atual</span></div><div class="stat"><b>${s.splits.length}</b><span>km completos</span></div></div>
    <div class="run-map" id="map"></div>
    ${t.paused ? `<div class="grid2"><button class="btn green xl" id="resume">${ICON.play} Retomar</button><button class="btn danger xl" id="finish">${ICON.stop} Finalizar</button></div>`
      : `<button class="btn primary block xl" id="pause">${ICON.pause} Pausar</button>`}
    <p class="muted small center" style="margin:0">Mantenha o app aberto e a tela ligada. Se a tela apagar, o GPS do navegador para de marcar.</p>
  </div>`;
  app().innerHTML = shell({ title: t.paused ? "Corrida pausada" : "Correndo…", subtitle: "Registro por GPS", body });
  const initMap = () => {
    if (!window.L) return setTimeout(initMap, 200);
    const start = s.path[s.path.length - 1] || [-28.71, -51.93];
    t.map = L.map("map", { zoomControl: false, attributionControl: true }).setView(start, s.path.length ? 17 : 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(t.map);
    t.line = L.polyline(s.path, { color: "#22c55e", weight: 5 }).addTo(t.map);
    t.marker = L.circleMarker(start, { radius: 8, color: "#fff", weight: 3, fillColor: "#6fae3f", fillOpacity: 1 }).addTo(t.map);
  };
  initMap();
  clearInterval(t.uiT); t.uiT = setInterval(() => t.updateUI(), 1000);
  t.updateUI();
  if ($("#pause")) $("#pause").onclick = () => t.pause();
  if ($("#resume")) $("#resume").onclick = () => t.resume();
  if ($("#finish")) $("#finish").onclick = () => finishRunModal();
}

function simplifyPath(path, max = 1500) {
  if (path.length <= max) return path;
  const step = path.length / max;
  const out = [];
  for (let i = 0; i < max; i++) out.push(path[Math.floor(i * step)]);
  out.push(path[path.length - 1]);
  return out;
}

function finishRunModal() {
  const t = runTracker, s = t.s;
  const sec = Math.round(t.elapsed()), km = Math.round(s.distM) / 1000;
  const cal = estimateCalories(s.type, km, sec, state.data.student.weight);
  const fb = { rating: null, feeling: "" };
  openModal(`<h2>${km < 0.05 ? "Finalizar atividade?" : "Mandou bem! 🏁"}</h2>
    <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${fmtKm(km)}</b><span>km</span></div><div class="stat"><b>${fmtDur(sec)}</b><span>tempo</span></div><div class="stat"><b>${fmtPace(km > 0 ? sec / km : 0)}</b><span>ritmo /km</span></div></div>
    ${cal != null ? `<p class="muted small" style="margin:0 0 6px">≈ ${fmtNum(cal)} kcal gastas (estimativa pelo peso, tempo e velocidade)</p>` : ""}
    ${s.splits.length ? `<p class="muted small" style="margin:0 0 12px">Parciais: ${s.splits.map((x, i) => `km ${i + 1} ${fmtPace(x)}`).join(" · ")}</p>` : ""}
    ${feedbackFields()}
    <button class="btn green block xl" id="save" style="margin-top:16px">Salvar atividade</button>
    <div class="grid2" style="margin-top:8px"><button class="btn" id="back">Continuar correndo</button><button class="btn danger" id="discard">Descartar</button></div>`, {
    dismissable: false,
    onMount(m) {
      bindFeedback(m, fb);
      $("#back", m).onclick = () => { closeModal(); };
      $("#discard", m).onclick = async () => {
        closeModal();
        if (await confirmDialog("Descartar atividade?", "Esta corrida não será salva.", "Descartar", true)) { t.stop(); t.s = null; go("corrida"); render(); }
      };
      $("#save", m).onclick = async () => {
        if (fb.rating == null) return toast("Escolha uma nota de 0 a 5.", true);
        const body = { id: s.id, type: s.type, date: s.start, distanceKm: km, durationSec: sec, calories: cal, splits: s.splits, planId: s.planId, planTitle: s.planTitle, rating: fb.rating, feeling: fb.feeling, comment: $("#cmt", m).value, path: simplifyPath(s.path) };
        await saveRun(body, m);
        t.stop(); t.s = null;
        closeModal(); go("corrida"); render();
      };
    },
  });
}

async function saveRun(body, m) {
  const btn = $("#save", m); if (btn) btn.disabled = true;
  try {
    const saved = await api("my/runs", { method: "POST", body });
    state.runs = [saved, ...state.runs]; LS.set("rs_runs", state.runs);
    toast("Atividade salva ✔");
  } catch (e) {
    if (e.status === 0) { outbox.add({ path: "my/runs", body }); toast("Sem internet: atividade salva no celular e será enviada depois."); }
    else { toast(e.message, true); if (btn) btn.disabled = false; throw e; }
  }
}

function manualRunModal() {
  const fb = { rating: null, feeling: "" };
  const plans = state.data.runplans || [];
  const today = new Date(); const iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  openModal(`<h2>Registrar atividade</h2>
    <div class="stack">
      <label class="field"><span>Tipo</span><select class="input" id="type">${Object.entries(RUN_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <div class="grid2"><label class="field"><span>Distância (km)</span><input class="input" id="km" inputmode="decimal" placeholder="5,0"></label>
      <label class="field"><span>Data e hora</span><input class="input" id="dt" type="datetime-local" value="${iso}"></label></div>
      <div class="grid3"><label class="field"><span>Horas</span><input class="input" id="h" inputmode="numeric" placeholder="0"></label><label class="field"><span>Minutos</span><input class="input" id="mi" inputmode="numeric" placeholder="30"></label><label class="field"><span>Segundos</span><input class="input" id="se" inputmode="numeric" placeholder="0"></label></div>
      <label class="field"><span>Passos (opcional — veja no app de saúde do celular ou no relógio)</span><input class="input" id="steps" inputmode="numeric" placeholder="Ex.: 6500"></label>
      ${plans.length ? `<label class="field"><span>Treino do personal (opcional)</span><select class="input" id="plan"><option value="">Nenhum</option>${plans.map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join("")}</select></label>` : ""}
    </div>
    <div style="margin-top:16px">${feedbackFields()}</div>
    <button class="btn green block xl" id="save" style="margin-top:16px">Salvar</button>`, {
    onMount(m) {
      bindFeedback(m, fb);
      $("#save", m).onclick = async () => {
        const km = parseNum($("#km", m).value) || 0;
        const sec = (parseInt($("#h", m).value) || 0) * 3600 + (parseInt($("#mi", m).value) || 0) * 60 + (parseInt($("#se", m).value) || 0);
        if (!sec) return toast("Informe o tempo da atividade.", true);
        if (fb.rating == null) return toast("Escolha uma nota de 0 a 5.", true);
        const type = $("#type", m).value;
        const planId = $("#plan", m)?.value || "";
        const plan = plans.find((p) => p.id === planId);
        const date = new Date($("#dt", m).value).getTime() || Date.now();
        const body = { id: uid(), type, manual: true, date, distanceKm: km, durationSec: sec, steps: parseInt($("#steps", m).value) || null, calories: estimateCalories(type, km || 0.001, sec, state.data.student.weight), planId, planTitle: plan?.title || "", rating: fb.rating, feeling: fb.feeling, comment: $("#cmt", m).value };
        if (!km && type !== "esteira") body.calories = state.data.student.weight ? Math.round(metFor(type, 0) * state.data.student.weight * sec / 3600) : null;
        try { await saveRun(body, m); closeModal(); render(); } catch {}
      };
    },
  });
}

function runDetailModal(r, pathBase, query) {
  if (!r) return;
  const pace = r.distanceKm > 0 ? r.durationSec / r.distanceKm : 0;
  openModal(`<div class="row between"><h2 style="margin:0">${esc(RUN_TYPES[r.type] || "Corrida")}</h2><button class="icon-btn" id="x">✕</button></div>
    <p class="muted" style="margin:4px 0 12px">${fmtDateLong(r.date)} às ${fmtTime(r.date)}${r.planTitle ? ` · ${esc(r.planTitle)}` : ""}</p>
    <div class="stats" style="margin-bottom:12px"><div class="stat"><b>${fmtKm(r.distanceKm)}</b><span>km</span></div><div class="stat"><b>${fmtDur(r.durationSec)}</b><span>tempo</span></div><div class="stat"><b>${fmtPace(pace)}</b><span>ritmo /km</span></div></div>
    <div class="stats two" style="margin-bottom:12px"><div class="stat"><b>${r.calories ? fmtNum(r.calories) : "—"}</b><span>kcal</span></div><div class="stat"><b>${r.steps ? fmtNum(r.steps) : "—"}</b><span>passos</span></div></div>
    ${r.hasPath ? `<div class="run-map small" id="dmap"></div>` : ""}
    ${r.splits?.length ? `<h3 style="margin:14px 0 6px">Parciais</h3>${r.splits.map((x, i) => `<div class="pr-row"><span>Km ${i + 1}</span><b>${fmtPace(x)} /km</b></div>`).join("")}` : ""}
    ${r.rating != null || r.feeling || r.comment ? `<h3 style="margin:14px 0 6px">Feedback</h3><p style="margin:0">${r.rating != null ? `<span class="badge orange">Nota ${r.rating}</span> ` : ""}${esc(r.feeling || "")}</p>${r.comment ? `<p class="muted" style="margin:6px 0 0">${esc(r.comment)}</p>` : ""}` : ""}`, {
    async onMount(m) {
      $("#x", m).onclick = closeModal;
      if (!r.hasPath || !r.key) return;
      try {
        const { path } = await api(pathBase + r.key, { query });
        if (!path?.length || !window.L) return;
        const map = L.map("dmap", { zoomControl: false });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
        const line = L.polyline(path, { color: "#22c55e", weight: 5 }).addTo(map);
        L.circleMarker(path[0], { radius: 6, color: "#fff", fillColor: "#22c55e", fillOpacity: 1 }).addTo(map);
        L.circleMarker(path[path.length - 1], { radius: 6, color: "#fff", fillColor: "#6fae3f", fillOpacity: 1 }).addTo(map);
        map.fitBounds(line.getBounds(), { padding: [20, 20] });
      } catch {}
    },
  });
}

/* ----------------- Progresso ----------------- */
function epley(load, reps) { return reps > 0 ? load * (1 + reps / 30) : 0; }

function progressHTML(logs, runs) {
  const byEx = {};
  logs.forEach((l) => (l.sets || []).forEach((s) => {
    if (!s.load || !s.reps) return;
    const k = s.name;
    byEx[k] = byEx[k] || { name: k, best: 0, bestLoad: 0, bestReps: 0, bestDate: 0, history: {} };
    const e1 = epley(s.load, s.reps);
    if (s.load > byEx[k].bestLoad || (s.load === byEx[k].bestLoad && s.reps > byEx[k].bestReps)) { byEx[k].bestLoad = s.load; byEx[k].bestReps = s.reps; byEx[k].bestDate = l.date; }
    byEx[k].best = Math.max(byEx[k].best, e1);
    const day = new Date(l.date).toDateString();
    byEx[k].history[day] = { date: l.date, max: Math.max(byEx[k].history[day]?.max || 0, s.load) };
  }));
  const exList = Object.values(byEx).sort((a, b) => b.bestDate - a.bestDate);
  const monthLogs = logs.filter((l) => l.date >= startOfMonth());
  const ratings = logs.filter((l) => l.rating != null).slice(0, 10);
  const avgR = ratings.length ? ratings.reduce((a, l) => a + l.rating, 0) / ratings.length : null;
  // dias seguidos com treino na semana
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const s = startOfWeek(new Date(Date.now() - i * 7 * 864e5)), e = s + 7 * 864e5;
    weeks.push({ label: fmtDate(s), treinos: logs.filter((l) => l.date >= s && l.date < e).length, km: runs.filter((r) => r.date >= s && r.date < e).reduce((a, r) => a + (r.distanceKm || 0), 0) });
  }
  return {
    exList,
    html: `
    <div class="stats">
      <div class="stat"><b>${monthLogs.length}</b><span>treinos no mês</span></div>
      <div class="stat"><b>${fmtKm(runs.filter((r) => r.date >= startOfMonth()).reduce((a, r) => a + (r.distanceKm || 0), 0))}</b><span>km no mês</span></div>
      <div class="stat"><b>${avgR != null ? fmtNum(avgR, 1) : "—"}</b><span>nota média</span></div>
    </div>
    <div class="section-title"><h2>Frequência (8 semanas)</h2></div>
    <div class="card tight">${barChart(weeks.map((w) => ({ label: w.label, v: w.treinos })), "#6fae3f", "treinos")}</div>
    <div class="section-title"><h2>Corrida por semana (km)</h2></div>
    <div class="card tight">${barChart(weeks.map((w) => ({ label: w.label, v: Math.round(w.km * 10) / 10 })), "#b8c2cc", "km")}</div>
    <div class="section-title"><h2>Evolução de carga</h2></div>
    ${exList.length ? `<div class="card tight"><select class="input" id="exsel">${exList.map((e, i) => `<option value="${i}">${esc(e.name)}</option>`).join("")}</select><div id="exchart" style="margin-top:10px"></div></div>` : `<p class="muted">Registre cargas nos treinos para ver a evolução.</p>`}
    <div class="section-title"><h2>Recordes pessoais 🏆</h2></div>
    ${exList.length ? `<div class="card tight">${exList.map((e) => `<div class="pr-row"><div class="grow"><b>${esc(e.name)}</b><div class="muted small">${fmtDate(e.bestDate)} · 1RM estimado ${fmtNum(e.best, 1)} kg</div></div><b style="color:var(--orange)">${fmtNum(e.bestLoad, 1)} kg × ${e.bestReps}</b></div>`).join("")}</div>` : `<p class="muted">Seus recordes aparecem aqui.</p>`}
  `,
  };
}

function barChart(data, color, unit) {
  const W = 320, H = 150, pad = 22, max = Math.max(1, ...data.map((d) => d.v));
  const bw = (W - pad * 2) / data.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Gráfico de ${unit}">
    ${data.map((d, i) => {
      const h = ((H - 40) * d.v) / max, x = pad + i * bw + bw * 0.18, y = H - 22 - h;
      return `<rect x="${x}" y="${y}" width="${bw * 0.64}" height="${Math.max(h, d.v ? 2 : 0)}" rx="4" fill="${color}" opacity="${i === data.length - 1 ? 1 : 0.6}"/>
        ${d.v ? `<text x="${x + bw * 0.32}" y="${y - 4}" text-anchor="middle" style="fill:#e5e7eb;font-weight:700">${fmtNum(d.v, 1)}</text>` : ""}
        <text x="${x + bw * 0.32}" y="${H - 6}" text-anchor="middle">${d.label}</text>`;
    }).join("")}
  </svg>`;
}

function lineChart(points) {
  if (points.length < 2) return `<p class="muted small" style="margin:6px 0">Faça este exercício mais vezes para ver o gráfico.${points[0] ? ` Carga atual: <b>${fmtNum(points[0].v, 1)} kg</b>.` : ""}</p>`;
  const W = 320, H = 160, px = 30, py = 18;
  const vs = points.map((p) => p.v), min = Math.min(...vs), max = Math.max(...vs), span = max - min || 1;
  const X = (i) => px + (i * (W - px - 10)) / (points.length - 1);
  const Y = (v) => H - py - ((v - min) / span) * (H - py * 2 - 10);
  const d = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução de carga">
    <text x="2" y="${Y(max) + 4}">${fmtNum(max, 1)}</text><text x="2" y="${Y(min) + 4}">${fmtNum(min, 1)}</text>
    <path d="${d}" fill="none" stroke="#6fae3f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="#6fae3f"/>`).join("")}
    <text x="${X(0)}" y="${H - 2}" text-anchor="start">${fmtDate(points[0].date)}</text><text x="${X(points.length - 1)}" y="${H - 2}" text-anchor="end">${fmtDate(points[points.length - 1].date)}</text>
  </svg>`;
}

function bindProgress(exList) {
  const sel = $("#exsel");
  if (!sel) return;
  const draw = () => {
    const e = exList[+sel.value];
    const pts = Object.values(e.history).sort((a, b) => a.date - b.date).slice(-20).map((h) => ({ date: h.date, v: h.max }));
    $("#exchart").innerHTML = lineChart(pts);
  };
  sel.onchange = draw; draw();
}

function renderStudentProgress() {
  const { exList, html } = progressHTML(allLogs(), allRuns());
  app().innerHTML = shell({ title: "Meu progresso", subtitle: "Cargas, frequência e corrida", body: html, tabs: STUDENT_TABS, active: "progresso" });
  bindShell();
  bindProgress(exList);
}

/* ----------------- Dúvidas ----------------- */
async function renderStudentQuestions() {
  const draw = () => {
    const faq = state.faq || [];
    const qs = state.questions || [];
    const body = `
      <div class="card accent"><h3>Mande uma dúvida para o personal</h3>
        <textarea class="input" id="q" placeholder="Escreva sua dúvida…" style="margin-top:10px"></textarea>
        <button class="btn primary block" id="send" style="margin-top:10px">Enviar dúvida</button></div>
      ${qs.length ? `<div class="section-title"><h2>Minhas perguntas</h2></div><div class="list">${qs.map((q) => `<div class="card tight"><p style="margin:0;font-weight:600">${esc(q.text)}</p><p class="muted small" style="margin:4px 0 0">${fmtDateLong(q.date)}</p>
        ${q.answer ? `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(111,174,63,.1);border-left:3px solid var(--orange)"><b class="small" style="color:var(--orange2)">Resposta do personal</b><p style="margin:4px 0 0;white-space:pre-line">${esc(q.answer)}</p></div>` : `<span class="badge" style="margin-top:8px">Aguardando resposta</span>`}</div>`).join("")}</div>` : ""}
      <div class="section-title"><h2>Dúvidas frequentes</h2></div>
      <div class="list">${faq.map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p style="white-space:pre-line">${esc(f.a)}</p></details>`).join("")}</div>`;
    app().innerHTML = shell({ title: "Dúvidas", subtitle: "Pergunte ao seu personal", body, tabs: STUDENT_TABS, active: "duvidas" });
    bindShell();
    $("#send").onclick = async () => {
      const text = $("#q").value.trim();
      if (!text) return toast("Escreva sua dúvida.", true);
      try {
        const q = await api("my/questions", { method: "POST", body: { text } });
        state.questions = [q, ...state.questions]; LS.set("rs_questions", state.questions);
        toast("Dúvida enviada ✔"); draw();
      } catch (e) { toast(e.message, true); }
    };
  };
  if (!state.faq) state.faq = [];
  draw();
  try {
    const [faq, qs] = await Promise.all([api("faq"), api("my/questions")]);
    state.faq = faq; state.questions = qs; LS.set("rs_faq", faq); LS.set("rs_questions", qs);
    if (route()[0] === "duvidas") draw();
  } catch {}
}

/* =========================================================
   PAINEL DO PERSONAL
   ========================================================= */
const TRAINER_TABS = [
  { id: "alunos", label: "Alunos", icon: ICON.users },
  { id: "exercicios", label: "Exercícios", icon: ICON.book },
  { id: "feed", label: "Feedbacks", icon: ICON.bell },
  { id: "perguntas", label: "Dúvidas", icon: ICON.help },
];

function renderTrainer() {
  const r = route();
  if (r[0] === "aluno" && r[1]) return renderTrainerStudent(r[1], r[2] || "treinos");
  if (r[0] === "feed") return renderFeed();
  if (r[0] === "exercicios") return renderLibraryPage();
  if (r[0] === "perguntas") return renderTrainerQuestions();
  return renderStudentsList();
}

async function loadStudents(force = false) {
  if (!state.trainer.students || force) state.trainer.students = await api("students");
  return state.trainer.students;
}

async function renderStudentsList() {
  const draw = () => {
    const list = state.trainer.students;
    const body = list == null ? `<p class="muted">Carregando…</p>` : `
      <button class="btn primary block xl" id="new">${ICON.plus} Novo aluno</button>
      <input class="input" id="search" placeholder="Buscar aluno…" style="margin-top:14px">
      <div class="list" id="slist" style="margin-top:12px">${list.length ? list.map((s) => `<div class="card tight click" data-s="${esc(s.id)}" data-name="${esc(s.name.toLowerCase())}"><div class="row"><div class="avatar">${esc(initials(s.name))}</div><div class="grow"><h3>${esc(s.name)}</h3><p class="muted small" style="margin:2px 0 0">${esc(s.phone || "Sem celular")} · código <b style="color:var(--orange2)">${esc(s.code)}</b></p></div></div></div>`).join("") : `<div class="card empty">${ICON.users}<p>Nenhum aluno ainda. Cadastre o primeiro!</p></div>`}</div>`;
    app().innerHTML = shell({ title: "Meus alunos", subtitle: list ? `${list.length} aluno(s)` : "", actions: `<button class="icon-btn" data-security aria-label="Senha e segurança">${ICON.lock}</button><button class="icon-btn" data-logout aria-label="Sair">${ICON.logout}</button>`, body, tabs: TRAINER_TABS, active: "alunos" });
    bindShell();
    $("[data-security]").onclick = securityModal;
    if (!list) return;
    $("#new").onclick = newStudentModal;
    $("#search").oninput = (e) => { const q = e.target.value.toLowerCase(); $$("#slist [data-s]").forEach((c) => c.classList.toggle("hidden", !c.dataset.name.includes(q))); };
    $$("[data-s]").forEach((c) => (c.onclick = () => go("aluno/" + c.dataset.s)));
  };
  draw();
  try { await loadStudents(true); if (route()[0] !== "aluno") draw(); } catch (e) { toast(e.message, true); }
}

function shareText(s) {
  const link = `${location.origin}/?codigo=${s.code}`;
  return `Olá, ${s.name.split(" ")[0]}! Seu app de treino com o personal Ricardo Silveira está pronto 💪\n\nAbra: ${link}\nSeu código de acesso: ${s.code}\n\nDica: depois de entrar, adicione o app à tela inicial do celular.`;
}
function waLink(s) {
  const phone = String(s.phone || "").replace(/\D/g, "");
  const full = phone ? (phone.length <= 11 ? "55" + phone : phone) : "";
  return `https://wa.me/${full}?text=${encodeURIComponent(shareText(s))}`;
}

function codeModal(s) {
  openModal(`<h2>Acesso de ${esc(s.name.split(" ")[0])}</h2>
    <p class="muted">O aluno entra no app com este código:</p>
    <div class="code-box">${esc(s.code)}</div>
    <a class="btn green block xl" style="margin-top:16px" href="${waLink(s)}" target="_blank" rel="noopener">${ICON.share} Enviar pelo WhatsApp</a>
    <button class="btn block" id="copy" style="margin-top:8px">Copiar mensagem</button>
    <button class="btn ghost block" id="ok" style="margin-top:8px">Fechar</button>`, {
    onMount(m) {
      $("#ok", m).onclick = closeModal;
      $("#copy", m).onclick = async () => { try { await navigator.clipboard.writeText(shareText(s)); toast("Mensagem copiada ✔"); } catch { toast("Não foi possível copiar.", true); } };
    },
  });
}

function newStudentModal() {
  openModal(`<h2>Novo aluno</h2><form class="stack" id="f">
    <label class="field"><span>Nome</span><input class="input" name="name" required></label>
    <label class="field"><span>Celular (WhatsApp)</span><input class="input" name="phone" inputmode="tel" placeholder="(54) 99999-9999"></label>
    <label class="field"><span>Peso (kg) — para calorias da corrida</span><input class="input" name="weight" inputmode="decimal"></label>
    <button class="btn primary block xl">Cadastrar e gerar código</button></form>`, {
    onMount(m) {
      $("#f", m).onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          const s = await api("students", { method: "POST", body: { name: fd.get("name"), phone: fd.get("phone"), weight: parseNum(fd.get("weight")) } });
          state.trainer.students = [...(state.trainer.students || []), s].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
          codeModal(s);
          renderStudentsList();
        } catch (err) { toast(err.message, true); }
      };
    },
  });
}

async function loadStudentBundle(sid, force = false) {
  const c = state.trainer.cache;
  if (!c[sid] || force) {
    const q = { studentId: sid };
    const [data, logs, runs] = await Promise.all([api("my/data", { query: q }), api("my/logs", { query: q }), api("my/runs", { query: q })]);
    c[sid] = { ...data, logs, runs, at: Date.now() };
  }
  return c[sid];
}

async function renderTrainerStudent(sid, tab) {
  const tabs = [["treinos", "Treinos"], ["corrida", "Corrida"], ["historico", "Histórico"], ["progresso", "Progresso"], ["avaliacao", "Avaliação"], ["dados", "Dados"]];
  const b = state.trainer.cache[sid];
  const header = (title, sub) => shell({ title, subtitle: sub, back: true, body: `<div class="side-nav">${tabs.map(([id, l]) => `<button class="chip ${tab === id ? "active" : ""}" data-st="${id}">${l}</button>`).join("")}</div><div id="tabc"></div>`, tabs: TRAINER_TABS, active: "alunos", wide: true });
  app().innerHTML = header(b?.student?.name || "Aluno", b ? `Código ${b.student.code}` : "Carregando…");
  bindShell("alunos");
  $$("[data-st]").forEach((x) => (x.onclick = () => go(`aluno/${sid}/${x.dataset.st}`)));
  let bundle;
  // guarda por 10 s só para trocar de aba rápido; depois busca de novo, para o treino recém-feito aparecer
  try { bundle = await loadStudentBundle(sid, !b || Date.now() - b.at > 10000); }
  catch (e) {
    if (!b || e.status !== 0) { toast(e.message, true); if (e.status === 404) go("alunos"); return; }
    toast("Sem internet: mostrando os últimos dados.", true); bundle = b;
  }
  if (route()[1] !== sid || (route()[2] || "treinos") !== tab) return;
  if (!b) { app().innerHTML = header(bundle.student.name, `Código ${bundle.student.code}`); bindShell("alunos"); $$("[data-st]").forEach((x) => (x.onclick = () => go(`aluno/${sid}/${x.dataset.st}`))); }
  const box = $("#tabc");
  if (tab === "treinos") return trainerWorkoutsTab(box, sid, bundle);
  if (tab === "corrida") return trainerRunTab(box, sid, bundle);
  if (tab === "historico") return trainerHistoryTab(box, sid, bundle);
  if (tab === "progresso") { const { exList, html } = progressHTML(bundle.logs, bundle.runs); box.innerHTML = html; bindProgress(exList); return; }
  if (tab === "avaliacao") return trainerAssessTab(box, sid, bundle);
  if (tab === "dados") return trainerDataTab(box, sid, bundle);
}

/* ----- treinos do aluno ----- */
function trainerWorkoutsTab(box, sid, bundle) {
  const ws = bundle.workouts;
  box.innerHTML = `<button class="btn primary block" id="addw">${ICON.plus} Novo treino</button>
    <div class="list" style="margin-top:12px">${ws.length ? ws.map((w, i) => `<div class="card"><div class="row between"><div class="grow"><h3>${esc(w.name)}</h3><p class="muted small" style="margin:2px 0 0">${w.exercises.length} exercícios</p></div>
      <div class="row"><button class="icon-btn" data-mv="${i}" data-d="-1" aria-label="Subir">${ICON.up}</button><button class="icon-btn" data-mv="${i}" data-d="1" aria-label="Descer">${ICON.down}</button><button class="icon-btn" data-ed="${i}" aria-label="Editar">${ICON.edit}</button></div></div>
      <p class="small muted" style="margin:8px 0 0">${w.exercises.map((e) => esc(e.name)).join(" · ")}</p></div>`).join("") : `<div class="card empty">${ICON.dumbbell}<p>Nenhum treino montado para este aluno.</p></div>`}</div>`;
  const persist = async (list) => {
    try { bundle.workouts = await api(`students/${sid}/workouts`, { method: "PUT", body: list }); toast("Treinos salvos ✔"); trainerWorkoutsTab(box, sid, bundle); }
    catch (e) { toast(e.message, true); }
  };
  $("#addw").onclick = () => workoutEditor(null, (w) => persist([...ws, w]));
  $$("[data-ed]").forEach((b) => (b.onclick = () => { const i = +b.dataset.ed; workoutEditor(ws[i], (w) => { const l = [...ws]; l[i] = w; persist(l); }, () => persist(ws.filter((_, j) => j !== i))); }));
  $$("[data-mv]").forEach((b) => (b.onclick = () => { const i = +b.dataset.mv, j = i + +b.dataset.d; if (j < 0 || j >= ws.length) return; const l = [...ws]; [l[i], l[j]] = [l[j], l[i]]; persist(l); }));
}

async function workoutEditor(w, onSave, onDelete) {
  try { await loadLibrary(); } catch {}
  const draft = w ? JSON.parse(JSON.stringify(w)) : { id: uid(), name: "", notes: "", exercises: [] };
  const draw = (m) => {
    m.innerHTML = `<div class="row between"><h2 style="margin:0">${w ? "Editar treino" : "Novo treino"}</h2><button class="icon-btn" id="x">✕</button></div>
      <div class="stack" style="margin-top:14px">
        <label class="field"><span>Nome do treino</span><input class="input" id="wn" value="${esc(draft.name)}" placeholder="Ex.: Treino A — Peito e Tríceps"></label>
        <label class="field"><span>Observações (opcional)</span><textarea class="input" id="wno" placeholder="Aquecimento, cadência, dicas…">${esc(draft.notes)}</textarea></label>
      </div>
      <div class="section-title"><h3>Exercícios (${draft.exercises.length})</h3></div>
      <div>${draft.exercises.map((e, i) => `<div class="ex-edit" data-i="${i}">
        <div class="row between">${e.lib && LIB_BY_ID[e.lib] ? thumbHTML(LIB_BY_ID[e.lib], "mini") : ""}<b class="grow">${i + 1}. ${esc(e.name)}</b>
          <button class="icon-btn" data-up="${i}" aria-label="Subir">${ICON.up}</button><button class="icon-btn" data-dn="${i}" aria-label="Descer">${ICON.down}</button><button class="icon-btn" data-rm="${i}" aria-label="Remover">${ICON.trash}</button></div>
        <div class="grid3" style="margin-top:10px"><label class="field"><span>Séries</span><input class="input" data-k="sets" inputmode="numeric" value="${esc(e.sets)}"></label><label class="field"><span>Reps</span><input class="input" data-k="reps" value="${esc(e.reps)}"></label><label class="field"><span>Descanso (s)</span><input class="input" data-k="rest" inputmode="numeric" value="${esc(e.rest)}"></label></div>
        <div class="grid2" style="margin-top:10px"><label class="field"><span>Carga sugerida (kg)</span><input class="input" data-k="load" inputmode="decimal" value="${esc(e.load)}"></label><label class="field"><span>Vídeo só neste treino (opcional)</span><input class="input" data-k="video" value="${esc(e.video)}" placeholder="https://youtu.be/…"></label></div>
        <label class="field" style="margin-top:10px"><span>Observação</span><input class="input" data-k="notes" value="${esc(e.notes)}" placeholder="Ex.: descer em 3 segundos"></label>
      </div>`).join("")}</div>
      <button class="btn block" id="addex" style="margin-top:12px">${ICON.plus} Adicionar exercício</button>
      <button class="btn primary block xl" id="save" style="margin-top:16px">Salvar treino</button>
      ${onDelete ? `<button class="btn danger block" id="del" style="margin-top:8px">Excluir treino</button>` : ""}`;
    const sync = () => {
      draft.name = $("#wn", m).value; draft.notes = $("#wno", m).value;
      $$("[data-i]", m).forEach((row) => { const e = draft.exercises[+row.dataset.i]; $$("[data-k]", row).forEach((inp) => { e[inp.dataset.k] = inp.dataset.k === "sets" || inp.dataset.k === "rest" ? parseInt(inp.value) || 0 : inp.value; }); });
    };
    $("#x", m).onclick = closeModal;
    $$("[data-rm]", m).forEach((b) => (b.onclick = () => { sync(); draft.exercises.splice(+b.dataset.rm, 1); draw(m); }));
    $$("[data-up]", m).forEach((b) => (b.onclick = () => { sync(); const i = +b.dataset.up; if (i > 0) [draft.exercises[i - 1], draft.exercises[i]] = [draft.exercises[i], draft.exercises[i - 1]]; draw(m); }));
    $$("[data-dn]", m).forEach((b) => (b.onclick = () => { sync(); const i = +b.dataset.dn; if (i < draft.exercises.length - 1) [draft.exercises[i + 1], draft.exercises[i]] = [draft.exercises[i], draft.exercises[i + 1]]; draw(m); }));
    $("#addex", m).onclick = () => { sync(); libraryPicker(m, (items) => { items.forEach((n) => draft.exercises.push({ id: uid(), lib: n.id || "", name: n.n, group: n.g || "", sets: 3, reps: "10", rest: n.c === "Alongamento" ? 0 : 60, load: "", video: "", notes: "" })); draw(m); }); };
    $("#save", m).onclick = () => {
      sync();
      if (!draft.name.trim()) return toast("Dê um nome ao treino.", true);
      if (!draft.exercises.length) return toast("Adicione pelo menos um exercício.", true);
      closeModal(); onSave(draft);
    };
    if ($("#del", m)) $("#del", m).onclick = async () => { closeModal(); if (await confirmDialog("Excluir treino?", `O treino "${draft.name}" será removido do app do aluno.`, "Excluir", true)) onDelete(); };
  };
  openModal("", { onMount: draw, dismissable: false });
}

function exercisePicker(parentModal, onPick) {
  const saved = parentModal.innerHTML;
  const selected = [];
  let group = GROUPS[0];
  const draw = () => {
    parentModal.innerHTML = `<div class="row between"><h2 style="margin:0">Escolher exercícios</h2><button class="icon-btn" id="cx">✕</button></div>
      <input class="input" id="srch" placeholder="Buscar ou digitar um exercício novo…" style="margin:14px 0 10px">
      <div class="chips" id="grp">${GROUPS.map((g) => `<button class="chip ${g === group ? "active" : ""}" data-g="${esc(g)}">${esc(g)}</button>`).join("")}</div>
      <div class="list" id="exl" style="margin-top:12px"></div>
      <button class="btn primary block xl" id="done" style="margin-top:14px;position:sticky;bottom:0">Adicionar (${selected.length})</button>`;
    const list = () => {
      const q = $("#srch", parentModal).value.trim().toLowerCase();
      const items = q ? GROUPS.flatMap((g) => EXERCISES[g].filter((n) => n.toLowerCase().includes(q)).map((n) => ({ name: n, group: g }))) : EXERCISES[group].map((n) => ({ name: n, group }));
      const custom = q && !items.some((i) => i.name.toLowerCase() === q) ? `<div class="card tight click" data-custom><b>+ Usar "${esc($("#srch", parentModal).value.trim())}"</b><div class="muted small">Exercício personalizado</div></div>` : "";
      $("#exl", parentModal).innerHTML = custom + items.map((i) => { const on = selected.some((s) => s.name === i.name); return `<div class="card tight click row between" data-n="${esc(i.name)}" data-g="${esc(i.group)}"><span>${esc(i.name)}${q ? ` <span class="muted small">· ${esc(i.group)}</span>` : ""}</span><span class="check ${on ? "on" : ""}">${ICON.check}</span></div>`; }).join("");
      $$("[data-n]", parentModal).forEach((c) => (c.onclick = () => { const idx = selected.findIndex((s) => s.name === c.dataset.n); if (idx >= 0) selected.splice(idx, 1); else selected.push({ name: c.dataset.n, group: c.dataset.g }); $(".check", c).classList.toggle("on", idx < 0); $("#done", parentModal).textContent = `Adicionar (${selected.length})`; }));
      const cu = $("[data-custom]", parentModal);
      if (cu) cu.onclick = () => { selected.push({ name: $("#srch", parentModal).value.trim(), group: "" }); $("#srch", parentModal).value = ""; list(); $("#done", parentModal).textContent = `Adicionar (${selected.length})`; };
    };
    $("#srch", parentModal).oninput = list;
    $$("#grp .chip", parentModal).forEach((c) => (c.onclick = () => { group = c.dataset.g; $$("#grp .chip", parentModal).forEach((x) => x.classList.toggle("active", x === c)); list(); }));
    $("#cx", parentModal).onclick = () => { parentModal.innerHTML = saved; onPick([]); };
    $("#done", parentModal).onclick = () => onPick(selected);
    list();
  };
  draw();
}

/* ----- corrida do aluno ----- */
const RUN_TEMPLATES = [
  { title: "Rodagem leve 5 km", description: "Ritmo confortável, dá para conversar. Foque em terminar bem.", targetKm: 5 },
  { title: "Intervalado 6 × 400 m", description: "Aquecer 10 min trotando.\n6 tiros de 400 m forte, com 1'30 de caminhada entre eles.\nDesaquecer 5–10 min.", targetKm: 4 },
  { title: "Corrida contínua 30 min", description: "30 minutos em ritmo moderado, sem parar.", targetKm: null },
  { title: "Caminhada + trote", description: "Alternar 2 min trotando e 1 min caminhando, 8 vezes.", targetKm: 3 },
  { title: "Longão 10 km", description: "Ritmo leve e constante. Hidrate-se antes e depois.", targetKm: 10 },
];

function trainerRunTab(box, sid, bundle) {
  const plans = bundle.runplans, runs = bundle.runs;
  const wk = runs.filter((r) => r.date >= startOfWeek()), mo = runs.filter((r) => r.date >= startOfMonth());
  const sum = (a, k) => a.reduce((x, r) => x + (r[k] || 0), 0);
  box.innerHTML = `<div class="stats"><div class="stat"><b>${fmtKm(sum(wk, "distanceKm"))}</b><span>km na semana</span></div><div class="stat"><b>${fmtKm(sum(mo, "distanceKm"))}</b><span>km no mês</span></div><div class="stat"><b>${mo.length}</b><span>atividades no mês</span></div></div>
    <div class="section-title"><h2>Treinos de corrida prescritos</h2><button class="btn primary sm" id="addp">${ICON.plus} Prescrever</button></div>
    <div class="list">${plans.length ? plans.map((p, i) => `<div class="card tight"><div class="row between"><div class="grow"><h3>${esc(p.title)}</h3>${p.description ? `<p class="muted small" style="margin:4px 0 0;white-space:pre-line">${esc(p.description)}</p>` : ""}${p.targetKm ? `<span class="badge green" style="margin-top:6px">${fmtNum(p.targetKm, 1)} km</span>` : ""}</div><button class="icon-btn" data-pe="${i}">${ICON.edit}</button></div></div>`).join("") : `<p class="muted">Nenhuma corrida prescrita.</p>`}</div>
    <div class="section-title"><h2>Atividades do aluno</h2></div>
    <div class="list">${runs.length ? runs.map((r) => runCard(r)).join("") : `<p class="muted">Nenhuma atividade registrada.</p>`}</div>`;
  const persist = async (list) => {
    try { bundle.runplans = await api(`students/${sid}/runplans`, { method: "PUT", body: list }); toast("Salvo ✔"); trainerRunTab(box, sid, bundle); } catch (e) { toast(e.message, true); }
  };
  const editor = (p, i) => {
    const d = p ? { ...p } : { id: uid(), title: "", description: "", targetKm: null, created: Date.now() };
    openModal(`<h2>${p ? "Editar corrida" : "Prescrever corrida"}</h2>
      ${!p ? `<p class="muted small" style="margin:0 0 8px">Modelos rápidos:</p><div class="chips" style="margin-bottom:12px">${RUN_TEMPLATES.map((t, k) => `<button class="chip" data-tp="${k}">${esc(t.title)}</button>`).join("")}</div>` : ""}
      <div class="stack"><label class="field"><span>Título</span><input class="input" id="t" value="${esc(d.title)}" placeholder="Ex.: 5 km leve"></label>
      <label class="field"><span>Descrição / instruções</span><textarea class="input" id="ds">${esc(d.description)}</textarea></label>
      <label class="field"><span>Distância alvo (km, opcional)</span><input class="input" id="km" inputmode="decimal" value="${d.targetKm ?? ""}"></label></div>
      <button class="btn primary block xl" id="sv" style="margin-top:16px">Salvar</button>
      ${p ? `<button class="btn danger block" id="rm" style="margin-top:8px">Remover</button>` : ""}`, {
      onMount(m) {
        $$("[data-tp]", m).forEach((b) => (b.onclick = () => { const t = RUN_TEMPLATES[+b.dataset.tp]; $("#t", m).value = t.title; $("#ds", m).value = t.description; $("#km", m).value = t.targetKm ?? ""; }));
        $("#sv", m).onclick = () => {
          d.title = $("#t", m).value.trim(); d.description = $("#ds", m).value; d.targetKm = parseNum($("#km", m).value);
          if (!d.title) return toast("Dê um título.", true);
          closeModal();
          const l = [...plans]; if (p) l[i] = d; else l.unshift(d); persist(l);
        };
        if ($("#rm", m)) $("#rm", m).onclick = () => { closeModal(); persist(plans.filter((_, j) => j !== i)); };
      },
    });
  };
  $("#addp").onclick = () => editor(null);
  $$("[data-pe]").forEach((b) => (b.onclick = () => editor(plans[+b.dataset.pe], +b.dataset.pe)));
  $$("[data-run]", box).forEach((c) => (c.onclick = () => runDetailModal(runs.find((r) => (r.key || r.id) === c.dataset.run), "my/runs/", { studentId: sid })));
}

function trainerHistoryTab(box, sid, bundle) {
  const items = [...bundle.logs.map((l) => ({ ...l, kind: "treino" })), ...bundle.runs.map((r) => ({ ...r, kind: "corrida" }))].sort((a, b) => b.date - a.date);
  box.innerHTML = items.length ? `<div class="list">${items.map((it) => it.kind === "treino" ? logDetailCard(it) : runCard(it)).join("")}</div>` : `<div class="card empty">${ICON.chart}<p>Este aluno ainda não registrou treinos.</p></div>`;
  $$("[data-run]", box).forEach((c) => (c.onclick = () => runDetailModal(bundle.runs.find((r) => (r.key || r.id) === c.dataset.run), "my/runs/", { studentId: sid })));
}

function logDetailCard(l) {
  const byEx = {};
  (l.sets || []).forEach((s) => { (byEx[s.name] = byEx[s.name] || []).push(s); });
  return `<div class="card tight"><div class="feed-item"><div class="dot-kind treino">${ICON.dumbbell}</div><div class="grow">
    <div class="row between"><h3>${esc(l.workoutName || "Treino")}</h3>${l.rating != null ? `<span class="badge orange">Nota ${l.rating}</span>` : ""}</div>
    <p class="muted small" style="margin:2px 0 0">${fmtDateLong(l.date)} · ${fmtTime(l.date)}${l.durationMin ? ` · ${Math.round(l.durationMin)} min` : ""}</p>
    ${l.feeling || l.comment ? `<p style="margin:8px 0 0">${esc(l.feeling || "")}${l.comment ? ` — <span class="muted">“${esc(l.comment)}”</span>` : ""}</p>` : ""}
    <details style="margin-top:8px"><summary class="small" style="cursor:pointer;color:var(--orange2)">Ver séries (${(l.sets || []).length})</summary>
      ${Object.entries(byEx).map(([n, ss]) => `<div class="small" style="margin-top:6px"><b>${esc(n)}</b>: <span class="muted">${ss.map((s) => `${fmtNum(s.load, 1)}kg×${s.reps}`).join(", ")}</span></div>`).join("")}
    </details></div></div></div>`;
}

function trainerDataTab(box, sid, bundle) {
  const s = bundle.student;
  box.innerHTML = `<div class="card"><h3>Acesso do aluno</h3><div class="code-box" style="margin-top:10px">${esc(s.code)}</div>
      <div class="grid2" style="margin-top:12px"><button class="btn green" id="share">${ICON.share} Enviar acesso</button><button class="btn" id="regen">Gerar novo código</button></div></div>
    <div class="card" style="margin-top:12px"><h3>Dados</h3><form class="stack" id="f" style="margin-top:12px">
      <label class="field"><span>Nome</span><input class="input" name="name" value="${esc(s.name)}"></label>
      <label class="field"><span>Celular</span><input class="input" name="phone" value="${esc(s.phone || "")}"></label>
      <label class="field"><span>Peso (kg)</span><input class="input" name="weight" inputmode="decimal" value="${s.weight ?? ""}"></label>
      <button class="btn primary block">Salvar dados</button></form></div>
    <button class="btn danger block" id="del" style="margin-top:16px">${ICON.trash} Excluir aluno</button>`;
  $("#share").onclick = () => codeModal(s);
  $("#regen").onclick = async () => {
    if (!(await confirmDialog("Gerar novo código?", "O código antigo para de funcionar e o aluno sai do app em todos os aparelhos. Ele entra de novo com o código novo.", "Gerar"))) return;
    try { bundle.student = await api(`students/${sid}/code`, { method: "POST" }); state.trainer.students = null; codeModal(bundle.student); trainerDataTab(box, sid, bundle); } catch (e) { toast(e.message, true); }
  };
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try { bundle.student = await api(`students/${sid}`, { method: "PUT", body: { name: fd.get("name"), phone: fd.get("phone"), weight: parseNum(fd.get("weight")) } }); state.trainer.students = null; toast("Dados salvos ✔"); renderTrainerStudent(sid, "dados"); } catch (err) { toast(err.message, true); }
  };
  $("#del").onclick = async () => {
    if (!(await confirmDialog("Excluir aluno?", `Todos os treinos, corridas e histórico de ${s.name} serão apagados para sempre. Não dá para desfazer.`, "Excluir para sempre", true))) return;
    try { await api(`students/${sid}`, { method: "DELETE" }); delete state.trainer.cache[sid]; state.trainer.students = null; toast("Aluno excluído."); go("alunos"); } catch (e) { toast(e.message, true); }
  };
}

/* ----- feed e dúvidas ----- */
async function renderFeed() {
  app().innerHTML = shell({ title: "Feedbacks", subtitle: "Treinos e corridas recentes dos alunos", body: `<p class="muted">Carregando…</p>`, tabs: TRAINER_TABS, active: "feed" });
  bindShell();
  try {
    const items = await api("feed");
    if (route()[0] !== "feed") return;
    $(".page").innerHTML = items.length ? `<div class="list">${items.map((it) => `<div class="card tight click" data-sid="${esc(it.studentId)}" data-k="${it.kind}"><div class="feed-item"><div class="dot-kind ${it.kind}">${it.kind === "treino" ? ICON.dumbbell : ICON.run}</div><div class="grow">
      <div class="row between"><h3>${esc(it.studentName)}</h3>${it.rating != null ? `<span class="badge orange">Nota ${it.rating}</span>` : ""}</div>
      <p class="small" style="margin:2px 0 0">${it.kind === "treino" ? esc(it.workoutName || "Treino") + (it.durationMin ? ` · ${Math.round(it.durationMin)} min` : "") : `${esc(RUN_TYPES[it.type] || "Corrida")} · ${fmtKm(it.distanceKm)} km · ${fmtDur(it.durationSec)}`}</p>
      <p class="muted small" style="margin:2px 0 0">${fmtDateLong(it.date)} · ${fmtTime(it.date)}</p>
      ${it.feeling || it.comment ? `<p style="margin:6px 0 0">${esc(it.feeling || "")}${it.comment ? ` — <span class="muted">“${esc(it.comment)}”</span>` : ""}</p>` : ""}
    </div></div></div>`).join("")}</div>` : `<div class="card empty">${ICON.bell}<p>Quando seus alunos finalizarem treinos e corridas, os feedbacks aparecem aqui.</p></div>`;
    $$("[data-sid]").forEach((c) => (c.onclick = () => { delete state.trainer.cache[c.dataset.sid]; go(`aluno/${c.dataset.sid}/historico`); }));
  } catch (e) { toast(e.message, true); }
}

async function renderTrainerQuestions() {
  app().innerHTML = shell({ title: "Dúvidas dos alunos", subtitle: "Responda e edite as perguntas frequentes", body: `<p class="muted">Carregando…</p>`, tabs: TRAINER_TABS, active: "perguntas", actions: `<button class="btn sm" id="faqed">Editar FAQ</button>` });
  bindShell();
  $("#faqed").onclick = faqEditor;
  try {
    const qs = await api("questions");
    if (route()[0] !== "perguntas") return;
    const open = qs.filter((q) => !q.answer), done = qs.filter((q) => q.answer);
    const card = (q) => `<div class="card tight"><div class="row between"><b>${esc(q.studentName)}</b><span class="muted small">${fmtDateLong(q.date)}</span></div><p style="margin:6px 0 0">${esc(q.text)}</p>
      ${q.answer ? `<p class="muted small" style="margin:8px 0 0;white-space:pre-line">↳ ${esc(q.answer)}</p>` : ""}
      <textarea class="input" data-ans="${esc(q.studentId)}|${esc(q.id)}" placeholder="Sua resposta…" style="margin-top:10px;min-height:70px">${esc(q.answer || "")}</textarea>
      <button class="btn primary sm" data-send="${esc(q.studentId)}|${esc(q.id)}" style="margin-top:8px">${q.answer ? "Atualizar resposta" : "Responder"}</button></div>`;
    $(".page").innerHTML = `${open.length ? `<div class="section-title"><h2>Aguardando resposta (${open.length})</h2></div><div class="list">${open.map(card).join("")}</div>` : `<div class="card empty">${ICON.help}<p>Nenhuma dúvida pendente. 👍</p></div>`}
      ${done.length ? `<div class="section-title"><h2>Respondidas</h2></div><div class="list">${done.map(card).join("")}</div>` : ""}`;
    $$("[data-send]").forEach((b) => (b.onclick = async () => {
      const [sid, id] = b.dataset.send.split("|");
      const answer = $(`[data-ans="${b.dataset.send}"]`).value.trim();
      if (!answer) return toast("Escreva a resposta.", true);
      try { await api(`students/${sid}/questions/${id}`, { method: "PUT", body: { answer } }); toast("Resposta enviada ✔"); renderTrainerQuestions(); } catch (e) { toast(e.message, true); }
    }));
  } catch (e) { toast(e.message, true); }
}

async function faqEditor() {
  let faq = [];
  try { faq = await api("faq"); } catch (e) { return toast(e.message, true); }
  const draw = (m) => {
    m.innerHTML = `<div class="row between"><h2 style="margin:0">Perguntas frequentes</h2><button class="icon-btn" id="x">✕</button></div>
      <div style="margin-top:12px">${faq.map((f, i) => `<div class="ex-edit" data-i="${i}"><div class="row between"><b class="small muted">Pergunta ${i + 1}</b><button class="icon-btn" data-rm="${i}">${ICON.trash}</button></div>
        <input class="input" data-k="q" value="${esc(f.q)}" placeholder="Pergunta" style="margin-top:8px"><textarea class="input" data-k="a" placeholder="Resposta" style="margin-top:8px">${esc(f.a)}</textarea></div>`).join("")}</div>
      <button class="btn block" id="add" style="margin-top:12px">${ICON.plus} Adicionar pergunta</button>
      <button class="btn primary block xl" id="sv" style="margin-top:12px">Salvar</button>`;
    const sync = () => $$("[data-i]", m).forEach((r) => { const f = faq[+r.dataset.i]; f.q = $("[data-k=q]", r).value; f.a = $("[data-k=a]", r).value; });
    $("#x", m).onclick = closeModal;
    $("#add", m).onclick = () => { sync(); faq.push({ q: "", a: "" }); draw(m); };
    $$("[data-rm]", m).forEach((b) => (b.onclick = () => { sync(); faq.splice(+b.dataset.rm, 1); draw(m); }));
    $("#sv", m).onclick = async () => { sync(); try { await api("faq", { method: "PUT", body: faq.filter((f) => f.q.trim()) }); toast("FAQ salvo ✔"); closeModal(); } catch (e) { toast(e.message, true); } };
  };
  openModal("", { onMount: draw, dismissable: false });
}

/* =========================================================
   Biblioteca de exercícios (887, com animação)
   ========================================================= */
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let LIB = null, LIB_BY_ID = {};
async function loadLibrary() {
  if (LIB) return LIB;
  const r = await fetch("library.json");
  LIB = await r.json();
  const POP = ["Supino reto com barra", "Supino reto com halteres", "Supino inclinado com barra", "Supino inclinado com halteres", "Supino declinado com barra", "Supino na máquina", "Crucifixo com halteres", "Crucifixo inclinado com halteres", "Voador (peck deck)", "Crossover na polia", "Flexão de braço", "Puxada frontal aberta", "Puxada com triângulo", "Barra fixa", "Barra fixa supinada", "Remada curvada com barra", "Remada baixa sentado", "Remada unilateral com halter (serrote)", "Remada cavalinho", "Pulldown braços estendidos", "Levantamento terra", "Desenvolvimento com halteres", "Desenvolvimento sentado com halteres", "Desenvolvimento militar na máquina", "Desenvolvimento Arnold", "Elevação lateral com halteres", "Elevação frontal com halteres", "Crucifixo inverso com halteres", "Face pull", "Encolhimento com halteres", "Remada alta com barra", "Rosca direta com barra", "Rosca com barra W", "Rosca alternada com halteres", "Rosca martelo", "Rosca Scott com barra", "Rosca concentrada", "Tríceps na polia", "Tríceps na polia com corda", "Tríceps testa com barra W", "Tríceps francês sentado", "Tríceps coice com halter", "Tríceps banco", "Paralelas (tríceps)", "Agachamento com barra", "Agachamento livre (peso do corpo)", "Agachamento goblet", "Agachamento frontal com barra", "Agachamento no Smith", "Agachamento hack na máquina", "Leg press", "Cadeira extensora", "Afundo com halteres", "Agachamento afundo com halteres", "Mesa flexora", "Cadeira flexora", "Stiff com barra", "Levantamento terra romeno", "Elevação pélvica (hip thrust) com barra", "Ponte de glúteo", "Glúteo 4 apoios (coice)", "Coice de glúteo na polia", "Cadeira abdutora", "Cadeira adutora", "Panturrilha em pé na máquina", "Panturrilha sentado na máquina", "Abdominal supra", "Abdominal infra (reverso)", "Prancha", "Prancha lateral", "Elevação de pernas na barra", "Abdominal na polia", "Giro russo", "Escalador (mountain climber)", "Burpee", "Polichinelo", "Pular corda", "Corrida na esteira", "Bicicleta ergométrica", "Elíptico (transport)", "Remo ergômetro"];
  const rank = Object.fromEntries(POP.map((n, i) => [n, i]));
  LIB.forEach((e) => { LIB_BY_ID[e.id] = e; e._q = norm(e.n + " " + e.en + " " + e.g + " " + e.eq); e._p = rank[e.n] ?? 999; });
  LIB.sort((a, b) => a._p - b._p || a.n.localeCompare(b.n, "pt-BR"));
  return LIB;
}
const LIB_GROUPS = ["Peito", "Costas", "Ombros", "Bíceps", "Tríceps", "Quadríceps", "Posterior de coxa", "Glúteos", "Panturrilha", "Abdômen", "Antebraço", "Trapézio", "Lombar", "Adutores", "Abdutores", "Pescoço"];
const LIB_EQ = ["Halteres", "Barra", "Máquina", "Polia", "Peso do corpo", "Kettlebell", "Elástico", "Barra W", "Medicine ball", "Bola suíça", "Rolo de liberação", "Outros"];
const LIB_CAT = ["Musculação", "Alongamento", "Cardio", "Pliometria", "Powerlifting", "Levantamento olímpico", "Strongman"];

function thumbHTML(e, cls = "thumb") {
  if (!e) return `<div class="anim noimg ${cls}">${ICON.dumbbell}</div>`;
  return `<div class="mthumb musc-thumb ${cls}">${muscleFigure(e.g, e.g2, "thumb")}</div>`;
}
function animHTML(e, cls = "") {
  if (!e?.a) return `<div class="anim noimg ${cls}">${ICON.dumbbell}</div>`;
  const [a, s] = e.a, k = s * 2, col = k % 8, row = Math.floor(k / 8);
  const x0 = (col / 7) * 100, x1 = ((col + 1) / 7) * 100, y = (row / 9) * 100;
  const img = `background-image:url(atlas/a${a}.webp)`;
  return `<div class="anim ${cls}" role="img" aria-label="Animação: ${esc(e.n)}"><i class="f0" style="${img};background-position:${x0}% ${y}%"></i><i class="f1" style="${img};background-position:${x1}% ${y}%"></i></div>`;
}

/* ----- Bonequinho com músculos trabalhados ----- */
const BACK_GROUPS = ["Costas", "Trapézio", "Lombar", "Glúteos", "Posterior de coxa", "Tríceps"];
const MUSCLE_KEYS = { "Peito": ["chest"], "Costas": ["upper-back"], "Ombros": ["front-deltoids", "back-deltoids"], "Bíceps": ["biceps"], "Tríceps": ["triceps"], "Antebraço": ["forearm"], "Abdômen": ["abs", "obliques"], "Lombar": ["lower-back"], "Trapézio": ["trapezius"], "Glúteos": ["gluteal"], "Quadríceps": ["quadriceps"], "Posterior de coxa": ["hamstring"], "Adutores": ["adductor"], "Abdutores": ["abductors"], "Panturrilha": ["calves", "left-soleus", "right-soleus"], "Pescoço": ["neck"] };
let FIG_ID = 0;
function muscleFigure(primary, secondary = [], view) {
  const main = new Set(MUSCLE_KEYS[primary] || []), sec = new Set(secondary.flatMap((g) => MUSCLE_KEYS[g] || []));
  const fill = (k) => (main.has(k) ? "#d9382c" : sec.has(k) ? "#ee8f80" : k === "head" ? "#bcc2cb" : "#c7cdd5");
  const id = "mf" + FIG_ID++;
  // camada 1: silhueta contínua (preenche os vãos); camada 2: cada músculo com volume próprio
  const sil = (data) => data.map(([k, polys]) => polys.map((pts) => `<polygon points="${pts}" fill="#b3bac4" stroke="#b3bac4" stroke-width="2.6" stroke-linejoin="round"/>`).join("")).join("");
  const mus = (data) => data.map(([k, polys]) => polys.map((pts) => `<polygon points="${pts}" fill="${fill(k)}" stroke="${fill(k)}" stroke-width=".9" stroke-linejoin="round" filter="url(#${id}m)" class="${main.has(k) ? "mp" : ""}"/>`).join("")).join("");
  const fig = (data, dx) => `<g transform="translate(${dx} 0)"><g filter="url(#${id}s)">${sil(data)}</g>${mus(data)}</g>`;
  const defs = `<defs>
    <filter id="${id}s" x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/><feDiffuseLighting in="b" surfaceScale="2.5" diffuseConstant="1.05" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.1" k2="0" k3="0" k4="0"/></filter>
    <filter id="${id}m" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="b"/><feSpecularLighting in="b" surfaceScale="2.6" specularConstant=".7" specularExponent="16" lighting-color="#fff" result="s"><fePointLight x="-30" y="-50" z="70"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feDiffuseLighting in="b" surfaceScale="2.6" diffuseConstant="1" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.12" k2="0" k3="0" k4="0" result="lit"/><feComposite in="lit" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".45" k4="0"/></filter></defs>`;
  const back = BACK_GROUPS.includes(primary);
  if (view === "thumb") return `<svg class="musc" viewBox="-2 0 104 205" role="img" aria-label="Músculo trabalhado: ${esc(primary)}">${defs}${fig(back ? POSTERIOR : ANTERIOR, 0)}</svg>`;
  return `<svg class="musc" viewBox="-2 0 214 212" role="img" aria-label="Músculo trabalhado: ${esc(primary)}">${defs}${fig(ANTERIOR, 0)}${fig(POSTERIOR, 110)}<text x="50" y="210" text-anchor="middle">Frente</text><text x="160" y="210" text-anchor="middle">Costas</text></svg>`;
}

async function loadExVideos(force = false) {
  if (state.exvideos && !force) return state.exvideos;
  try { state.exvideos = await api("exvideos"); LS.set("rs_exvideos", state.exvideos); } catch { state.exvideos = LS.get("rs_exvideos", {}); }
  return state.exvideos;
}
const ytSearch = (name) => `https://www.youtube.com/results?search_query=${encodeURIComponent("como fazer " + name + " execução correta")}`;

async function exerciseDetailModal(libId, { customVideo = "", name = "" } = {}) {
  await loadLibrary();
  const e = LIB_BY_ID[libId];
  const vids = await loadExVideos();
  const video = customVideo || (e && vids[e.id]) || "";
  const title = e?.n || name;
  const isTrainer = session.role === "trainer";
  openModal(`<div class="row between"><h2 style="margin:0">${esc(title)}</h2><button class="icon-btn" id="x">✕</button></div>
    ${e ? `<div class="row wrap" style="gap:6px;margin:8px 0 12px"><span class="badge orange">${esc(e.g)}</span>${e.g2.map((g) => `<span class="badge">${esc(g)}</span>`).join("")}<span class="badge">${esc(e.eq)}</span>${e.l ? `<span class="badge">${esc(e.l)}</span>` : ""}</div>` : ""}
    ${video ? `<div class="video-wrap">${videoEmbed(video)}</div>` : ""}
    <a class="btn ${video ? "" : "primary"} block xl" style="margin-top:12px" href="${ytSearch(title)}" target="_blank" rel="noopener">${ICON.play} Ver no YouTube</a>
    ${e ? `<div class="musc-panel"><div class="musc-list"><p class="muted small" style="margin:0 0 8px">Músculos trabalhados</p><div class="mrow"><span>${esc(e.g)}</span><i class="bar main"></i><b>P</b></div>${e.g2.map((g) => `<div class="mrow"><span>${esc(g)}</span><i class="bar"></i><b>S</b></div>`).join("")}</div><div class="musc-figs">${muscleFigure(e.g, e.g2)}</div></div>` : ""}
    ${e?.s?.length ? `<h3 style="margin:16px 0 8px">Como fazer</h3><ol class="steps">${e.s.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>` : ""}
    ${isTrainer && e ? `<div class="card tight" style="margin-top:14px"><h3>${vids[e.id] ? "Vídeo do exercício" : "Adicionar vídeo"}</h3><p class="muted small" style="margin:4px 0 8px">O vídeo aparece para todos os seus alunos neste exercício.</p>
      <div class="grid2" style="margin-bottom:8px"><label class="btn primary" style="cursor:pointer">${ICON.plus} <span id="uplbl">Anexar vídeo</span><input type="file" id="vfile" accept="video/*" hidden></label><a class="btn" href="https://www.youtube.com/upload" target="_blank" rel="noopener">${ICON.share} Enviar ao YouTube</a></div>
      <p class="muted small" style="margin:0 0 8px">Pode ser um vídeo seu ou qualquer outro da galeria do celular. Ou cole um link:</p>
      <input class="input" id="vurl" placeholder="https://youtu.be/…" value="${esc((vids[e.id] || "").startsWith("media:") ? "" : vids[e.id] || "")}"><div class="grid2" style="margin-top:8px"><button class="btn primary" id="vsave">Salvar link</button><button class="btn" id="vdel">Remover</button></div></div>` : ""}
    <p class="muted small" style="margin:14px 0 0">${e ? "Descrição: base aberta de exercícios (domínio público)." : ""}</p>`, {
    onMount(m) {
      $("#x", m).onclick = closeModal;
      let view = null;

      const saveV = async (url) => {
        try { state.exvideos = await api(`exvideos/${encodeURIComponent(e.id)}`, { method: "PUT", body: { url } }); LS.set("rs_exvideos", state.exvideos); toast(url ? "Vídeo salvo ✔" : "Vídeo removido"); exerciseDetailModal(libId); }
        catch (err) { toast(err.message, true); }
      };
      if ($("#vsave", m)) $("#vsave", m).onclick = () => saveV($("#vurl", m).value.trim());
      hydrateMedia(m);
      const vf = $("#vfile", m);
      if (vf) vf.onchange = async () => {
        const f = vf.files[0]; if (!f) return;
        const lbl = $("#uplbl", m);
        try { lbl.textContent = "Enviando… 0%"; const ref = await uploadVideo(f, (p) => (lbl.textContent = `Enviando… ${Math.round(p * 100)}%`)); await saveV(ref); }
        catch (err) { toast(err.message, true); lbl.textContent = "Anexar vídeo"; }
      };
      if ($("#vdel", m)) $("#vdel", m).onclick = () => saveV("");
    },
  });
}

function libraryBrowser(root, { onSelect, selectable = false, selected = [] } = {}) {
  const f = { q: "", g: "", eq: "", c: "Musculação" };
  let shown = 40;
  const draw = () => {
    const q = norm(f.q).split(/\s+/).filter(Boolean);
    const list = LIB.filter((e) => (!f.g || e.g === f.g) && (!f.eq || e.eq === f.eq) && (!f.c || e.c === f.c) && q.every((w) => e._q.includes(w)));
    $(".lib-count", root).textContent = `${list.length} exercício(s)`;
    $(".lib-list", root).innerHTML = list.slice(0, shown).map((e) => {
      const on = selected.some((s) => s.id === e.id);
      return `<div class="lib-item" data-id="${esc(e.id)}">${thumbHTML(e, "thumb")}<div class="grow"><b>${esc(e.n)}</b><div class="muted small">${esc(e.g)} · ${esc(e.eq)}</div></div>${selectable ? `<span class="check ${on ? "on" : ""}">${ICON.check}</span>` : ""}</div>`;
    }).join("") + (list.length > shown ? `<button class="btn block" id="more">Mostrar mais (${list.length - shown})</button>` : "") + (!list.length ? `<p class="muted center">Nenhum exercício encontrado.</p>` : "");
    $$(".lib-item", root).forEach((it) => (it.onclick = () => onSelect(LIB_BY_ID[it.dataset.id], it)));
    const mo = $("#more", root); if (mo) mo.onclick = () => { shown += 60; draw(); };
  };
  root.innerHTML = `<input class="input" id="lq" placeholder="Buscar exercício (ex.: supino, agachamento)…">
    <div class="chips" style="margin-top:10px" id="lc">${["", ...LIB_CAT].map((c) => `<button class="chip ${f.c === c ? "active" : ""}" data-v="${esc(c)}">${c || "Todos"}</button>`).join("")}</div>
    <div class="grid2" style="margin-top:10px"><select class="input" id="lg"><option value="">Todos os músculos</option>${LIB_GROUPS.map((g) => `<option>${g}</option>`).join("")}</select>
    <select class="input" id="le"><option value="">Todo equipamento</option>${LIB_EQ.map((g) => `<option>${g}</option>`).join("")}</select></div>
    <p class="muted small lib-count" style="margin:10px 0 6px"></p><div class="lib-list"></div>`;
  $("#lq", root).oninput = (ev) => { f.q = ev.target.value; shown = 40; draw(); };
  $("#lg", root).onchange = (ev) => { f.g = ev.target.value; shown = 40; draw(); };
  $("#le", root).onchange = (ev) => { f.eq = ev.target.value; shown = 40; draw(); };
  $$("#lc .chip", root).forEach((c) => (c.onclick = () => { f.c = c.dataset.v; $$("#lc .chip", root).forEach((x) => x.classList.toggle("active", x === c)); shown = 40; draw(); }));
  draw();
}

async function renderLibraryPage() {
  const tabs = session.role === "trainer" ? TRAINER_TABS : STUDENT_TABS;
  app().innerHTML = shell({ title: "Exercícios", subtitle: "887 exercícios com passo a passo e vídeos", body: `<div id="lib"><p class="muted">Carregando biblioteca…</p></div>`, tabs, active: "exercicios" });
  bindShell();
  try { await loadLibrary(); } catch { $("#lib").innerHTML = `<p class="muted">Não foi possível carregar a biblioteca. Verifique a internet.</p>`; return; }
  loadExVideos();
  libraryBrowser($("#lib"), { onSelect: (e) => exerciseDetailModal(e.id) });
}

async function libraryPicker(parentModal, onPick) {
  const saved = parentModal.innerHTML;
  await loadLibrary();
  const selected = [];
  parentModal.innerHTML = `<div class="row between"><h2 style="margin:0">Escolher exercícios</h2><button class="icon-btn" id="cx">✕</button></div>
    <div id="pk" style="margin-top:12px"></div>
    <button class="btn ghost block" id="custom" style="margin-top:10px">${ICON.plus} Exercício personalizado (digitar nome)</button>
    <button class="btn primary block xl" id="done" style="margin-top:10px;position:sticky;bottom:0">Adicionar (0)</button>`;
  const upd = () => ($("#done", parentModal).textContent = `Adicionar (${selected.length})`);
  libraryBrowser($("#pk", parentModal), {
    selectable: true, selected,
    onSelect: (e, el) => { const i = selected.findIndex((s) => s.id === e.id); if (i >= 0) selected.splice(i, 1); else selected.push(e); $(".check", el).classList.toggle("on", i < 0); upd(); },
  });
  $("#cx", parentModal).onclick = () => { parentModal.innerHTML = saved; onPick([]); };
  $("#custom", parentModal).onclick = () => {
    const n = $("#lq", parentModal).value.trim();
    if (!n) return toast("Digite o nome do exercício na busca e toque aqui de novo.", true);
    selected.push({ id: "", n, g: "" }); upd(); toast(`"${n}" adicionado`);
  };
  $("#done", parentModal).onclick = () => onPick(selected);
}

/* =========================================================
   Start
   ========================================================= */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
if (session.role === "student" && runTracker.restore()) toast("Corrida em andamento recuperada.");
boot();

/* =========================================================
   AVALIAÇÃO FÍSICA + TREINO DE REAÇÃO (estilo SwitchedOn)
   ========================================================= */
// dir: 1 = maior é melhor, -1 = menor é melhor, 0 = neutro
const AV_GROUPS = [
  { title: "Composição corporal", fields: [
    ["weight", "Peso", "kg", 0], ["height", "Altura", "cm", 0], ["bodyFat", "Gordura corporal", "%", -1],
    ["muscleMass", "Massa muscular", "kg", 1], ["visceralFat", "Gordura visceral", "nível", -1], ["restingHR", "FC de repouso", "bpm", -1],
  ] },
  { title: "Perímetros", fields: [
    ["chest", "Tórax", "cm", 0], ["waist", "Cintura", "cm", -1], ["abdomen", "Abdômen", "cm", -1], ["hip", "Quadril", "cm", 0],
    ["armR", "Braço direito", "cm", 1], ["armL", "Braço esquerdo", "cm", 1], ["thighR", "Coxa direita", "cm", 0], ["thighL", "Coxa esquerda", "cm", 0], ["calf", "Panturrilha", "cm", 0],
  ] },
  { title: "Testes físicos", fields: [
    ["pushups", "Flexões (máx.)", "rep", 1], ["situps", "Abdominais em 1 min", "rep", 1], ["squats", "Agachamentos em 1 min", "rep", 1],
    ["plank", "Prancha", "s", 1], ["flex", "Sentar e alcançar", "cm", 1], ["cooper", "Teste de Cooper (12 min)", "m", 1], ["reactionMs", "Tempo de reação", "ms", -1],
  ] },
];
const AV_FIELDS = AV_GROUPS.flatMap((g) => g.fields);
const AV_DERIVED = [["imc", "IMC", "", -1], ["rcq", "Cintura/quadril", "", -1]];
const avDef = (k) => [...AV_FIELDS, ...AV_DERIVED].find((f) => f[0] === k);
function avMeasures(a) {
  const m = { ...(a.measures || {}) };
  if (m.weight && m.height) m.imc = Math.round((m.weight / Math.pow(m.height / 100, 2)) * 10) / 10;
  if (m.waist && m.hip) m.rcq = Math.round((m.waist / m.hip) * 100) / 100;
  return m;
}
function imcLabel(v) { return v < 18.5 ? "abaixo do peso" : v < 25 ? "peso normal" : v < 30 ? "sobrepeso" : "obesidade"; }
function deltaHTML(k, from, to) {
  if (from == null || to == null || from === to) return `<span class="muted small">=</span>`;
  const d = to - from, dir = avDef(k)?.[3] ?? 0;
  const good = dir === 0 ? null : (d > 0) === (dir > 0);
  const col = good == null ? "var(--muted)" : good ? "#7fd14a" : "#ff6b5b";
  return `<span class="small" style="color:${col};font-weight:700">${d > 0 ? "▲ +" : "▼ "}${fmtNum(d, 1)}</span>`;
}

function avChart(points, unit) {
  if (points.length < 2) return `<p class="muted small" style="margin:6px 0">Com 2 ou mais avaliações aparece o gráfico de evolução.${points[0] ? ` Valor atual: <b>${fmtNum(points[0].v, 1)} ${unit}</b>.` : ""}</p>`;
  const W = 320, H = 170, px = 34, py = 20;
  const vs = points.map((p) => p.v), min = Math.min(...vs), max = Math.max(...vs), span = max - min || 1;
  const X = (i) => px + (i * (W - px - 14)) / (points.length - 1);
  const Y = (v) => H - py - ((v - min) / span) * (H - py * 2 - 14);
  const d = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
  const area = `${d} L${X(points.length - 1).toFixed(1)},${H - py} L${X(0).toFixed(1)},${H - py} Z`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução">
    <defs><linearGradient id="avg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6fae3f" stop-opacity=".35"/><stop offset="1" stop-color="#6fae3f" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#avg)"/>
    <path d="${d}" fill="none" stroke="#6fae3f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4.5" fill="#94cc63"/><text x="${X(i)}" y="${Y(p.v) - 9}" text-anchor="middle" style="fill:#e5e7eb;font-weight:700">${fmtNum(p.v, 1)}</text>`).join("")}
    <text x="${X(0)}" y="${H - 3}" text-anchor="start">${fmtDate(points[0].date)}</text><text x="${X(points.length - 1)}" y="${H - 3}" text-anchor="end">${fmtDate(points[points.length - 1].date)}</text>
  </svg>`;
}

function evolutionHTML(assess, reacts, { trainer = false } = {}) {
  const list = [...assess].sort((a, b) => a.date - b.date);
  const first = list[0], last = list[list.length - 1], prev = list[list.length - 2];
  const fm = first ? avMeasures(first) : {}, lm = last ? avMeasures(last) : {}, pm = prev ? avMeasures(prev) : {};
  const keys = [...AV_FIELDS, ...AV_DERIVED].map((f) => f[0]).filter((k) => list.some((a) => avMeasures(a)[k] != null));
  const highlight = ["weight", "bodyFat", "muscleMass", "waist", "imc", "pushups"].filter((k) => lm[k] != null).slice(0, 4);
  const rx = [...reacts].sort((a, b) => a.date - b.date);
  const tests = rx.filter((r) => r.mode === "teste" && r.avgMs);
  const bestReact = tests.length ? Math.min(...tests.map((r) => r.bestMs || r.avgMs)) : null;
  let html = "";
  if (!list.length) {
    html += `<div class="card center"><p style="font-size:2rem;margin:0">📋</p><h3 style="margin:6px 0">Nenhuma avaliação ainda</h3><p class="muted small">${trainer ? "Toque em “Nova avaliação” para registrar a primeira." : "Quando seu personal fizer sua avaliação física, sua evolução aparece aqui."}</p></div>`;
  } else {
    html += `<div class="card accent"><div class="row between"><div><p class="muted small" style="margin:0">Última avaliação</p><h3 style="margin:2px 0">${fmtDateLong(last.date)}</h3></div><span class="badge">${list.length} ${list.length > 1 ? "avaliações" : "avaliação"}</span></div>
      ${highlight.length ? `<div class="av-hl">${highlight.map((k) => { const d = avDef(k); return `<div class="av-box"><span class="muted small">${d[1]}</span><b>${fmtNum(lm[k], 1)}<small> ${d[2]}</small></b>${list.length > 1 ? deltaHTML(k, fm[k], lm[k]) + `<span class="muted" style="font-size:.66rem">desde o início</span>` : ""}</div>`; }).join("")}</div>` : ""}
      ${lm.imc ? `<p class="small" style="margin:10px 0 0">IMC <b>${fmtNum(lm.imc, 1)}</b> · <span class="muted">${imcLabel(lm.imc)}</span></p>` : ""}
      ${last.goals ? `<p class="small" style="margin:8px 0 0">🎯 <b>Meta:</b> ${esc(last.goals)}</p>` : ""}
      ${last.notes ? `<p class="small muted" style="margin:6px 0 0">📝 ${esc(last.notes)}</p>` : ""}</div>`;
    html += `<div class="section-title"><h2>Gráfico de evolução</h2></div>
      <div class="card tight"><select class="input" id="avsel">${keys.map((k) => { const d = avDef(k); return `<option value="${k}">${d[1]}${d[2] ? ` (${d[2]})` : ""}</option>`; }).join("")}</select><div id="avchart" style="margin-top:10px"></div></div>`;
    html += `<div class="section-title"><h2>Comparativo</h2></div>
      <div class="card tight"><table class="av-table"><thead><tr><th></th><th>Início<br><span class="muted">${fmtDate(first.date)}</span></th>${prev && prev !== first ? `<th>Anterior<br><span class="muted">${fmtDate(prev.date)}</span></th>` : ""}<th>Atual<br><span class="muted">${fmtDate(last.date)}</span></th><th>Evolução</th></tr></thead><tbody>
      ${keys.map((k) => { const d = avDef(k); return `<tr><td>${d[1]}${d[2] ? ` <span class="muted">${d[2]}</span>` : ""}</td><td>${fm[k] != null ? fmtNum(fm[k], 1) : "—"}</td>${prev && prev !== first ? `<td>${pm[k] != null ? fmtNum(pm[k], 1) : "—"}</td>` : ""}<td><b>${lm[k] != null ? fmtNum(lm[k], 1) : "—"}</b></td><td>${list.length > 1 ? deltaHTML(k, fm[k], lm[k]) : "—"}</td></tr>`; }).join("")}
      </tbody></table></div>`;
  }
  html += `<div class="section-title"><h2>⚡ Treino de reação</h2></div>
    <div class="card"><p class="muted small" style="margin:0 0 10px">Estímulos visuais na tela para treinar velocidade de reação, agilidade e foco. Use sozinho ou com cones.</p>
      <button class="btn primary block" id="reactgo">${ICON.play} Abrir treino de reação</button>
      ${rx.length ? `<div class="stats" style="margin-top:12px"><div class="stat"><b>${bestReact ? bestReact + " ms" : "—"}</b><span>melhor reação</span></div><div class="stat"><b>${tests.length ? tests[tests.length - 1].avgMs + " ms" : "—"}</b><span>último teste</span></div><div class="stat"><b>${rx.length}</b><span>sessões</span></div></div>
        ${tests.length >= 2 ? `<p class="muted small" style="margin:12px 0 4px">Tempo médio de reação (quanto menor, melhor)</p>${avChart(tests.slice(-12).map((r) => ({ date: r.date, v: r.avgMs })), "ms")}` : ""}
        <div class="list" style="margin-top:10px">${rx.slice(-6).reverse().map((r) => `<div class="pr-row"><div class="grow"><b>${esc(REACT_NAMES[r.mode] || "Treino")}</b><div class="muted small">${fmtDateLong(r.date)}${r.byTrainer ? " · com o personal" : ""}</div></div><b style="color:var(--orange)">${r.mode === "drill" ? `${r.stimuli || 0} estímulos` : r.mode === "alvos" ? `${r.hits || 0} acertos · ${r.avgMs || "—"} ms` : `${r.avgMs || "—"} ms`}</b></div>`).join("")}</div>` : ""}
    </div>`;
  if (list.length) {
    html += `<div class="section-title"><h2>Histórico de avaliações</h2></div><div class="list">${[...list].reverse().map((a) => {
      const m = avMeasures(a);
      const n = Object.keys(m).filter((k) => avDef(k)).length;
      return `<div class="card tight click" data-av="${esc(a._key || a.id)}"><div class="row between"><div><b>${fmtDateLong(a.date)}</b><div class="muted small">${n} medidas${m.weight ? ` · ${fmtNum(m.weight, 1)} kg` : ""}${m.bodyFat ? ` · ${fmtNum(m.bodyFat, 1)}% gordura` : ""}</div></div><span class="muted">›</span></div></div>`;
    }).join("")}</div>`;
  }
  return html;
}

function bindEvolution(root, assess, { onReactSaved, trainer, onEdit } = {}) {
  const sel = $("#avsel", root);
  if (sel) {
    const draw = () => {
      const k = sel.value, d = avDef(k);
      const pts = [...assess].sort((a, b) => a.date - b.date).map((a) => ({ date: a.date, v: avMeasures(a)[k] })).filter((p) => p.v != null);
      $("#avchart", root).innerHTML = avChart(pts, d[2]);
    };
    sel.onchange = draw; draw();
  }
  $("#reactgo", root).onclick = () => openReaction({ onSaved: onReactSaved, trainer });
  $$("[data-av]", root).forEach((el) => (el.onclick = () => {
    const a = assess.find((x) => (x._key || x.id) === el.dataset.av);
    if (a) assessmentDetail(a, { trainer, onEdit });
  }));
}

function assessmentDetail(a, { trainer, onEdit } = {}) {
  const m = avMeasures(a);
  openModal(`<div class="row between"><h2 style="margin:0">Avaliação</h2><button class="icon-btn" data-x>✕</button></div><p class="muted">${fmtDateLong(a.date)} · ${new Date(a.date).getFullYear()}</p>
    ${AV_GROUPS.map((g) => { const fs = g.fields.filter((f) => m[f[0]] != null); return fs.length ? `<h3 style="margin:14px 0 6px">${g.title}</h3>${fs.map((f) => `<div class="pr-row"><span class="grow">${f[1]}</span><b>${fmtNum(m[f[0]], 1)} ${f[2]}</b></div>`).join("")}` : ""; }).join("")}
    ${m.imc ? `<div class="pr-row"><span class="grow">IMC</span><b>${fmtNum(m.imc, 1)} · ${imcLabel(m.imc)}</b></div>` : ""}
    ${m.rcq ? `<div class="pr-row"><span class="grow">Relação cintura/quadril</span><b>${fmtNum(m.rcq, 2)}</b></div>` : ""}
    ${a.goals ? `<p style="margin-top:12px">🎯 <b>Meta:</b> ${esc(a.goals)}</p>` : ""}${a.notes ? `<p class="muted">📝 ${esc(a.notes)}</p>` : ""}
    ${trainer ? `<div class="grid2" style="margin-top:16px"><button class="btn" data-ed>${ICON.edit} Editar</button><button class="btn danger" data-del>${ICON.trash} Excluir</button></div>` : ""}`, {
    onMount(md) {
      $("[data-x]", md).onclick = closeModal;
      if (trainer) {
        $("[data-ed]", md).onclick = () => { closeModal(); onEdit && onEdit(a); };
        $("[data-del]", md).onclick = () => { closeModal(); onEdit && onEdit(a, true); };
      }
    },
  });
}

function assessmentForm(a, { lastReact, onSave }) {
  const m = a?.measures || {};
  const d = new Date(a?.date || Date.now());
  const dstr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  openModal(`<div class="row between"><h2 style="margin:0">${a ? "Editar avaliação" : "Nova avaliação"}</h2><button class="icon-btn" data-x>✕</button></div>
    <form class="stack" id="avf" style="margin-top:12px">
      <label class="field"><span>Data</span><input class="input" type="date" name="date" value="${dstr}"></label>
      ${AV_GROUPS.map((g) => `<h3 style="margin:10px 0 0">${g.title}</h3><div class="grid2">${g.fields.map((f) => `<label class="field"><span>${f[1]} <span class="muted">(${f[2]})</span></span><input class="input" name="m_${f[0]}" inputmode="decimal" value="${m[f[0]] ?? (f[0] === "reactionMs" && !a && lastReact ? lastReact : "")}" placeholder="—"></label>`).join("")}</div>`).join("")}
      <label class="field"><span>Meta / objetivo</span><input class="input" name="goals" maxlength="600" value="${esc(a?.goals || "")}" placeholder="Ex.: reduzir 3% de gordura em 90 dias"></label>
      <label class="field"><span>Observações</span><textarea class="input" name="notes" rows="3" maxlength="2000">${esc(a?.notes || "")}</textarea></label>
      <p class="muted small" style="margin:0">Preencha só o que você mediu. IMC e cintura/quadril são calculados sozinhos.</p>
      <button class="btn primary block">Salvar avaliação</button>
    </form>`, {
    dismissable: false,
    onMount(md) {
      $("[data-x]", md).onclick = closeModal;
      $("#avf", md).onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const measures = {};
        AV_FIELDS.forEach((f) => { const v = parseNum(fd.get("m_" + f[0])); if (v != null) measures[f[0]] = v; });
        if (!Object.keys(measures).length) return toast("Preencha pelo menos uma medida.", true);
        const [y, mo, da] = String(fd.get("date") || "").split("-").map(Number);
        const date = y ? new Date(y, mo - 1, da, 12).getTime() : Date.now();
        const btn = $("button.primary", md); btn.disabled = true;
        try { await onSave({ date, measures, goals: fd.get("goals"), notes: fd.get("notes") }); closeModal(); toast("Avaliação salva ✔"); }
        catch (err) { btn.disabled = false; toast(err.message, true); }
      };
    },
  });
}

/* ----- aluno: aba Avaliação ----- */
async function renderStudentAssessment() {
  const draw = () => {
    const body = `<div id="evo">${evolutionHTML(state.assess || [], state.reacts || [])}</div>`;
    app().innerHTML = shell({ title: "Minha avaliação", subtitle: "Medidas, testes e evolução", body, tabs: STUDENT_TABS, active: "avaliacao" });
    bindShell();
    bindEvolution($("#evo"), state.assess || [], { onReactSaved: (r) => { state.reacts = [...(state.reacts || []), r]; LS.set("rs_reacts", state.reacts); if (route()[0] === "avaliacao") draw(); } });
  };
  draw();
  try {
    const [a, r] = await Promise.all([api("my/assessments"), api("my/reaction")]);
    state.assess = a; state.reacts = r; LS.set("rs_assess", a); LS.set("rs_reacts", r);
    if (route()[0] === "avaliacao" && !document.querySelector(".react-overlay")) draw();
  } catch {}
}

/* ----- personal: aba Avaliação do aluno ----- */
async function trainerAssessTab(box, sid, bundle) {
  box.innerHTML = `<p class="muted">Carregando avaliações…</p>`;
  const q = { studentId: sid };
  try {
    if (!bundle.assess || !bundle.reacts) {
      const [a, r] = await Promise.all([api("my/assessments", { query: q }), api("my/reaction", { query: q })]);
      bundle.assess = a; bundle.reacts = r;
    }
  } catch (e) { box.innerHTML = `<p class="muted">${esc(e.message)}</p>`; return; }
  const redraw = () => trainerAssessTab(box, sid, bundle);
  const lastTest = [...bundle.reacts].filter((r) => r.mode === "teste" && r.avgMs).sort((a, b) => b.date - a.date)[0];
  const edit = async (a, del) => {
    if (del) {
      if (!(await confirmDialog("Excluir avaliação?", "Essa avaliação será apagada para sempre.", "Excluir", true))) return;
      try { await api(`my/assessments/${encodeURIComponent((a._key || "").split("/").pop() || a.id)}`, { method: "DELETE", query: q }); bundle.assess = null; redraw(); toast("Avaliação excluída."); } catch (e) { toast(e.message, true); }
      return;
    }
    assessmentForm(a, { lastReact: lastTest?.avgMs, onSave: async (body) => {
      const key = a ? ((a._key || "").split("/").pop() || a.id) : "";
      await api(`my/assessments${key ? "/" + encodeURIComponent(key) : ""}`, { method: key ? "PUT" : "POST", body, query: q });
      bundle.assess = null; redraw();
    } });
  };
  box.innerHTML = `<button class="btn primary block" id="newav">${ICON.plus} Nova avaliação</button><div id="evo" style="margin-top:12px">${evolutionHTML(bundle.assess, bundle.reacts, { trainer: true })}</div>`;
  $("#newav").onclick = () => edit(null);
  bindEvolution($("#evo"), bundle.assess, { trainer: sid, onEdit: edit, onReactSaved: (r) => { bundle.reacts.push(r); redraw(); } });
}

/* ----- Treino de reação ----- */
const REACT_NAMES = { teste: "Teste de reação", alvos: "Alvos (toque rápido)", drill: "Estímulos para drills" };
const REACT_COLORS = [["Verde", "#3ccf4e"], ["Vermelho", "#ff3b30"], ["Azul", "#2f7bff"], ["Amarelo", "#ffd60a"]];
function beep(freq = 1000, dur = 0.12) {
  try { unlockAudio(); const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = "sine"; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur + 0.02); } catch {}
}
const rnd = (a, b) => a + Math.random() * (b - a);

function openReaction({ onSaved, trainer } = {}) {
  const ov = document.createElement("div");
  ov.className = "react-overlay";
  document.body.appendChild(ov);
  let timers = [], wakeLock = null;
  const clearT = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const close = () => { clearT(); try { wakeLock && wakeLock.release(); } catch {} ov.remove(); };
  const keepAwake = async () => { try { wakeLock = await navigator.wakeLock?.request("screen"); } catch {} };
  const save = async (body) => {
    const r = { date: Date.now(), ...body };
    try {
      const saved = await api("my/reaction", { method: "POST", body: r, query: trainer ? { studentId: trainer } : undefined });
      onSaved && onSaved(saved); toast("Resultado salvo ✔");
    } catch (e) {
      if (e.status === 0 && !trainer) { outbox.add({ path: "my/reaction", body: r }); onSaved && onSaved({ ...r, _pending: true }); toast("Sem internet: resultado salvo no celular."); }
      else toast(e.message, true);
    }
  };

  const menu = () => {
    clearT();
    ov.innerHTML = `<div class="react-menu"><div class="row between"><h2 style="margin:0">⚡ Treino de reação</h2><button class="icon-btn" data-close>✕</button></div>
      <p class="muted small">Escolha um modo. Deixe o celular apoiado ou na mão do aluno.</p>
      <button class="card click react-opt" data-m="teste"><b>⏱️ Teste de reação</b><span class="muted small">10 tentativas: espere a tela ficar verde e toque o mais rápido possível. Mede o tempo em milissegundos — ótimo para a avaliação.</span></button>
      <button class="card click react-opt" data-m="alvos"><b>🎯 Alvos</b><span class="muted small">As luzes acendem em lugares aleatórios. Toque só na que acender, o mais rápido que puder, durante 30 segundos.</span></button>
      <button class="card click react-opt" data-m="drill"><b>🔀 Estímulos para drills</b><span class="muted small">Cores, setas ou números aparecem em tela cheia com bipe. Combine cada estímulo com um cone ou movimento (ex.: verde = direita).</span></button>
    </div>`;
    $("[data-close]", ov).onclick = close;
    $$("[data-m]", ov).forEach((b) => (b.onclick = () => ({ teste: modeTest, alvos: modeTargets, drill: drillSetup })[b.dataset.m]()));
  };

  const finish = (title, lines, body) => {
    clearT();
    ov.innerHTML = `<div class="react-menu center"><p style="font-size:2.6rem;margin:0">🏁</p><h2>${title}</h2>${lines}
      <div class="grid2" style="margin-top:18px"><button class="btn" data-menu>Outro modo</button><button class="btn primary" data-again>Repetir</button></div>
      <button class="btn block" data-close style="margin-top:10px">Fechar</button></div>`;
    $("[data-menu]", ov).onclick = menu;
    $("[data-close]", ov).onclick = close;
    $("[data-again]", ov).onclick = body.again;
    save(body.result);
  };

  // 1) teste simples
  function modeTest() {
    keepAwake();
    const N = 10, times = []; let falseStarts = 0, state2 = "idle", t0 = 0;
    ov.innerHTML = `<div class="react-pad" id="pad"><div class="react-msg"></div><button class="react-quit" data-menu>✕</button></div>`;
    const pad = $("#pad", ov), msg = $(".react-msg", ov);
    $("[data-menu]", ov).onclick = (e) => { e.stopPropagation(); menu(); };
    const next = () => {
      if (times.length >= N) {
        const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length), best = Math.round(Math.min(...times));
        return finish("Teste concluído", `<div class="stats"><div class="stat"><b>${avg} ms</b><span>média</span></div><div class="stat"><b>${best} ms</b><span>melhor</span></div><div class="stat"><b>${falseStarts}</b><span>queimadas</span></div></div><p class="muted small">${avg < 250 ? "Excelente reação! 🔥" : avg < 320 ? "Boa reação 👍" : "Dá para melhorar com treino 💪"}</p>`, { again: modeTest, result: { mode: "teste", avgMs: avg, bestMs: best, hits: N, falseStarts } });
      }
      state2 = "wait"; pad.style.background = "#7a1d1d"; msg.innerHTML = `<b>Espere o verde…</b><span>${times.length + 1} de ${N}</span>`;
      later(() => { state2 = "go"; pad.style.background = "#1f9d3a"; msg.innerHTML = `<b>TOQUE!</b>`; t0 = performance.now(); beep(1200, 0.08); }, rnd(1300, 3800));
    };
    pad.addEventListener("pointerdown", (e) => {
      if (e.target.closest("[data-menu]")) return;
      if (state2 === "go") { const dt = performance.now() - t0; times.push(dt); state2 = "show"; pad.style.background = "#1b2130"; msg.innerHTML = `<b>${Math.round(dt)} ms</b><span>toque para continuar</span>`; if (navigator.vibrate) navigator.vibrate(30); }
      else if (state2 === "wait") { clearT(); falseStarts++; state2 = "show"; pad.style.background = "#4a3a10"; msg.innerHTML = `<b>Cedo demais!</b><span>toque para tentar de novo</span>`; if (navigator.vibrate) navigator.vibrate([80, 60, 80]); }
      else if (state2 === "show" || state2 === "idle") next();
    });
    msg.innerHTML = `<b>Teste de reação</b><span>Toque na tela para começar</span>`; pad.style.background = "#1b2130";
  }

  // 2) alvos estilo SwitchedOn
  function modeTargets() {
    keepAwake();
    const DUR = 30, cells = 9; let hits = 0, misses = 0, times = [], lit = -1, t0 = 0, end = 0, running = false;
    ov.innerHTML = `<div class="react-targets"><div class="row between react-hud"><b id="tm">${DUR}s</b><b id="sc">0 acertos</b><button class="react-quit static" data-menu>✕</button></div>
      <div class="pods">${Array.from({ length: cells }, (_, i) => `<button class="pod" data-i="${i}"></button>`).join("")}</div>
      <div class="react-cta" id="cta"><b>🎯 Alvos</b><span>Toque na luz que acender. Toque aqui para começar.</span></div></div>`;
    $("[data-menu]", ov).onclick = menu;
    const pods = $$(".pod", ov);
    const light = () => {
      pods.forEach((p) => (p.style.background = ""));
      let i; do { i = Math.floor(Math.random() * cells); } while (i === lit);
      lit = -1;
      later(() => { lit = i; const c = REACT_COLORS[Math.floor(Math.random() * 4)][1]; pods[i].style.background = c; pods[i].style.boxShadow = `0 0 28px ${c}`; t0 = performance.now(); beep(900, 0.05); }, rnd(250, 900));
    };
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      $("#tm", ov).textContent = left + "s";
      if (left <= 0) {
        running = false;
        const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;
        return finish("Fim dos alvos", `<div class="stats"><div class="stat"><b>${hits}</b><span>acertos</span></div><div class="stat"><b>${avg ?? "—"} ms</b><span>reação média</span></div><div class="stat"><b>${misses}</b><span>erros</span></div></div>`, { again: modeTargets, result: { mode: "alvos", hits, misses, avgMs: avg, bestMs: times.length ? Math.round(Math.min(...times)) : null, durationSec: DUR } });
      }
      later(tick, 200);
    };
    $("#cta", ov).onclick = () => { $("#cta", ov).remove(); running = true; end = performance.now() + DUR * 1000; tick(); light(); };
    pods.forEach((p, i) => p.addEventListener("pointerdown", () => {
      if (!running) return;
      if (i === lit) { times.push(performance.now() - t0); hits++; p.style.boxShadow = ""; if (navigator.vibrate) navigator.vibrate(20); $("#sc", ov).textContent = `${hits} acertos`; light(); }
      else { misses++; p.classList.add("miss"); setTimeout(() => p.classList.remove("miss"), 200); }
    }));
  }

  // 3) estímulos para drills com cones
  function drillSetup() {
    const cfg = LS.get("rs_drill", { type: "cores", min: 1.5, max: 3, dur: 60, n: 4 });
    ov.innerHTML = `<div class="react-menu"><div class="row between"><h2 style="margin:0">🔀 Estímulos</h2><button class="icon-btn" data-menu>←</button></div>
      <form class="stack" id="df" style="margin-top:12px">
        <label class="field"><span>Tipo de estímulo</span><select class="input" name="type">${[["cores", "Cores"], ["setas", "Setas (direções)"], ["numeros", "Números"], ["misto", "Misto"]].map(([v, l]) => `<option value="${v}" ${cfg.type === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field"><span>Quantas opções (cores/números/cones)</span><select class="input" name="n">${[2, 3, 4].map((v) => `<option ${cfg.n == v ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <div class="grid2"><label class="field"><span>Intervalo mín. (s)</span><input class="input" name="min" inputmode="decimal" value="${cfg.min}"></label><label class="field"><span>Intervalo máx. (s)</span><input class="input" name="max" inputmode="decimal" value="${cfg.max}"></label></div>
        <label class="field"><span>Duração</span><select class="input" name="dur">${[[30, "30 s"], [45, "45 s"], [60, "1 min"], [90, "1 min 30"], [120, "2 min"], [180, "3 min"]].map(([v, l]) => `<option value="${v}" ${cfg.dur == v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <p class="muted small" style="margin:0">Dica: espalhe cones com as mesmas cores (ou números) e combine uma regra, como “seta = lado do movimento”.</p>
        <button class="btn primary block">${ICON.play} Começar</button></form></div>`;
    $("[data-menu]", ov).onclick = menu;
    $("#df", ov).onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const c = { type: fd.get("type"), n: +fd.get("n"), min: Math.max(0.5, parseNum(fd.get("min")) || 1.5), max: Math.max(0.6, parseNum(fd.get("max")) || 3), dur: +fd.get("dur") };
      if (c.max < c.min) c.max = c.min;
      LS.set("rs_drill", c); runDrill(c);
    };
  }
  function runDrill(c) {
    keepAwake();
    const ARROWS = ["←", "→", "↑", "↓"];
    let count = 0, end = 0, stopped = false;
    ov.innerHTML = `<div class="react-pad" id="pad"><div class="react-msg"></div><div class="react-hud bottom"><b id="tm"></b><b id="ct">0</b></div><button class="react-quit" data-stop>✕</button></div>`;
    const pad = $("#pad", ov), msg = $(".react-msg", ov);
    const done = () => { stopped = true; finish("Drill concluído", `<div class="stats"><div class="stat"><b>${count}</b><span>estímulos</span></div><div class="stat"><b>${Math.round((c.dur - Math.max(0, (end - performance.now()) / 1000)))} s</b><span>duração</span></div></div>`, { again: () => runDrill(c), result: { mode: "drill", drill: c.type, stimuli: count, durationSec: c.dur } }); };
    $("[data-stop]", ov).onclick = done;
    const show = () => {
      if (stopped) return;
      if (performance.now() >= end) return done();
      const type = c.type === "misto" ? ["cores", "setas", "numeros"][Math.floor(Math.random() * 3)] : c.type;
      const k = Math.floor(Math.random() * c.n);
      if (type === "cores") { pad.style.background = REACT_COLORS[k][1]; msg.innerHTML = `<b class="huge">${REACT_COLORS[k][0]}</b>`; }
      else if (type === "setas") { pad.style.background = "#11151c"; msg.innerHTML = `<b class="huge arrow">${ARROWS[k]}</b>`; }
      else { pad.style.background = "#11151c"; msg.innerHTML = `<b class="huge">${k + 1}</b>`; }
      count++; $("#ct", ov).textContent = count; beep(700 + k * 180, 0.12); if (navigator.vibrate) navigator.vibrate(40);
      later(() => { pad.style.background = "#0b0d11"; msg.innerHTML = ""; }, Math.min(900, c.min * 700));
      later(show, rnd(c.min, c.max) * 1000);
    };
    const tick = () => { if (stopped) return; $("#tm", ov).textContent = Math.max(0, Math.ceil((end - performance.now()) / 1000)) + "s"; later(tick, 250); };
    let n = 3; pad.style.background = "#0b0d11";
    const countdown = () => { if (stopped) return; if (n === 0) { end = performance.now() + c.dur * 1000; tick(); show(); return; } msg.innerHTML = `<b class="huge">${n}</b><span>prepare-se</span>`; beep(500, 0.1); n--; later(countdown, 1000); };
    countdown();
  }

  menu();
}
