import { lazy, Suspense, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Outlet, useMatch } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { matches } from '@/services/api';
import { BottomNav } from './BottomNav';
import { RouteLoading } from './RouteLoading';

const Inbox = lazy(() => import('../messages/MessagesPage').then(module => ({ default: module.MessagesPage })));

export default function MainLayout() {
    const { currentUser } = useAuth();
    const { socket } = useSocket();
    const userId = currentUser?.id;
    const [matchCount, setMatchCount] = useState(0);
    const discovery = useMatch('/app');
    const chat = useMatch('/app/chat/:id');
    const inbox = useMatch('/app/matches');
    const [wide, setWide] = useState(() => window.matchMedia('(min-width: 900px)').matches);
    const splitMessaging = wide && Boolean(chat || inbox);

    useEffect(() => {
        const query = window.matchMedia('(min-width: 900px)');
        const update = () => setWide(query.matches);
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (!userId) return;
        let active = true;
        const update = () => {
            void matches.getAll(userId).then(items => {
                if (active) setMatchCount(items.length);
            }).catch(error => console.error('Could not refresh the match count', error));
        };
        const notify = ({ type }: { type?: string } = {}) => {
            if (type === 'match') update();
        };
        update();
        window.addEventListener('velvii-match-updated', update);
        socket?.on('receive-notification', notify);
        return () => {
            active = false;
            window.removeEventListener('velvii-match-updated', update);
            socket?.off('receive-notification', notify);
        };
    }, [userId, socket]);

    const rail = wide && (discovery || splitMessaging)
        ? <Suspense fallback={<RouteLoading fullscreen={false} />}><Inbox compact /></Suspense>
        : undefined;

    return (
        <div className={`velvii-shell${splitMessaging ? ' velvii-shell--messaging' : ''}`}>
            <main className="velvii-workspace">
                {splitMessaging && inbox ? (
                    <section className="desktop-chat-empty">
                        <span><MessageCircle size={30} aria-hidden="true" /></span>
                        <h1>Your conversations</h1>
                        <p>Choose a match from your inbox to open the chat.</p>
                    </section>
                ) : (
                    <Suspense fallback={<RouteLoading fullscreen={false} />}><Outlet /></Suspense>
                )}
            </main>
            <BottomNav matchCount={matchCount} rail={rail} />
        </div>
    );
}
