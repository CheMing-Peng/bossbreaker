import { useState, type ImgHTMLAttributes } from 'react';

type LoadingImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onLoad' | 'onError'> & {
  src: string;
};

export function LoadingImage({ src, className, ...props }: LoadingImageProps) {
  // Each source starts hidden, including when React reuses the surrounding card.
  return <ImageWithLoadState key={src} src={src} className={className} {...props} />;
}

function ImageWithLoadState({ className, ...props }: LoadingImageProps) {
  const [ready, setReady] = useState(false);

  return <img {...props} className={className ? 'loading-image ' + className : 'loading-image'}
    data-image-ready={ready}
    onLoad={event => setReady(event.currentTarget.naturalWidth > 0)}
    onError={() => setReady(false)} />;
}
