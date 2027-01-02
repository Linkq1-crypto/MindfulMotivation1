import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import type {
  Dashboard,
  Goal,
  JournalEntry,
  Preferences,
  User,
} from "../shared/schema.js";

const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const hashPassword = (password: string, salt: string) =>
  scryptSync(password, salt, 64).toString("hex");
const dummySalt = "a".repeat(32);
const dummyHash = hashPassword("invalid", dummySalt);

export class Storage {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ":memory:")
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(path);
    this.db
      .exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
      CREATE TABLE IF NOT EXISTS goals(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,date TEXT NOT NULL,text TEXT NOT NULL,completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1)));
      CREATE INDEX IF NOT EXISTS goals_owner ON goals(user_id,date);
      CREATE TABLE IF NOT EXISTS journal(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,date TEXT NOT NULL,mood INTEGER NOT NULL CHECK(mood BETWEEN 1 AND 5),text TEXT NOT NULL,PRIMARY KEY(user_id,date));
      CREATE TABLE IF NOT EXISTS favorites(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,quote_id INTEGER NOT NULL,PRIMARY KEY(user_id,quote_id));
      CREATE TABLE IF NOT EXISTS preferences(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,reminder_time TEXT);`);
  }
  close() {
    this.db.close();
  }
  register(username: string, password: string): User | null {
    if (this.db.prepare("SELECT 1 FROM users WHERE username=?").get(username))
      return null;
    const id = randomUUID(),
      salt = randomBytes(16).toString("hex");
    this.db
      .prepare("INSERT INTO users VALUES (?,?,?,?)")
      .run(id, username, salt, hashPassword(password, salt));
    return { id, username };
  }
  authenticate(username: string, password: string): User | null {
    const row = this.db
      .prepare("SELECT * FROM users WHERE username=?")
      .get(username) as
      | { id: string; username: string; salt: string; password: string }
      | undefined;
    const actual = Buffer.from(
        hashPassword(password, row?.salt ?? dummySalt),
        "hex",
      ),
      expected = Buffer.from(row?.password ?? dummyHash, "hex");
    return timingSafeEqual(actual, expected) && row
      ? { id: row.id, username: row.username }
      : null;
  }
  createSession(id: string) {
    const token = randomBytes(32).toString("hex");
    this.db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
    this.db
      .prepare("INSERT INTO sessions VALUES (?,?,?)")
      .run(hashToken(token), id, Date.now() + SESSION_MS);
    return token;
  }
  session(token: string): User | null {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    return (
      (this.db
        .prepare(
          "SELECT users.id,users.username FROM sessions JOIN users ON sessions.user_id=users.id WHERE token=? AND expires>?",
        )
        .get(hashToken(token), Date.now()) as User | undefined) ?? null
    );
  }
  signOut(token: string) {
    this.db.prepare("DELETE FROM sessions WHERE token=?").run(hashToken(token));
  }
  deleteUser(id: string) {
    this.db.prepare("DELETE FROM users WHERE id=?").run(id);
  }
  goals(uid: string): Goal[] {
    return (
      this.db
        .prepare(
          "SELECT id,date,text,completed FROM goals WHERE user_id=? ORDER BY date DESC,id DESC",
        )
        .all(uid) as unknown as (Omit<Goal, "completed"> & {
        completed: number;
      })[]
    ).map((g) => ({ ...g, completed: Boolean(g.completed) }));
  }
  addGoal(uid: string, date: string, text: string): Goal {
    const result = this.db
      .prepare("INSERT INTO goals(user_id,date,text) VALUES (?,?,?)")
      .run(uid, date, text);
    return { id: Number(result.lastInsertRowid), date, text, completed: false };
  }
  updateGoal(
    uid: string,
    id: number,
    patch: { text?: string; completed?: boolean },
  ): Goal | null {
    const existing = this.db
      .prepare(
        "SELECT id,date,text,completed FROM goals WHERE id=? AND user_id=?",
      )
      .get(id, uid) as
      (Omit<Goal, "completed"> & { completed: number }) | undefined;
    if (!existing) return null;
    const updated = {
      ...existing,
      text: patch.text ?? existing.text,
      completed: patch.completed ?? Boolean(existing.completed),
    };
    this.db
      .prepare("UPDATE goals SET text=?,completed=? WHERE id=? AND user_id=?")
      .run(updated.text, Number(updated.completed), id, uid);
    return updated;
  }
  deleteGoal(uid: string, id: number) {
    return (
      this.db.prepare("DELETE FROM goals WHERE id=? AND user_id=?").run(id, uid)
        .changes > 0
    );
  }
  journal(uid: string): JournalEntry[] {
    return this.db
      .prepare(
        "SELECT date,mood,text FROM journal WHERE user_id=? ORDER BY date DESC",
      )
      .all(uid) as unknown as JournalEntry[];
  }
  saveJournal(uid: string, entry: JournalEntry) {
    this.db
      .prepare(
        "INSERT INTO journal VALUES(?,?,?,?) ON CONFLICT(user_id,date) DO UPDATE SET mood=excluded.mood,text=excluded.text",
      )
      .run(uid, entry.date, entry.mood, entry.text);
    return entry;
  }
  deleteJournal(uid: string, date: string) {
    this.db
      .prepare("DELETE FROM journal WHERE user_id=? AND date=?")
      .run(uid, date);
  }
  favorites(uid: string): number[] {
    return this.db
      .prepare(
        "SELECT quote_id AS id FROM favorites WHERE user_id=? ORDER BY quote_id",
      )
      .all(uid)
      .map((r) => Number(r.id));
  }
  setFavorite(uid: string, id: number, value: boolean) {
    if (value)
      this.db
        .prepare("INSERT OR IGNORE INTO favorites VALUES(?,?)")
        .run(uid, id);
    else
      this.db
        .prepare("DELETE FROM favorites WHERE user_id=? AND quote_id=?")
        .run(uid, id);
  }
  prefs(uid: string): Preferences {
    const row = this.db
      .prepare(
        "SELECT reminder_time AS reminderTime FROM preferences WHERE user_id=?",
      )
      .get(uid);
    return {
      reminderTime: (row?.reminderTime as string | null | undefined) ?? null,
    };
  }
  setPrefs(uid: string, prefs: Preferences) {
    this.db
      .prepare(
        "INSERT INTO preferences VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET reminder_time=excluded.reminder_time",
      )
      .run(uid, prefs.reminderTime);
    return prefs;
  }
  dashboard(uid: string): Dashboard {
    return {
      goals: this.goals(uid),
      journal: this.journal(uid),
      favorites: this.favorites(uid),
      preferences: this.prefs(uid),
    };
  }
}
