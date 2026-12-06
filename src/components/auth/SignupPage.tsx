import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { isValidEmail, isValidPassword } from '@/utils/helpers';
import GoogleLoginButton from './GoogleLoginButton';
import { AuthEntryLayout } from './AuthEntryLayout';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/app', { replace: true });
    }
  }, [isLoading, isAuthenticated, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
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

    if (!isValidPassword(password)) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (!acceptedTerms) return;

    // Navigate to registration flow with email/pass state
    navigate('/onboarding/register', { state: { email, password } });
  };

  return (
    <AuthEntryLayout title="Create your account" description="Start with your email and a password.">
      {error && <p className="velvii-login-error" role="alert">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="signup-email">Email</label>
        <div className="velvii-login-field">
          <Mail size={19} aria-hidden="true" />
          <input id="signup-email" type="email" autoComplete="email" value={email}
            onChange={event => setEmail(event.target.value)} placeholder="your@email.com" required />
        </div>

        <div className="velvii-login-password-label">
          <label htmlFor="signup-password">Password</label>
        </div>
        <div className="velvii-login-field">
          <Lock size={19} aria-hidden="true" />
          <input id="signup-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
            value={password} onChange={event => setPassword(event.target.value)} placeholder="Choose a password"
            aria-describedby="signup-password-hint" required />
          <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(visible => !visible)}>
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        <p id="signup-password-hint" className="velvii-signup-note">Use at least 6 characters.</p>

        <label className="velvii-signup-consent">
          <input type="checkbox" required checked={acceptedTerms}
            onChange={event => setAcceptedTerms(event.target.checked)} />
          <span>I agree to Velvii’s Terms of Service and Privacy Policy.</span>
        </label>
        <button type="submit" className="velvii-login-submit">Create your account</button>
      </form>

      <div className="velvii-login-divider">Or sign up with</div>
      <GoogleLoginButton disabled={!acceptedTerms} />
      <p className="velvii-login-signup">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthEntryLayout>
  );
};
