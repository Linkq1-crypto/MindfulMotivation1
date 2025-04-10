import { Quote } from "@shared/schema";
import { Heart } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useFavorites } from "@/hooks/useFavorites";
import { motion } from "framer-motion";

interface QuoteCardProps {
  quote: Quote;
  isFavorite?: boolean;
}

function QuoteCard({ quote, isFavorite: initialFavorite }: QuoteCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites("quotes", quote.id, initialFavorite);
  
  const toggleFavoriteMutation = useMutation({
    mutationFn: async (isFavorite: boolean) => {
      if (isFavorite) {
        await apiRequest("DELETE", `/api/favorites/quotes/${quote.id}`);
      } else {
        await apiRequest("POST", "/api/favorites/quotes", { quoteId: quote.id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites/quotes"] });
      toggleFavorite();
    },
  });
  
  const handleToggleFavorite = () => {
    toggleFavoriteMutation.mutate(isFavorite);
  };
  
  return (
    <motion.div 
      className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 transition-all hover:shadow-md"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      whileHover={{ 
        scale: 1.02,
        boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
        transition: { duration: 0.2 }
      }}
    >
      <motion.p 
        className="text-gray-800 dark:text-gray-200 font-quote text-sm italic mb-2"
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
      >
        "{quote.text}"
      </motion.p>
      <motion.div 
        className="flex justify-between items-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.3 }}
      >
        <motion.cite 
          className="text-xs font-medium text-gray-600 dark:text-gray-400"
          initial={{ x: -10 }}
          animate={{ x: 0 }}
          transition={{ delay: 0.3, duration: 0.2 }}
        >
          {quote.author}
        </motion.cite>
        <motion.button
          className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          onClick={handleToggleFavorite}
          disabled={toggleFavoriteMutation.isPending}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.1 }}
        >
          <Heart 
            className={`h-4 w-4 ${isFavorite ? 'text-primary dark:text-secondary fill-current' : 'text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary'}`} 
          />
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

export default QuoteCard;
