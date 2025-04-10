import { useQuery } from "@tanstack/react-query";
import { Quote, Audio } from "@shared/schema";
import QuoteCard from "@/components/QuoteCard";
import AudioList from "@/components/AudioList";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function Favorites() {
  const { data: favoriteQuotes, isLoading: quotesLoading } = useQuery<Quote[]>({
    queryKey: ["/api/favorites/quotes"],
  });
  
  const { data: favoriteAudios, isLoading: audiosLoading } = useQuery<Audio[]>({
    queryKey: ["/api/favorites/audios"],
  });
  
  const { playAudio } = useAudioPlayer();
  
  return (
    <div>
      <h1 className="text-2xl font-heading font-semibold mb-6">Your Favorites</h1>
      
      <Tabs defaultValue="quotes" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="quotes">Quotes</TabsTrigger>
          <TabsTrigger value="audios">Audio</TabsTrigger>
        </TabsList>
        
        <TabsContent value="quotes">
          {quotesLoading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
            </div>
          ) : favoriteQuotes && favoriteQuotes.length > 0 ? (
            <div className="space-y-3">
              {favoriteQuotes.map(quote => (
                <QuoteCard 
                  key={quote.id} 
                  quote={quote} 
                  isFavorite={true}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-gray-500">
              <p className="mb-2">You don't have any favorite quotes yet</p>
              <p className="text-sm">Browse quotes and tap the heart icon to add them here</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="audios">
          {audiosLoading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
            </div>
          ) : favoriteAudios && favoriteAudios.length > 0 ? (
            <AudioList 
              audios={favoriteAudios} 
              onPlay={playAudio}
              showFavorites={true}
            />
          ) : (
            <div className="text-center py-10 text-gray-500">
              <p className="mb-2">You don't have any favorite audio tracks yet</p>
              <p className="text-sm">Play audio and tap the heart icon to add them here</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Favorites;
