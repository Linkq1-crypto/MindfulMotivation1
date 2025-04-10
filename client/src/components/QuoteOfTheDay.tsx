import { Quote } from "@shared/schema";
import { Heart, Share2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useFavorites } from "@/hooks/useFavorites";

interface QuoteOfTheDayProps {
  quote: Quote;
}

function QuoteOfTheDay({ quote }: QuoteOfTheDayProps) {
  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites("quotes", quote.id);
  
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
      await apiRequest("POST", `/api/quotes/${quote.id}/share`, {});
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
    const quoteText = `"${quote.text}" - ${quote.author}`;
    navigator.clipboard.writeText(quoteText).catch(err => {
      console.error("Could not copy text: ", err);
    });
    
    // Call the share API
    handleShareMutation.mutate();
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 transition-all hover:shadow-lg">
      <div className="flex justify-between mb-4">
        <span className="text-xs font-medium text-primary dark:text-secondary px-2 py-1 bg-accent dark:bg-opacity-20 rounded-full">
          {quote.category}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {format(new Date(), "MMMM d, yyyy")}
        </span>
      </div>
      <blockquote className="mb-4">
        <p className="text-lg font-quote italic text-gray-800 dark:text-gray-200">
          "{quote.text}"
        </p>
      </blockquote>
      <div className="flex justify-between items-center">
        <cite className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {quote.author}
        </cite>
        <div className="flex space-x-1">
          <button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={handleToggleFavorite}
            disabled={toggleFavoriteMutation.isPending}
          >
            <Heart 
              className={`h-5 w-5 ${isFavorite ? 'text-primary dark:text-secondary fill-current' : 'text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary'}`} 
            />
          </button>
          <button 
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            onClick={handleShare}
            disabled={handleShareMutation.isPending}
          >
            <Share2 className="h-5 w-5 text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default QuoteOfTheDay;
