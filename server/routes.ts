import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // === QUOTES API ROUTES ===
  
  // Get quote of the day
  app.get("/api/quotes/daily", async (_req, res) => {
    try {
      const quote = await storage.getDailyQuote();
      res.json(quote);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch daily quote" });
    }
  });
  
  // Refresh quote of the day (force a new random quote)
  app.post("/api/quotes/refresh", async (_req, res) => {
    try {
      const quote = await storage.getDailyQuote();
      res.json(quote);
    } catch (error) {
      res.status(500).json({ message: "Failed to refresh daily quote" });
    }
  });
  
  // Get popular quotes
  app.get("/api/quotes/popular", async (_req, res) => {
    try {
      const quotes = await storage.getPopularQuotes();
      res.json(quotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch popular quotes" });
    }
  });
  
  // Share a quote (increment share count)
  app.post("/api/quotes/:id/share", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.incrementQuoteShareCount(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to share quote" });
    }
  });
  
  // === AUDIO API ROUTES ===
  
  // Get all audio tracks
  app.get("/api/audios", async (_req, res) => {
    try {
      const audios = await storage.getAllAudio();
      res.json(audios);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audio tracks" });
    }
  });
  
  // === FAVORITES API ROUTES ===
  
  // Get favorite quotes
  app.get("/api/favorites/quotes", async (_req, res) => {
    try {
      const favoriteQuotes = await storage.getFavoriteQuotes();
      res.json(favoriteQuotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch favorite quotes" });
    }
  });
  
  // Add quote to favorites
  app.post("/api/favorites/quotes", async (req, res) => {
    try {
      const { quoteId } = req.body;
      const quote = await storage.addQuoteToFavorites(quoteId);
      res.json(quote);
    } catch (error) {
      res.status(500).json({ message: "Failed to add quote to favorites" });
    }
  });
  
  // Remove quote from favorites
  app.delete("/api/favorites/quotes/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.removeQuoteFromFavorites(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove quote from favorites" });
    }
  });
  
  // Get favorite audios
  app.get("/api/favorites/audios", async (_req, res) => {
    try {
      const favoriteAudios = await storage.getFavoriteAudios();
      res.json(favoriteAudios);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch favorite audios" });
    }
  });
  
  // Add audio to favorites
  app.post("/api/favorites/audios", async (req, res) => {
    try {
      const { audioId } = req.body;
      const audio = await storage.addAudioToFavorites(audioId);
      res.json(audio);
    } catch (error) {
      res.status(500).json({ message: "Failed to add audio to favorites" });
    }
  });
  
  // Remove audio from favorites
  app.delete("/api/favorites/audios/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.removeAudioFromFavorites(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove audio from favorites" });
    }
  });
  
  // === USER PREFERENCES API ROUTES ===
  
  // Get user preferences
  app.get("/api/user/preferences", async (_req, res) => {
    try {
      const preferences = await storage.getUserPreferences();
      res.json(preferences);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user preferences" });
    }
  });
  
  // Update user preferences
  app.post("/api/user/preferences", async (req, res) => {
    try {
      const updatedPreferences = await storage.updateUserPreferences(req.body);
      res.json(updatedPreferences);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user preferences" });
    }
  });
  
  // Sync offline data
  app.post("/api/sync", async (_req, res) => {
    try {
      // This would actually sync data for real offline access
      // For now, just return success
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to sync data" });
    }
  });

  return httpServer;
}
