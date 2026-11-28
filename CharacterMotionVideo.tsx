import React, { useEffect, useState } from 'react';

const videos = import.meta.glob('./img/character-motion/*.mp4', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

export function CharacterMotionVideo({ id, loop = false }: { id: string; loop?: boolean }) {
  const [reduceMotion, setReduceMotion] = useState(motionPreference.matches);
  const [playing, setPlaying] = useState(false);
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
  if (reduceMotion || !src) return null;
  return <video aria-hidden="true" className="character-motion-video" data-playing={playing}
    src={src} muted playsInline autoPlay loop={loop}
    onPlaying={() => setPlaying(true)} onError={() => setPlaying(false)} />;
}
