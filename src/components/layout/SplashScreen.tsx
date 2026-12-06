import { useEffect } from 'react';
import { Heart } from 'lucide-react';

export function SplashScreen({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timeout = window.setTimeout(onComplete, 420);
    return () => window.clearTimeout(timeout);
  }, [onComplete]);

  return (
    <div className="velvii-splash" role="status" aria-label="Opening Velvii">
      <div className="velvii-brand">
        <span className="velvii-mark"><Heart size={24} fill="currentColor" /></span>
        velvii
      </div>
    </div>
  );
}
