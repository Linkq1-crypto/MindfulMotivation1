import { 
  quotes as quotesSchema, 
  audios as audiosSchema,
  userPreferences as userPreferencesSchema,
  quotesFavorites as quotesFavoritesSchema,
  audiosFavorites as audiosFavoritesSchema,
  dailyGoals as dailyGoalsSchema,
  type Quote, 
  type InsertQuote,
  type Audio,
  type InsertAudio,
  type UserPreferences,
  type InsertUserPreferences,
  type DailyGoal,
  type InsertDailyGoal
} from "@shared/schema";

// Mock audio URLs (in a real app, these would be actual file URLs)
const AUDIO_BASE_URL = "/audios";

// Interface for storage operations
export interface IStorage {
  // Quotes
  getDailyQuote(): Promise<Quote>;
  getPopularQuotes(): Promise<Quote[]>;
  incrementQuoteShareCount(id: number): Promise<void>;
  
  // Audio
  getAllAudio(): Promise<Audio[]>;
  
  // Favorites
  getFavoriteQuotes(): Promise<Quote[]>;
  addQuoteToFavorites(quoteId: number): Promise<Quote>;
  removeQuoteFromFavorites(quoteId: number): Promise<void>;
  getFavoriteAudios(): Promise<Audio[]>;
  addAudioToFavorites(audioId: number): Promise<Audio>;
  removeAudioFromFavorites(audioId: number): Promise<void>;
  
  // Daily Goals
  getDailyGoal(date: Date): Promise<DailyGoal | null>;
  getDailyGoals(startDate: Date, endDate: Date): Promise<DailyGoal[]>;
  createDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal>;
  updateDailyGoal(id: number, goal: Partial<DailyGoal>): Promise<DailyGoal>;
  deleteDailyGoal(id: number): Promise<void>;
  completeDailyGoal(id: number): Promise<DailyGoal>;
  
  // User preferences
  getUserPreferences(): Promise<UserPreferences>;
  updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences>;
}

// In-memory storage implementation
export class MemStorage implements IStorage {
  private quotes: Map<number, Quote>;
  private audios: Map<number, Audio>;
  private dailyGoals: Map<number, DailyGoal>;
  private userPreferences: UserPreferences;
  private favoriteQuotes: Set<number>;
  private favoriteAudios: Set<number>;
  private quoteShareCounts: Map<number, number>;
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
    this.currentQuoteId = 1;
    this.currentAudioId = 1;
    this.currentGoalId = 1;
    
    // Mock user preferences
    this.userPreferences = {
      id: 1,
      userId: 1,
      dailyQuotes: true,
      notificationTime: "09:00",
      offlineAccess: true,
      autoPlayAudio: false,
      lastUpdated: new Date()
    };
    
