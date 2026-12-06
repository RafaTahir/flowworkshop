import { Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { cityFlyoverMedia, cityFlyoverMobile } from './cityHubPresentation';
import { CityHubPoster } from './CityHubView';

type ConnectionPreference = EventTarget & { saveData?: boolean; effectiveType?: string };
type Playback = 'still' | 'starting' | 'playing' | 'paused' | 'ended';

export default function CityFlyover({ media }: { media: ReturnType<typeof cityFlyoverMedia> }) {
  const poster = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const requested = useRef(0);
  const triedDefault = useRef(false);
  const [posterReady, setPosterReady] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [playback, setPlayback] = useState<Playback>('still');
  const [error, setError] = useState('');
  const videoId = useId();
  const invalidatePlayback = useCallback(() => { requested.current++; }, []);

  const pause = useCallback(() => {
    invalidatePlayback();
    video.current?.pause();
    setPlayback('paused');
  }, [invalidatePlayback]);

  const play = useCallback(async (manual: boolean) => {
    const element = video.current;
    if (!element) return;
    const attempt = ++requested.current;
    const source = window.matchMedia(cityFlyoverMobile).matches ? media.mobileVideo : media.desktopVideo;
    setError('');
    setPlayback('starting');
    element.muted = true;
    if (element.getAttribute('src') !== source) {
      setHasFrame(false);
      element.src = source;
    } else if (element.error) {
      element.load();
    } else if (element.ended) {
      element.currentTime = 0;
    }
    try {
      await element.play();
    } catch {
      if (attempt !== requested.current) return;
      setHasFrame(false);
      setPlayback('still');
      if (manual) setError('Could not play the flyover. Try again or keep viewing the still image.');
    }
  }, [media.desktopVideo, media.mobileVideo]);

  useEffect(() => {
    if (poster.current?.complete && poster.current.naturalWidth > 0) setPosterReady(true);
    const element = video.current;
    return () => {
      invalidatePlayback();
      element?.pause();
    };
  }, [invalidatePlayback]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: ConnectionPreference }).connection;
    const restrict = () => Boolean(motion.matches || connection?.saveData
      || connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g');
    const pauseIfNeeded = () => {
      const element = video.current;
      if ((restrict() || document.hidden) && element && !element.paused) pause();
    };
    if (posterReady && !triedDefault.current) {
      triedDefault.current = true;
      if (!restrict() && !document.hidden) void play(false);
    }
    motion.addEventListener?.('change', pauseIfNeeded);
    connection?.addEventListener?.('change', pauseIfNeeded);
    document.addEventListener('visibilitychange', pauseIfNeeded);
    return () => {
      motion.removeEventListener?.('change', pauseIfNeeded);
      connection?.removeEventListener?.('change', pauseIfNeeded);
      document.removeEventListener('visibilitychange', pauseIfNeeded);
    };
  }, [pause, play, posterReady]);

  const active = playback === 'playing' || playback === 'starting';
  const label = active ? 'Pause flyover' : playback === 'ended' ? 'Replay flyover' : 'Play flyover';
  const Icon = active ? Pause : playback === 'ended' ? RotateCcw : Play;
  return <>
    <div className="city-hub-art" aria-hidden="true">
      <CityHubPoster media={media} imageRef={poster} onLoad={() => setPosterReady(true)}/>
      <video id={videoId} ref={video} className={hasFrame ? 'city-hub-video is-visible' : 'city-hub-video'}
        muted playsInline preload="none"
        onPlaying={event => {
          if (!event.currentTarget.paused) {
            setHasFrame(true);
            setPlayback('playing');
          }
        }}
        onPause={event => {
          if (event.currentTarget.paused && !event.currentTarget.ended) {
            setPlayback(state => state === 'playing' || state === 'starting' ? 'paused' : state);
          }
        }}
        onEnded={() => setPlayback('ended')}
        onError={() => {
          setHasFrame(false);
          setPlayback('still');
        }}/>
    </div>
    <div className="city-hub-player">
      {error && <span className="city-hub-player-error" role="status">{error}</span>}
      <button className="city-hub-player-button" type="button" aria-controls={videoId} onClick={() => {
        triedDefault.current = true;
        if (active) pause();
        else void play(true);
      }}><Icon size={17} aria-hidden="true"/>{label}</button>
    </div>
  </>;
}
