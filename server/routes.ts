import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { z } from "zod";
import { Storage } from "./storage.js";
import { quotes, type User } from "../shared/schema.js";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + "T00:00:00Z");
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Data non valida");
const credentials = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_.-]{3,30}$/),
    password: z.string().min(12).max(128),
  })
  .strict();
const goalText = z.string().trim().min(1).max(240);
const goalId = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const cookieName = "motivame_session";
function token(req: Request) {
  return (
    req.headers.cookie
      ?.split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith(cookieName + "="))
      ?.slice(cookieName.length + 1) ?? ""
  );
}
export function createApi(storage: Storage, secureCookies: boolean) {
  const router = express.Router();
  const attempts = new Map<string, { count: number; until: number }>();
  const cookieOptions = {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "strict" as const,
    path: "/",
  };
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.use((req, res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      if (req.get("sec-fetch-site") === "cross-site") {
        res.status(403).json({ message: "Richiesta non consentita" });
        return;
      }
      const origin = req.get("origin");
      if (origin) {
        try {
          if (new URL(origin).host !== req.get("host")) {
            res.status(403).json({ message: "Origine non consentita" });
            return;
          }
        } catch {
          res.status(403).json({ message: "Origine non valida" });
          return;
        }
      }
      if (!req.is("application/json") && req.method !== "DELETE") {
        res.status(415).json({ message: "Formato non supportato" });
        return;
      }
    }
    next();
  });
  const authLimit = (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now(),
      key = req.ip ?? "unknown";
    for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
    const v = attempts.get(key) ?? { count: 0, until: now + 15 * 60 * 1000 };
    if (v.count >= 12) {
      res
        .status(429)
        .json({ message: "Troppi tentativi. Riprova tra qualche minuto." });
      return;
    }
    if (attempts.size >= 10000 && !attempts.has(key)) {
      res.status(503).json({ message: "Riprova più tardi." });
      return;
    }
    attempts.set(key, { ...v, count: v.count + 1 });
    next();
  };
  const setSession = (res: Response, user: User, req: Request) => {
    storage.signOut(token(req));
    res.cookie(cookieName, storage.createSession(user.id), {
      ...cookieOptions,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  };
  router.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  router.get("/auth/session", (req, res) => {
    res.json({ user: storage.session(token(req)) });
  });
  router.post("/auth/register", authLimit, (req, res) => {
    const { username, password } = credentials.parse(req.body);
    const user = storage.register(username, password);
    if (!user) {
      res.status(409).json({ message: "Nome utente non disponibile." });
      return;
    }
    setSession(res, user, req);
    res.status(201).json({ user });
  });
  router.post("/auth/login", authLimit, (req, res) => {
    const { username, password } = credentials.parse(req.body);
    const user = storage.authenticate(username, password);
    if (!user) {
      res.status(401).json({ message: "Credenziali non valide." });
      return;
    }
    setSession(res, user, req);
    res.json({ user });
  });
  router.post("/auth/logout", (req, res) => {
    storage.signOut(token(req));
    res.clearCookie(cookieName, cookieOptions);
    res.json({ ok: true });
  });
  router.get("/quotes", (_req, res) => {
    res.json(quotes);
  });
  router.use((req, res, next) => {
    const user = storage.session(token(req));
    if (!user) {
      res.status(401).json({ message: "Accedi per continuare." });
      return;
    }
    res.locals.user = user;
    next();
  });
  const uid = (res: Response) => (res.locals.user as User).id;
  router.get("/dashboard", (_req, res) => {
    res.json(storage.dashboard(uid(res)));
  });
  router.post("/goals", (req, res) => {
    const value = z.object({ date, text: goalText }).strict().parse(req.body);
    res.status(201).json(storage.addGoal(uid(res), value.date, value.text));
  });
  router.patch("/goals/:id", (req, res) => {
    const id = goalId.parse(req.params.id),
      patch = z
        .object({
          text: goalText.optional(),
          completed: z.boolean().optional(),
        })
        .strict()
        .refine((v) => Object.keys(v).length > 0)
        .parse(req.body);
    const result = storage.updateGoal(uid(res), id, patch);
    if (!result) {
      res.status(404).json({ message: "Obiettivo non trovato." });
      return;
    }
    res.json(result);
  });
  router.delete("/goals/:id", (req, res) => {
    if (!storage.deleteGoal(uid(res), goalId.parse(req.params.id))) {
      res.status(404).json({ message: "Obiettivo non trovato." });
      return;
    }
    res.json({ ok: true });
  });
  router.put("/journal/:date", (req, res) => {
    const entry = z
      .object({
        mood: z.number().int().min(1).max(5),
        text: z.string().trim().max(4000),
      })
      .strict()
      .parse(req.body);
    res.json(
      storage.saveJournal(uid(res), {
        date: date.parse(req.params.date),
        ...entry,
      }),
    );
  });
  router.delete("/journal/:date", (req, res) => {
    storage.deleteJournal(uid(res), date.parse(req.params.date));
    res.json({ ok: true });
  });
  router.put("/favorites/:id", (req, res) => {
    const id = goalId.parse(req.params.id),
      { saved } = z.object({ saved: z.boolean() }).strict().parse(req.body);
    if (!quotes.some((q) => q.id === id)) {
      res.status(404).json({ message: "Citazione non trovata." });
      return;
    }
    storage.setFavorite(uid(res), id, saved);
    res.json({ ok: true });
  });
  router.put("/preferences", (req, res) => {
    res.json(
      storage.setPrefs(
        uid(res),
        z
          .object({
            reminderTime: z
              .string()
              .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
              .nullable(),
          })
          .strict()
          .parse(req.body),
      ),
    );
  });
  router.get("/export", (_req, res) => {
    res.json({
      user: res.locals.user,
      exportedAt: new Date().toISOString(),
      ...storage.dashboard(uid(res)),
    });
  });
  router.delete("/account", (req, res) => {
    const { password } = z
      .object({ password: z.string().min(12).max(128) })
      .strict()
      .parse(req.body);
    const user = res.locals.user as User;
    if (!storage.authenticate(user.username, password)) {
      res.status(403).json({ message: "Password non valida." });
      return;
    }
    storage.deleteUser(user.id);
    res.clearCookie(cookieName, cookieOptions);
    res.json({ ok: true });
  });
  router.use((_req, res) => {
    res.status(404).json({ message: "Risorsa non trovata." });
  });
  return router;
}
export function apiError(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof z.ZodError) {
    res.status(400).json({ message: "Controlla i dati inseriti." });
    return;
  }
  if (
    typeof err === "object" &&
    err &&
    "status" in err &&
    (err.status === 400 || err.status === 413)
  ) {
    res.status(err.status).json({ message: "Richiesta non valida." });
    return;
  }
  console.error("Internal API error");
  res.status(500).json({ message: "Si è verificato un errore. Riprova." });
}
