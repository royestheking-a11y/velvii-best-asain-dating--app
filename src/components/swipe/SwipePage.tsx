import { canRecover, useConnectionRecovery } from '@/utils/useConnectionRecovery';
import React, { useState, useEffect, useRef } from 'react';
import { Crown, Heart, MapPin, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { users as usersApi, actions as actionsApi } from '@/services/api';
import { calculateAge, calculateDistance } from '@/utils/helpers';
import { UserCard } from './UserCard';
import { VelviiWordmark } from '../layout/VelviiWordmark';
import { MatchModal } from './MatchModal';
import { toast } from 'sonner';
import { DiscoveryFilterModal, type FilterState } from './DiscoveryFilterModal';
import { getFilterPreferences, setFilterPreferences } from '@/utils/storage';


import { Link, useNavigate } from 'react-router-dom';

export const SwipePage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { socket } = useSocket();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<'connection' | 'unavailable' | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [matchState, setMatchState] = useState<{ id: string; user: User } | null>(null);
  const [swipeDirection, setSwipeDirection] = useState<'like' | 'dislike' | 'superlike' | null>(null);
  const [decisionPending, setDecisionPending] = useState(false);
  const decisionLock = useRef(false);
  const pendingOperation = useRef<{ userId: string; targetUserId: string; action: string; id: string } | null>(null);
  const latestLoad = useRef(0);
  const [expandedDistance, setExpandedDistance] = useState(false);

  // Filter State
  const [showFilters, setShowFilters] = useState(false);

  // Initialize filters based on Saved Prefs OR User Profile
  const savedPrefs = getFilterPreferences();

  const [filters, setFilters] = useState<FilterState>({
    distance: [savedPrefs?.maxDistance || 50],
    ageRange: savedPrefs?.ageRange || [18, 50],
    // IMPORTANT: Default to saved pref first, then user profile 'interestedIn', THEN strict opposite gender
    gender: savedPrefs?.gender || (
      currentUser?.interestedIn === 'everyone' ? 'everyone' : currentUser?.interestedIn === 'men' ? 'male'
        : currentUser?.interestedIn === 'women' ? 'female'
          : currentUser?.gender === 'male' ? 'female' // Default for Male -> Female
            : 'male' // Default for Female -> Male
    ),
    verifiedOnly: savedPrefs?.verifiedOnly || false,
    onlineNow: savedPrefs?.onlineOnly ?? false,
    expandSearchArea: savedPrefs?.expandSearchArea ?? false
  });

  // Note: Local simple undo not implemented with API yet for simplicity in v1 standard migration.
  // We can re-implement undo by keeping a local stack, but API actions are permanent.
  const [lastSwipeAction, setLastSwipeAction] = useState<'like' | 'dislike' | 'superlike' | null>(null);

  // Reload when filters change locally
  useEffect(() => {
    if (currentUser) void loadUsers();
    return () => { latestLoad.current++; };
  }, [filters, currentUser?.id, currentUser?.location?.coordinates?.lat, currentUser?.location?.coordinates?.lng]);

  // Sync with global filter settings (e.g. changed in SettingsPage)
  useEffect(() => {
    const handleFilterUpdate = () => {
      const newPrefs = getFilterPreferences();
      if (newPrefs) {
        setFilters(prev => ({
          ...prev,
          distance: [newPrefs.maxDistance],
          ageRange: newPrefs.ageRange,
          gender: newPrefs.gender,
          verifiedOnly: newPrefs.verifiedOnly,
          // Maintain local-only state if not present in prefs (though prefs usually has all)
          expandSearchArea: newPrefs.expandSearchArea ?? false,
          onlineNow: newPrefs.onlineOnly || false // Map onlineOnly to onlineNow
        }));
      }
    };

    window.addEventListener('filter-preferences-updated', handleFilterUpdate);
    return () => window.removeEventListener('filter-preferences-updated', handleFilterUpdate);
  }, []);


  const loadUsers = async () => {
    if (!currentUser) return;

    const request = ++latestLoad.current;
    setIsLoading(true);

    try {
      const allUsers = await usersApi.getDiscovery(currentUser.id);

      const activeSince = Date.now() - 86400000;
      const filteredRealUsers = allUsers.filter(user => {
        if (user.id === currentUser.id) return false;
        if (filters.gender !== 'everyone' && filters.gender !== user.gender) return false;
        if (filters.verifiedOnly && !user.isVerified) return false;
        if (filters.onlineNow && (user.settings?.privacy?.showLastActive === false ||
          (!user.isOnline && !(Date.parse(user.lastActive) >= activeSince)))) return false;
        const age = user.dateOfBirth ? calculateAge(user.dateOfBirth) : user.age;
        return Number.isFinite(age) && age >= filters.ageRange[0] && age <= filters.ageRange[1];
      });

      // Calculate distances
      const usersWithDist = filteredRealUsers.map(u => {
        const dist = currentUser.location?.coordinates && u.location?.coordinates
          ? calculateDistance(
            currentUser.location.coordinates.lat,
            currentUser.location.coordinates.lng,
            u.location.coordinates.lat,
            u.location.coordinates.lng
          )
          : 99999;
        return { user: u, dist };
      });

      const nearby = usersWithDist.filter(item => item.dist <= filters.distance[0]);
      const expanded = !nearby.length && filters.expandSearchArea
        ? usersWithDist.filter(item => item.dist <= 200) : [];
      if (request !== latestLoad.current) return;
      const results = nearby.length ? nearby : expanded;
      setLoadError(null);
      setExpandedDistance(expanded.length > 0);
      setUsers(results.sort((a, b) => a.dist - b.dist).map(item => item.user));
      setLastSwipeAction(null);
      setCurrentIndex(0);
    } catch (error) {
      if (request !== latestLoad.current) return;
      setLoadError(canRecover(error) ? 'connection' : 'unavailable');
    } finally {
      if (request === latestLoad.current) setIsLoading(false);
    }
  };




  useConnectionRecovery(loadError === 'connection' && !decisionPending, loadUsers);

  const handleSwipe = async (action: 'like' | 'dislike' | 'superlike') => {
    if (decisionLock.current) return;
    if (!currentUser || currentIndex >= users.length) return;

    if (action === 'superlike' && !currentUser.isPremium) {
      navigate('/app/premium?feature=super-like');
      return;
    }

    decisionLock.current = true;
    setDecisionPending(true);
    setSwipeDirection(action);
    const targetUser = users[currentIndex];

    const previous = pendingOperation.current;
    const operation = previous?.userId === currentUser.id && previous.targetUserId === targetUser.id && previous.action === action
      ? previous : { userId: currentUser.id, targetUserId: targetUser.id, action, id: crypto.randomUUID() };
    pendingOperation.current = operation;
    const deckVersion = latestLoad.current;
    setCurrentIndex(currentIndex + 1);

    try {
      const { match, newMatch } = await actionsApi.decide(targetUser.id, action, operation.id);
      pendingOperation.current = null;
      if (deckVersion === latestLoad.current) setLastSwipeAction(match ? null : action);

      if (match) {
        window.dispatchEvent(new Event('velvii-match-updated'));
        if (newMatch) {
          socket?.emit('send-notification', {
            to: targetUser.id,
            notification: {
              type: 'match',
              title: "It's a Match!",
              message: `You and ${currentUser.fullName} liked each other!`,
              matchId: match.id
            }
          });
        }
        setMatchState({ id: match.id, user: targetUser });
      }
    } catch (error) {
      if (deckVersion === latestLoad.current) {
        setCurrentIndex(currentIndex);
        setSwipeDirection(null);
      }
      toast.error(error.response?.data?.error || 'Couldn’t save that swipe. Try again.');
    } finally {
      setDecisionPending(false);
      decisionLock.current = false;
    }
  };

  const handleUndo = async () => {
    if (!currentUser || !lastSwipeAction || currentIndex <= 0 || decisionLock.current) return;
    decisionLock.current = true;
    setDecisionPending(true);
    try {
      await actionsApi.undoLastSwipe(currentUser.id);
      setCurrentIndex(currentIndex - 1);
      setSwipeDirection(null);
      setLastSwipeAction(null);
    } catch {
      toast.error("Couldn’t undo your swipe. Try again.");
    } finally {
      decisionLock.current = false;
      setDecisionPending(false);
    }
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (isLoading || showFilters || matchState || event.repeat || event.altKey || event.ctrlKey || event.metaKey
        || document.querySelector('dialog[open], [role="dialog"], [data-swipe-profile-open]')
        || (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, [contenteditable]'))) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      void handleSwipe(event.key === 'ArrowLeft' ? 'dislike' : 'like');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });
  // Calculate hasMore including current card
  const hasMore = currentIndex < users.length;

  if (!currentUser) {
    return (
      <div className="relative h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  const cardVariants = {
    enter: ({ index }: { index: number }) => ({
      scale: 1 - index * 0.05,
      y: index * 10,
      zIndex: 10 - index,
      opacity: index < 2 ? 1 : 0.5,
      x: 0,
      rotate: 0,
    }),
    center: ({ index }: { index: number }) => ({
      scale: 1 - index * 0.05,
      y: index * 10,
      zIndex: 10 - index,
      opacity: index < 2 ? 1 : 0.5,
      x: 0,
      rotate: 0,
      transition: {
        duration: 0.3,
        ease: "easeOut" as const
      }
    }),
    exit: ({ direction }: { direction: 'like' | 'dislike' | 'superlike' | null }) => ({
      x: direction === 'dislike' ? -800 : direction === 'like' ? 800 : 0,
      y: direction === 'superlike' ? -800 : 0,
      rotate: direction === 'dislike' ? -20 : direction === 'like' ? 20 : 0,
      opacity: 0,
      transition: { duration: 0.22, ease: "easeIn" as const }
    })
  };

  return (
    <div className="velvii-discover">
      <header className="swipe-header">
        <VelviiWordmark className="swipe-brand" to="/app" />
        <h1 className="swipe-title">Discover</h1>
        {currentUser.location?.city && <span className="swipe-location"><MapPin size={15} />{currentUser.location.city}</span>}
        <Link className="vip-chip" to="/app/premium"><Crown size={16} /> VIP</Link>
        <button className="swipe-filter" aria-label="Discovery filters" disabled={decisionPending} onClick={() => setShowFilters(true)}>
          <SlidersHorizontal size={21} />{filters.verifiedOnly && <span className="swipe-filter-dot" />}
        </button>
      </header>

      {/* Cards Container */}
      <div className="velvii-discover-body">
        <div className="velvii-discover-content">
          {isLoading && !loadError ? (
            <div className="velvii-deck" role="status" aria-label="Finding profiles">
              <div className="swipe-card-layout" aria-hidden="true">
                <div className="velvii-skeleton discover-placeholder">
                  <span /><span />
                </div>
                <div className="discover-placeholder-actions">
                  {[0, 1, 2, 3].map(index => <span key={index} className="velvii-skeleton" />)}
                </div>
              </div>
            </div>
          ) : loadError && !hasMore ? (
            <p className="velvii-connection-note" role="status">
              {loadError === 'connection' ? 'Discover will reconnect automatically.' : 'Discover is unavailable right now.'}
            </p>
          ) : hasMore ? (
            <div className="velvii-deck">
              <AnimatePresence custom={{ direction: swipeDirection }}>
                {/* Show next 3 cards in stack */}
                {users.slice(currentIndex, currentIndex + 3).map((user, index) => {
                  const uniqueKey = user.id;

                  return (
                    <motion.div
                      key={uniqueKey}
                      custom={{ index, direction: swipeDirection }}
                      variants={cardVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      aria-hidden={index !== 0}
                      className="absolute inset-0"
                    >
                      <UserCard
                        user={user}
                        viewerLocation={currentUser.location}
                        active={index === 0}
                        pending={decisionPending}
                        onLike={() => handleSwipe('like')}
                        onDislike={() => handleSwipe('dislike')}
                        onSuperLike={() => handleSwipe('superlike')}
                        onUndo={handleUndo}
                        canUndo={!!lastSwipeAction}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <section className="velvii-empty">
              <span className="velvii-empty-icon"><Heart size={26} /></span>
              <h2>You’re all caught up</h2>
              <p>Try adjusting your preferences to see more people.</p>
              <button className="velvii-primary" disabled={decisionPending} onClick={() => setShowFilters(true)}>Edit preferences</button>
              {lastSwipeAction && <button className="velvii-text-button" disabled={decisionPending} onClick={handleUndo}>Undo last swipe</button>}
              <button className="velvii-text-button" disabled={decisionPending} onClick={loadUsers}>Refresh profiles</button>
            </section>
          )}
        </div>



      </div>
      {expandedDistance && !isLoading && hasMore && <p role="status" className="smart-filter-expanded">Showing profiles up to 200 km away.</p>}

      {/* Match Modal */}
      <AnimatePresence>
        {matchState && (
          <MatchModal
            matchedUser={matchState.user}
            viewer={currentUser}
            onClose={() => setMatchState(null)}
            onSendMessage={() => {
              if (matchState) {
                navigate(`/app/chat/${matchState.id}`, { state: { user: matchState.user } });
                setMatchState(null);
              } else {
                toast.error("Unable to start chat. Please try from messages.");
                setMatchState(null);
              }
            }}
          />
        )}
      </AnimatePresence>

      <DiscoveryFilterModal
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        initialFilters={filters}
        onApply={(newFilters) => {
          const updated = newFilters;
          setFilters(updated);
          setFilterPreferences({
            ageRange: [updated.ageRange[0], updated.ageRange[1]],
            maxDistance: updated.distance[0], gender: updated.gender, onlineOnly: updated.onlineNow,
            verifiedOnly: updated.verifiedOnly, expandSearchArea: updated.expandSearchArea,
            showCommonInterests: getFilterPreferences()?.showCommonInterests ?? true,
          });
        }}
      />
    </div >
  );
};