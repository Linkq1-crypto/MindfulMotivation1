import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Feather,
  Heart,
  House,
  Leaf,
  LogOut,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Trash2,
  Wind,
  X,
  Pencil,
  Play,
  Pause,
} from "lucide-react";
import {
  quotes,
  quoteForDate,
  type Dashboard,
  type Goal,
  type JournalEntry,
  type User,
} from "../../shared/schema.js";

type Page = "home" | "goals" | "journal" | "breath" | "favorites" | "settings";
const navItems = [
  { id: "home", label: "Oggi", icon: House },
  { id: "goals", label: "Obiettivi", icon: CalendarDays },
  { id: "journal", label: "Diario", icon: BookOpen },
  { id: "breath", label: "Respira", icon: Wind },
  { id: "favorites", label: "Preferiti", icon: Heart },
  { id: "settings", label: "Impostazioni", icon: Settings },
] as const;
const localDate = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const dayDate = (s: string) => new Date(s + "T12:00:00");
const formatDate = (
  s: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  },
) => new Intl.DateTimeFormat("it-IT", options).format(dayDate(s));
const offsetDate = (s: string, n: number) => {
  const d = dayDate(s);
  d.setDate(d.getDate() + n);
  return localDate(d);
};
const emptyDashboard: Dashboard = {
  goals: [],
  journal: [],
  favorites: [],
  preferences: { reminderTime: null },
};
class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch("/api" + url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = await response
    .json()
    .catch(() => ({ message: "Risposta non disponibile." }));
  if (!response.ok)
    throw new ApiError(
      response.status,
      data.message ?? "Si è verificato un errore.",
    );
  return data as T;
}
const errorText = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : "Connessione non disponibile. Riprova quando sei online.";
const route = (): Page => {
  const h = location.hash.slice(1);
  return navItems.some((i) => i.id === h) ? (h as Page) : "home";
};
function Logo() {
  return (
    <span className="brand">
      <span className="brand-icon">
        <Leaf size={22} strokeWidth={2} />
      </span>
      <span>
        Motiva<span className="brand-accent">Me</span>
        <span className="brand-dot">.</span>
      </span>
    </span>
  );
}
function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={"panel " + className}>{children}</section>;
}
function Button({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={"button " + variant + " " + className}
    >
      {children}
    </button>
  );
}
function Alert({ message }: { message: string }) {
  return message ? (
    <p className="alert" role="alert">
      {message}
    </p>
  ) : null;
}
function Auth({
  onAuth,
  offline,
}: {
  onAuth: (u: User) => void;
  offline: boolean;
}) {
  const [signup, setSignup] = useState(false),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await api<{ user: User }>(
        signup ? "/auth/register" : "/auth/login",
        "POST",
        { username, password },
      );
      onAuth(result.user);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <Logo />
      </div>
      <div className="auth-hero">
        <div className="orbit o1" />
        <div className="orbit o2" />
        <div className="orbit o3" />
        <div className="auth-hero-content">
          <span className="eyebrow">
            <Leaf size={15} /> IL TUO SPAZIO QUOTIDIANO
          </span>
          <h1>
            Un piccolo passo.
            <br />
            <em>Ogni giorno.</em>
          </h1>
          <p>
            Un luogo tutto per te, per rallentare, ritrovare attenzione e dare
            forma a ciò che conta.
          </p>
          <div className="auth-features">
            <span>
              <Check size={18} /> Obiettivi sostenibili
            </span>
            <span>
              <Check size={18} /> Diario personale
            </span>
            <span>
              <Check size={18} /> Pause consapevoli
            </span>
          </div>
        </div>
      </div>
      <main className="auth-form">
        <div>
          <p className="eyebrow">BENVENUTO</p>
          <h2>{signup ? "Cominciamo da qui." : "Bentornato."}</h2>
          <p className="muted">
            {signup
              ? "Scegli un nome utente e una password per creare il tuo spazio privato."
              : "Accedi al tuo spazio personale."}
          </p>
          {offline && (
            <Alert message="Sei offline: puoi usare la pausa di respirazione, ma per accedere ai dati serve internet." />
          )}
          <form onSubmit={submit}>
            <label htmlFor="username">Nome utente</label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z0-9_.\-]+"
              autoComplete="username"
              placeholder="il_tuo_nome"
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder="Almeno 12 caratteri"
            />
            <Alert message={error} />
            <Button type="submit" disabled={busy || offline}>
              {busy ? "Attendi…" : signup ? "Crea account" : "Accedi"}{" "}
              <ArrowRight size={17} />
            </Button>
          </form>
          <p className="auth-switch">
            {signup ? "Hai già un account?" : "Non hai un account?"}{" "}
            <button
              className="text-button"
              onClick={() => {
                setSignup(!signup);
                setError("");
              }}
            >
              {signup ? "Accedi" : "Registrati"}
            </button>
          </p>
          <p className="small muted">
            Non è richiesta un'email. Conserva la password: il recupero
            automatico non è ancora disponibile.
          </p>
        </div>
      </main>
    </div>
  );
}
function GoalList({
  goals,
  onToggle,
  onDelete,
  onEdit,
  busy,
}: {
  goals: Goal[];
  onToggle: (g: Goal) => void;
  onDelete: (g: Goal) => void;
  onEdit: (g: Goal, text: string) => void;
  busy: boolean;
}) {
  const [editing, setEditing] = useState<number | null>(null),
    [draft, setDraft] = useState("");
  return goals.length === 0 ? (
    <div className="empty">
      <CircleCheck size={24} />
      <p>Nessun obiettivo per questo giorno.</p>
      <span>Inizia da una piccola azione concreta.</span>
    </div>
  ) : (
    <ul className="goal-list">
      {goals.map((g) => (
        <li key={g.id}>
          <button
            className={"check-button " + (g.completed ? "checked" : "")}
            aria-label={
              g.completed ? "Segna come non completato" : "Completa " + g.text
            }
            aria-pressed={g.completed}
            disabled={busy}
            onClick={() => onToggle(g)}
          >
            {g.completed && <Check size={15} />}
          </button>
          {editing === g.id ? (
            <form
              className="inline-edit"
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) {
                  onEdit(g, draft.trim());
                  setEditing(null);
                }
              }}
            >
              <input
                aria-label="Modifica obiettivo"
                maxLength={240}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                required
                autoFocus
              />
              <Button type="submit" disabled={busy}>
                Salva
              </Button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Annulla modifica"
                onClick={() => setEditing(null)}
              >
                <X size={17} />
              </button>
            </form>
          ) : (
            <>
              <span className={g.completed ? "completed" : ""}>{g.text}</span>
              <button
                className="icon-btn"
                aria-label={"Modifica " + g.text}
                disabled={busy}
                onClick={() => {
                  setEditing(g.id);
                  setDraft(g.text);
                }}
              >
                <Pencil size={15} />
              </button>
              <button
                className="icon-btn"
                aria-label={"Elimina " + g.text}
                disabled={busy}
                onClick={() => onDelete(g)}
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
function AddGoal({
  onAdd,
  busy,
}: {
  onAdd: (v: string) => Promise<boolean>;
  busy: boolean;
}) {
  const [text, setText] = useState("");
  return (
    <form
      className="add-goal"
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim() && (await onAdd(text.trim()))) setText("");
      }}
    >
      <input
        aria-label="Nuovo obiettivo"
        placeholder="Una piccola cosa che vuoi fare…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={240}
        required
      />
      <Button type="submit" disabled={busy || !text.trim()}>
        <Plus size={19} />
        <span>Aggiungi</span>
      </Button>
    </form>
  );
}
const moods = ["Molto giù", "Giù", "Neutro", "Bene", "Molto bene"];
function Journal({
  date,
  entry,
  onSave,
  onDelete,
  busy,
}: {
  date: string;
  entry?: JournalEntry;
  onSave: (mood: number, text: string) => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const [mood, setMood] = useState(entry?.mood ?? 3),
    [text, setText] = useState(entry?.text ?? "");
  useEffect(() => {
    setMood(entry?.mood ?? 3);
    setText(entry?.text ?? "");
  }, [date, entry?.mood, entry?.text]);
  return (
    <Panel>
      <div className="section-heading">
        <div>
          <h2>Come ti senti?</h2>
          <p className="muted">Non esistono risposte giuste o sbagliate.</p>
        </div>
        <Feather size={22} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(mood, text);
        }}
      >
        <div role="group" aria-label="Umore" className="mood-row">
          {moods.map((m, i) => (
            <button
              key={m}
              type="button"
              aria-pressed={mood === i + 1}
              className={"mood " + (mood === i + 1 ? "selected" : "")}
              onClick={() => setMood(i + 1)}
            >
              <span aria-hidden="true">{["☁", "◔", "○", "◕", "☀"][i]}</span>
              <small>{m}</small>
            </button>
          ))}
        </div>
        <label htmlFor="reflection">Cosa vuoi ricordare di oggi?</label>
        <textarea
          id="reflection"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4000}
          rows={6}
          placeholder="Prenditi un momento. Scrivi liberamente…"
        />
        <div className="row-between">
          <small className="muted">{text.length}/4000</small>
          <div className="actions">
            {entry && (
              <Button variant="ghost" disabled={busy} onClick={onDelete}>
                Elimina
              </Button>
            )}
            <Button type="submit" disabled={busy}>
              Salva riflessione <Check size={17} />
            </Button>
          </div>
        </div>
      </form>
    </Panel>
  );
}
function Breath() {
  const [minutes, setMinutes] = useState(2),
    [running, setRunning] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [voice, setVoice] = useState(false);
  const started = useRef(0),
    prev = useRef(-1),
    cycle = 8,
    limit = minutes * 60,
    phase = elapsed % cycle < 4 ? "Inspira" : "Espira";
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const n = Math.min(
        limit,
        Math.floor((Date.now() - started.current) / 1000),
      );
      setElapsed(n);
      if (n >= limit) setRunning(false);
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [running, limit]);
  useEffect(() => {
    if (!running || !voice || !("speechSynthesis" in window)) return;
    const p = Math.floor(elapsed / 4);
    if (p === prev.current) return;
    prev.current = p;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      phase === "Inspira" ? "Inspira dolcemente." : "Espira senza forzare.",
    );
    u.lang = "it-IT";
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  }, [elapsed, running, voice, phase]);
  useEffect(
    () => () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );
  const start = () => {
    if (elapsed >= limit) {
      setElapsed(0);
      started.current = Date.now();
      prev.current = -1;
    } else started.current = Date.now() - elapsed * 1000;
    setRunning(true);
  };
  const pause = () => {
    setRunning(false);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  const reset = () => {
    pause();
    setElapsed(0);
    prev.current = -1;
  };
  return (
    <>
      <div className="page-intro">
        <p className="eyebrow">UNA PAUSA PER TE</p>
        <h1>Respira.</h1>
        <p>
          Rallenta per qualche minuto. Segui un ritmo confortevole, senza
          forzare il respiro.
        </p>
      </div>
      <div className="breath-layout">
        <Panel className="breathing">
          <div className="breath-top">
            <span className="pill">
              <Wind size={15} /> Respiro guidato
            </span>
            <span className="timer">
              {String(Math.floor((limit - elapsed) / 60)).padStart(2, "0")}:
              {String((limit - elapsed) % 60).padStart(2, "0")}
            </span>
          </div>
          <div
            className={
              "breath-circle " +
              (running ? (phase === "Inspira" ? "grow" : "shrink") : "")
            }
          >
            <div>
              <Wind size={30} />
              <strong>
                {elapsed >= limit
                  ? "Completato"
                  : running
                    ? phase
                    : elapsed
                      ? "In pausa"
                      : "Inizia quando vuoi"}
              </strong>
              <span>
                {running
                  ? 4 - (elapsed % 4) + " s"
                  : elapsed >= limit
                    ? "Prenditi un momento"
                    : "Il tuo ritmo, il tuo tempo"}
              </span>
            </div>
          </div>
          <label>Durata</label>
          <div className="segments" role="group" aria-label="Durata">
            {[1, 2, 5].map((m) => (
              <button
                key={m}
                aria-pressed={minutes === m}
                disabled={running}
                className={minutes === m ? "active" : ""}
                onClick={() => {
                  reset();
                  setMinutes(m);
                }}
              >
                {m} min
              </button>
            ))}
          </div>
          <div className="actions center">
            <Button onClick={running ? pause : start}>
              {running ? (
                <>
                  <Pause size={18} /> Pausa
                </>
              ) : (
                <>
                  <Play size={18} />{" "}
                  {elapsed && elapsed < limit ? "Riprendi" : "Inizia"}
                </>
              )}
            </Button>
            <Button variant="secondary" onClick={reset}>
              <RefreshCw size={17} /> Azzera
            </Button>
          </div>
          {"speechSynthesis" in window && (
            <label className="checkbox">
              <input
                type="checkbox"
                checked={voice}
                onChange={(e) => {
                  setVoice(e.target.checked);
                  if (!e.target.checked) window.speechSynthesis.cancel();
                }}
              />{" "}
              Voce guida del dispositivo
            </label>
          )}
        </Panel>
        <Panel>
          <h2>Come fare</h2>
          <ol className="steps">
            <li>
              <strong>Trova una posizione comoda.</strong>
              <p>Rilassa le spalle e appoggia i piedi.</p>
            </li>
            <li>
              <strong>Segui il cerchio.</strong>
              <p>Inspira ed espira dolcemente al tuo ritmo.</p>
            </li>
            <li>
              <strong>Torna al presente.</strong>
              <p>Osserva come ti senti, senza giudicarti.</p>
            </li>
          </ol>
          <p className="small muted">
            È un esercizio di benessere, non un trattamento medico. Se provi
            disagio, interrompi e torna al tuo respiro naturale.
          </p>
        </Panel>
      </div>
    </>
  );
}
export default function App() {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [data, setData] = useState<Dashboard>(emptyDashboard),
    [page, setPage] = useState<Page>(route),
    [date, setDate] = useState(localDate),
    [today, setToday] = useState(localDate),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [offline, setOffline] = useState(!navigator.onLine),
    [guestBreath, setGuestBreath] = useState(false),
    [menu, setMenu] = useState(false),
    [dark, setDark] = useState(
      () => localStorage.getItem("motivame-theme") === "dark",
    ),
    [quoteIndex, setQuoteIndex] = useState(0),
    [deletePassword, setDeletePassword] = useState(""),
    [confirmDelete, setConfirmDelete] = useState(false),
    [dataReady, setDataReady] = useState(false),
    [dataError, setDataError] = useState(""),
    [dataEpoch, setDataEpoch] = useState(0);
  const reminderSent = useRef("");
  const go = (p: Page) => {
    location.hash = p;
    setPage(p);
    setMenu(false);
    setError("");
  };
  useEffect(() => {
    const hash = () => {
      setPage(route());
      setMenu(false);
    };
    const online = () => setOffline(!navigator.onLine);
    window.addEventListener("hashchange", hash);
    window.addEventListener("online", online);
    window.addEventListener("offline", online);
    const timer = setInterval(() => setToday(localDate()), 30000);
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", online);
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("motivame-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    let active = true;
    api<{ user: User | null }>("/auth/session")
      .then((r) => {
        if (active) setUser(r.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (user) {
      setDataReady(false);
      setDataError("");
      api<Dashboard>("/dashboard")
        .then((d) => {
          if (!active) return;
          setData(d);
          setDataReady(true);
        })
        .catch((e) => {
          if (!active) return;
          const message = errorText(e);
          setDataError(message);
          setError(message);
        });
    } else {
      setData(emptyDashboard);
      setDataReady(false);
      setDataError("");
    }
    return () => {
      active = false;
    };
  }, [user, dataEpoch]);
  useEffect(() => {
    setQuoteIndex(0);
  }, [today]);
  useEffect(() => {
    if (!status) return;
    const id = setTimeout(() => setStatus(""), 3500);
    return () => clearTimeout(id);
  }, [status]);
  useEffect(() => {
    const time = data.preferences.reminderTime;
    if (!time || !user) return;
    const check = () => {
      const d = new Date();
      const hm =
          String(d.getHours()).padStart(2, "0") +
          ":" +
          String(d.getMinutes()).padStart(2, "0"),
        key = localDate(d) + time;
      if (hm === time && reminderSent.current !== key) {
        reminderSent.current = key;
        setStatus("È il momento della tua pausa quotidiana.");
        if ("Notification" in window && Notification.permission === "granted")
          new Notification("MotivaMe", { body: "Prenditi un momento per te." });
      }
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [data.preferences.reminderTime, user]);
  async function mutate(
    url: string,
    method: string,
    body?: unknown,
    message = "Modifica salvata.",
  ) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await api(url, method, body);
      setData(await api<Dashboard>("/dashboard"));
      setStatus(message);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setUser(null);
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const signOut = async () => {
    setBusy(true);
    try {
      await api("/auth/logout", "POST", {});
      setUser(null);
      setData(emptyDashboard);
      setDataReady(false);
      go("home");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const showGoal = (g: Goal) => ({ ...g });
  const toggle = (g: Goal) => {
    void mutate(
      "/goals/" + g.id,
      "PATCH",
      { completed: !g.completed },
      g.completed
        ? "Obiettivo riaperto."
        : "Un piccolo passo fatto. Ben fatto!",
    );
  };
  const remove = (g: Goal) => {
    if (confirm("Eliminare questo obiettivo?"))
      void mutate(
        "/goals/" + g.id,
        "DELETE",
        undefined,
        "Obiettivo eliminato.",
      );
  };
  const edit = (g: Goal, text: string) => {
    void mutate("/goals/" + g.id, "PATCH", { text });
  };
  const dailyQuote =
    quotes[
      (quotes.findIndex((q) => q.id === quoteForDate(today).id) + quoteIndex) %
        quotes.length
    ];
  const todayGoals = data.goals.filter((g) => g.date === today),
    completed = todayGoals.filter((g) => g.completed).length;
  const dayGoals = data.goals.filter((g) => g.date === date);
  const week = Array.from({ length: 7 }, (_, i) => offsetDate(today, i - 6));
  const weekGoals = data.goals.filter((g) => week.includes(g.date));
  const weekCompleted = weekGoals.filter((g) => g.completed).length;
  const favorite = (id: number) =>
    void mutate(
      "/favorites/" + id,
      "PUT",
      { saved: !data.favorites.includes(id) },
      data.favorites.includes(id)
        ? "Rimosso dai preferiti."
        : "Salvato nei preferiti.",
    );
  const quoteCard = (q: typeof dailyQuote, hero = false) => (
    <Panel className={hero ? "quote-hero" : "quote-card"}>
      <div className="row-between">
        <span className="eyebrow">
          {hero ? "IL PENSIERO DEL GIORNO" : q.category}
        </span>
        <button
          className={
            "icon-btn heart " + (data.favorites.includes(q.id) ? "saved" : "")
          }
          aria-label={
            data.favorites.includes(q.id)
              ? "Rimuovi dai preferiti"
              : "Salva nei preferiti"
          }
          aria-pressed={data.favorites.includes(q.id)}
          disabled={busy}
          onClick={() => favorite(q.id)}
        >
          <Heart
            size={21}
            fill={data.favorites.includes(q.id) ? "currentColor" : "none"}
          />
        </button>
      </div>
      <blockquote>“{q.text}”</blockquote>
      <div className="row-between">
        <span className="small">MotivaMe · {q.category}</span>
        {hero && (
          <button
            className="text-button"
            onClick={() => setQuoteIndex((i) => i + 1)}
          >
            <RefreshCw size={15} /> Altro pensiero
          </button>
        )}
      </div>
    </Panel>
  );
  if (loading)
    return (
      <div className="loading">
        <Logo />
        <p>Un momento per te…</p>
      </div>
    );
  if (!user) {
    if (guestBreath)
      return (
        <div className="guest">
          <header>
            <Logo />
            <Button variant="secondary" onClick={() => setGuestBreath(false)}>
              <ArrowLeft size={17} /> Torna all'accesso
            </Button>
          </header>
          <Breath />
        </div>
      );
    return (
      <>
        <Auth
          offline={offline}
          onAuth={(u) => {
            setUser(u);
            setError("");
            go("home");
          }}
        />
        <button
          className="guest-link text-button"
          onClick={() => setGuestBreath(true)}
        >
          <Wind size={18} /> Prova una pausa senza account
        </button>
      </>
    );
  }
  if (!dataReady)
    return (
      <div className="loading">
        <Logo />
        {dataError ? (
          <>
            <Alert message={dataError} />
            <Button
              onClick={() => {
                setError("");
                setDataError("");
                setDataEpoch((n) => n + 1);
              }}
            >
              Riprova
            </Button>
          </>
        ) : (
          <p>Un momento per te…</p>
        )}
      </div>
    );
  const exportData = async () => {
    try {
      const d = await api("/export");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "motivame-dati.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Esportazione preparata.");
    } catch (e) {
      setError(errorText(e));
    }
  };
  const deleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/account", "DELETE", { password: deletePassword });
      setDeletePassword("");
      setUser(null);
      setData(emptyDashboard);
      setDataReady(false);
      setConfirmDelete(false);
      go("home");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="app-shell">
      <a
        className="skip"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Vai al contenuto
      </a>
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <Logo />
        <nav aria-label="Navigazione principale">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={page === id ? "active" : ""}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-info">
            <span className="avatar">
              {user.username.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{user.username}</strong>
              <small>Spazio personale</small>
            </div>
          </div>
          <button className="text-button" onClick={signOut} disabled={busy}>
            <LogOut size={18} /> Esci
          </button>
        </div>
      </aside>
      {menu && (
        <button
          className="scrim"
          onClick={() => setMenu(false)}
          aria-label="Chiudi menu"
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Apri menu"
            onClick={() => setMenu(!menu)}
          >
            <Menu size={23} />
          </button>
          <span className="mobile-brand">
            <Logo />
          </span>
          <div className="topbar-date">
            <CalendarDays size={17} />
            {formatDate(today)}
          </div>
          <button
            className="icon-btn"
            aria-label={dark ? "Tema chiaro" : "Tema scuro"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={21} /> : <Moon size={21} />}
          </button>
        </header>
        <main id="main-content" tabIndex={-1} className="content">
          <div role="status" className={status ? "toast" : "sr-only"}>
            {status}
          </div>
          {offline && (
            <div className="alert" role="status">
              Modalità offline: la pausa di respirazione rimane disponibile. Le
              modifiche ai dati richiedono una connessione.
            </div>
          )}
          <Alert message={error} />
          {page === "home" && (
            <>
              <div className="page-intro">
                <p className="eyebrow">IL TUO MOMENTO</p>
                <h1>
                  Oggi è un buon giorno
                  <br className="desktop-break" /> <em>per ricominciare.</em>
                </h1>
                <p>
                  Ogni piccola azione è un passo verso la persona che vuoi
                  essere.
                </p>
              </div>
              <div className="dashboard-grid">
                <div className="dashboard-main">
                  {quoteCard(dailyQuote, true)}
                  <Panel>
                    <div className="section-heading">
                      <div>
                        <h2>I tuoi obiettivi di oggi</h2>
                        <p className="muted">
                          {completed} di {todayGoals.length} completati
                        </p>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => {
                          setDate(today);
                          go("goals");
                        }}
                      >
                        Tutti <ChevronRight size={16} />
                      </button>
                    </div>
                    <div className="progress-track">
                      <div
                        style={{
                          width: todayGoals.length
                            ? (100 * completed) / todayGoals.length + "%"
                            : "0%",
                        }}
                      />
                    </div>
                    <GoalList
                      goals={todayGoals.map(showGoal)}
                      onToggle={toggle}
                      onDelete={remove}
                      onEdit={edit}
                      busy={busy}
                    />
                    <AddGoal
                      busy={busy}
                      onAdd={(v) =>
                        mutate(
                          "/goals",
                          "POST",
                          { date: today, text: v },
                          "Obiettivo aggiunto.",
                        )
                      }
                    />
                  </Panel>
                </div>
                <div className="dashboard-side">
                  <Panel className="week-panel">
                    <h2>La tua settimana</h2>
                    <p className="metric">
                      {weekCompleted}
                      <span> / {weekGoals.length}</span>
                    </p>
                    <p className="muted small">
                      Obiettivi completati negli ultimi 7 giorni
                    </p>
                    <div className="week-bars">
                      {week.map((d) => {
                        const g = data.goals.filter((x) => x.date === d),
                          c = g.filter((x) => x.completed).length;
                        return (
                          <div
                            key={d}
                            title={formatDate(d) + ": " + c + "/" + g.length}
                          >
                            <div className="bar-rail">
                              <div
                                style={{
                                  height: g.length
                                    ? (c / g.length) * 100 + "%"
                                    : "0%",
                                }}
                              />
                            </div>
                            <small>
                              {formatDate(d, { weekday: "short" }).slice(0, 2)}
                            </small>
                          </div>
                        );
                      })}
                    </div>
                  </Panel>
                  <Panel className="pause-panel">
                    <span className="round-icon">
                      <Wind size={24} />
                    </span>
                    <h2>Un respiro alla volta.</h2>
                    <p className="muted">
                      Metti in pausa il rumore. Due minuti per tornare al
                      presente.
                    </p>
                    <Button variant="secondary" onClick={() => go("breath")}>
                      Inizia una pausa <ArrowRight size={17} />
                    </Button>
                  </Panel>
                  <Panel className="journal-preview">
                    <span className="round-icon">
                      <BookOpen size={23} />
                    </span>
                    <h2>Come è andata oggi?</h2>
                    <p className="muted">Ascoltati. Annota quello che conta.</p>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setDate(today);
                        go("journal");
                      }}
                    >
                      Apri il diario <ArrowRight size={17} />
                    </Button>
                  </Panel>
                </div>
              </div>
            </>
          )}
          {(page === "goals" || page === "journal") && (
            <>
              <div className="page-intro">
                <p className="eyebrow">
                  {page === "goals" ? "PICCOLI PASSI" : "UNO SPAZIO SOLO TUO"}
                </p>
                <h1>
                  {page === "goals" ? "I tuoi obiettivi." : "Il tuo diario."}
                </h1>
                <p>
                  {page === "goals"
                    ? "Scegli ciò che puoi fare, un giorno alla volta."
                    : "Annota i pensieri e osserva il tuo percorso."}
                </p>
              </div>
              <div className="date-nav">
                <button
                  className="icon-btn"
                  aria-label="Giorno precedente"
                  onClick={() => setDate(offsetDate(date, -1))}
                >
                  <ChevronLeft />
                </button>
                <label className="date-label">
                  <span>{formatDate(date)}</span>
                  <input
                    aria-label="Seleziona data"
                    type="date"
                    value={date}
                    onChange={(e) => e.target.value && setDate(e.target.value)}
                  />
                </label>
                <button
                  className="icon-btn"
                  aria-label="Giorno successivo"
                  onClick={() => setDate(offsetDate(date, 1))}
                >
                  <ChevronRight />
                </button>
                <Button variant="secondary" onClick={() => setDate(today)}>
                  Oggi
                </Button>
              </div>
              {page === "goals" ? (
                <>
                  <Panel>
                    <div className="section-heading">
                      <div>
                        <h2>Le azioni del giorno</h2>
                        <p className="muted">
                          {dayGoals.filter((g) => g.completed).length} /{" "}
                          {dayGoals.length} completati
                        </p>
                      </div>
                      <CalendarDays size={23} />
                    </div>
                    <GoalList
                      goals={dayGoals}
                      onToggle={toggle}
                      onDelete={remove}
                      onEdit={edit}
                      busy={busy}
                    />
                    <AddGoal
                      busy={busy}
                      onAdd={(v) =>
                        mutate(
                          "/goals",
                          "POST",
                          { date, text: v },
                          "Obiettivo aggiunto.",
                        )
                      }
                    />
                  </Panel>
                  <Panel className="history">
                    <h2>Ultimi obiettivi</h2>
                    {data.goals.length === 0 ? (
                      <p className="muted">I tuoi obiettivi appariranno qui.</p>
                    ) : (
                      data.goals.slice(0, 12).map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setDate(g.date)}
                          className="history-row"
                        >
                          <span>
                            {g.completed ? (
                              <CircleCheck size={18} />
                            ) : (
                              <CalendarDays size={18} />
                            )}{" "}
                            {g.text}
                          </span>
                          <small>
                            {formatDate(g.date, {
                              day: "numeric",
                              month: "short",
                            })}
                          </small>
                        </button>
                      ))
                    )}
                  </Panel>
                </>
              ) : (
                <>
                  <Journal
                    key={date}
                    date={date}
                    entry={data.journal.find((j) => j.date === date)}
                    busy={busy}
                    onSave={(mood, text) =>
                      void mutate(
                        "/journal/" + date,
                        "PUT",
                        { mood, text },
                        "Riflessione salvata.",
                      )
                    }
                    onDelete={() => {
                      if (confirm("Eliminare la riflessione?"))
                        void mutate(
                          "/journal/" + date,
                          "DELETE",
                          undefined,
                          "Riflessione eliminata.",
                        );
                    }}
                  />
                  <Panel className="history">
                    <h2>Le tue riflessioni</h2>
                    {data.journal.length === 0 ? (
                      <p className="muted">
                        Le riflessioni salvate appariranno qui.
                      </p>
                    ) : (
                      data.journal.slice(0, 12).map((j) => (
                        <button
                          key={j.date}
                          className="history-row"
                          onClick={() => setDate(j.date)}
                        >
                          <span>{formatDate(j.date)}</span>
                          <small>{moods[j.mood - 1]}</small>
                        </button>
                      ))
                    )}
                  </Panel>
                </>
              )}
            </>
          )}
          {page === "breath" && <Breath />}
          {page === "favorites" && (
            <>
              <div className="page-intro">
                <p className="eyebrow">DA PORTARE CON TE</p>
                <h1>I tuoi preferiti.</h1>
                <p>Ritrova i pensieri che hai scelto di custodire.</p>
              </div>
              <div className="favorites-grid">
                {quotes
                  .filter((q) => data.favorites.includes(q.id))
                  .map((q) => (
                    <div key={q.id}>{quoteCard(q)}</div>
                  ))}
              </div>
              {data.favorites.length === 0 && (
                <Panel>
                  <div className="empty">
                    <Heart size={30} />
                    <h2>Nessun pensiero salvato</h2>
                    <p>Scegli un cuore su un pensiero per ritrovarlo qui.</p>
                    <Button onClick={() => go("home")}>
                      Scopri il pensiero di oggi
                    </Button>
                  </div>
                </Panel>
              )}
            </>
          )}
          {page === "settings" && (
            <>
              <div className="page-intro">
                <p className="eyebrow">IL TUO SPAZIO</p>
                <h1>Impostazioni.</h1>
                <p>Gestisci le tue preferenze e i tuoi dati.</p>
              </div>
              <div className="settings-stack">
                <Panel>
                  <h2>Il tuo account</h2>
                  <p className="muted">
                    Accesso come <strong>{user.username}</strong>.
                  </p>
                  <Button variant="secondary" onClick={signOut} disabled={busy}>
                    <LogOut size={17} /> Esci dall'account
                  </Button>
                </Panel>
                <Panel>
                  <h2>Promemoria quotidiano</h2>
                  <p className="muted">
                    Il promemoria funziona quando l'app è aperta. Non inviamo
                    notifiche in background.
                  </p>
                  <form
                    className="actions"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const time = new FormData(e.currentTarget).get("time");
                      void mutate("/preferences", "PUT", {
                        reminderTime: time || null,
                      });
                    }}
                  >
                    <input
                      aria-label="Orario promemoria"
                      key={data.preferences.reminderTime ?? "off"}
                      name="time"
                      type="time"
                      defaultValue={data.preferences.reminderTime ?? ""}
                    />
                    <Button type="submit" disabled={busy}>
                      Salva
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void mutate("/preferences", "PUT", {
                          reminderTime: null,
                        })
                      }
                    >
                      Disattiva
                    </Button>
                  </form>
                  {"Notification" in window && (
                    <Button
                      variant="secondary"
                      onClick={async () => {
                        try {
                          const permission =
                            await Notification.requestPermission();
                          setStatus(
                            permission === "granted"
                              ? "Notifiche consentite."
                              : "Notifiche non consentite.",
                          );
                        } catch {
                          setError(
                            "Notifiche non disponibili su questo dispositivo.",
                          );
                        }
                      }}
                    >
                      Consenti notifiche del dispositivo
                    </Button>
                  )}
                </Panel>
                <Panel>
                  <h2>Privacy e dati</h2>
                  <p className="muted">
                    Scarica una copia dei tuoi dati in formato JSON. Le
                    riflessioni e gli obiettivi sono privati, ma non cifrati
                    end-to-end.
                  </p>
                  <Button variant="secondary" onClick={exportData}>
                    <ArrowDownToLine size={17} /> Esporta dati
                  </Button>
                </Panel>
                <Panel>
                  <h2>Elimina account</h2>
                  <p className="muted">
                    Cancella definitivamente il tuo account, gli obiettivi, le
                    riflessioni e i preferiti.
                  </p>
                  {!confirmDelete ? (
                    <Button
                      variant="danger"
                      onClick={() => setConfirmDelete(true)}
                    >
                      Elimina account
                    </Button>
                  ) : (
                    <form onSubmit={deleteAccount}>
                      <label htmlFor="delete-password">
                        Conferma con la password
                      </label>
                      <input
                        id="delete-password"
                        type="password"
                        required
                        minLength={12}
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        autoComplete="current-password"
                      />
                      <div className="actions">
                        <Button type="submit" variant="danger" disabled={busy}>
                          Elimina definitivamente
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setConfirmDelete(false);
                            setDeletePassword("");
                          }}
                        >
                          Annulla
                        </Button>
                      </div>
                    </form>
                  )}
                </Panel>
              </div>
            </>
          )}
          <footer>MotivaMe · Un piccolo passo, ogni giorno.</footer>
        </main>
      </div>
    </div>
  );
}
