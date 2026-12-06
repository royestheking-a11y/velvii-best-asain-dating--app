import { useEffect, useRef, useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { setPendingGoogleCredential } from './googleOnboarding';

const buttonScale = 1.375;

export default function GoogleLoginButton({ disabled = false }: { disabled?: boolean }) {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (Capacitor.isNativePlatform() || !clientId) return null;
    return (
        <GoogleOAuthProvider clientId={clientId}>
            <GoogleCredentialButton disabled={disabled} />
        </GoogleOAuthProvider>
    );
}

function GoogleCredentialButton({ disabled }: { disabled: boolean }) {
    const { login } = useAuth();
    const navigate = useNavigate();
    const container = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(280);

    useEffect(() => {
        const element = container.current;
        if (!element) return;
        const measure = () => setWidth(Math.max(1, Math.min(400, Math.ceil(element.clientWidth / buttonScale))));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="google-signin" ref={container}>
            {disabled ? <button type="button" disabled className="google-signin-disabled">Continue with Google</button> : (
                <div className="google-signin-control" style={{ transform: `scale(${buttonScale})` }}>
                    <GoogleLogin
                        text="continue_with"
                        // Medium keeps the generic Google label for returning users.
                        size="medium"
                        shape="rectangular"
                        theme="outline"
                        logo_alignment="center"
                        width={width}
                        locale="en"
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
            )}
        </div>
    );
}
