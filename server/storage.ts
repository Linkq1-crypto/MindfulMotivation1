import { 
  quotes as quotesSchema, 
  audios as audiosSchema,
  userPreferences as userPreferencesSchema,
  quotesFavorites as quotesFavoritesSchema,
  audiosFavorites as audiosFavoritesSchema,
  type Quote, 
  type InsertQuote,
  type Audio,
  type InsertAudio,
  type UserPreferences,
  type InsertUserPreferences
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
  
  // User preferences
  getUserPreferences(): Promise<UserPreferences>;
  updateUserPreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences>;
}

// In-memory storage implementation
export class MemStorage implements IStorage {
  private quotes: Map<number, Quote>;
  private audios: Map<number, Audio>;
  private userPreferences: UserPreferences;
  private favoriteQuotes: Set<number>;
  private favoriteAudios: Set<number>;
  private quoteShareCounts: Map<number, number>;
  private currentQuoteId: number;
  private currentAudioId: number;
  
  constructor() {
    this.quotes = new Map();
    this.audios = new Map();
    this.favoriteQuotes = new Set();
    this.favoriteAudios = new Set();
    this.quoteShareCounts = new Map();
    this.currentQuoteId = 1;
    this.currentAudioId = 1;
    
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
    const quote: Quote = { ...insertQuote, id };
    this.quotes.set(id, quote);
    this.quoteShareCounts.set(id, 0);
    return quote;
  }
  
  private addAudio(insertAudio: InsertAudio): Audio {
    const id = this.currentAudioId++;
    const audio: Audio = { ...insertAudio, id };
    this.audios.set(id, audio);
    return audio;
  }
  
  // === QUOTES METHODS ===
  
  async getDailyQuote(): Promise<Quote> {
    // In a real app, this would select a random quote each day
    // For now, we'll just use the first quote as the daily one
    return this.quotes.get(1) || Array.from(this.quotes.values())[0];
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
