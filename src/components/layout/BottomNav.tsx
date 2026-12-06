import type { ReactNode } from 'react';
import { Compass, Heart, MessageCircle, UserRound } from 'lucide-react';
import { NavLink, useMatch } from 'react-router-dom';

const preload = {
  '/app': () => import('../swipe/SwipePage'),
  '/app/matches': () => import('../messages/MessagesPage'),
  '/app/profile': () => import('../profile/ProfilePage'),
};

const tabs = [
  { icon: Compass, label: 'Discover', path: '/app', end: true },
  { icon: MessageCircle, label: 'Matches', path: '/app/matches', end: false },
  { icon: UserRound, label: 'Profile', path: '/app/profile', end: false },
] as const;

export function BottomNav({ matchCount = 0, rail }: { matchCount?: number; rail?: ReactNode }) {
  const isChat = Boolean(useMatch('/app/chat/:id'));

  return (
    <nav className={`velvii-nav${rail ? " velvii-nav--inbox" : ""}${isChat ? ' velvii-nav--chat' : ''}`} aria-label="Main navigation">
      <div className="velvii-brand velvii-nav-brand">
        <span className="velvii-mark"><Heart size={19} fill="currentColor" /></span>
        velvii
      </div>
      <div className="velvii-tabs">
        {tabs.map(({ icon: Icon, label, path, end }) => (
          <NavLink key={path} to={path} end={end}
            onFocus={() => void preload[path]().catch(() => {})}
            onPointerEnter={event => { if (event.pointerType === 'mouse') void preload[path]().catch(() => {}); }}
            onPointerDown={() => void preload[path]().catch(() => {})}
            className={({ isActive }) =>
            isActive || (isChat && label === 'Matches') ? 'velvii-tab is-active' : 'velvii-tab'
          }>
            <span className="velvii-tab-icon"><Icon size={22} /></span>
            <span>{label}</span>
            {label === 'Matches' && matchCount > 0 && <span className="velvii-count">{matchCount > 9 ? '9+' : matchCount}</span>}
          </NavLink>
        ))}
      </div>
      {rail && <div className="velvii-inbox-rail">{rail}</div>}
    </nav>
  );
}
