import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Um único "banco" em Netlify Blobs, sempre com leitura forte (o dado salvo aparece na hora).
const store = () => getStore({ name: "personal-app", consistency: "strong" });

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const err = (msg: string, status = 400) => json({ error: msg }, status);

const newId = (n = 10) => randomBytes(16).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, n);
const tsKey = () => String(Date.now()).padStart(15, "0") + "-" + newId(6);
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from(randomBytes(6), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}
function checkPassword(password: string, salt: string, hash: string) {
  const a = Buffer.from(scryptSync(password, salt, 64).toString("hex"));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Session = { role: "trainer" | "student"; studentId?: string; created: number };

async function getSession(req: Request): Promise<Session | null> {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || token.length < 20) return null;
  const st = store();
  const s = (await st.get(`sessions/${token}`, { type: "json" })) as Session | null;
  if (!s) return null;
  // código novo ou senha nova derrubam as sessões abertas antes da troca
  const owner = (await st.get(s.role === "trainer" ? "config/trainer" : `students/${s.studentId}`, { type: "json" })) as any;
  if (!owner || (owner.validFrom && s.created < owner.validFrom)) {
    await st.delete(`sessions/${token}`);
    return null;
  }
  return s;
}

// ---------- limite de tentativas ----------
// Cada tentativa é gravada antes de conferir a senha; assim, tentativas simultâneas também contam.
const LIMIT_WINDOW = 15 * 60 * 1000;
const LIMIT_MSG = "Muitas tentativas. Espere 15 minutos e tente de novo.";
function attemptPrefix(kind: string, context: Context) {
  const ip = context?.ip || "desconhecido";
  const net = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  return `attempts/${kind}/${createHash("sha256").update(net).digest("hex").slice(0, 24)}/`;
}
async function allowAttempt(prefix: string, max: number) {
  const st = store();
  const mine = prefix + tsKey();
  await st.set(mine, "1");
  const { blobs } = await st.list({ prefix });
  const since = Date.now() - LIMIT_WINDOW;
  const isOld = (k: string) => Number(k.slice(prefix.length).split("-")[0]) < since;
  await Promise.all(blobs.filter((b) => isOld(b.key)).map((b) => st.delete(b.key)));
  if (blobs.filter((b) => !isOld(b.key)).length <= max) return true;
  await st.delete(mine); // já bloqueado: não estende o bloqueio
  return false;
}
async function clearAttempts(prefix: string) {
  const { blobs } = await store().list({ prefix });
  await Promise.all(blobs.map((b) => store().delete(b.key)));
}

