import { Quote } from "@shared/schema";
import { Heart } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useFavorites } from "@/hooks/useFavorites";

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
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 transition-all hover:shadow-md">
      <p className="text-gray-800 dark:text-gray-200 font-quote text-sm italic mb-2">
        "{quote.text}"
      </p>
      <div className="flex justify-between items-center">
        <cite className="text-xs font-medium text-gray-600 dark:text-gray-400">
          {quote.author}
        </cite>
        <button
          className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          onClick={handleToggleFavorite}
          disabled={toggleFavoriteMutation.isPending}
        >
          <Heart 
            className={`h-4 w-4 ${isFavorite ? 'text-primary dark:text-secondary fill-current' : 'text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary'}`} 
          />
        </button>
      </div>
    </div>
  );
}

export default QuoteCard;
