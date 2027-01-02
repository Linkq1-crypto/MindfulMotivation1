import fs from "fs";
import path from "path";
import {
  type Quote,
  type InsertQuote,
  type Audio,
  type InsertAudio,
  type UserPreferences,
  type DailyGoal,
  type InsertDailyGoal
} from "@shared/schema";

const AUDIO_BASE_URL = "/audios";
const LOCAL_USER_ID = 1;
const STORE_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(STORE_DIR, "store.json");

export function toDateKey(value: Date | string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date");
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

interface PersistedState {
  dailyGoals: DailyGoal[];
  userPreferences: UserPreferences;
  favoriteQuotes: number[];
  favoriteAudios: number[];
  quoteShareCounts: Record<string, number>;
  dailyQuoteByDate: Record<string, number>;
  currentGoalId: number;
}

export interface IStorage {
  getDailyQuote(): Promise<Quote>;
  refreshDailyQuote(): Promise<Quote>;
  getPopularQuotes(): Promise<Quote[]>;
  incrementQuoteShareCount(id: number): Promise<void>;

  getAllAudio(): Promise<Audio[]>;

  getFavoriteQuotes(): Promise<Quote[]>;
  addQuoteToFavorites(quoteId: number): Promise<Quote>;
  removeQuoteFromFavorites(quoteId: number): Promise<void>;
  getFavoriteAudios(): Promise<Audio[]>;
  addAudioToFavorites(audioId: number): Promise<Audio>;
  removeAudioFromFavorites(audioId: number): Promise<void>;

  getDailyGoal(date: Date | string): Promise<DailyGoal | null>;
  getDailyGoals(startDate: Date | string, endDate: Date | string): Promise<DailyGoal[]>;
  createDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal>;
  updateDailyGoal(id: number, goal: Partial<DailyGoal>): Promise<DailyGoal>;
  deleteDailyGoal(id: number): Promise<void>;
  completeDailyGoal(id: number): Promise<DailyGoal>;

  getUserPreferences(): Promise<UserPreferences>;
  updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences>;
}

export class MemStorage implements IStorage {
  private quotes: Map<number, Quote>;
  private audios: Map<number, Audio>;
  private dailyGoals: Map<number, DailyGoal>;
  private userPreferences: UserPreferences;
  private favoriteQuotes: Set<number>;
  private favoriteAudios: Set<number>;
  private quoteShareCounts: Map<number, number>;
  private dailyQuoteByDate: Map<string, number>;
  private currentQuoteId: number;
  private currentAudioId: number;
  private currentGoalId: number;

  constructor() {
    this.quotes = new Map();
    this.audios = new Map();
    this.dailyGoals = new Map();
    this.favoriteQuotes = new Set();
    this.favoriteAudios = new Set();
    this.quoteShareCounts = new Map();
    this.dailyQuoteByDate = new Map();
    this.currentQuoteId = 1;
    this.currentAudioId = 1;
    this.currentGoalId = 1;

    this.userPreferences = {
      id: 1,
      userId: LOCAL_USER_ID,
      dailyQuotes: true,
      notificationTime: "09:00",
      offlineAccess: true,
      autoPlayAudio: false,
      lastUpdated: new Date()
    };

    this.initializeSampleData();
    this.loadPersistedState();
  }

  private initializeSampleData() {
    const sampleQuotes: InsertQuote[] = [
      {
        text: "The only way to do great work is to love what you do. If you haven't found it yet, keep looking. Don't settle.",
        author: "Steve Jobs",
        category: "Inspiration",
        isPopular: true
      },
      {
        text: "Your time is limited, so don't waste it living someone else's life.",
        author: "Steve Jobs",
        category: "Life",
        isPopular: true
      },
      {
        text: "The future belongs to those who believe in the beauty of their dreams.",
        author: "Eleanor Roosevelt",
        category: "Dreams",
        isPopular: true
      },
      {
        text: "Happiness is not something ready-made. It comes from your own actions.",
        author: "Dalai Lama",
        category: "Happiness",
        isPopular: true
      },
      {
        text: "It always seems impossible until it's done.",
        author: "Nelson Mandela",
        category: "Perseverance",
        isPopular: false
      },
      {
        text: "Success is not final, failure is not fatal: It is the courage to continue that counts.",
        author: "Winston Churchill",
        category: "Success",
        isPopular: false
      },
      {
        text: "Believe you can and you're halfway there.",
        author: "Theodore Roosevelt",
        category: "Confidence",
        isPopular: false
      },
      {
        text: "Everything you've ever wanted is on the other side of fear.",
        author: "George Addair",
        category: "Fear",
        isPopular: false
      },
      {
        text: "Set yourself a small goal every day and pursue it with consistency: this is how a new talent is born, forged by perseverance.",
        author: "MotivaMe User",
        category: "Goals",
        isPopular: true
      }
    ];

    const sampleAudios: InsertAudio[] = [
      {
        title: "Morning Meditation",
        fileUrl: `${AUDIO_BASE_URL}/morning-meditation.wav`,
        duration: 12,
        category: "Guided Meditation",
        isPopular: true
      },
      {
        title: "Breathing Techniques",
        fileUrl: `${AUDIO_BASE_URL}/breathing-techniques.wav`,
        duration: 12,
        category: "Stress Relief",
        isPopular: false
      },
      {
        title: "Evening Calm Down",
        fileUrl: `${AUDIO_BASE_URL}/evening-calm.wav`,
        duration: 12,
        category: "Sleep Aid",
        isPopular: false
      },
      {
        title: "Positive Affirmations",
        fileUrl: `${AUDIO_BASE_URL}/positive-affirmations.wav`,
        duration: 12,
        category: "Confidence",
        isPopular: true
      },
      {
        title: "Nature Sounds",
        fileUrl: `${AUDIO_BASE_URL}/nature-sounds.wav`,
        duration: 12,
        category: "Relaxation",
        isPopular: false
      },
      {
        title: "Focus Music",
        fileUrl: `${AUDIO_BASE_URL}/focus-music.wav`,
        duration: 12,
        category: "Productivity",
        isPopular: false
      }
    ];

    for (const quote of sampleQuotes) {
      this.addQuote(quote);
    }

    for (const audio of sampleAudios) {
      this.addAudio(audio);
    }
  }

  private addQuote(insertQuote: InsertQuote): Quote {
    const id = this.currentQuoteId++;
    const quote: Quote = {
      ...insertQuote,
      id,
      isPopular: insertQuote.isPopular === undefined ? false : insertQuote.isPopular
    };
    this.quotes.set(id, quote);
    this.quoteShareCounts.set(id, 0);
    return quote;
  }

  private addAudio(insertAudio: InsertAudio): Audio {
    const id = this.currentAudioId++;
    const audio: Audio = {
      ...insertAudio,
      id,
      isPopular: insertAudio.isPopular === undefined ? false : insertAudio.isPopular
    };
    this.audios.set(id, audio);
    return audio;
  }

  private loadPersistedState() {
    try {
      if (!fs.existsSync(STORE_PATH)) {
        return;
      }

      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as PersistedState;

      this.dailyGoals = new Map(
        (parsed.dailyGoals || []).map((goal) => [
          goal.id,
          {
            ...goal,
            createdAt: new Date(goal.createdAt),
            completedAt: goal.completedAt ? new Date(goal.completedAt) : null,
          },
        ]),
      );
      this.favoriteQuotes = new Set(parsed.favoriteQuotes || []);
      this.favoriteAudios = new Set(parsed.favoriteAudios || []);
      this.quoteShareCounts = new Map(
        Object.entries(parsed.quoteShareCounts || {}).map(([id, count]) => [Number(id), count]),
      );
      this.dailyQuoteByDate = new Map(Object.entries(parsed.dailyQuoteByDate || {}));
      this.currentGoalId = parsed.currentGoalId || this.currentGoalId;

      if (parsed.userPreferences) {
        this.userPreferences = {
          ...this.userPreferences,
          ...parsed.userPreferences,
          id: 1,
          userId: LOCAL_USER_ID,
          lastUpdated: new Date(parsed.userPreferences.lastUpdated),
        };
      }
    } catch (error) {
      console.error("Failed to load local store, starting from sample data:", error);
    }
  }

  private persist() {
    try {
      fs.mkdirSync(STORE_DIR, { recursive: true });
      const payload: PersistedState = {
        dailyGoals: Array.from(this.dailyGoals.values()),
        userPreferences: this.userPreferences,
        favoriteQuotes: Array.from(this.favoriteQuotes.values()),
        favoriteAudios: Array.from(this.favoriteAudios.values()),
        quoteShareCounts: Object.fromEntries(this.quoteShareCounts.entries()),
        dailyQuoteByDate: Object.fromEntries(this.dailyQuoteByDate.entries()),
        currentGoalId: this.currentGoalId,
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2));
    } catch (error) {
      console.error("Failed to persist local store:", error);
    }
  }

  private pickQuoteForDate(dateKey: string): Quote {
    const allQuotes = Array.from(this.quotes.values());
    if (allQuotes.length === 0) {
      throw new Error("No quotes available");
    }

    let hash = 0;
    for (let i = 0; i < dateKey.length; i++) {
      hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
    }

    return allQuotes[hash % allQuotes.length];
  }

  async getDailyQuote(): Promise<Quote> {
    const dateKey = todayKey();
    const existingId = this.dailyQuoteByDate.get(dateKey);
    if (existingId) {
      const existing = this.quotes.get(existingId);
      if (existing) {
        return existing;
      }
    }

    const selectedQuote = this.pickQuoteForDate(dateKey);
    this.dailyQuoteByDate.set(dateKey, selectedQuote.id);
    this.persist();
    return selectedQuote;
  }

  async refreshDailyQuote(): Promise<Quote> {
    const current = await this.getDailyQuote();
    const allQuotes = Array.from(this.quotes.values());
    const alternatives = allQuotes.filter((quote) => quote.id !== current.id);
    const pool = alternatives.length > 0 ? alternatives : allQuotes;
    const selectedQuote = pool[Math.floor(Math.random() * pool.length)];
    this.dailyQuoteByDate.set(todayKey(), selectedQuote.id);
    this.persist();
    return selectedQuote;
  }

  async getPopularQuotes(): Promise<Quote[]> {
    return Array.from(this.quotes.values()).filter(quote => quote.isPopular);
  }

  async incrementQuoteShareCount(id: number): Promise<void> {
    if (!this.quotes.has(id)) {
      throw new Error(`Quote with ID ${id} not found`);
    }

    const count = this.quoteShareCounts.get(id) || 0;
    this.quoteShareCounts.set(id, count + 1);

    if (count + 1 >= 5) {
      const quote = this.quotes.get(id);
      if (quote) {
        this.quotes.set(id, { ...quote, isPopular: true });
      }
    }

    this.persist();
  }

  async getAllAudio(): Promise<Audio[]> {
    return Array.from(this.audios.values());
  }

  async getFavoriteQuotes(): Promise<Quote[]> {
    return Array.from(this.quotes.values()).filter(quote =>
      this.favoriteQuotes.has(quote.id)
    );
  }

  async addQuoteToFavorites(quoteId: number): Promise<Quote> {
    const quote = this.quotes.get(quoteId);
    if (!quote) {
      throw new Error(`Quote with ID ${quoteId} not found`);
    }

    this.favoriteQuotes.add(quoteId);
    this.persist();
    return quote;
  }

  async removeQuoteFromFavorites(quoteId: number): Promise<void> {
    this.favoriteQuotes.delete(quoteId);
    this.persist();
  }

  async getFavoriteAudios(): Promise<Audio[]> {
    return Array.from(this.audios.values()).filter(audio =>
      this.favoriteAudios.has(audio.id)
    );
  }

  async addAudioToFavorites(audioId: number): Promise<Audio> {
    const audio = this.audios.get(audioId);
    if (!audio) {
      throw new Error(`Audio with ID ${audioId} not found`);
    }

    this.favoriteAudios.add(audioId);
    this.persist();
    return audio;
  }

  async removeAudioFromFavorites(audioId: number): Promise<void> {
    this.favoriteAudios.delete(audioId);
    this.persist();
  }

  async getDailyGoal(date: Date | string): Promise<DailyGoal | null> {
    const formattedDate = toDateKey(date);
    const matchingGoal = Array.from(this.dailyGoals.values()).find(
      (goal) => toDateKey(goal.goalDate) === formattedDate,
    );
    return matchingGoal || null;
  }

  async getDailyGoals(startDate: Date | string, endDate: Date | string): Promise<DailyGoal[]> {
    const startFormatted = toDateKey(startDate);
    const endFormatted = toDateKey(endDate);

    return Array.from(this.dailyGoals.values())
      .filter(goal => {
        const goalFormatted = toDateKey(goal.goalDate);
        return goalFormatted >= startFormatted && goalFormatted <= endFormatted;
      })
      .sort((a, b) => toDateKey(a.goalDate).localeCompare(toDateKey(b.goalDate)));
  }

  async createDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal> {
    const formattedDate = toDateKey(goal.goalDate);
    const existing = await this.getDailyGoal(formattedDate);
    if (existing) {
      throw new Error("A goal already exists for this date");
    }

    const id = this.currentGoalId++;
    const newGoal: DailyGoal = {
      ...goal,
      userId: LOCAL_USER_ID,
      goalDate: formattedDate,
      id,
      isCompleted: false,
      createdAt: new Date(),
      completedAt: null
    };

    this.dailyGoals.set(id, newGoal);
    this.persist();
    return newGoal;
  }

  async updateDailyGoal(id: number, updates: Partial<DailyGoal>): Promise<DailyGoal> {
    const goal = this.dailyGoals.get(id);
    if (!goal) {
      throw new Error(`Goal with ID ${id} not found`);
    }

    const formattedUpdates: Partial<DailyGoal> = { ...updates };
    if (updates.goalDate) {
      formattedUpdates.goalDate = toDateKey(updates.goalDate);
    }

    const updatedGoal: DailyGoal = {
      ...goal,
      ...formattedUpdates,
      id: goal.id,
      userId: LOCAL_USER_ID,
    };

    this.dailyGoals.set(id, updatedGoal);
    this.persist();
    return updatedGoal;
  }

  async deleteDailyGoal(id: number): Promise<void> {
    if (!this.dailyGoals.has(id)) {
      throw new Error(`Goal with ID ${id} not found`);
    }

    this.dailyGoals.delete(id);
    this.persist();
  }

  async completeDailyGoal(id: number): Promise<DailyGoal> {
    const goal = this.dailyGoals.get(id);
    if (!goal) {
      throw new Error(`Goal with ID ${id} not found`);
    }

    const completedGoal: DailyGoal = {
      ...goal,
      isCompleted: true,
      completedAt: new Date()
    };

    this.dailyGoals.set(id, completedGoal);
    this.persist();
    return completedGoal;
  }

  async getUserPreferences(): Promise<UserPreferences> {
    return this.userPreferences;
  }

  async updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    this.userPreferences = {
      ...this.userPreferences,
      dailyQuotes: preferences.dailyQuotes ?? this.userPreferences.dailyQuotes,
      notificationTime: preferences.notificationTime ?? this.userPreferences.notificationTime,
      offlineAccess: preferences.offlineAccess ?? this.userPreferences.offlineAccess,
      autoPlayAudio: preferences.autoPlayAudio ?? this.userPreferences.autoPlayAudio,
      lastUpdated: new Date()
    };

    this.persist();
    return this.userPreferences;
  }
}

export const storage = new MemStorage();
