import React, { useEffect, useRef, useState } from 'react';

const videos = import.meta.glob('./img/character-motion/*.mp4', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

export function CharacterMotionVideo({ id, loop = false, active = true, bufferBeforeShowing = false, onPrepared }: {
  id: string;
  loop?: boolean;
  active?: boolean;
  bufferBeforeShowing?: boolean;
  onPrepared?: () => void;
}) {
  const [reduceMotion, setReduceMotion] = useState(motionPreference.matches);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const update = () => {
      setReduceMotion(motionPreference.matches);
      if (motionPreference.matches) setPlaying(false);
    };
    update();
    motionPreference.addEventListener('change', update);
    return () => motionPreference.removeEventListener('change', update);
  }, []);

  const src = videos[`./img/character-motion/${id}.mp4`];
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      void video.play().catch(() => { /* The static portrait covers unavailable playback. */ });
    } else {
      video.pause();
      setPlaying(false);
    }
  }, [active, reduceMotion, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (reduceMotion || !src || video?.error || (video && video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA)) {
      onPrepared?.();
    }
  }, [reduceMotion, src, onPrepared]);

  if (reduceMotion || !src) return null;
  return <video ref={videoRef} aria-hidden="true" className="character-motion-video" data-playing={playing}
    src={src} preload="auto" muted playsInline loop={loop}
    onPlaying={event => {
      if (!bufferBeforeShowing || event.currentTarget.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        setPlaying(true);
      }
    }}
    onCanPlayThrough={event => {
      onPrepared?.();
      if (bufferBeforeShowing && !event.currentTarget.paused) setPlaying(true);
    }}
    onError={() => {
      setPlaying(false);
      onPrepared?.();
    }} />;
}