    // Initialize with sample data
    this.initializeSampleData();
  }
  
  private initializeSampleData() {
    // Sample quotes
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
    
    // Sample audio tracks
    const sampleAudios: InsertAudio[] = [
      {
        title: "Morning Meditation",
        fileUrl: `${AUDIO_BASE_URL}/morning-meditation.mp3`,
        duration: 180, // 3 minutes
        category: "Guided Meditation",
        isPopular: true
      },
      {
        title: "Breathing Techniques",
        fileUrl: `${AUDIO_BASE_URL}/breathing-techniques.mp3`,
        duration: 300, // 5 minutes
        category: "Stress Relief",
        isPopular: false
      },
      {
        title: "Evening Calm Down",
        fileUrl: `${AUDIO_BASE_URL}/evening-calm.mp3`,
        duration: 420, // 7 minutes
        category: "Sleep Aid",
        isPopular: false
      },
      {
        title: "Positive Affirmations",
        fileUrl: `${AUDIO_BASE_URL}/positive-affirmations.mp3`,
        duration: 240, // 4 minutes
        category: "Confidence",
        isPopular: true
      },
      {
        title: "Nature Sounds",
        fileUrl: `${AUDIO_BASE_URL}/nature-sounds.mp3`,
        duration: 600, // 10 minutes
        category: "Relaxation",
        isPopular: false
      },
      {
        title: "Focus Music",
        fileUrl: `${AUDIO_BASE_URL}/focus-music.mp3`,
        duration: 900, // 15 minutes
        category: "Productivity",
        isPopular: false
      }
    ];
    
    // Add quotes to storage
    for (const quote of sampleQuotes) {
      this.addQuote(quote);
    }
    
    // Add audios to storage
    for (const audio of sampleAudios) {
      this.addAudio(audio);
    }
  }
  
  private addQuote(insertQuote: InsertQuote): Quote {
    const id = this.currentQuoteId++;
    // Ensure isPopular is set (defaulting to false if not specified)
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
    // Ensure isPopular is set (defaulting to false if not specified)
    const audio: Audio = { 
      ...insertAudio, 
      id, 
      isPopular: insertAudio.isPopular === undefined ? false : insertAudio.isPopular 
    };
    this.audios.set(id, audio);
    return audio;
  }
  
  // === QUOTES METHODS ===
  
  // We'll track which quotes have been shown as "daily" to avoid repetition
  private dailyQuotesHistory: Set<number> = new Set();
  
  async getDailyQuote(): Promise<Quote> {
    // Get all available quotes that haven't been shown recently
    const allQuotes = Array.from(this.quotes.values());
    const availableQuotes = this.dailyQuotesHistory.size >= allQuotes.length 
      ? allQuotes // If all quotes have been shown, reset the history
      : allQuotes.filter(q => !this.dailyQuotesHistory.has(q.id));
    
    // Get a random quote from the available ones
    const randomIndex = Math.floor(Math.random() * availableQuotes.length);
    const selectedQuote = availableQuotes[randomIndex] || allQuotes[0];
    
    // Track this quote as "shown"
    this.dailyQuotesHistory.add(selectedQuote.id);
    
    // If we've shown all quotes, reset the history
    if (this.dailyQuotesHistory.size >= allQuotes.length) {
      this.dailyQuotesHistory.clear();
    }
    
    return selectedQuote;
  }
  
  async getPopularQuotes(): Promise<Quote[]> {
    return Array.from(this.quotes.values()).filter(quote => quote.isPopular);
  }
  
  async incrementQuoteShareCount(id: number): Promise<void> {
    const count = this.quoteShareCounts.get(id) || 0;
    this.quoteShareCounts.set(id, count + 1);
    
    // If a quote is shared a lot, mark it as popular
    if (count + 1 >= 5) {
      const quote = this.quotes.get(id);
      if (quote) {
        this.quotes.set(id, { ...quote, isPopular: true });
      }
    }
  }
  
  // === AUDIO METHODS ===
  
  async getAllAudio(): Promise<Audio[]> {
    return Array.from(this.audios.values());
  }
  
  // === FAVORITES METHODS ===
  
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
    return quote;
  }
  
  async removeQuoteFromFavorites(quoteId: number): Promise<void> {
    this.favoriteQuotes.delete(quoteId);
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
    return audio;
  }
  
  async removeAudioFromFavorites(audioId: number): Promise<void> {
    this.favoriteAudios.delete(audioId);
  }
  
  // === DAILY GOALS METHODS ===
  
  // Format date to string (YYYY-MM-DD) for easier date comparison
  private formatDateToString(date: Date): string {
    return date.toISOString().split('T')[0];
  }
  
  // Helper to check if two dates are the same day
  private isSameDay(date1: Date, date2: Date): boolean {
    return this.formatDateToString(date1) === this.formatDateToString(date2);
  }
  
  async getDailyGoal(date: Date): Promise<DailyGoal | null> {
    const formattedDate = this.formatDateToString(date);
    const goals = Array.from(this.dailyGoals.values());
    const matchingGoal = goals.find(goal => {
      const goalDate = typeof goal.goalDate === 'string'
        ? new Date(goal.goalDate)
        : goal.goalDate;
      return this.formatDateToString(goalDate) === formattedDate;
    });
    
    return matchingGoal || null;
  }
  
  async getDailyGoals(startDate: Date, endDate: Date): Promise<DailyGoal[]> {
    const startFormatted = this.formatDateToString(startDate);
    const endFormatted = this.formatDateToString(endDate);
    
    return Array.from(this.dailyGoals.values()).filter(goal => {
      const goalDate = typeof goal.goalDate === 'string'
        ? new Date(goal.goalDate)
        : goal.goalDate;
      const goalFormatted = this.formatDateToString(goalDate);
      return goalFormatted >= startFormatted && goalFormatted <= endFormatted;
    });
  }
  
  async createDailyGoal(goal: InsertDailyGoal): Promise<DailyGoal> {
    const id = this.currentGoalId++;
    // Convert Date to string format for storage
    const formattedDate = this.formatDateToString(goal.goalDate);
    
    const newGoal: DailyGoal = {
      ...goal,
      goalDate: formattedDate, // Store as string in the expected format
      id,
      isCompleted: false,
      createdAt: new Date(),
      completedAt: null
    };
    
    this.dailyGoals.set(id, newGoal);
    return newGoal;
  }
  
  async updateDailyGoal(id: number, updates: Partial<DailyGoal>): Promise<DailyGoal> {
    const goal = this.dailyGoals.get(id);
    if (!goal) {
      throw new Error(`Goal with ID ${id} not found`);
    }
    
    // If goalDate is a Date object, convert it to string
    let formattedUpdates = { ...updates };
    if (updates.goalDate && updates.goalDate instanceof Date) {
      formattedUpdates.goalDate = this.formatDateToString(updates.goalDate as Date);
    }
    
    const updatedGoal: DailyGoal = {
      ...goal,
      ...formattedUpdates
    };
    
    this.dailyGoals.set(id, updatedGoal);
    return updatedGoal;
  }
  
  async deleteDailyGoal(id: number): Promise<void> {
    if (!this.dailyGoals.has(id)) {
      throw new Error(`Goal with ID ${id} not found`);
    }
    
    this.dailyGoals.delete(id);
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
    return completedGoal;
  }
  
  // === USER PREFERENCES METHODS ===
  
  async getUserPreferences(): Promise<UserPreferences> {
    return this.userPreferences;
  }
  
  async updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    this.userPreferences = {
      ...this.userPreferences,
      ...preferences,
      lastUpdated: new Date()
    };
    
    return this.userPreferences;
  }
}

// Create and export storage instance
export const storage = new MemStorage();
