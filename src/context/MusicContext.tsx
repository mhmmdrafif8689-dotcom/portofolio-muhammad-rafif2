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
  enableAndPlay: (restart?: boolean) => Promise<void>;
  pauseForIntro: () => void;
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
  const wasPlayingBeforeHideRef = useRef(false);
  const safeUrlRef = useRef<string | null>(safeUrl);
  safeUrlRef.current = safeUrl;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.55);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [autoPlayArmed, setAutoPlayArmed] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const syncOutputGain = useCallback((vol: number, muted: boolean) => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = vol;
      audio.muted = muted;
    }
  }, []);

  // Prepare HTMLAudioElement strictly for owner-uploaded MP3 + auto-stop when leaving page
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
      if (userManuallyStoppedRef.current || document.hidden) return;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    };

    // Pause immediately when user switches tab, minimizes browser, locks phone, or leaves site
    const pauseForBackground = () => {
      if (!audio.paused) {
        wasPlayingBeforeHideRef.current = true;
        audio.pause();
      } else {
        wasPlayingBeforeHideRef.current = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseForBackground();
      } else if (
        safeUrlRef.current &&
        !userManuallyStoppedRef.current &&
        wasPlayingBeforeHideRef.current
      ) {
        wasPlayingBeforeHideRef.current = false;
        audio.play().catch(() => {
          setAutoplayBlocked(true);
        });
      }
    };

    const handlePageHide = () => {
      wasPlayingBeforeHideRef.current = false;
      audio.pause();
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    return () => {
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      audio.src = '';
    };
  }, []);

  const attemptDirectPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !safeUrlRef.current || document.hidden || userManuallyStoppedRef.current) {
      return Promise.resolve(false);
    }
    setPlaybackError(null);
    setMusicEnabled(true);
    // Call audio.play() synchronously so mobile browsers preserve the user gesture token
    return audio
      .play()
      .then(() => {
        setIsPlaying(true);
        setAutoplayBlocked(false);
        return true;
      })
      .catch(() => {
        setAutoplayBlocked(true);
        setIsPlaying(false);
        return false;
      });
  }, []);

  // Preload owner MP3 source immediately during intro so playback has ZERO delay when portfolio appears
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
      wasPlayingBeforeHideRef.current = false;
      return;
    }

    if (audio.getAttribute('src') !== safeUrl) {
      audio.src = safeUrl;
      audio.load();
    }

    // Never autoplay while intro is still visible — wait until portfolio arms playback
    if (autoPlayArmed && !userManuallyStoppedRef.current && !document.hidden) {
      void attemptDirectPlay();
    }
  }, [safeUrl, autoPlayArmed, attemptDirectPlay]);

  // Synchronous first-gesture unlock (tap/click/key/wheel) ONLY after intro has ended and portfolio is shown
  useEffect(() => {
    if (!autoPlayArmed || !hasTrack || isPlaying || userManuallyStoppedRef.current) return;

    const unlockNow = () => {
      if (userManuallyStoppedRef.current || document.hidden) return;
      void attemptDirectPlay();
    };

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
      'wheel',
    ];
    events.forEach((evt) => window.addEventListener(evt, unlockNow, { passive: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, unlockNow));
    };
  }, [autoPlayArmed, hasTrack, isPlaying, attemptDirectPlay]);

  useEffect(() => {
    syncOutputGain(volume, isMuted);
  }, [volume, isMuted, syncOutputGain]);

  const enableAndPlay = useCallback(
    async (restart = false) => {
      setAutoPlayArmed(true);
      if (!safeUrlRef.current) return;
      userManuallyStoppedRef.current = false;
      setIsMuted(false);
      const audio = audioRef.current;
      if (audio && restart) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata finishes buffering
        }
      }
      await attemptDirectPlay();
    },
    [attemptDirectPlay]
  );

  const pauseForIntro = useCallback(() => {
    setAutoPlayArmed(false);
    wasPlayingBeforeHideRef.current = false;
    setAutoplayBlocked(false);
    setIsPlaying(false);
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
  }, []);

  const disableMusic = useCallback(() => {
    userManuallyStoppedRef.current = true;
    wasPlayingBeforeHideRef.current = false;
    setMusicEnabled(false);
    setAutoplayBlocked(false);
    setIsPlaying(false);
    audioRef.current?.pause();
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (!safeUrl) return;
    if (isPlaying) {
      userManuallyStoppedRef.current = true;
      wasPlayingBeforeHideRef.current = false;
      setIsPlaying(false);
      audioRef.current?.pause();
      return;
    }
    setAutoPlayArmed(true);
    userManuallyStoppedRef.current = false;
    await attemptDirectPlay();
  }, [isPlaying, safeUrl, attemptDirectPlay]);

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
      pauseForIntro,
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
      pauseForIntro,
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
