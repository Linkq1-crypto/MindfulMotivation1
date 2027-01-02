import { createContext, useContext, useState, ReactNode, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Audio as AudioType, UserPreferences } from "@shared/schema";

interface AudioPlayerContextType {
  currentAudio: AudioType | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  playAudio: (audio: AudioType) => void;
  pauseAudio: () => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seekTo: (time: number) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const [currentAudio, setCurrentAudio] = useState<AudioType | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentAudioRef = useRef<AudioType | null>(null);
  const playlistRef = useRef<AudioType[]>([]);
  const autoPlayAttempted = useRef(false);

  const { data: audios } = useQuery<AudioType[]>({
    queryKey: ["/api/audios"],
  });
  const { data: preferences } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
  });

  useEffect(() => {
    playlistRef.current = audios || [];
  }, [audios]);

  useEffect(() => {
    currentAudioRef.current = currentAudio;
  }, [currentAudio]);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();

      audioRef.current.addEventListener("timeupdate", () => {
        if (audioRef.current) {
          const nextDuration = audioRef.current.duration || 0;
          setCurrentTime(audioRef.current.currentTime);
          setProgress(nextDuration ? (audioRef.current.currentTime / nextDuration) * 100 : 0);
        }
      });

      audioRef.current.addEventListener("loadedmetadata", () => {
        if (audioRef.current) {
          setDuration(audioRef.current.duration);
        }
      });

      audioRef.current.addEventListener("ended", () => {
        setIsPlaying(false);
        setCurrentTime(0);
        setProgress(0);
      });

      audioRef.current.addEventListener("error", () => {
        setIsPlaying(false);
      });
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  const startPlayback = (audio: AudioType) => {
    if (!audioRef.current) {
      return;
    }

    setCurrentAudio(audio);
    currentAudioRef.current = audio;
    audioRef.current.src = audio.fileUrl;
    audioRef.current.load();
    audioRef.current.play()
      .then(() => setIsPlaying(true))
      .catch(err => {
        console.error("Error playing audio:", err);
        setIsPlaying(false);
      });
  };

  const playAudio = (audio: AudioType) => {
    if (!audioRef.current) {
      return;
    }

    if (currentAudioRef.current && currentAudioRef.current.id === audio.id) {
      if (!audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(err => {
            console.error("Error playing audio:", err);
            setIsPlaying(false);
          });
      }
      return;
    }

    startPlayback(audio);
  };

  const pauseAudio = () => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const togglePlayPause = () => {
    if (!audioRef.current) {
      return;
    }

    const activeAudio = currentAudioRef.current || playlistRef.current[0];
    if (!activeAudio) {
      return;
    }

    if (!currentAudioRef.current) {
      startPlayback(activeAudio);
      return;
    }

    if (!audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(err => {
          console.error("Error playing audio:", err);
          setIsPlaying(false);
        });
    }
  };

  const playByOffset = (offset: number) => {
    const playlist = playlistRef.current;
    if (playlist.length === 0) {
      return;
    }

    const currentId = currentAudioRef.current?.id;
    const currentIndex = currentId ? playlist.findIndex((item) => item.id === currentId) : -1;
    const nextIndex = currentIndex === -1
      ? 0
      : (currentIndex + offset + playlist.length) % playlist.length;
    startPlayback(playlist[nextIndex]);
  };

  const playNext = () => playByOffset(1);
  const playPrevious = () => playByOffset(-1);

  const seekTo = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
      setProgress(duration ? (time / duration) * 100 : 0);
    }
  };

  useEffect(() => {
    if (autoPlayAttempted.current) {
      return;
    }
    if (preferences?.autoPlayAudio && audios && audios.length > 0) {
      autoPlayAttempted.current = true;
      startPlayback(audios[0]);
    }
  }, [preferences?.autoPlayAudio, audios]);

  return (
    <AudioPlayerContext.Provider
      value={{
        currentAudio,
        isPlaying,
        currentTime,
        duration,
        progress,
        playAudio,
        pauseAudio,
        togglePlayPause,
        playNext,
        playPrevious,
        seekTo,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext);
  if (context === undefined) {
    throw new Error("useAudioPlayer must be used within an AudioPlayerProvider");
  }
  return context;
}
