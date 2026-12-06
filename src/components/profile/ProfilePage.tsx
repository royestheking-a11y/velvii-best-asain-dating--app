import { useEffect, useState } from 'react';
import { BadgeCheck, Camera, ChevronRight, Clock, Copy, Crown, Eye, Gem, Heart, Pencil, Settings, ShieldCheck, ThumbsUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { actions, users } from '@/services/api';
import { ProfileView } from '@/components/ProfileView';
import { VerificationPage } from '@/components/verification/VerificationPage';
import { WhoSeesMePage } from './WhoSeesMePage';
import { ILikePage } from './ILikePage';

type Panel = 'profile' | 'verification' | 'visitors' | 'sent-likes';
type VerificationStatus = 'pending' | 'rejected' | 'approved';

export function ProfilePage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [likesCount, setLikesCount] = useState<number>();
  const [verification, setVerification] = useState<VerificationStatus | null>();
  const userId = currentUser?.id;

  useEffect(() => {
    if (!userId || panel) return;
    let active = true;
    actions.getLikes(userId).then(likes => {
      if (active) setLikesCount(likes.length);
    }).catch(() => { if (active) setLikesCount(undefined); });
    users.getVerificationStatus(userId).then(request => {
      if (active) setVerification(request?.status ?? null);
    }).catch(() => { if (active) setVerification(undefined); });
    return () => { active = false; };
  }, [userId, panel]);

  if (!currentUser) return null;
  const closePanel = () => setPanel(null);
  if (panel === 'profile') return <ProfileView onClose={closePanel} />;
  if (panel === 'verification') return <VerificationPage onClose={closePanel} />;
  if (panel === 'visitors') return <WhoSeesMePage onClose={closePanel} onPremiumClick={() => navigate('/app/premium')} />;
  if (panel === 'sent-likes') return <ILikePage onClose={closePanel} />;

  const handle = currentUser.username || currentUser.id;
  const verified = currentUser.isVerified || verification === 'approved';
  const photo = currentUser.photos?.[0];
  const likesLabel = likesCount === undefined ? 'Check your incoming likes'
    : likesCount === 1 ? '1 person likes you' : `${likesCount} people like you`;

  async function copyId() {
    try {
      await navigator.clipboard.writeText(handle);
      toast.success('Velvii ID copied.');
    } catch {
      toast.error('Could not copy your Velvii ID.');
    }
  }

  return (
    <div className="velvii-page profile-hub">
      <header className="profile-hub-header">
        <h1>Me</h1>
        <Link to="/app/settings" aria-label="Open settings"><Settings size={20} /></Link>
      </header>
      <div className="profile-hub-content">
        <section className="profile-identity">
          <button type="button" className="profile-identity-photo" aria-label="Open your profile" onClick={() => setPanel('profile')}>
            {photo ? <img src={photo} alt="" /> : <span>{currentUser.fullName.charAt(0)}</span>}
            <i><Pencil size={15} /></i>
          </button>
          <div className="profile-identity-details">
            <h2>{currentUser.fullName}{verified && <BadgeCheck size={19} aria-label="Verified profile" />}</h2>
            <button type="button" className="profile-copy-id" onClick={copyId} aria-label="Copy Velvii ID">
              <span>Velvii ID: {handle}</span><Copy size={14} />
            </button>
            <p className="profile-balance"><Gem size={15} aria-hidden="true" /> {currentUser.diamonds ?? 0} Diamonds</p>
          </div>
          <button className="profile-identity-open" type="button" aria-label="View and edit profile" onClick={() => setPanel('profile')}><ChevronRight size={20} /></button>
        </section>

        <button type="button" className="profile-service profile-verification" onClick={() => setPanel('verification')}>
          <span className="profile-service-icon">
            {verified ? <ShieldCheck size={22} /> : verification === 'pending' ? <Clock size={22} /> : <Camera size={22} />}
          </span>
          <span><strong>{verified ? 'Profile verified' : verification === 'pending' ? 'Verification under review' : verification === 'rejected' ? 'Retry photo verification' : 'Verify your profile photo'}</strong>
            <small>{verified ? 'Your profile has a verified badge' : verification === 'pending' ? 'Check your submission status' : 'Take a selfie to submit for review'}</small></span>
          <ChevronRight size={19} />
        </button>

        <Link className="profile-service profile-vip-card" to="/app/premium">
          <span className="profile-service-icon"><Crown size={23} /></span>
          <span><strong>Velvii VIP</strong><small>{currentUser.isPremium ? 'Active membership' : 'See who likes you and send Super Likes'}</small></span>
          <ChevronRight size={19} />
        </Link>

        <section className="profile-more" aria-labelledby="profile-more-heading">
          <h2 id="profile-more-heading">More services</h2>
          <Link className="profile-service" to="/app/settings">
            <span className="profile-service-icon"><Settings size={21} /></span><strong>Settings &amp; Privacy</strong><ChevronRight size={19} />
          </Link>
          <Link className="profile-service profile-likes-card" to="/app/likes">
            <span className="profile-service-icon"><Heart size={21} /></span><span><strong>See Who Likes Me</strong><small>{likesLabel}</small></span><ChevronRight size={19} />
          </Link>
          <button className="profile-service" type="button" onClick={() => setPanel('visitors')}>
            <span className="profile-service-icon"><Eye size={21} /></span><span><strong>Who Sees Me</strong><small>See your recent profile visits</small></span><ChevronRight size={19} />
          </button>
          <button className="profile-service" type="button" onClick={() => setPanel('sent-likes')}>
            <span className="profile-service-icon"><ThumbsUp size={21} /></span><span><strong>I Like</strong><small>See people you’ve liked</small></span><ChevronRight size={19} />
          </button>
          <Link className="profile-service" to="/app/premium">
            <span className="profile-service-icon"><Crown size={21} /></span><span><strong>Subscription</strong><small>View plans or check your VIP status</small></span><ChevronRight size={19} />
          </Link>
          {currentUser.isAdmin && <Link className="profile-service" to="/admin">
            <span className="profile-service-icon"><ShieldCheck size={21} /></span><strong>Admin Dashboard</strong><ChevronRight size={19} />
          </Link>}
        </section>
      </div>
    </div>
  );
}
