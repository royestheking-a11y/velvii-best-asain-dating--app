import { useState, type FormEvent } from 'react';
import { ArrowLeft, Crown, Heart, RotateCcw, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { User } from '@/types';
import { VelviiWordmark } from '../layout/VelviiWordmark';
import { MatchModal } from './MatchModal';
import { UserCard } from './UserCard';

const profileDefaults = {
    dateOfBirth: '', email: '', gender: 'other', interestedIn: 'everyone', isOnline: false,
    isVerified: false, isPremium: false, lastActive: '', createdAt: '', updatedAt: '',
    swipeCount: 0, likeCount: 0, matchCount: 0, superLikesRemaining: 0, boostsRemaining: 0,
    instantCircleEnabled: false, friendzoneModeEnabled: false,
} satisfies Partial<User>;

const demoProfiles: User[] = [
    {
        ...profileDefaults, id: 'demo-maya', username: 'maya', fullName: 'Maya', age: 27,
        photos: ['/velvii-demo-maya.jpg'], location: { city: 'Dhaka', country: 'Bangladesh' },
        bio: 'I collect café recommendations and take the long route home for the sunset.',
        interests: ['Coffee walks', 'Film photos'],
    },
    {
        ...profileDefaults, id: 'demo-avi', username: 'avi', fullName: 'Avi', age: 29,
        photos: ['/velvii-demo-avi.jpg'], location: { city: 'Dhaka', country: 'Bangladesh' },
        bio: 'Most weekends involve a playlist, a long walk, and finding somewhere new to eat.',
        interests: ['R&B', 'Street food'],
    },
];

export function SwipePreview() {
    const [index, setIndex] = useState(0);
    const [match, setMatch] = useState<User>();
    const [chat, setChat] = useState<User>();
    const [message, setMessage] = useState('');
    const [sentMessages, setSentMessages] = useState<string[]>([]);
    const card = demoProfiles[index];

    const advance = (like: boolean) => {
        if (!card) return;
        if (like) setMatch(card);
        setIndex(index + 1);
    };

    const send = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!message.trim()) return;
        setSentMessages(previous => [...previous, message.trim()]);
        setMessage('');
    };

    return (
        <main className="swipe-preview">
            <header className="swipe-header">
                <Link to="/" className="swipe-filter" aria-label="Back to welcome"><ArrowLeft size={20} /></Link>
                <VelviiWordmark />
                <Link to="/preview/vip" className="vip-chip"><Crown size={16} /> VIP</Link>
            </header>
            <div className="swipe-preview-body">
                <p className="swipe-preview-note">Demo profiles · Actions stay in this preview</p>
                {chat ? (
                    <section className="swipe-demo-chat" aria-label={`Demo chat with ${chat.fullName}`}>
                        <header><img src={chat.photos[0]} alt="" /><h1>{chat.fullName}</h1></header>
                        <div className="swipe-demo-messages" aria-live="polite">
                            <p>You matched with {chat.fullName}.</p>
                            {sentMessages.map((text, index) => <div key={index}>{text}</div>)}
                        </div>
                        <form onSubmit={send}>
                            <input aria-label="Demo message" placeholder="Say hello…" value={message} onChange={event => setMessage(event.target.value)} />
                            <button type="submit" aria-label="Send demo message" disabled={!message.trim()}><Send size={18} /></button>
                        </form>
                        <button className="velvii-text-button" onClick={() => { setChat(undefined); setMessage(''); setSentMessages([]); }}>Back to swiping</button>
                    </section>
                ) : card ? (
                    <div className="velvii-deck">
                        <UserCard key={card.id} user={card} canUndo={index > 0}
                            onUndo={() => setIndex(index - 1)} onLike={() => advance(true)}
                            onDislike={() => advance(false)} onSuperLike={() => advance(true)} />
                    </div>
                ) : (
                    <section className="velvii-empty">
                        <span className="velvii-empty-icon"><Heart size={26} /></span>
                        <h1>You’re all caught up</h1>
                        <Link to="/signup" className="velvii-primary">Join Velvii</Link>
                        <button className="velvii-text-button" onClick={() => setIndex(0)}><RotateCcw size={16} /> Replay demo</button>
                    </section>
                )}
            </div>
            {match && <MatchModal matchedUser={match} onClose={() => setMatch(undefined)}
                onSendMessage={() => { setChat(match); setMatch(undefined); }} />}
        </main>
    );
}
