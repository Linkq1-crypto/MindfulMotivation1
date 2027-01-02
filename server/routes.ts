import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage, toDateKey } from "./storage";

const LOCAL_USER_ID = 1;

const idParamSchema = z.coerce.number().int().positive();
const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");
const favoriteQuoteSchema = z.object({
  quoteId: z.coerce.number().int().positive(),
});
const favoriteAudioSchema = z.object({
  audioId: z.coerce.number().int().positive(),
});
const createGoalSchema = z.object({
  goalDate: dateKeySchema,
  goalText: z.string().trim().min(1).max(500),
  userId: z.coerce.number().int().positive().optional(),
});
const updateGoalSchema = z.object({
  goalText: z.string().trim().min(1).max(500).optional(),
  goalDate: dateKeySchema.optional(),
  isCompleted: z.boolean().optional(),
});
const preferencesSchema = z.object({
  dailyQuotes: z.boolean().optional(),
  notificationTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  offlineAccess: z.boolean().optional(),
  autoPlayAudio: z.boolean().optional(),
});

function parseId(value: string): number {
  return idParamSchema.parse(value);
}

function notFound(res: { status: (code: number) => { json: (body: unknown) => void } }, message: string) {
  return res.status(404).json({ message });
}

function badRequest(res: { status: (code: number) => { json: (body: unknown) => void } }, error: unknown) {
  const message = error instanceof z.ZodError ? error.issues[0]?.message || "Invalid request" : "Invalid request";
  return res.status(400).json({ message });
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  app.get("/api/quotes/daily", async (_req, res) => {
    try {
      const quote = await storage.getDailyQuote();
      res.json(quote);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch daily quote" });
    }
  });

  app.post("/api/quotes/refresh", async (_req, res) => {
    try {
      const quote = await storage.refreshDailyQuote();
      res.json(quote);
    } catch (error) {
      res.status(500).json({ message: "Failed to refresh daily quote" });
    }
  });

  app.get("/api/quotes/popular", async (_req, res) => {
    try {
      const quotes = await storage.getPopularQuotes();
      res.json(quotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch popular quotes" });
    }
  });

  app.post("/api/quotes/:id/share", async (req, res) => {
    try {
      const id = parseId(req.params.id);
      await storage.incrementQuoteShareCount(id);
      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("not found")) {
        return notFound(res, error.message);
      }
      res.status(500).json({ message: "Failed to share quote" });
    }
  });

  app.get("/api/audios", async (_req, res) => {
    try {
      const audios = await storage.getAllAudio();
      res.json(audios);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audio tracks" });
    }
  });

  app.get("/api/favorites/quotes", async (_req, res) => {
    try {
      const favoriteQuotes = await storage.getFavoriteQuotes();
      res.json(favoriteQuotes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch favorite quotes" });
    }
  });

  app.post("/api/favorites/quotes", async (req, res) => {
    try {
      const { quoteId } = favoriteQuoteSchema.parse(req.body);
      const quote = await storage.addQuoteToFavorites(quoteId);
      res.json(quote);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("not found")) {
        return notFound(res, error.message);
      }
      res.status(500).json({ message: "Failed to add quote to favorites" });
    }
  });

  app.delete("/api/favorites/quotes/:id", async (req, res) => {
    try {
      const id = parseId(req.params.id);
      await storage.removeQuoteFromFavorites(id);
      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      res.status(500).json({ message: "Failed to remove quote from favorites" });
    }
  });

  app.get("/api/favorites/audios", async (_req, res) => {
    try {
      const favoriteAudios = await storage.getFavoriteAudios();
      res.json(favoriteAudios);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch favorite audios" });
    }
  });

  app.post("/api/favorites/audios", async (req, res) => {
    try {
      const { audioId } = favoriteAudioSchema.parse(req.body);
      const audio = await storage.addAudioToFavorites(audioId);
      res.json(audio);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("not found")) {
        return notFound(res, error.message);
      }
      res.status(500).json({ message: "Failed to add audio to favorites" });
    }
  });

  app.delete("/api/favorites/audios/:id", async (req, res) => {
    try {
      const id = parseId(req.params.id);
      await storage.removeAudioFromFavorites(id);
      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      res.status(500).json({ message: "Failed to remove audio from favorites" });
    }
  });

  app.get("/api/user/preferences", async (_req, res) => {
    try {
      const preferences = await storage.getUserPreferences();
      res.json(preferences);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user preferences" });
    }
  });

  app.post("/api/user/preferences", async (req, res) => {
    try {
      const updates = preferencesSchema.parse(req.body);
      const updatedPreferences = await storage.updateUserPreferences(updates);
      res.json(updatedPreferences);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      res.status(500).json({ message: "Failed to update user preferences" });
    }
  });

  app.post("/api/sync", async (_req, res) => {
    try {
      const [quotes, audios, favoriteQuotes, favoriteAudios, preferences] = await Promise.all([
        storage.getPopularQuotes(),
        storage.getAllAudio(),
        storage.getFavoriteQuotes(),
        storage.getFavoriteAudios(),
        storage.getUserPreferences(),
      ]);
      const dailyQuote = await storage.getDailyQuote();

      res.json({
        success: true,
        syncedAt: new Date().toISOString(),
        data: {
          dailyQuote,
          quotes,
          audios,
          favoriteQuotes,
          favoriteAudios,
          preferences,
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to sync data" });
    }
  });

  app.get("/api/goals/daily", async (req, res) => {
    try {
      const dateParam = typeof req.query.date === "string" ? req.query.date : toDateKey(new Date());
      const date = dateKeySchema.parse(dateParam);
      const goal = await storage.getDailyGoal(date);
      res.json(goal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      res.status(500).json({ message: "Failed to fetch daily goal" });
    }
  });

  app.get("/api/goals", async (req, res) => {
    try {
      const today = new Date();
      const startOfMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
      const endOfMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const endOfMonth = toDateKey(endOfMonthDate);

      const startDate = typeof req.query.start === "string" ? dateKeySchema.parse(req.query.start) : startOfMonth;
      const endDate = typeof req.query.end === "string" ? dateKeySchema.parse(req.query.end) : endOfMonth;

      const goals = await storage.getDailyGoals(startDate, endDate);
      res.json(goals);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post("/api/goals", async (req, res) => {
    try {
      const { goalDate, goalText } = createGoalSchema.parse(req.body);
      const newGoal = await storage.createDailyGoal({
        userId: LOCAL_USER_ID,
        goalDate: new Date(`${goalDate}T00:00:00`),
        goalText,
        isCompleted: false
      });

      res.status(201).json(newGoal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("already exists")) {
        return res.status(409).json({ message: error.message });
      }
      console.error("Error creating goal:", error);
      res.status(500).json({ message: "Failed to create goal" });
    }
  });

  app.put("/api/goals/:id", async (req, res) => {
    try {
      const id = parseId(req.params.id);
      const updates = updateGoalSchema.parse(req.body);
      const updatedGoal = await storage.updateDailyGoal(id, updates);
      res.json(updatedGoal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("not found")) {
        return notFound(res, error.message);
      }
      res.status(500).json({ message: "Failed to update goal" });
    }
  });

  app.delete("/api/goals/:id", async (req, res) => {
    try {
      const id = parseId(req.params.id);
      await storage.deleteDailyGoal(id);
      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("not found")) {
        return notFound(res, error.message);
      }
      res.status(500).json({ message: "Failed to delete goal" });
    }
  });

  app.post("/api/goals/:id/complete", async (req, res) => {
    try {
      const id = parseId(req.params.id);
      const completedGoal = await storage.completeDailyGoal(id);
      res.json(completedGoal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return badRequest(res, error);
      }
      if (error instanceof Error && error.message.includes("not found")) {
        return notFound(res, error.message);
      }
      res.status(500).json({ message: "Failed to mark goal as complete" });
    }
  });

  return httpServer;
}
