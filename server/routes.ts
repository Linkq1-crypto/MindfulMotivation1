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

  // === DAILY GOALS API ROUTES ===
  
  // Get daily goal for specific date
  app.get("/api/goals/daily", async (req, res) => {
    try {
      // Get date from query parameter or use today
      const dateParam = req.query.date as string;
      const date = dateParam ? new Date(dateParam) : new Date();
      
      const goal = await storage.getDailyGoal(date);
      res.json(goal);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch daily goal" });
    }
  });
  
  // Get goals for date range
  app.get("/api/goals", async (req, res) => {
    try {
      // Get date range from query parameters or use current month
      const startParam = req.query.start as string;
      const endParam = req.query.end as string;
      
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      
      const startDate = startParam ? new Date(startParam) : startOfMonth;
      const endDate = endParam ? new Date(endParam) : endOfMonth;
      
      const goals = await storage.getDailyGoals(startDate, endDate);
      res.json(goals);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });
  
  // Create a new daily goal
  app.post("/api/goals", async (req, res) => {
    try {
      const { userId, goalDate, goalText } = req.body;
      
      // Validate required fields
      if (!userId || !goalDate || !goalText) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      // Create the goal
      const dateObj = new Date(goalDate);
      // Convert goalDate to a string in the format yyyy-MM-dd
      const newGoal = await storage.createDailyGoal({
        userId,
        goalDate: dateObj,
        goalText,
        isCompleted: false
      });
      
      res.status(201).json(newGoal);
    } catch (error) {
      res.status(500).json({ message: "Failed to create goal" });
    }
  });
  
  // Update a goal
  app.put("/api/goals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      // Convert date string to Date object if present
      if (updates.goalDate && typeof updates.goalDate === 'string') {
        updates.goalDate = new Date(updates.goalDate);
      }
      
      const updatedGoal = await storage.updateDailyGoal(id, updates);
      res.json(updatedGoal);
    } catch (error) {
      res.status(500).json({ message: "Failed to update goal" });
    }
  });
  
  // Delete a goal
  app.delete("/api/goals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteDailyGoal(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete goal" });
    }
  });
  
  // Mark a goal as complete
  app.post("/api/goals/:id/complete", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const completedGoal = await storage.completeDailyGoal(id);
      res.json(completedGoal);
    } catch (error) {
      res.status(500).json({ message: "Failed to mark goal as complete" });
    }
  });

  return httpServer;
}
