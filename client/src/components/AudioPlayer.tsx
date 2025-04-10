import { Audio } from "@shared/schema";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { SkipBack, SkipForward, Play, Pause, Music } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useFavorites } from "@/hooks/useFavorites";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";

interface AudioPlayerProps {
  audio: Audio;
  className?: string;
}

function AudioPlayer({ audio, className = "" }: AudioPlayerProps) {
  const { currentAudio, isPlaying, togglePlayPause, currentTime, duration, progress } = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites("audios", audio.id);
  
  const isCurrentlyPlaying = currentAudio?.id === audio.id && isPlaying;
  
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
  
  const handleToggleFavorite = () => {
    toggleFavoriteMutation.mutate(isFavorite);
  };
  
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-md p-5 transition-all hover:shadow-lg ${className}`}>
      <div className="flex items-center mb-4">
        <div className="w-14 h-14 rounded-lg bg-primary flex items-center justify-center mr-4">
          <Music className="h-8 w-8 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-heading font-medium text-gray-900 dark:text-white">
            {audio.title}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {formatTime(duration)} • {audio.category}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          onClick={handleToggleFavorite}
          disabled={toggleFavoriteMutation.isPending}
        >
          <Heart 
            className={`h-5 w-5 ${isFavorite ? 'text-primary dark:text-secondary fill-current' : 'text-gray-500 hover:text-primary dark:text-gray-400 dark:hover:text-secondary'}`} 
          />
        </Button>
      </div>
      
      <div className="relative w-full bg-gray-200 dark:bg-gray-700 h-1 rounded-full overflow-hidden mb-3">
        <div 
          className="absolute top-0 left-0 h-full bg-primary dark:bg-secondary rounded-full audio-progress"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {formatTime(currentTime)}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {formatTime(duration)}
        </span>
      </div>
      
      <div className="flex justify-center items-center space-x-4 mt-3">
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-secondary transition-colors"
        >
          <SkipBack className="h-6 w-6" />
        </Button>
        
        <Button
          className="p-3 bg-primary dark:bg-secondary text-white rounded-full hover:bg-opacity-90 transition-colors"
          size="icon"
          onClick={togglePlayPause}
        >
          {isCurrentlyPlaying ? (
            <Pause className="h-6 w-6" />
          ) : (
            <Play className="h-6 w-6 ml-1" />
          )}
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-secondary transition-colors"
        >
          <SkipForward className="h-6 w-6" />
        </Button>
      </div>
    </div>
  );
}

export default AudioPlayer;
