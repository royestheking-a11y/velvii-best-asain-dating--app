import { useEffect, useRef } from 'react';
import { Heart, MessageCircle, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { User } from '@/types';

interface MatchModalProps {
    matchedUser: User;
    viewer?: User | null;
    onClose: () => void;
    onSendMessage: () => void;
}

export function MatchModal({ matchedUser, viewer, onClose, onSendMessage }: MatchModalProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    const reducedMotion = useReducedMotion();
    const firstName = matchedUser.fullName.split(' ')[0];

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    return (
        <dialog ref={dialog} className="match-reveal" aria-labelledby="match-title"
            onCancel={event => { event.preventDefault(); onClose(); }}>
            <motion.section className="match-reveal-body"
                initial={reducedMotion ? false : { opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <button className="match-reveal-close" aria-label="Close match" onClick={onClose}><X size={22} /></button>
                <div className="match-reveal-photos">
                    <div className="match-tile match-tile--viewer">
                        {viewer?.photos?.[0] ? <img src={viewer.photos[0]} alt={viewer.fullName} /> : <Heart size={42} fill="currentColor" />}
                    </div>
                    <div className="match-tile match-tile--other">
                        {matchedUser.photos[0] ? <img src={matchedUser.photos[0]} alt={matchedUser.fullName} /> : <Heart size={42} fill="currentColor" />}
                    </div>
                    <Heart className="match-tile-heart" size={34} fill="currentColor" aria-hidden="true" />
                </div>
                <h2 id="match-title">{matchedUser.isAI ? "You matched." : "It’s mutual."}</h2>
                <p>{matchedUser.isAI ? `${firstName} is an AI profile.` : `You and ${firstName} liked each other.`}</p>
                <button className="velvii-primary" onClick={onSendMessage}><MessageCircle size={19} /> Send a message</button>
                <button className="match-reveal-continue" onClick={onClose}>Keep swiping</button>
            </motion.section>
        </dialog>
    );
}
