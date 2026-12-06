import { account } from '@/services/api';
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { BadgeCheck, ChevronLeft, ChevronRight, Heart, MapPin, Star, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from '@/types';
import { formatLastActive } from '@/utils/helpers';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface ProfileDetailModalProps {
  user: User;
  age?: number;
  distance?: number;
  zodiacSign?: string;
  onClose: () => void;
  onLike?: () => void;
  onDislike?: () => void;
  onSuperLike?: () => void;
}

export const ProfileDetailModal: React.FC<ProfileDetailModalProps> = ({
  user,
  age,
  distance,
  zodiacSign,
  onClose,
  onLike,
  onDislike,
  onSuperLike,
}) => {
  const { currentUser } = useAuth();
  useEffect(() => {
    if (currentUser && user.id !== currentUser.id && /^[a-f\d]{24}$/i.test(user.id)) {
      void account.recordProfileVisit(user.id).catch(() => {});
    }
  }, [currentUser?.id, user.id]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const handleMatch = () => {
    if (!currentUser?.isPremium) {
      toast.error('Match is a Premium feature!', {
        description: 'Upgrade to match directly with users 👑',
        icon: '👑'
      });
      return;
    }
    onLike?.();
    onClose();
  };

  /* Custom System Profile UI */
  const isSystemUser = user.email === 'team@velvii.app';

  if (isSystemUser) {
    return createPortal(
      <AnimatePresence>
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="fixed inset-0 z-[9999] bg-white overflow-y-auto"
        >
          {/* System Hero Section */}
          <div className="relative h-[45vh] bg-gradient-to-br from-orange-400 via-pink-500 to-purple-600 flex flex-col items-center justify-center text-white p-6 text-center">
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-white/30 transition-all border border-white/30"
            >
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Logo & Branding */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="w-32 h-32 rounded-3xl bg-white shadow-2xl flex items-center justify-center mb-6 transform rotate-3"
            >
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center">
                <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center justify-center gap-2 mb-2">
                <h1 className="text-3xl font-bold">Team Velvii</h1>
                <div className="bg-white text-orange-500 rounded-full p-1 shadow-lg">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <p className="text-white/90 font-medium text-lg">Official System Account</p>
            </motion.div>
          </div>

          {/* System Content */}
          <div className="px-6 py-8 -mt-8 relative z-10 bg-white rounded-t-3xl min-h-[50vh]">

            {/* About Section */}
            <div className="mb-8">
              <h2 className="text-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 bg-clip-text text-transparent mb-4">About Us</h2>
              <p className="text-gray-700 leading-relaxed text-lg">
                {user.bio || "We are the team behind Velvii! We're here to ensure you have the best experience possible. Watch this space for official announcements, updates, and community news."}
              </p>
            </div>

            {/* Features/Info Cards */}
            <div className="grid grid-cols-1 gap-4 mb-8">
              <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100 flex items-start gap-4">
                <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 mb-1">Official Updates</h3>
                  <p className="text-sm text-gray-600">You'll receive important notifications about new features and improvements directly from this profile.</p>
                </div>
              </div>

              <div className="bg-green-50 p-5 rounded-2xl border border-green-100 flex items-start gap-4">
                <div className="p-3 bg-green-100 rounded-xl text-green-600">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 mb-1">Community Support</h3>
                  <p className="text-sm text-gray-600">We care about your safety and experience. This account helps manage the community.</p>
                </div>
              </div>
            </div>

            {/* Contact / Action Area */}
            <div className="mt-8 pt-8 border-t border-gray-100 text-center">
              <p className="text-gray-400 text-sm mb-6">Velvii Inc. • San Francisco, CA</p>

              {onLike && (
                <button
                  onClick={handleMatch}
                  className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold text-lg shadow-xl hover:bg-gray-800 transition-colors flex items-center justify-center gap-3"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
                  </svg>
                  Message Support
                </button>
              )}
            </div>

          </div>
        </motion.div>
      </AnimatePresence>,
      document.body
    );
  }

  const photos = user.settings?.privacy?.privatePhotos && onLike ? user.photos.slice(0, 1) : user.photos;
  const photo = photos[currentPhotoIndex];
  const firstName = user.fullName.split(' ')[0];
  const displayedAge = age ?? user.age;
  const memberSince = new Date(user.createdAt);
  const lookingFor = {
    relationship: 'Serious relationship',
    casual: 'Casual dating',
    friends: 'New friends',
    not_sure: 'Not sure yet',
  }[user.lookingFor ?? ''];
  const metadata = [
    lookingFor && { label: 'Looking for', value: lookingFor },
    zodiacSign && { label: 'Star sign', value: zodiacSign },
    Number.isFinite(memberSince.getTime()) && { label: 'Member since', value: memberSince.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) },
    user.username && { label: 'Velvii ID', value: user.username },
  ].filter(Boolean);
  const activeStatus = user.settings?.privacy?.showLastActive !== false && Number.isFinite(Date.parse(user.lastActive))
    ? formatLastActive(user.lastActive, user.isOnline && user.settings?.privacy?.showOnlineStatus !== false) : '';
  const location = [
    user.location?.city,
    distance !== undefined && user.settings?.privacy?.showDistance !== false ? `${distance} km away` : '',
    activeStatus,
  ].filter(Boolean).join(' · ');

  return createPortal(
    <dialog ref={dialog} className="velvii-profile-sheet" aria-labelledby="profile-sheet-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="profile-sheet-layout">
        <button className="profile-sheet-close" aria-label="Close profile" onClick={onClose} autoFocus><X size={22} /></button>
        <div className="profile-sheet-scroll">
          <div className="profile-sheet-photo">
            {photo ? <img src={photo} alt={user.fullName} /> : <span aria-hidden="true">{firstName.charAt(0)}</span>}
            {photos.length > 1 && <>
              <span className="profile-sheet-count" aria-live="polite">{currentPhotoIndex + 1} / {photos.length}</span>
              <button className="profile-sheet-photo-prev" aria-label="Previous photo"
                onClick={() => setCurrentPhotoIndex(index => (index + photos.length - 1) % photos.length)}><ChevronLeft size={22} /></button>
              <button className="profile-sheet-photo-next" aria-label="Next photo"
                onClick={() => setCurrentPhotoIndex(index => (index + 1) % photos.length)}><ChevronRight size={22} /></button>
            </>}
          </div>

          <div className="profile-sheet-details">
            <h1 id="profile-sheet-title">{firstName}{!user.settings?.privacy?.hideAge && displayedAge ? `, ${displayedAge}` : ''}
              {user.isVerified && <BadgeCheck size={21} aria-label="Verified profile" />}
            </h1>
            {location && <p className="profile-sheet-location"><MapPin size={16} aria-hidden="true" /> {location}</p>}
            {user.bio?.trim() && <section><h2>About {firstName}</h2><p className="profile-sheet-bio">{user.bio}</p></section>}
            {user.interests?.length > 0 && <section><h2>Interests</h2><ul>
              {Array.from(new Set(user.interests)).map(interest => <li key={interest}>{interest}</li>)}
            </ul></section>}
            {metadata.length > 0 && <section><h2>More about {firstName}</h2><dl>
              {metadata.map(row => row && <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
            </dl></section>}
          </div>
        </div>
        {(onDislike || onSuperLike || onLike) && <div className="profile-sheet-actions" aria-label="Profile actions">
          {onDislike && <button className="profile-sheet-pass" aria-label="Pass" onClick={() => { onClose(); onDislike(); }}><X size={26} strokeWidth={3} /></button>}
          {onSuperLike && <button className="profile-sheet-super" aria-label="Super Like" onClick={() => { onClose(); onSuperLike(); }}><Star size={25} fill="currentColor" /></button>}
          {onLike && <button className="profile-sheet-like" aria-label="Like" onClick={() => { onClose(); onLike(); }}><Heart size={25} fill="currentColor" /></button>}
        </div>}
      </div>
    </dialog>,
    document.body
  );
};
