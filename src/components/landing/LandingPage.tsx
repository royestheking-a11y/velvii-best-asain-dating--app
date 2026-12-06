import { ArrowUpRight, Compass, Heart, MapPin, MessageCircle, X } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { VelviiWordmark } from '../layout/VelviiWordmark';

const steps = [
  { icon: Compass, title: 'Discover nearby', description: 'Set your preferences and explore profiles in your area.' },
  { icon: Heart, title: 'Match when it’s mutual', description: 'Swipe right to like someone. If they like you back, you match.' },
  { icon: MessageCircle, title: 'Say hello', description: 'Find your match in Messages and start a conversation.' },
];

export function LandingPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading && isAuthenticated) return <Navigate to="/app" replace />;

  return (
    <main className="dating-welcome">
      <header className="dating-welcome-header">
        <VelviiWordmark />
        <Link className="dating-welcome-login" to="/login">Log in <ArrowUpRight size={16} /></Link>
      </header>
      <section className="dating-welcome-copy">
        <h1>Make the<br />first <em>swipe.</em></h1>
        <p>Like someone nearby. If they like you back, start a conversation.</p>
        <div className="dating-welcome-actions">
          <Link to="/preview" className="velvii-primary">Try swiping <ArrowUpRight size={19} /></Link>
          <Link to="/signup" className="velvii-secondary">Create an account</Link>
        </div>
        <small>For adults 18 and over.</small>
      </section>
      <div className="dating-welcome-stack" aria-hidden="true">
        <div className="dating-welcome-back" />
        <div className="dating-welcome-card">
          <img src="/velvii-demo-maya.jpg" alt="" fetchPriority="high" />
          <div><strong>Maya, 27</strong><span><MapPin size={15} /> Dhaka</span></div>
        </div>
        <span className="dating-welcome-pass"><X size={23} /></span>
        <span className="dating-welcome-like"><Heart size={24} fill="currentColor" /></span>
      </div>
      <section className="dating-welcome-guide" aria-labelledby="welcome-guide-title">
        <h2 id="welcome-guide-title">How Velvii works</h2>
        <ol>
          {steps.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <span className="dating-guide-icon"><Icon size={22} aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section className="dating-welcome-finale" aria-labelledby="welcome-finale-title">
        <div>
          <h2 id="welcome-finale-title">Try a swipe before you join.</h2>
          <p>Explore the deck with sample profiles. No account needed.</p>
          <Link to="/preview" className="velvii-primary">Open the demo <ArrowUpRight size={17} /></Link>
        </div>
        <img src="/velvii-welcome.jpg" alt="" loading="lazy" />
      </section>
      <footer className="dating-welcome-footer">
        <VelviiWordmark />
        <nav aria-label="Footer"><Link to="/login">Log in</Link><Link to="/signup">Create an account</Link></nav>
      </footer>
    </main>
  );
}
