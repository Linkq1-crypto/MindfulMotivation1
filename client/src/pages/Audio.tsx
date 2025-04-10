import { useQuery } from "@tanstack/react-query";
import { Audio as AudioType } from "@shared/schema";
import AudioPlayer from "@/components/AudioPlayer";
import AudioList from "@/components/AudioList";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

function AudioPage() {
  const [searchTerm, setSearchTerm] = useState("");
  
  const { data: audios, isLoading } = useQuery<AudioType[]>({
    queryKey: ["/api/audios"],
  });
  
  const { currentAudio, playAudio } = useAudioPlayer();
  
  // Filter audios based on search term
  const filteredAudios = audios?.filter(audio => 
    audio.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    audio.category.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Group audios by category
  const audiosByCategory = filteredAudios?.reduce((acc, audio) => {
    if (!acc[audio.category]) {
      acc[audio.category] = [];
    }
    acc[audio.category].push(audio);
    return acc;
  }, {} as Record<string, AudioType[]>);
  
  return (
    <div>
      <h1 className="text-2xl font-heading font-semibold mb-6">Mindfulness Audio</h1>
      
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
        <Input 
          placeholder="Search by title or category..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>
      
      {currentAudio && (
        <div className="mb-6">
          <h2 className="text-lg font-heading font-medium mb-3 text-gray-600 dark:text-gray-300">
            Now Playing
          </h2>
          <AudioPlayer audio={currentAudio} />
        </div>
      )}
      
      {isLoading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        </div>
      ) : audiosByCategory && Object.keys(audiosByCategory).length > 0 ? (
        Object.entries(audiosByCategory).map(([category, categoryAudios]) => (
          <div key={category} className="mb-8">
            <h2 className="text-lg font-heading font-medium mb-3 text-gray-600 dark:text-gray-300">
              {category}
            </h2>
            <AudioList audios={categoryAudios} onPlay={playAudio} />
          </div>
        ))
      ) : (
        <div className="text-center py-10 text-gray-500">
          {searchTerm ? "No audio matches your search" : "No audio available"}
        </div>
      )}
    </div>
  );
}

export default AudioPage;
