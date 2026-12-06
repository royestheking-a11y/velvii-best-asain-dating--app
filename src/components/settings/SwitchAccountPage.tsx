import { useState, type FormEvent } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/services/api';

export function SwitchAccountPage({ onClose }: { onClose: () => void }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function switchAccount(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const user = await auth.login(email.trim(), password);
      login(user);
      navigate('/app', { replace: true });
    } catch (error) {
      setError(error.response?.data?.error || 'Could not sign in to that account.');
    } finally {
      setPending(false);
    }
  }

  return <section className="velvii-detail-screen fixed inset-0 z-50 bg-white overflow-y-auto p-6">
    <button aria-label="Back to settings" onClick={onClose}><ChevronLeft /></button>
    <h1 className="text-xl font-bold my-4">Switch Account</h1>
    <form className="grid gap-4 max-w-md" onSubmit={switchAccount}>
      <label>Email <input className="block border rounded-lg p-2 w-full" type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required /></label>
      <label>Password <input className="block border rounded-lg p-2 w-full" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
      {error && <p role="alert">{error}</p>}
      <button className="velvii-primary" disabled={pending}>{pending ? 'Signing in…' : 'Switch account'}</button>
    </form>
  </section>;
}
