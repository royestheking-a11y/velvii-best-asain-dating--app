import { canRecover, useConnectionRecovery } from '@/utils/useConnectionRecovery';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, Crown, Heart, LockKeyhole, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { actions } from '@/services/api';
import { calculateAge } from '@/utils/helpers';
import { ProfileDetailModal } from '../swipe/ProfileDetailModal';

export function WhoLikesMePage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const [likes, setLikes] = useState<Array<User | undefined>>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'connection' | 'unavailable'>('loading');
  const request = useRef(0);
  const matchPending = useRef(false);

  const loadLikes = useCallback(async () => {
    if (!userId) return;
    const version = ++request.current;
    try {
      const data = await actions.getLikes(userId);
      if (request.current !== version) return;
      setLikes(data.map(item => item.user));
      setStatus('ready');
    } catch (error) {
      if (request.current === version) setStatus(canRecover(error) ? 'connection' : 'unavailable');
    }
  }, [userId]);

  useEffect(() => {
    void loadLikes();
    return () => { request.current++; };
  }, [loadLikes]);

  useConnectionRecovery(status === 'connection', loadLikes);

  const likeBack = async (profile: User) => {
    if (!userId || matchPending.current) return;
    matchPending.current = true;
    try {
      const { match } = await actions.like(userId, profile.id, 'like');
      if (match) {
        setLikes(current => current.filter(user => user?.id !== profile.id));
        window.dispatchEvent(new Event('velvii-match-updated'));
        toast.success(`You matched with ${profile.fullName.split(' ')[0]}!`);
      } else {
        toast.success('Like sent');
      }
    } catch {
      toast.error('Couldn’t send your like. Try again.');
    } finally {
      matchPending.current = false;
    }
  };

  const hasLockedProfiles = likes.some(user => !user);
  const vipLink = '/app/premium';

  return (
    <div className="incoming-likes fixed inset-0 z-50 overflow-y-auto">
      <header className="incoming-likes-header">
        <div>
          <button type="button" aria-label="Go back" onClick={() => {
            if (window.history.state?.idx > 0) navigate(-1);
            else navigate('/app/profile', { replace: true });
          }}><ChevronLeft size={23} /></button>
          <h1>See Who Likes Me</h1>
        </div>
      </header>

      <main className="incoming-likes-body">
        {status === 'loading' && (
          <div role="status" aria-label="Loading likes">
            <div className="incoming-likes-summary incoming-likes-placeholder velvii-skeleton" aria-hidden="true" />
            <div className="incoming-likes-grid" aria-hidden="true">
              {[0, 1, 2, 3].map(index => <div key={index} className="incoming-like-card velvii-skeleton" />)}
            </div>
          </div>
        )}
        {(status === 'connection' || status === 'unavailable') && (
          <p className="velvii-connection-note" role="status">
            {status === 'connection' ? 'Likes will reconnect automatically.' : 'Likes are unavailable right now.'}
          </p>
        )}
        {status === 'ready' && (
          <>
            <div className="incoming-likes-summary">
              <span className="incoming-likes-heart"><Heart size={24} fill="currentColor" aria-hidden="true" /></span>
              <h2><strong>{likes.length}</strong> {likes.length === 1 ? 'person likes you' : 'people like you'}</h2>
              {hasLockedProfiles && <Link className="incoming-likes-vip" to={vipLink}>
                <Crown size={18} aria-hidden="true" /> Reveal with VIP <ArrowRight size={16} aria-hidden="true" />
              </Link>}
            </div>
            {likes.length ? (
              <ul className="incoming-likes-grid" aria-label="Incoming likes">
                {likes.map((user, index) => {
                  const name = user?.fullName?.split(' ')[0] || 'Member';
                  const photo = user?.photos?.[0];
                  const age = user && !user.settings?.privacy?.hideAge
                    ? (user.dateOfBirth ? calculateAge(user.dateOfBirth) : user.age)
                    : undefined;

                  return (
                    <li key={user?.id ?? index}>
                      {user ? (
                        <button className="incoming-like-card incoming-like-profile" type="button"
                          aria-label={`View ${name}’s profile`} onClick={() => setSelectedUser(user)}>
                          {photo ? <img src={photo} alt="" loading={index < 4 ? 'eager' : 'lazy'} decoding="async" />
                            : <UserRound className="incoming-like-avatar" size={56} aria-hidden="true" />}
                          <span className="incoming-like-name">{name}{age ? `, ${age}` : ''}</span>
                        </button>
                      ) : (
                        <Link to={vipLink} className="incoming-like-card incoming-like-locked"
                          aria-label={`Reveal hidden profile ${index + 1} with VIP`}>
                          <UserRound className="incoming-like-avatar" size={64} aria-hidden="true" />
                          <span className="incoming-like-lock"><LockKeyhole size={17} aria-hidden="true" /> Hidden profile</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="incoming-likes-empty">
                <Heart size={32} aria-hidden="true" />
                <h2>No likes yet</h2>
                <p>Keep exploring to meet people nearby.</p>
                <Link className="velvii-secondary" to="/app">Back to Discover</Link>
              </div>
            )}
          </>
        )}
      </main>

      {selectedUser && (
        <ProfileDetailModal
          user={selectedUser}
          age={selectedUser.dateOfBirth ? calculateAge(selectedUser.dateOfBirth) : selectedUser.age}
          onClose={() => setSelectedUser(null)}
          onLike={() => void likeBack(selectedUser)}
        />
      )}
    </div>
  );
}
