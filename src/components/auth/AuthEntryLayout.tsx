import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VelviiWordmark } from '../layout/VelviiWordmark';

export function AuthEntryLayout({ title, description, children, onBack, backTo = "/", backLabel = "Back to home" }: {
  title: string;
  description: string;
  children: ReactNode;
  onBack?: () => void;
  backTo?: string;
  backLabel?: string;
}) {
  return (
    <main className="velvii-login">
      <div className="velvii-login-art">
        <img src="/velvii-welcome.jpg" alt="" fetchPriority="high" />
        <VelviiWordmark className="velvii-login-brand" />
      </div>

      <div className="velvii-login-panel">
        <div className="velvii-login-form">
          {onBack
            ? <button type="button" onClick={onBack} className="velvii-login-back"><ArrowLeft size={18} aria-hidden="true" /> {backLabel}</button>
            : <Link to={backTo} className="velvii-login-back"><ArrowLeft size={18} aria-hidden="true" /> {backLabel}</Link>}
          <header>
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          {children}
        </div>
      </div>
    </main>
  );
}
