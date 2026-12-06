import { lazy, Suspense } from 'react';
import { Toaster } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LandingPage } from './components/landing/LandingPage';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AdminRoute } from './components/layout/AdminRoute';
import { ReloadPrompt } from './components/pwa/ReloadPrompt';
import { SEO } from './components/SEO';

import { RouteLoading } from './components/layout/RouteLoading';

const MainLayout = lazy(() => import('./components/layout/MainLayout'));
const AuthenticatedSession = lazy(() => import('./components/layout/AuthenticatedSession'));

const LoginPage = lazy(() => import('./components/auth/LoginPage').then(module => ({ default: module.LoginPage })));
const SignupPage = lazy(() => import('./components/auth/SignupPage').then(module => ({ default: module.SignupPage })));
const ForgotPasswordPage = lazy(() => import('./components/auth/ForgotPasswordPage').then(module => ({ default: module.ForgotPasswordPage })));
const RegistrationFlow = lazy(() => import('./components/auth/RegistrationFlow').then(module => ({ default: module.RegistrationFlow })));
const ProfileSetup = lazy(() => import('./components/auth/ProfileSetup').then(module => ({ default: module.ProfileSetup })));
const OnboardingPage = lazy(() => import('./components/auth/OnboardingPage'));
const SwipePage = lazy(() => import('./components/swipe/SwipePage').then(module => ({ default: module.SwipePage })));
const SwipePreview = lazy(() => import('./components/swipe/SwipePreview').then(module => ({ default: module.SwipePreview })));
const MessagesPage = lazy(() => import('./components/messages/MessagesPage').then(module => ({ default: module.MessagesPage })));
const ChatPage = lazy(() => import('./components/chat/ChatPage').then(module => ({ default: module.ChatPage })));
const ProfilePage = lazy(() => import('./components/profile/ProfilePage').then(module => ({ default: module.ProfilePage })));
const PremiumPage = lazy(() => import('./components/premium/PremiumPage').then(module => ({ default: module.PremiumPage })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then(module => ({ default: module.AdminDashboard })));
const SettingsPage = lazy(() => import('./components/settings/SettingsPage').then(module => ({ default: module.SettingsPage })));
const WhoLikesMePage = lazy(() => import('./components/profile/WhoLikesMePage').then(module => ({ default: module.WhoLikesMePage })));

export default function App() {
    return (
        <AuthProvider>
            <SEO />
            {!Capacitor.isNativePlatform() && <ReloadPrompt />}
            <Toaster
                position="top-center"
                richColors
                toastOptions={{
                    style: {
                        background: 'white',
                        border: '1px solid #fed7aa',
                        color: '#c2410c',
                    },
                    classNames: {
                        success: '!bg-orange-50 !text-orange-600 !border-orange-200',
                        error: '!bg-red-50 !text-red-600 !border-red-200',
                        info: '!bg-blue-50 !text-blue-600 !border-blue-200',
                        warning: '!bg-yellow-50 !text-yellow-600 !border-yellow-200',
                    },
                }}
            />
            <Suspense fallback={<RouteLoading />}>
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/onboarding" element={<OnboardingPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/preview" element={<SwipePreview />} />
                    <Route path="/preview/vip" element={<PremiumPage preview />} />
                    <Route element={<div className="velvii-auth"><aside aria-hidden="true" className="velvii-auth-photo" /><main className="velvii-auth-body"><Outlet /></main></div>}>
                        <Route path="/onboarding/register" element={<RegistrationFlow />} />
                        <Route path="/onboarding/profile" element={<ProfileSetup />} />
                    </Route>

                    {/* Protected Main App Routes */}
                    <Route path="/app" element={<ProtectedRoute />}>
                        <Route element={<AuthenticatedSession />}>
                            {/* Main Layout Routes (With Bottom Nav) */}
                            <Route element={<MainLayout />}>
                                <Route index element={<SwipePage />} />
                                <Route path="matches" element={<MessagesPage />} />
                                <Route path="profile" element={<ProfilePage />} />
                                <Route path="chat/:id" element={<ChatPage />} />
                            </Route>

                            {/* Full Screen Routes */}
                            <Route path="settings" element={<SettingsPage />} />
                            <Route path="premium" element={<PremiumPage />} />
                            <Route path="likes" element={<WhoLikesMePage />} />
                        </Route>
                    </Route>

                    {/* Admin Routes */}
                    <Route path="/admin" element={<AdminRoute />}>
                        <Route index element={<AdminDashboard />} />
                    </Route>

                    {/* Catch all */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
        </AuthProvider>
    );
}
