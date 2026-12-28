import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { sanitizeMediaUrl } from '../lib/urlSafety';
import { usePortfolio } from './PortfolioContext';

interface MusicContextValue {
  hasTrack: boolean;
  trackTitle: string;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  musicEnabled: boolean;
  autoplayBlocked: boolean;
  playbackError: string | null;
  enableAndPlay: () => Promise<void>;
  disableMusic: () => void;
  togglePlayPause: () => Promise<void>;
  toggleMute: () => void;
  setVolume: (next: number) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const { data } = usePortfolio();
  const safeUrl = sanitizeMediaUrl(data.profile.music_url);
  const hasTrack = Boolean(safeUrl);
  const trackTitle = safeUrl
    ? data.profile.music_title || 'Portfolio Background Music'
    : 'No Track Uploaded';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userManuallyStoppedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.55);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const syncOutputGain = useCallback((vol: number, muted: boolean) => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = vol;
      audio.muted = muted;
    }
  }, []);

  // Prepare HTMLAudioElement strictly for owner-uploaded MP3 (zero synthetic noise)
  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    const onPlay = () => {
      setIsPlaying(true);
      setAutoplayBlocked(false);
    };
    const onPause = () => setIsPlaying(false);
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onError = () => {
      setIsPlaying(false);
      setPlaybackError('Audio file could not be played.');
    };
    const onEnded = () => {
      if (userManuallyStoppedRef.current) return;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      audio.src = '';
    };
  }, []);

  const startPlayback = useCallback(async () => {
    setPlaybackError(null);
    if (!safeUrl) {
      setIsPlaying(false);
      setAutoplayBlocked(false);
      return false;
    }

    setMusicEnabled(true);
    const audio = audioRef.current;
    if (!audio) return false;
    try {
      await audio.play();
      setIsPlaying(true);
      setAutoplayBlocked(false);
      return true;
    } catch {
      setAutoplayBlocked(true);
      setIsPlaying(false);
      return false;
    }
  }, [safeUrl]);

  // Load owner MP3 source whenever it changes; stay completely silent if no track exists
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlaybackError(null);

    if (!safeUrl) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setAutoplayBlocked(false);
      return;
    }

    if (audio.src !== safeUrl) {
      audio.src = safeUrl;
      audio.load();
    }

    if (!userManuallyStoppedRef.current) {
      void startPlayback();
    }
  }, [safeUrl, startPlayback]);

  // If browser blocked immediate autoplay of uploaded MP3, start on first user gesture
  useEffect(() => {
    if (!hasTrack || !autoplayBlocked || userManuallyStoppedRef.current) return;

    const unlockOnGesture = () => {
      if (userManuallyStoppedRef.current) return;
      void startPlayback();
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'touchstart', 'click', 'keydown'];
    events.forEach((evt) =>
      window.addEventListener(evt, unlockOnGesture, { once: true, passive: true })
    );
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, unlockOnGesture));
    };
  }, [hasTrack, autoplayBlocked, startPlayback]);

  useEffect(() => {
    syncOutputGain(volume, isMuted);
  }, [volume, isMuted, syncOutputGain]);

  const enableAndPlay = useCallback(async () => {
    if (!safeUrl) return;
    userManuallyStoppedRef.current = false;
    setIsMuted(false);
    await startPlayback();
  }, [safeUrl, startPlayback]);

  const disableMusic = useCallback(() => {
    userManuallyStoppedRef.current = true;
    setMusicEnabled(false);
    setAutoplayBlocked(false);
    setIsPlaying(false);
    audioRef.current?.pause();
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (!safeUrl) return;
    if (isPlaying) {
      userManuallyStoppedRef.current = true;
      setIsPlaying(false);
      audioRef.current?.pause();
      return;
    }
    userManuallyStoppedRef.current = false;
    await startPlayback();
  }, [isPlaying, safeUrl, startPlayback]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setVolumeState(clamped);
    if (clamped > 0) {
      setIsMuted(false);
    }
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      hasTrack,
      trackTitle,
      isPlaying,
      isMuted,
      volume,
      currentTime,
      duration,
      musicEnabled,
      autoplayBlocked,
      playbackError,
      enableAndPlay,
      disableMusic,
      togglePlayPause,
      toggleMute,
      setVolume,
    }),
    [
      hasTrack,
      trackTitle,
      isPlaying,
      isMuted,
      volume,
      currentTime,
      duration,
      musicEnabled,
      autoplayBlocked,
      playbackError,
      enableAndPlay,
      disableMusic,
      togglePlayPause,
      toggleMute,
      setVolume,
    ]
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) {
    throw new Error('useMusic must be used inside MusicProvider');
  }
  return ctx;
}
