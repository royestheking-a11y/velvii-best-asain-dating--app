import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { auth as authApi } from '@/services/api';
import { isValidEmail } from '@/utils/helpers';
import GoogleLoginButton from './GoogleLoginButton';
import { AuthEntryLayout } from './AuthEntryLayout';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading, currentUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated && currentUser) {
      if (currentUser.isAdmin) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/app', { replace: true });
      }
    }
  }, [isLoading, isAuthenticated, navigate, currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email');
      return;
    }

    try {
      setIsSubmitting(true);
      const user = await authApi.login(email, password);
      login(user);

      // Redirect based on user role
      if (user.isAdmin) {
        navigate('/admin');
      } else {
        navigate('/app');
      }
    } catch (err: any) {
      console.error("Login failed", err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('Invalid email or password');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthEntryLayout title="Welcome back" description="Log in to your Velvii account.">
      {error && <p className="velvii-login-error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="auth-email">Email</label>
        <div className="velvii-login-field">
          <Mail size={19} aria-hidden="true" />
          <input id="auth-email" autoComplete="email" type="email" value={email}
            placeholder="your@email.com" disabled={isLoading || isSubmitting}
            onChange={event => setEmail(event.target.value)} required />
        </div>

        <div className="velvii-login-password-label">
          <label htmlFor="auth-password">Password</label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <div className="velvii-login-field">
          <Lock size={19} aria-hidden="true" />
          <input id="auth-password" autoComplete="current-password" type={showPassword ? 'text' : 'password'}
            value={password} placeholder="Enter your password" disabled={isLoading || isSubmitting}
            onChange={event => setPassword(event.target.value)} required />
          <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(visible => !visible)}>
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        <button className="velvii-login-submit" type="submit" disabled={isLoading || isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log In'}
        </button>
      </form>

      <div className="velvii-login-divider">Or continue with</div>
      <GoogleLoginButton />
      <p className="velvii-login-signup">New to Velvii? <Link to="/signup">Create an account</Link></p>
    </AuthEntryLayout>
  );
};
