import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { setPendingGoogleCredential } from './googleOnboarding';

export default function GoogleLoginButton({ disabled = false }: { disabled?: boolean }) {
    const { login } = useAuth();
    const navigate = useNavigate();

    if (Capacitor.isNativePlatform() || !import.meta.env.VITE_GOOGLE_CLIENT_ID) {
        return null;
    }

    if (disabled) {
        return <button type="button" disabled className="google-signin-disabled">Continue with Google</button>;
    }

    return (
        <div className="google-signin">
            <GoogleLogin
                text="continue_with"
                size="large"
                shape="rectangular"
                onSuccess={async ({ credential }) => {
                    if (!credential) {
                        toast.error('Google did not return a sign-in credential.');
                        return;
                    }
                    try {
                        const { data } = await api.post('/auth/google', { credential });
                        if (data.needsProfile) {
                            setPendingGoogleCredential(credential);
                            navigate('/onboarding', { replace: true });
                            return;
                        }
                        setPendingGoogleCredential(undefined);
                        login(data);
                        navigate(data.isProfileComplete === false ? '/onboarding' : '/app', { replace: true });
                    } catch (error) {
                        const message = error.response?.data?.error;
                        toast.error(typeof message === 'string' ? message : 'Google sign-in is temporarily unavailable.');
                    }
                }}
                onError={() => toast.error('Google sign-in did not complete. Please try again.')}
            />
        </div>
    );
}
