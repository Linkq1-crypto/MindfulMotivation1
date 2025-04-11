import { Quote } from "@shared/schema";
import { Heart, Share2, RefreshCw } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useFavorites } from "@/hooks/useFavorites";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

interface QuoteOfTheDayProps {
  quote: Quote;
}

function QuoteOfTheDay({ quote: initialQuote }: QuoteOfTheDayProps) {
  const [currentQuote, setCurrentQuote] = useState<Quote>(initialQuote);
  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites("quotes", currentQuote.id);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const client = useQueryClient();
  
  // Update current quote when initial quote changes from parent
  useEffect(() => {
    setCurrentQuote(initialQuote);
  }, [initialQuote]);
  
  const toggleFavoriteMutation = useMutation({
    mutationFn: async (isFavorite: boolean) => {
      if (isFavorite) {
        await apiRequest("DELETE", `/api/favorites/quotes/${currentQuote.id}`);
      } else {
        await apiRequest("POST", "/api/favorites/quotes", { quoteId: currentQuote.id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites/quotes"] });
      toggleFavorite();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update favorites: ${error}`,
        variant: "destructive",
      });
    },
  });
  
  const handleShareMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/quotes/${currentQuote.id}/share`, {});
    },
    onSuccess: () => {
      toast({
        title: "Quote Shared",
        description: "Quote has been copied to your clipboard.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to share quote: ${error}`,
        variant: "destructive",
      });
    },
  });
  
  const handleToggleFavorite = () => {
    toggleFavoriteMutation.mutate(isFavorite);
  };
  
  const handleShare = () => {
    // Copy quote to clipboard
    const quoteText = `"${currentQuote.text}" - ${currentQuote.author}`;
    navigator.clipboard.writeText(quoteText).catch(err => {
      console.error("Could not copy text: ", err);
    });
    
    // Call the share API
    handleShareMutation.mutate();
  };
  
  const refreshQuoteMutation = useMutation({
    mutationFn: async () => {
      console.log("Refreshing quote...");
      try {
        const result = await apiRequest<Quote>("POST", "/api/quotes/refresh");
        console.log("Refresh result:", result);
        return result;
      } catch (error) {
        console.error("Refresh error:", error);
        throw error;
      }
    },
    onSuccess: (newQuote) => {
      console.log("Refresh success, new quote:", newQuote);
      // Update the cache with the new quote
      client.setQueryData(["/api/quotes/daily"], newQuote);
      
      // Update local state to trigger animations
      setCurrentQuote(newQuote);
      
      toast({
        title: "Quote Refreshed",
        description: "Enjoy your new quote of the day!",
      });
    },
    onError: (error) => {
      console.error("Refresh onError handler:", error);
      toast({
        title: "Error",
        description: `Failed to refresh quote: ${error}`,
        variant: "destructive",
      });
    },
    onSettled: () => {
      console.log("Refresh settled");
      setIsRefreshing(false);
    }
  });
  
  const handleRefreshQuote = () => {
    console.log("Refresh button clicked");
    if (isRefreshing) {
      console.log("Already refreshing, ignoring click");
      return;
    }
    
    setIsRefreshing(true);
    refreshQuoteMutation.mutate();
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 transition-all hover:shadow-lg"
      whileHover={{ y: -5 }}
    >
      <div className="flex justify-between mb-4">
        <motion.span 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="text-xs font-medium text-primary dark:text-secondary px-2 py-1 bg-accent dark:bg-opacity-20 rounded-full"
        >
          {currentQuote.category}
        </motion.span>
        <motion.span 
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="text-xs text-gray-500 dark:text-gray-400"
        >
          {format(new Date(), "MMMM d, yyyy")}
        </motion.span>
      </div>
      <motion.blockquote 
        className="mb-4 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuote.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ 
              type: "spring", 
              stiffness: 300, 
              damping: 30, 
              duration: 0.5 
            }}
          >
            <motion.p 
              className="text-lg font-quote italic text-gray-800 dark:text-gray-200"
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              "{currentQuote.text}"
            </motion.p>
            
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent mt-4"
            />
          </motion.div>
        </AnimatePresence>
      </motion.blockquote>
      <div className="flex justify-between items-center">
        <AnimatePresence mode="wait">
          <motion.cite 
            key={currentQuote.id}
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 5 }}
            transition={{ delay: 0.6, duration: 0.3 }}
            className="text-sm font-medium text-gray-600 dark:text-gray-400"
          >
            {currentQuote.author}
          </motion.cite>
        </AnimatePresence>
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7, duration: 0.3 }}
          className="flex space-x-1"
        >
          <motion.button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={handleRefreshQuote}
            disabled={isRefreshing}
            whileTap={{ scale: 0.9 }}
            whileHover={{ 
              scale: 1.1,
              transition: { duration: 0.2 }
            }}
          >
            <motion.div
              animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }}
              transition={isRefreshing ? { 
                repeat: Infinity, 
                duration: 1,
                ease: "linear" 
              } : { duration: 0.2 }}
            >
              <RefreshCw className="h-5 w-5 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary" />
            </motion.div>
          </motion.button>
          <motion.button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={handleToggleFavorite}
            disabled={toggleFavoriteMutation.isPending}
            whileTap={{ scale: 0.9 }}
            whileHover={{ 
              scale: 1.1,
              transition: { duration: 0.2 }
            }}
          >
            <Heart 
              className={`h-5 w-5 ${isFavorite ? 'text-primary dark:text-secondary fill-current' : 'text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary'}`} 
            />
          </motion.button>
          <motion.button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={handleShare}
            disabled={handleShareMutation.isPending}
            whileTap={{ scale: 0.9 }}
            whileHover={{ 
              scale: 1.1,
              transition: { duration: 0.2 }
            }}
          >
            <Share2 className="h-5 w-5 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary" />
          </motion.button>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default QuoteOfTheDay;
