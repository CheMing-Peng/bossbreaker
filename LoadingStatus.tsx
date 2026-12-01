export function LoadingStatus() {
  return (
    <div className="loading-status" role="status">
      <span>LOADING</span>
      <span className="loading-ball" aria-hidden="true">
        <span className="loading-orbit"><span /></span>
        <span className="loading-orbit" />
        <span className="loading-orbit" />
        <span className="loading-orbit" />
      </span>
    </div>
  );
}

export function prepareImages(urls: Array<string | undefined>, onReady?: () => void, timeout?: number) {
  let cancelled = false;
  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    window.clearTimeout(timer);
    onReady?.();
  };
  const timer = timeout === undefined ? undefined : window.setTimeout(finish, timeout);
  void Promise.allSettled(urls.filter(Boolean).map(url => {
    const image = new Image();
    if (!onReady) image.fetchPriority = 'low';
    image.src = url!;
    return image.decode();
  })).then(finish);

  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
