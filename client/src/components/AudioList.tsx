import { Audio } from "@shared/schema";
import { Play, Music } from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { Heart } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { formatTime } from "@/lib/utils";

interface AudioListProps {
  audios: Audio[];
  onPlay: (audio: Audio) => void;
  excludeId?: number;
  showFavorites?: boolean;
}

function AudioList({ audios, onPlay, excludeId, showFavorites = false }: AudioListProps) {
  // Filter out excluded audio (usually the one that's playing in the main player)
  const filteredAudios = excludeId 
    ? audios.filter(audio => audio.id !== excludeId)
    : audios;
  
  return (
    <div className="grid grid-cols-1 gap-3">
      {filteredAudios.map(audio => (
        <AudioListItem 
          key={audio.id} 
          audio={audio} 
          onPlay={onPlay} 
          showFavoriteButton={showFavorites}
        />
      ))}
    </div>
  );
}

interface AudioListItemProps {
  audio: Audio;
  onPlay: (audio: Audio) => void;
  showFavoriteButton?: boolean;
}

function AudioListItem({ audio, onPlay, showFavoriteButton }: AudioListItemProps) {
  const { isFavorite, toggleFavorite } = useFavorites("audios", audio.id);
  
  const toggleFavoriteMutation = useMutation({
    mutationFn: async (isFavorite: boolean) => {
      if (isFavorite) {
        await apiRequest("DELETE", `/api/favorites/audios/${audio.id}`);
      } else {
        await apiRequest("POST", "/api/favorites/audios", { audioId: audio.id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites/audios"] });
      toggleFavorite();
    },
  });
  
  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoriteMutation.mutate(isFavorite);
  };
  
  return (
    <div 
      className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-3 flex items-center transition-all hover:shadow-md cursor-pointer"
      onClick={() => onPlay(audio)}
    >
      <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center mr-3">
        <Music className="h-5 w-5 text-white" />
      </div>
      <div className="flex-1">
        <h3 className="font-medium text-gray-900 dark:text-white text-sm">
          {audio.title}
        </h3>
        <p className="text-xs text-gray-600 dark:text-gray-400">
          {formatTime(audio.duration)} • {audio.category}
        </p>
      </div>
      
      {showFavoriteButton ? (
        <button 
          className="p-2 text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary"
          onClick={handleToggleFavorite}
          disabled={toggleFavoriteMutation.isPending}
        >
          <Heart 
            className={`h-5 w-5 ${isFavorite ? 'text-primary dark:text-secondary fill-current' : ''}`} 
          />
        </button>
      ) : (
        <button className="p-2 text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary">
          <Play className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export default AudioList;
