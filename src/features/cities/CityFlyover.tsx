import { Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { cityFlyoverMedia, cityFlyoverMobile } from './cityHubPresentation';
import { CityHubPoster } from './CityHubView';
import { StreetAccess } from '../street/StreetAccess';

type ConnectionPreference = EventTarget & { saveData?: boolean; effectiveType?: string };
type Playback = 'still' | 'starting' | 'playing' | 'paused';

export default function CityFlyover({ media, street }: { media: ReturnType<typeof cityFlyoverMedia>; street?: boolean }) {
  const inStreet = useRef(false);
  const resume = useRef(false);
  const poster = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const requested = useRef(0);
  const startWhenVisible = useRef(true);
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
    const onPreferenceChange = () => {
      const element = video.current;
      if (restrict() && element && !element.paused) {
        startWhenVisible.current = false;
        pause();
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (video.current && !video.current.paused) {
          startWhenVisible.current = true;
          pause();
        }
      } else if (!inStreet.current && posterReady && startWhenVisible.current) {
        startWhenVisible.current = false;
        if (!restrict()) void play(false);
      }
    };
    onVisibilityChange();
    motion.addEventListener?.('change', onPreferenceChange);
    connection?.addEventListener?.('change', onPreferenceChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      motion.removeEventListener?.('change', onPreferenceChange);
      connection?.removeEventListener?.('change', onPreferenceChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [pause, play, posterReady]);

  const active = playback === 'playing' || playback === 'starting';
  const label = active ? 'Pause flyover' : 'Play flyover';
  const Icon = active ? Pause : Play;
  return <>
    <div className="city-hub-art" aria-hidden="true">
      <CityHubPoster media={media} imageRef={poster} onLoad={() => setPosterReady(true)}/>
      <video id={videoId} ref={video} className={hasFrame ? 'city-hub-video is-visible' : 'city-hub-video'}
        muted playsInline loop preload="none"
        onPlaying={event => {
          if (!event.currentTarget.paused) {
            setHasFrame(true);
            setPlayback('playing');
          }
        }}
        onPause={event => {
          if (event.currentTarget.paused) {
            setPlayback(state => state === 'playing' || state === 'starting' ? 'paused' : state);
          }
        }}
        onError={() => {
          setHasFrame(false);
          setPlayback('still');
        }}/>
    </div>
    <div className="city-hub-player">
      {street && <StreetAccess onOpen={() => {
        inStreet.current = true;
        resume.current = active || startWhenVisible.current;
        startWhenVisible.current = false;
        pause();
      }} onClose={() => {
        inStreet.current = false;
        if (resume.current && !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          void play(false);
      }}/>}
      {error && <span className="city-hub-player-error" role="status">{error}</span>}
      <button className="city-hub-player-button" type="button" aria-label={label} title={label} aria-controls={videoId} onClick={() => {
        startWhenVisible.current = false;
        if (active) pause();
        else void play(true);
      }}><Icon size={18} aria-hidden="true"/></button>
    </div>
  </>;
}
