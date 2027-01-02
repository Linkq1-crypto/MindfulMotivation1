import QuoteOfTheDay from "@/components/QuoteOfTheDay";
import AudioPlayer from "@/components/AudioPlayer";
import AudioList from "@/components/AudioList";
import PopularQuotes from "@/components/PopularQuotes";
import { useQuery } from "@tanstack/react-query";
import { Audio, Quote } from "@shared/schema";
import { useAudioPlayer } from "@/context/AudioPlayerContext";

function Home() {
  const { data: dailyQuote, isLoading: quoteLoading, error: quoteError } = useQuery<Quote>({
    queryKey: ["/api/quotes/daily"],
  });

  const { data: audios, isLoading: audiosLoading, error: audiosError } = useQuery<Audio[]>({
    queryKey: ["/api/audios"],
  });

  const { data: popularQuotes } = useQuery<Quote[]>({
    queryKey: ["/api/quotes/popular"],
  });

  const { currentAudio, playAudio } = useAudioPlayer();

  const featuredAudio = currentAudio || (audios && audios.length > 0 ? audios[0] : null);

  return (
    <>
      <section className="mb-8">
        <h2 className="text-lg font-heading font-medium mb-3 text-gray-600 dark:text-gray-300">
          Quote of the Day
        </h2>
        {quoteLoading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
          </div>
        ) : quoteError ? (
          <p className="text-sm text-red-500">Unable to load the quote of the day.</p>
        ) : dailyQuote ? (
          <QuoteOfTheDay quote={dailyQuote} />
        ) : null}
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-heading font-medium mb-3 text-gray-600 dark:text-gray-300">
          Mindfulness Audio
        </h2>

        {audiosLoading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
          </div>
        ) : audiosError ? (
          <p className="text-sm text-red-500">Unable to load audio tracks.</p>
        ) : (
          <>
            {featuredAudio && <AudioPlayer audio={featuredAudio} className="mb-5" />}

            {audios && audios.length > 0 && (
              <AudioList
                audios={audios}
                onPlay={playAudio}
                excludeId={featuredAudio?.id}
              />
            )}
          </>
        )}
      </section>

      {popularQuotes && popularQuotes.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-heading font-medium mb-3 text-gray-600 dark:text-gray-300">
            Most Popular Quotes
          </h2>
          <PopularQuotes quotes={popularQuotes} />
        </section>
      )}
    </>
  );
}

export default Home;
