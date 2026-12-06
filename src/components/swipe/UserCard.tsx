import { useState } from 'react';
import { BadgeCheck, ChevronUp, Crown, Heart, MapPin, RotateCcw, Star, X } from 'lucide-react';
import { motion, useIsPresent, useMotionValue, useTransform } from 'motion/react';
import type { User } from '@/types';
import { calculateAge, calculateDistance, getZodiacSign } from '@/utils/helpers';
import { ProfileDetailModal } from './ProfileDetailModal';

interface UserCardProps {
    user: User;
    active?: boolean;
    pending?: boolean;
    canUndo?: boolean;
    viewerLocation?: User['location'];
    onLike: () => void;
    onDislike: () => void;
    onSuperLike: () => void;
    onUndo?: () => void;
}

export function UserCard({
    user, active = true, pending = false, canUndo = false, viewerLocation,
    onLike, onDislike, onSuperLike, onUndo,
}: UserCardProps) {
    const [showProfile, setShowProfile] = useState(false);
    const [photoIndex, setPhotoIndex] = useState(0);
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-240, 0, 240], [-13, 0, 13]);
    const likeOpacity = useTransform(x, [24, 105], [0, 1]);
    const passOpacity = useTransform(x, [-105, -24], [1, 0]);
    const viewer = viewerLocation?.coordinates;
    const location = user.location?.coordinates;
    const distance = viewer && location
        ? Math.round(calculateDistance(viewer.lat, viewer.lng, location.lat, location.lng))
        : undefined;
    const age = user.dateOfBirth ? calculateAge(user.dateOfBirth) : user.age;
    const firstName = (user.fullName || 'Member').split(' ')[0];
    const photos = user.settings?.privacy?.privatePhotos ? user.photos.slice(0, 1) : user.photos;
    const photo = photos[photoIndex];
    const allowDistance = distance !== undefined && user.settings?.privacy?.showDistance !== false;
    const isPresent = useIsPresent();
    const locked = !active || !isPresent || pending;

    return (
        <div className="swipe-card-layout" data-swipe-profile-open={showProfile ? "" : undefined} aria-hidden={!isPresent || undefined}>
            <motion.article
                className="swipe-portrait"
                aria-label={`${firstName}’s profile`}
                style={{ x, rotate }}
                drag={locked || showProfile ? false : 'x'}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.9}
                dragMomentum={false}
                onDragEnd={(_, { offset, velocity }) => {
                    if (offset.x > 85 || (offset.x > 22 && velocity.x > 500)) onLike();
                    else if (offset.x < -85 || (offset.x < -22 && velocity.x < -500)) onDislike();
                }}
            >
                {photo ? <img className="swipe-photo" src={photo} alt={user.fullName} decoding="async" fetchPriority={active ? "high" : "low"} draggable={false} />
                    : <span className="swipe-photo-fallback" aria-hidden="true">{firstName.charAt(0)}</span>}
                <div className="swipe-photo-shade" />
                {photos.length > 1 && active && (
                    <>
                        <div className="swipe-photo-progress" aria-label={`Photo ${photoIndex + 1} of ${photos.length}`}>
                            {photos.map((_, index) => <span key={index} data-current={index === photoIndex} />)}
                        </div>
                        <button className="swipe-photo-tap swipe-photo-tap--left" aria-label="Previous photo"
                            onClick={() => setPhotoIndex(index => (index + photos.length - 1) % photos.length)} />
                        <button className="swipe-photo-tap swipe-photo-tap--right" aria-label="Next photo"
                            onClick={() => setPhotoIndex(index => (index + 1) % photos.length)} />
                    </>
                )}
                <motion.span className="swipe-stamp swipe-stamp--like" style={{ opacity: likeOpacity }} aria-hidden="true">LIKE</motion.span>
                <motion.span className="swipe-stamp swipe-stamp--pass" style={{ opacity: passOpacity }} aria-hidden="true">PASS</motion.span>
                <div className="swipe-bio">
                    <div>
                        <h2><span className="swipe-person-name">{firstName}{!user.settings?.privacy?.hideAge && age ? <small>, {age}</small> : null}</span>
                            {user.isVerified && <BadgeCheck aria-label="Verified profile" size={23} />}
                        </h2>
                        {(user.location?.city || allowDistance) && <p><MapPin size={14} />{[user.location?.city, allowDistance ? `${distance} km away` : null].filter(Boolean).join(' · ')}</p>}
                        {(user.isPremium || user.isAI || user.interests?.length > 0) && <ul aria-label="Profile details">
                            {user.isPremium && <li className="vip-card-badge"><Crown size={12} /> VIP</li>}
                            {user.isAI && <li>AI profile</li>}
                            {user.interests?.slice(0, user.isAI ? 1 : 2).map(interest => <li key={interest}>{interest}</li>)}
                        </ul>}
                    </div>
                    {active && <button className="swipe-profile-button" aria-label="View profile details" onClick={() => setShowProfile(true)}><ChevronUp size={23} /></button>}
                </div>
            </motion.article>
            {active && <div className="swipe-controls" aria-label="Swipe actions">
                <button className="swipe-action swipe-action--undo" aria-label="Undo swipe" disabled={locked || !canUndo} onClick={onUndo}><RotateCcw /></button>
                <button className="swipe-action swipe-action--pass" aria-label="Pass" disabled={locked} onClick={onDislike}><X /></button>
                <button className="swipe-action swipe-action--super" aria-label="Super like" disabled={locked} onClick={onSuperLike}><Star /></button>
                <button className="swipe-action swipe-action--like" aria-label="Like" disabled={locked} onClick={onLike}><Heart fill="currentColor" /></button>
            </div>}
            {showProfile && <ProfileDetailModal user={user} age={age} distance={allowDistance ? distance : undefined}
                zodiacSign={user.dateOfBirth ? getZodiacSign(user.dateOfBirth) : undefined} onClose={() => setShowProfile(false)}
                onLike={onLike} onDislike={onDislike} onSuperLike={onSuperLike} />}
        </div>
    );
}
