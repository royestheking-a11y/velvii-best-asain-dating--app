import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export function VelviiWordmark({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`velvii-wordmark ${className}`} aria-label="Velvii home">
      <span><Heart size={18} fill="currentColor" aria-hidden="true" /></span>velvii
    </Link>
  );
}
