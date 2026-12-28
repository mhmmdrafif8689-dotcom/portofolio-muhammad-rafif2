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
  isDefaultAmbient: boolean;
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

// Futuristic dark-navy chord progression (frequencies in Hz): Am9, Fmaj7, Cmaj7, Em7
const AMBIENT_CHORDS: number[][] = [
  [110.0, 164.81, 196.0, 246.94, 329.63],
  [87.31, 130.81, 164.81, 220.0, 261.63],
  [130.81, 196.0, 246.94, 293.66, 392.0],
  [82.41, 123.47, 146.83, 196.0, 246.94],
];

interface AmbientEngine {
  ctx: AudioContext;
  masterGain: GainNode;
  oscillators: OscillatorNode[];
  timer: number;
}

function createAmbientEngine(initialGain: number): AmbientEngine | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;

  // Warm low-pass filter so the synth pad feels silky and deep
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 540;
  filter.Q.value = 0.9;

  filter.connect(masterGain);
  masterGain.connect(ctx.destination);

  const chord0 = AMBIENT_CHORDS[0];
  const oscillators: OscillatorNode[] = [];
  const voiceGains: GainNode[] = [];

  chord0.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? 'sine' : i % 2 === 0 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    // Slight detune for lush cinematic width
    osc.detune.value = (i - 2) * 4.5;

    const vg = ctx.createGain();
    vg.gain.value = i === 0 ? 0.24 : 0.095;

    osc.connect(vg);
    vg.connect(filter);
    osc.start();
    oscillators.push(osc);
    voiceGains.push(vg);
  });

  // Gentle filter breathing
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.value = 0.11;
  lfoGain.gain.value = 170;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  oscillators.push(lfo);

  // Smooth fade-in
  masterGain.gain.setTargetAtTime(Math.max(0.0001, initialGain * 0.42), ctx.currentTime, 0.8);

  let step = 0;
  const timer = window.setInterval(() => {
    step = (step + 1) % AMBIENT_CHORDS.length;
    const chord = AMBIENT_CHORDS[step];
    const now = ctx.currentTime;
    for (let i = 0; i < chord.length; i++) {
      oscillators[i]?.frequency.setTargetAtTime(chord[i], now, 1.35);
    }
  }, 6500);

  return { ctx, masterGain, oscillators, timer };
}

function stopAmbientEngine(engine: AmbientEngine | null) {
  if (!engine) return;
  window.clearInterval(engine.timer);
  try {
    engine.masterGain.gain.setTargetAtTime(0.0001, engine.ctx.currentTime, 0.18);
  } catch {
    // Ignore context closing timing
  }
  window.setTimeout(() => {
    engine.oscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Already stopped
      }
    });
    engine.ctx.close().catch(() => {});
  }, 260);
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const { data } = usePortfolio();
  const safeUrl = sanitizeMediaUrl(data.profile.music_url);
  const isDefaultAmbient = !safeUrl;
  const trackTitle = safeUrl
    ? data.profile.music_title || 'Portfolio Background Music'
    : 'Digital Atmosphere (Default)';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambientRef = useRef<AmbientEngine | null>(null);
  const userManuallyStoppedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.55);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  // Sync volume/mute into active engine
  const syncOutputGain = useCallback((vol: number, muted: boolean) => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = vol;
      audio.muted = muted;
    }
    const ambient = ambientRef.current;
    if (ambient && ambient.ctx.state !== 'closed') {
      const target = muted ? 0.0001 : Math.max(0.0001, vol * 0.42);
      ambient.masterGain.gain.setTargetAtTime(target, ambient.ctx.currentTime, 0.12);
    }
  }, []);

  // Prepare HTMLAudioElement for owner-uploaded MP3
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
      stopAmbientEngine(ambientRef.current);
      ambientRef.current = null;
    };
  }, []);

  const startPlayback = useCallback(async () => {
    setPlaybackError(null);
    setMusicEnabled(true);

    if (safeUrl) {
      // Stop default ambient synth if owner uploaded an MP3
      if (ambientRef.current) {
        stopAmbientEngine(ambientRef.current);
        ambientRef.current = null;
      }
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
    }

    // Default futuristic ambient synth when no MP3 has been uploaded yet
    try {
      if (!ambientRef.current || ambientRef.current.ctx.state === 'closed') {
        ambientRef.current = createAmbientEngine(isMuted ? 0 : volume);
      }
      const engine = ambientRef.current;
      if (!engine) return false;
      if (engine.ctx.state === 'suspended') {
        await Promise.race([
          engine.ctx.resume().catch(() => {}),
          new Promise((resolve) => window.setTimeout(resolve, 180)),
        ]);
      }
      if (engine.ctx.state === 'running') {
        const target = isMuted ? 0.0001 : Math.max(0.0001, volume * 0.42);
        engine.masterGain.gain.setTargetAtTime(target, engine.ctx.currentTime, 0.25);
        setIsPlaying(true);
        setAutoplayBlocked(false);
        return true;
      }
      setAutoplayBlocked(true);
      setIsPlaying(false);
      return false;
    } catch {
      setAutoplayBlocked(true);
      setIsPlaying(false);
      return false;
    }
  }, [safeUrl, isMuted, volume]);

  // Load owner MP3 source whenever it changes & auto-start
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
    } else if (audio.src !== safeUrl) {
      audio.src = safeUrl;
      audio.load();
      if (ambientRef.current) {
        stopAmbientEngine(ambientRef.current);
        ambientRef.current = null;
      }
    }

    if (!userManuallyStoppedRef.current) {
      void startPlayback();
    }
  }, [safeUrl]);

  // If browser blocked immediate autoplay on open, seamlessly start on the first user gesture anywhere
  useEffect(() => {
    if (!autoplayBlocked || userManuallyStoppedRef.current) return;

    const unlockOnGesture = () => {
      if (userManuallyStoppedRef.current) return;
      void startPlayback();
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'touchstart', 'click', 'keydown'];
    events.forEach((evt) => window.addEventListener(evt, unlockOnGesture, { once: true, passive: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, unlockOnGesture));
    };
  }, [autoplayBlocked, startPlayback]);

  useEffect(() => {
    syncOutputGain(volume, isMuted);
  }, [volume, isMuted, syncOutputGain]);

  const enableAndPlay = useCallback(async () => {
    userManuallyStoppedRef.current = false;
    setIsMuted(false);
    await startPlayback();
  }, [startPlayback]);

  const disableMusic = useCallback(() => {
    userManuallyStoppedRef.current = true;
    setMusicEnabled(false);
    setAutoplayBlocked(false);
    setIsPlaying(false);
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    if (ambientRef.current) {
      stopAmbientEngine(ambientRef.current);
      ambientRef.current = null;
    }
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (isPlaying) {
      userManuallyStoppedRef.current = true;
      setIsPlaying(false);
      if (safeUrl) {
        audioRef.current?.pause();
      } else if (ambientRef.current && ambientRef.current.ctx.state === 'running') {
        await ambientRef.current.ctx.suspend();
      }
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
      hasTrack: true,
      isDefaultAmbient,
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
      isDefaultAmbient,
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
