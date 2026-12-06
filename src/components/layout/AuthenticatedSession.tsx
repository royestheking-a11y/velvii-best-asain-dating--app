import { Outlet } from 'react-router-dom';
import { SocketProvider } from '@/contexts/SocketContext';

export default function AuthenticatedSession() {
    return <SocketProvider><Outlet /></SocketProvider>;
}
