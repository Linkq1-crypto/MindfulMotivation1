import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

type FavoriteType = "quotes" | "audios";

export function useFavorites(type: FavoriteType, id: number, initialState?: boolean) {
  const [isFavorite, setIsFavorite] = useState(initialState || false);
  
  const { data: favorites } = useQuery<{ id: number }[]>({
    queryKey: [`/api/favorites/${type}`],
  });
  
  useEffect(() => {
    if (favorites) {
      const isInFavorites = favorites.some(item => item.id === id);
      setIsFavorite(isInFavorites);
    }
  }, [favorites, id]);
  
  const toggleFavorite = () => {
    setIsFavorite(prev => !prev);
  };
  
  return { isFavorite, toggleFavorite };
}
