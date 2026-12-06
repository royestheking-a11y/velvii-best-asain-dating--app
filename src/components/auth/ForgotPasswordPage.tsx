import { KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthEntryLayout } from './AuthEntryLayout';

export function ForgotPasswordPage() {
  return (
    <AuthEntryLayout title="Reset your password" description="Recover access to your Velvii account."
      backTo="/login" backLabel="Back to login">
      <section className="velvii-recovery-status" aria-labelledby="recovery-status-heading">
        <span className="velvii-recovery-icon"><KeyRound size={22} aria-hidden="true" /></span>
        <div>
          <h2 id="recovery-status-heading">Email reset is unavailable</h2>
          <p>Velvii’s email recovery service isn’t set up yet.</p>
        </div>
      </section>
      <p className="velvii-login-signup">Remember your password? <Link to="/login">Log in</Link></p>
    </AuthEntryLayout>
  );
}