// ---------- senha e recuperação ----------
const MIN_PASSWORD = 8;
const PASSWORD_MSG = `A senha nova precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
const normCode = (v: unknown) => clampStr(v, 40).toUpperCase().replace(/[^A-Z0-9]/g, "");
function newRecovery() {
  const raw = Array.from(randomBytes(16), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
  return { code: raw.match(/.{4}/g)!.join("-"), stored: hashPassword(raw) };
}

async function createSession(s: Omit<Session, "created">) {
  const token = randomBytes(32).toString("hex");
  await store().setJSON(`sessions/${token}`, { ...s, created: Date.now() });
  return token;
}

async function listJSON(prefix: string, limit = 200, withKey = false) {
  const st = store();
  const { blobs } = await st.list({ prefix });
  const last = (k: string) => k.slice(k.lastIndexOf("/") + 1);
  const keys = blobs
    .map((b) => b.key)
    .sort((a, b) => (last(a) < last(b) ? 1 : last(a) > last(b) ? -1 : 0))
    .slice(0, limit);
  const items = await Promise.all(
    keys.map(async (k) => {
      const v = (await st.get(k, { type: "json" })) as any;
      return v && withKey ? { ...v, _key: k } : v;
    })
  );
  return items.filter(Boolean);
}

async function readBody(req: Request) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

const clampStr = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, min = 0, max = 1e7) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
};

const DEFAULT_FAQ = [
  { q: "Quanto tempo devo descansar entre as séries?", a: "Siga o tempo indicado em cada exercício. O cronômetro de descanso começa sozinho quando você marca a série como feita." },
  { q: "Senti dor durante o exercício. O que faço?", a: "Pare o exercício. Dor aguda ou fora do normal não é cansaço muscular. Me mande uma mensagem pela aba Dúvidas descrevendo onde e como foi." },
  { q: "Posso trocar a ordem dos exercícios?", a: "Se o aparelho estiver ocupado, pode trocar a ordem dentro do mesmo treino. Evite pular exercícios." },
  { q: "Como aumento a carga?", a: "Quando você fizer todas as repetições com boa técnica e sobrar fôlego, aumente um pouco na próxima vez e anote no app." },
  { q: "O GPS da corrida não está marcando direito.", a: "Permita o acesso à localização, comece em local aberto e mantenha o app aberto com a tela ligada durante a corrida." },
];

// ---------- normalizadores ----------
function cleanWorkouts(list: any): any[] {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 30).map((w) => ({
    id: clampStr(w?.id, 40) || newId(),
    name: clampStr(w?.name, 80) || "Treino",
    notes: clampStr(w?.notes, 600),
    exercises: (Array.isArray(w?.exercises) ? w.exercises : []).slice(0, 40).map((e: any) => ({
      id: clampStr(e?.id, 40) || newId(),
      lib: clampStr(e?.lib, 80),
      name: clampStr(e?.name, 100) || "Exercício",
      group: clampStr(e?.group, 40),
      sets: num(e?.sets, 1, 20) ?? 3,
      reps: clampStr(String(e?.reps ?? "10"), 20) || "10",
      rest: num(e?.rest, 0, 900) ?? 60,
      load: clampStr(String(e?.load ?? ""), 20),
      video: clampStr(e?.video, 400),
      notes: clampStr(e?.notes, 400),
    })),
  }));
}

function cleanRunPlans(list: any): any[] {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 40).map((p) => ({
    id: clampStr(p?.id, 40) || newId(),
    title: clampStr(p?.title, 100) || "Corrida",
    description: clampStr(p?.description, 600),
    targetKm: num(p?.targetKm, 0, 200),
    created: num(p?.created, 0, 1e14) ?? Date.now(),
  }));
}

function publicStudent(s: any) {
  return { id: s.id, name: s.name, phone: s.phone, weight: s.weight ?? null, code: s.code, created: s.created };
}

// ---------- handler ----------
export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  const method = req.method;
  const st = store();

  try {
    // ---- públicos ----
    if (parts[0] === "status" && method === "GET") {
      const t = await st.get("config/trainer", { type: "json" });
      return json({ setup: !!t, trainerName: (t as any)?.name || null });
    }

    if (parts[0] === "setup" && method === "POST") {
      const b = await readBody(req);
      const name = clampStr(b.name, 80);
      const password = typeof b.password === "string" ? b.password : "";
      if (!name || password.length < MIN_PASSWORD) return err(`Informe seu nome e uma senha com pelo menos ${MIN_PASSWORD} caracteres.`);
      const recovery = newRecovery();
      const { hash, salt } = hashPassword(password);
      const { modified } = await st.setJSON("config/trainer", { name, hash, salt, recovery: recovery.stored, created: Date.now() }, { onlyIfNew: true });
      if (!modified) return err("O app já foi configurado. Entre com sua senha.", 409);
      const token = await createSession({ role: "trainer" });
      return json({ token, role: "trainer", name, recoveryCode: recovery.code });
    }

    if (parts[0] === "login" && method === "POST") {
      const b = await readBody(req);
      const t = (await st.get("config/trainer", { type: "json" })) as any;
      if (!t) return err("App ainda não configurado.", 404);
      const tries = attemptPrefix("login", context);
      if (!(await allowAttempt(tries, 5))) return err(LIMIT_MSG, 429);
      if (typeof b.password !== "string" || !checkPassword(b.password, t.salt, t.hash)) return err("Senha incorreta.", 401);
      await clearAttempts(tries);
      const token = await createSession({ role: "trainer" });
      return json({ token, role: "trainer", name: t.name });
    }

    // esqueci a senha: troca usando o código de recuperação, que vale uma vez só
    if (parts[0] === "recover" && method === "POST") {
      const b = await readBody(req);
      const t = (await st.get("config/trainer", { type: "json" })) as any;
      if (!t) return err("App ainda não configurado.", 404);
      if (typeof b.password !== "string" || b.password.length < MIN_PASSWORD) return err(PASSWORD_MSG);
      const tries = attemptPrefix("recover", context);
      if (!(await allowAttempt(tries, 5))) return err(LIMIT_MSG, 429);
      if (!t.recovery || !checkPassword(normCode(b.code), t.recovery.salt, t.recovery.hash)) return err("Código de recuperação incorreto.", 401);
      const recovery = newRecovery();
      await st.setJSON("config/trainer", { ...t, ...hashPassword(b.password), recovery: recovery.stored, validFrom: Date.now() });
      await clearAttempts(tries);
      await clearAttempts(attemptPrefix("login", context));
      const token = await createSession({ role: "trainer" });
      return json({ token, role: "trainer", name: t.name, recoveryCode: recovery.code });
    }

    if (parts[0] === "student-login" && method === "POST") {
      const b = await readBody(req);
      const code = clampStr(b.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
      // limite mais folgado: vários alunos podem usar o mesmo Wi-Fi da academia
      const tries = attemptPrefix("student", context);
      if (!(await allowAttempt(tries, 20))) return err(LIMIT_MSG, 429);
      if (code.length !== 6) return err("Código inválido.", 401);
      const sid = (await st.get(`codes/${code}`)) as string | null;
      if (!sid) return err("Código não encontrado. Confira com seu personal.", 401);
      const s = (await st.get(`students/${sid}`, { type: "json" })) as any;
      if (!s) return err("Aluno não encontrado.", 401);
      await clearAttempts(tries);
      const token = await createSession({ role: "student", studentId: sid });
      return json({ token, role: "student", student: publicStudent(s) });
    }

    // ---- autenticados ----
    const session = await getSession(req);
    if (!session) return err("Sessão expirada. Entre novamente.", 401);
    const isTrainer = session.role === "trainer";

    if (parts[0] === "logout" && method === "POST") {
      const token = (req.headers.get("authorization") || "").slice(7).trim();
      await st.delete(`sessions/${token}`);
      return json({ ok: true });
    }

    if (parts[0] === "me" && method === "GET") {
      if (isTrainer) {
        const t = (await st.get("config/trainer", { type: "json" })) as any;
        return json({ role: "trainer", name: t?.name });
      }
      const s = (await st.get(`students/${session.studentId}`, { type: "json" })) as any;
      if (!s) return err("Aluno removido.", 401);
      return json({ role: "student", student: publicStudent(s) });
    }

    // segurança do personal: trocar a senha ou gerar outro código de recuperação (sempre com a senha atual)
    if (parts[0] === "security" && method === "POST" && isTrainer) {
      const b = await readBody(req);
      const t = (await st.get("config/trainer", { type: "json" })) as any;
      const change = parts[1] === "password";
      if (!change && parts[1] !== "recovery") return err("Rota não encontrada.", 404);
      if (change && (typeof b.password !== "string" || b.password.length < MIN_PASSWORD)) return err(PASSWORD_MSG);
      const tries = attemptPrefix("security", context);
      if (!(await allowAttempt(tries, 5))) return err(LIMIT_MSG, 429);
      if (typeof b.current !== "string" || !checkPassword(b.current, t.salt, t.hash)) return err("A senha atual está incorreta.", 403);
      await clearAttempts(tries);
      if (change) {
        await st.setJSON("config/trainer", { ...t, ...hashPassword(b.password), validFrom: Date.now() });
        return json({ token: await createSession({ role: "trainer" }), role: "trainer" });
      }
      const recovery = newRecovery();
      await st.setJSON("config/trainer", { ...t, recovery: recovery.stored });
      return json({ recoveryCode: recovery.code });
    }

    // vídeos próprios do personal por exercício da biblioteca
    if (parts[0] === "exvideos") {
      if (method === "GET") return json((await st.get("config/exvideos", { type: "json" })) || {});
      if (method === "PUT" && isTrainer && parts[1]) {
        const map: Record<string, string> = ((await st.get("config/exvideos", { type: "json" })) as any) || {};
        const b = await readBody(req);
        const v = clampStr(b.url, 400);
        if (v && !/^https?:\/\//i.test(v) && !/^media:[A-Za-z0-9]{6,40}$/.test(v)) return err("Cole um link que comece com http:// ou https://");
        if (v) map[clampStr(parts[1], 80)] = v; else delete map[clampStr(parts[1], 80)];
        await st.setJSON("config/exvideos", map);
        return json(map);
      }
    }

    // vídeos enviados do celular, guardados em pedaços (até ~3,5 MB cada)
    if (parts[0] === "media") {
      const id = clampStr(parts[1], 40).replace(/[^A-Za-z0-9]/g, "");
      if (!id && method === "POST" && isTrainer) {
        const b = await readBody(req);
        const chunks = num(b.chunks, 1, 60);
        const size = num(b.size, 1, 200 * 1024 * 1024);
        if (!chunks || !size) return err("Arquivo inválido.");
        const nid = newId(16);
        await st.setJSON(`media/${nid}/meta`, { id: nid, name: clampStr(b.name, 120), type: clampStr(b.type, 60) || "video/mp4", size, chunks, done: false, created: Date.now() });
        return json({ id: nid });
      }
      if (!id) return err("Vídeo não informado.");
      const meta = (await st.get(`media/${id}/meta`, { type: "json" })) as any;
      if (!meta) return err("Vídeo não encontrado.", 404);
      const n = parts[2] !== undefined ? num(parts[2], 0, 59) : null;
      if (n === null && method === "GET") return json(meta);
      if (n !== null && method === "PUT" && isTrainer) {
        const data = await req.arrayBuffer();
        if (data.byteLength > 4 * 1024 * 1024) return err("Pedaço grande demais.");
        await st.set(`media/${id}/c${n}`, data);
        if (n === meta.chunks - 1) { meta.done = true; await st.setJSON(`media/${id}/meta`, meta); }
        return json({ ok: true });
      }
      if (n !== null && method === "GET") {
        const data = (await st.get(`media/${id}/c${n}`, { type: "arrayBuffer" })) as ArrayBuffer | null;
        if (!data) return err("Parte do vídeo não encontrada.", 404);
        return new Response(data, { headers: { "content-type": "application/octet-stream", "cache-control": "private, max-age=31536000, immutable" } });
      }
    }

    if (parts[0] === "faq") {
      if (method === "GET") {
        const f = await st.get("faq/list", { type: "json" });
        return json(f || DEFAULT_FAQ);
      }
      if (method === "PUT" && isTrainer) {
        const b = await readBody(req);
        const list = (Array.isArray(b) ? b : []).slice(0, 60).map((x: any) => ({ q: clampStr(x?.q, 200), a: clampStr(x?.a, 1500) })).filter((x: any) => x.q);
        await st.setJSON("faq/list", list);
        return json(list);
      }
    }

    // ---------- área do aluno (o aluno só acessa os próprios dados) ----------
    if (parts[0] === "my") {
      let sid = session.studentId;
      if (isTrainer) sid = url.searchParams.get("studentId") || undefined;
      if (!sid) return err("Aluno não informado.");
      const s = (await st.get(`students/${sid}`, { type: "json" })) as any;
      if (!s) return err("Aluno não encontrado.", 404);
      const what = parts[1];

      if (what === "data" && method === "GET") {
        const [workouts, runplans] = await Promise.all([
          st.get(`workouts/${sid}`, { type: "json" }),
          st.get(`runplans/${sid}`, { type: "json" }),
        ]);
        return json({ student: publicStudent(s), workouts: workouts || [], runplans: runplans || [] });
      }

      if (what === "profile" && method === "PUT") {
        const b = await readBody(req);
        const w = num(b.weight, 20, 300);
        if (w == null) return err("Peso inválido.");
        s.weight = Math.round(w * 10) / 10;
        await st.setJSON(`students/${sid}`, s);
        return json(publicStudent(s));
      }

      if (what === "logs") {
        if (method === "GET") return json(await listJSON(`logs/${sid}/`, 120));
        if (method === "POST") {
          const b = await readBody(req);
          const key = tsKey();
          const log = {
            id: clampStr(b.id, 40) || key,
            studentId: sid,
            workoutId: clampStr(b.workoutId, 40),
            workoutName: clampStr(b.workoutName, 80),
            date: num(b.date, 0, 1e14) ?? Date.now(),
            durationMin: num(b.durationMin, 0, 600),
            rating: num(b.rating, 0, 5),
            feeling: clampStr(b.feeling, 30),
            comment: clampStr(b.comment, 800),
            sets: (Array.isArray(b.sets) ? b.sets : []).slice(0, 300).map((x: any) => ({
              exId: clampStr(x?.exId, 40),
              name: clampStr(x?.name, 100),
              set: num(x?.set, 1, 50),
              load: num(x?.load, 0, 1000),
              reps: num(x?.reps, 0, 500),
            })),
          };
          // evita duplicar se o app reenviar um treino salvo offline
          const existing = (await st.list({ prefix: `logs/${sid}/` })).blobs;
          for (const bl of existing.slice(-20)) {
            const v = (await st.get(bl.key, { type: "json" })) as any;
            if (v?.id === log.id) return json(v);
          }
          await st.setJSON(`logs/${sid}/${key}`, log);
          return json(log, 201);
        }
      }

      if (what === "runs") {
        if (method === "GET" && parts[2]) {
          const path = await st.get(`runpaths/${sid}/${parts[2]}`, { type: "json" });
          return json({ path: path || [] });
        }
        if (method === "GET") return json(await listJSON(`runs/${sid}/`, 200));
        if (method === "POST") {
          const b = await readBody(req);
          const key = tsKey();
          const run = {
            id: clampStr(b.id, 40) || key,
            key,
            studentId: sid,
            type: ["corrida", "caminhada", "bike", "esteira"].includes(b.type) ? b.type : "corrida",
            manual: !!b.manual,
            date: num(b.date, 0, 1e14) ?? Date.now(),
            distanceKm: num(b.distanceKm, 0, 500) ?? 0,
            durationSec: num(b.durationSec, 0, 86400) ?? 0,
            calories: num(b.calories, 0, 20000),
            steps: num(b.steps, 0, 200000),
            splits: (Array.isArray(b.splits) ? b.splits : []).slice(0, 200).map((x: any) => num(x, 0, 86400)),
            planId: clampStr(b.planId, 40),
            planTitle: clampStr(b.planTitle, 100),
            rating: num(b.rating, 0, 5),
            feeling: clampStr(b.feeling, 30),
            comment: clampStr(b.comment, 800),
            hasPath: Array.isArray(b.path) && b.path.length > 1,
          };
          const existing = (await st.list({ prefix: `runs/${sid}/` })).blobs;
          for (const bl of existing.slice(-20)) {
            const v = (await st.get(bl.key, { type: "json" })) as any;
            if (v?.id === run.id) return json(v);
          }
          await st.setJSON(`runs/${sid}/${key}`, run);
          if (run.hasPath) {
            const path = (b.path as any[]).slice(0, 3000).map((p) => [num(p?.[0], -90, 90), num(p?.[1], -180, 180)]);
            await st.setJSON(`runpaths/${sid}/${key}`, path);
          }
          return json(run, 201);
        }
      }

      if (what === "assessments") {
        const key = parts[2];
        if (method === "GET") return json(await listJSON(`assess/${sid}/`, 200, true));
        if (!isTrainer) return err("Só o personal pode registrar avaliações.", 403);
        if (method === "DELETE" && key) { await st.delete(`assess/${sid}/${key}`); return json({ ok: true }); }
        if (method === "POST" || (method === "PUT" && key)) {
          const b = await readBody(req);
          const m: Record<string, number> = {};
          const src = b.measures && typeof b.measures === "object" ? b.measures : {};
          for (const k of Object.keys(src).slice(0, 60)) {
            if (!/^[a-zA-Z0-9_]{1,30}$/.test(k)) continue;
            const v = num(src[k], -1e5, 1e5);
            if (v != null && src[k] !== "" && src[k] !== null) m[k] = v;
          }
          const k2 = key || tsKey();
          const a = { id: k2, studentId: sid, date: num(b.date, 0, 1e14) ?? Date.now(), measures: m, notes: clampStr(b.notes, 2000), goals: clampStr(b.goals, 600) };
          await st.setJSON(`assess/${sid}/${k2}`, a);
          return json(a, key ? 200 : 201);
        }
      }

      if (what === "reaction") {
        if (method === "GET") return json(await listJSON(`react/${sid}/`, 200));
        if (method === "POST") {
          const b = await readBody(req);
          const key = tsKey();
          const r = {
            id: key, studentId: sid, date: num(b.date, 0, 1e14) ?? Date.now(),
            mode: clampStr(b.mode, 20), drill: clampStr(b.drill, 60), byTrainer: isTrainer,
            avgMs: num(b.avgMs, 0, 10000), bestMs: num(b.bestMs, 0, 10000),
            hits: num(b.hits, 0, 10000), misses: num(b.misses, 0, 10000), falseStarts: num(b.falseStarts, 0, 1000),
            durationSec: num(b.durationSec, 0, 36000), stimuli: num(b.stimuli, 0, 100000),
          };
          await st.setJSON(`react/${sid}/${key}`, r);
          return json(r, 201);
        }
      }

      if (what === "questions") {
        if (method === "GET") return json(await listJSON(`questions/${sid}/`, 100, true));
        if (method === "POST" && !isTrainer) {
          const b = await readBody(req);
          const text = clampStr(b.text, 1000);
          if (!text) return err("Escreva sua dúvida.");
          const key = tsKey();
          const q = { id: key, studentId: sid, studentName: s.name, text, date: Date.now(), answer: "", answeredAt: null };
          await st.setJSON(`questions/${sid}/${key}`, q);
          return json(q, 201);
        }
      }
      return err("Rota não encontrada.", 404);
    }

    // ---------- área do personal ----------
    if (!isTrainer) return err("Acesso restrito ao personal.", 403);

    if (parts[0] === "students") {
      const sid = parts[1];
      if (!sid) {
        if (method === "GET") {
          const list = await listJSON("students/", 500);
          return json(list.map(publicStudent).sort((a: any, b: any) => a.name.localeCompare(b.name, "pt-BR")));
        }
        if (method === "POST") {
          const b = await readBody(req);
          const name = clampStr(b.name, 80);
          if (!name) return err("Informe o nome do aluno.");
          const id = newId();
          let code = newCode();
          for (let i = 0; i < 5; i++) {
            const { modified } = await st.set(`codes/${code}`, id, { onlyIfNew: true });
            if (modified) break;
            code = newCode();
          }
          const s = { id, name, phone: clampStr(b.phone, 30), weight: num(b.weight, 20, 300), code, created: Date.now() };
          await st.setJSON(`students/${id}`, s);
          return json(publicStudent(s), 201);
        }
      }
      const s = (await st.get(`students/${sid}`, { type: "json" })) as any;
      if (!s) return err("Aluno não encontrado.", 404);
      const sub = parts[2];

      if (!sub) {
        if (method === "PUT") {
          const b = await readBody(req);
          if (b.name !== undefined) s.name = clampStr(b.name, 80) || s.name;
          if (b.phone !== undefined) s.phone = clampStr(b.phone, 30);
          if (b.weight !== undefined) s.weight = num(b.weight, 20, 300);
          await st.setJSON(`students/${sid}`, s);
          return json(publicStudent(s));
        }
        if (method === "DELETE") {
          await st.delete(`codes/${s.code}`);
          for (const prefix of [`logs/${sid}/`, `runs/${sid}/`, `runpaths/${sid}/`, `questions/${sid}/`, `assess/${sid}/`, `react/${sid}/`]) {
            const { blobs } = await st.list({ prefix });
            await Promise.all(blobs.map((bl) => st.delete(bl.key)));
          }
          await Promise.all([st.delete(`workouts/${sid}`), st.delete(`runplans/${sid}`), st.delete(`students/${sid}`)]);
          return json({ ok: true });
        }
      }
      if (sub === "code" && method === "POST") {
        await st.delete(`codes/${s.code}`);
        let code = newCode();
        for (let i = 0; i < 5; i++) {
          const { modified } = await st.set(`codes/${code}`, sid, { onlyIfNew: true });
          if (modified) break;
          code = newCode();
        }
        s.code = code;
        s.validFrom = Date.now(); // quem entrou com o código antigo sai do app
        await st.setJSON(`students/${sid}`, s);
        return json(publicStudent(s));
      }
      if (sub === "workouts" && method === "PUT") {
        const list = cleanWorkouts(await readBody(req));
        await st.setJSON(`workouts/${sid}`, list);
        return json(list);
      }
      if (sub === "runplans" && method === "PUT") {
        const list = cleanRunPlans(await readBody(req));
        await st.setJSON(`runplans/${sid}`, list);
        return json(list);
      }
      if (sub === "questions" && parts[3] && method === "PUT") {
        const key = `questions/${sid}/${parts[3]}`;
        const q = (await st.get(key, { type: "json" })) as any;
        if (!q) return err("Dúvida não encontrada.", 404);
        const b = await readBody(req);
        q.answer = clampStr(b.answer, 1500);
        q.answeredAt = Date.now();
        await st.setJSON(key, q);
        return json(q);
      }
      return err("Rota não encontrada.", 404);
    }

    if (parts[0] === "feed" && method === "GET") {
      const students = await listJSON("students/", 500);
      const names: Record<string, string> = Object.fromEntries(students.map((s: any) => [s.id, s.name]));
      const [logs, runs] = await Promise.all([listJSON("logs/", 40), listJSON("runs/", 40)]);
      const items = [
        ...logs.map((l: any) => ({ kind: "treino", ...l, studentName: names[l.studentId] || "Aluno removido" })),
        ...runs.map((r: any) => ({ kind: "corrida", ...r, studentName: names[r.studentId] || "Aluno removido" })),
      ].sort((a, b) => (b.date || 0) - (a.date || 0));
      return json(items.slice(0, 60));
    }

    if (parts[0] === "questions" && method === "GET") {
      const list = await listJSON("questions/", 200, true);
      return json(list.sort((a: any, b: any) => (b.date || 0) - (a.date || 0)));
    }

    return err("Rota não encontrada.", 404);
  } catch (e: any) {
    console.error(e);
    return err("Erro no servidor. Tente de novo em instantes.", 500);
  }
};

export const config: Config = { path: "/api/*" };
