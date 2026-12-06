import { useState } from 'react';
import { ArrowLeft, Check, Crown, Heart, RotateCcw, Star } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PREMIUM_PLANS } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

const benefits = [
  { icon: Heart, label: 'See who likes you', description: 'See the profiles of people who already sent you a like.' },
  { icon: Star, label: 'Send Super Likes', description: 'Send a Super Like from the swipe deck.' },
  { icon: Crown, label: 'VIP profile badge', description: 'Show your membership on your discovery card.' },
];

const billing = {
  weekly: { label: '1 week', unit: 'week' },
  monthly: { label: '1 month', unit: 'month' },
  yearly: { label: '1 year', unit: 'year' },
};

const formatPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function PremiumPage({ preview = false }: { preview?: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const [planId, setPlanId] = useState('monthly');
  const plan = PREMIUM_PLANS.find(item => item.id === planId) ?? PREMIUM_PLANS[0];
  const active = !preview && currentUser?.isPremium;
  const source = new URLSearchParams(location.search).get('feature');
  const back = preview ? '/preview' : '/app';
  const membershipEnd = currentUser?.premiumUntil ? new Date(currentUser.premiumUntil) : undefined;

  return (
    <main className="vip-screen">
      <header className="vip-header">
        <button aria-label="Back from VIP" onClick={() => location.key === 'default' ? navigate(back) : navigate(-1)}>
          <ArrowLeft size={22} />
        </button>
        <span>Membership</span>
        {preview && <span className="vip-preview-label">Preview</span>}
      </header>

      <div className="vip-layout">
        <section className="vip-intro">
          <div className="vip-emblem" aria-hidden="true"><Crown size={38} strokeWidth={1.5} /></div>
          <h1>Velvii <em>VIP</em></h1>
          <p>{active ? 'Your VIP membership is active.' : source === 'super-like' ? 'Unlock Super Likes with VIP.' : 'See who likes you and make your next swipe count.'}</p>
          <ul className="vip-benefits">
            {benefits.map(({ icon: Icon, label, description }) => (
              <li key={label}><Icon size={21} /><div><strong>{label}</strong><span>{description}</span></div></li>
            ))}
          </ul>
        </section>

        <section className="vip-selection" aria-labelledby="vip-selection-title">
          {active ? (
            <>
              <h2 id="vip-selection-title">Your membership</h2>
              <p>VIP is active{membershipEnd && Number.isFinite(membershipEnd.getTime()) ? ` through ${membershipEnd.toLocaleDateString(undefined, { dateStyle: 'long' })}` : ''}.</p>
              <Link className="vip-cta" to="/app/likes">See who likes you</Link>
              <Link className="vip-return" to="/app"><RotateCcw size={16} /> Back to discovery</Link>
            </>
          ) : (
            <>
              <fieldset className="vip-plans">
                <legend id="vip-selection-title">Choose your plan</legend>
                {PREMIUM_PLANS.map(item => (
                  <label key={item.id} className="vip-plan">
                    <input type="radio" name="vip-plan" value={item.id} checked={planId === item.id}
                      onChange={() => setPlanId(item.id)} />
                    <span className="vip-radio" aria-hidden="true"><Check size={13} /></span>
                    <span><strong>{billing[item.duration].label}</strong><small>{item.name} membership</small></span>
                    <strong className="vip-price">{formatPrice.format(item.price)} <small>USD</small></strong>
                  </label>
                ))}
              </fieldset>
              <div className="vip-checkout" aria-live="polite">
                <span>{formatPrice.format(plan.price)} USD per {billing[plan.duration].unit}</span>
                {preview ? <Link to="/signup" className="vip-cta">Create a Velvii account</Link>
                  : <button type="button" className="vip-cta" disabled>Checkout unavailable</button>}
                <p>{preview ? 'Preview prices. No payment is taken here.' : 'Online payments aren’t available yet.'}</p>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
