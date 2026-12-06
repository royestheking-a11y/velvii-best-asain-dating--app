import { account } from '@/services/api';
import React, { useState, useEffect } from 'react';
import {
  ChevronLeft, ChevronRight, User, Lock, Bell, HardDrive,
  Shield, MessageCircle, Edit, HelpCircle, Share2, Info,
  LogOut, Crown, Bike, Plane
} from 'lucide-react';
import { motion } from 'motion/react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { getFilterPreferences, setFilterPreferences } from '@/utils/storage';
import { getDefaultFilters } from '@/utils/helpers';
import { PersonalInfoPage } from './PersonalInfoPage';
import { PrivacyPermissionPage } from './PrivacyPermissionPage';
import { NotificationChatPage } from './NotificationChatPage';
import { ShowMePage } from './ShowMePage';
import { DataStoragePage } from './DataStoragePage';
import { AccountSecurityPage } from './AccountSecurityPage';
import { FeedbackPage } from './FeedbackPage';
import { SwitchAccountPage } from './SwitchAccountPage';
import { LocationSettingsPage } from './LocationSettingsPage';
import { LookingForPage } from './LookingForPage';
import { InstallVelvii } from './InstallVelvii';

import { useNavigate } from 'react-router-dom';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, logout, updateCurrentUser } = useAuth();

  // Load initial preferences from storage or use defaults
  const savedPrefs = getFilterPreferences() || getDefaultFilters();

  const [verifiedOnly, setVerifiedOnly] = useState(savedPrefs.verifiedOnly);
  const [hideLastSeen, setHideLastSeen] = useState(currentUser?.settings?.privacy?.showLastActive !== undefined ? !currentUser.settings.privacy.showLastActive : false);
  const [expandSearchArea, setExpandSearchArea] = useState(savedPrefs.expandSearchArea ?? false);
  const [distance, setDistance] = useState(savedPrefs.maxDistance);
  const [ageRange, setAgeRange] = useState({ min: savedPrefs.ageRange[0], max: savedPrefs.ageRange[1] });
  const [activeSubPage, setActiveSubPage] = useState<'personalInfo' | 'privacy' | 'notifications' | 'showMe' | 'lookingFor' | 'dataStorage' | 'accountSecurity' | 'feedback' | 'switchAccount' | 'location' | 'help' | 'about' | null>(null);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const discoveryGender = getFilterPreferences()?.gender ?? (currentUser?.interestedIn === 'men' ? 'male' : currentUser?.interestedIn === 'women' ? 'female' : 'everyone');

  // Save preferences when they change
  useEffect(() => {
    if (!currentUser) return;

    setFilterPreferences({
      ...savedPrefs,
      maxDistance: distance,
      ageRange: [ageRange.min, ageRange.max],
      verifiedOnly: verifiedOnly,
      expandSearchArea,
      gender: getFilterPreferences()?.gender ?? (currentUser.interestedIn === 'women' ? 'female' : currentUser.interestedIn === 'men' ? 'male' : 'everyone'), // Keep existing or default
      onlineOnly: savedPrefs.onlineOnly || false,
      showCommonInterests: savedPrefs.showCommonInterests ?? true,
    });
  }, [distance, ageRange, verifiedOnly, expandSearchArea, currentUser?.id]);

  // Sync hideLastSeen from backend when currentUser loads
  useEffect(() => {
    setHideLastSeen(currentUser?.settings?.privacy?.showLastActive === false);
  }, [currentUser]);

  const updatePrivacySettings = async (updates: { showLastActive: boolean; showOnlineStatus: boolean }) => {
    if (!currentUser || savingPrivacy) return;
    setSavingPrivacy(true);
    try {
      const currentSettings = currentUser.settings || {};
      const currentPrivacy = currentSettings.privacy || {};

      await updateCurrentUser({
        settings: {
          ...currentSettings,
          privacy: {
            ...currentPrivacy,
            ...updates
          }
        }
      });
    } catch (error) {
      setHideLastSeen(currentUser.settings?.privacy?.showLastActive === false);
      toast.error('Failed to update privacy settings');
    } finally {
      setSavingPrivacy(false);
    }
  };

  if (!currentUser) return null;

  const confirmSignOut = () => {
    logout();
    navigate('/login');
  };

  const handleVerifiedToggle = setVerifiedOnly;

  const handleSwitchAccount = () => {
    setActiveSubPage('switchAccount');
  };

  const handleRestorePurchases = async () => {
    try {
      const result = await account.subscription();
      toast.info(result.active ? 'Your Velvii VIP membership is active.' : 'No active Velvii membership found.');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not check your membership.');
    }
  };

  if (activeSubPage === 'help' || activeSubPage === 'about') {
    return <section className="velvii-detail-screen velvii-settings-screen fixed inset-0 z-50 bg-white overflow-y-auto p-6">
      <button aria-label="Back to settings" onClick={() => setActiveSubPage(null)}><ChevronLeft /></button>
      <h1 className="text-xl font-bold my-4">{activeSubPage === 'help' ? 'Help' : 'About Velvii'}</h1>
      {activeSubPage === 'help' ? <>
        <details className="p-3"><summary>How do matches work?</summary><p>When both people like each other, a conversation opens in Matches.</p></details>
        <details className="p-3"><summary>How do I report a profile?</summary><p>Open the conversation menu and choose Report or Block.</p></details>
        <details className="p-3"><summary>Where is my VIP membership?</summary><p>Open Subscription on your profile to check your status.</p></details>
        <button className="velvii-primary" onClick={() => setActiveSubPage('feedback')}>Send feedback</button>
      </> : <p>Velvii 1.0.0. Discover people nearby, match and start a conversation.</p>}
    </section>;
  }

  // Show sub-pages
  if (activeSubPage === 'personalInfo') {
    return <PersonalInfoPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'privacy') {
    return <PrivacyPermissionPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'notifications') {
    return <NotificationChatPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'showMe') {
    return <ShowMePage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'dataStorage') {
    return <DataStoragePage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'accountSecurity') {
    return <AccountSecurityPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'location') {
    return <LocationSettingsPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'feedback') {
    return <FeedbackPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'switchAccount') {
    return <SwitchAccountPage onClose={() => setActiveSubPage(null)} />;
  }

  if (activeSubPage === 'lookingFor') {
    return <LookingForPage onClose={() => setActiveSubPage(null)} />;
  }

  return (
    <div className="velvii-detail-screen velvii-settings-screen fixed inset-0 z-50 bg-white overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-4 z-10">
        <button
          onClick={() => navigate('/app/profile')}
          className="w-10 h-10 flex items-center justify-center"
        >
          <ChevronLeft className="w-6 h-6 text-gray-900" />
        </button>
        <h1 className="text-xl">Settings</h1>
      </div>

      {/* Body content omitted for brevity... down to buttons */}
      {/* (I'll use a separate replacement chunk for the buttons to keep context clean if needed, or I can try to match context better) */}
      {/* Actually, let's just do imports and state/render logic first. Then update buttons separately. */}


      <div className="pb-2">
        {/* Discovery Settings Section */}
        <div className="px-4 py-2">
          <span className="text-orange-500">Discovery Settings</span>
        </div>

        <div className="bg-white">
          {/* Location */}
          <button
            onClick={() => setActiveSubPage('location')}
            className="w-full px-4 py-4 flex items-center justify-between border-b border-gray-100 transition-colors hover:bg-gray-50"
          >
            <span className="text-gray-900">Location</span>
            <div className="flex items-center gap-2">
              <span className="text-orange-500">
                {currentUser.location?.city || 'Customize Location'}
              </span>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </button>
        </div>

        {/* Distance */}
        <div className="px-4 py-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-900">Distance</span>
            <span className="text-orange-500">{distance} km</span>
          </div>

          {/* Slider Container */}
          <div className="relative h-8 flex items-center">
            {/* Track Background */}
            <div className="w-full h-1 bg-gray-200 rounded-full" />

            {/* Active Track */}
            <div
              className="absolute h-1 bg-orange-500 rounded-full left-0"
              style={{ width: `${((distance - 1) / 199) * 100}%` }}
            />

            {/* Slider Input (Invisible but controls interaction) */}
            <input
              type="range"
              min="1"
              max="200"
              aria-label="Maximum distance"
              value={distance}
              onChange={(e) => setDistance(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />

            {/* Visual Thumb */}
            <div
              className="absolute w-5 h-5 bg-orange-500 rounded-full shadow-md pointer-events-none z-10"
              style={{
                left: `calc(${((distance - 1) / 199) * 100}% - 10px)`,
                /* No top/translate needed if using flex container centering, 
                   but since it's absolute, we need to center it explicitly relative to container */
                top: '50%',
                transform: 'translateY(-50%)'
              }}
            />
          </div>

          {/* Icons */}
          <div className="flex items-center justify-between mt-2">
            <Bike className="w-5 h-5 text-orange-500" />
            <Plane className="w-5 h-5 text-orange-500" />
          </div>
        </div>

        {/* Expand Search Area */}
        <div className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-1">
            <span className="text-gray-900">Expand Search Area</span>
            <Toggle label="Expand Search Area" value={expandSearchArea} onChange={setExpandSearchArea} />
          </div>
          <p className="text-sm text-gray-400">Automatically expand search radius</p>
        </div>

        {/* Show Me */}
        <button
          onClick={() => setActiveSubPage('showMe')}
          className="w-full px-4 py-4 flex items-center justify-between border-b border-gray-100 transition-colors hover:bg-gray-50 bg-white"
        >
          <span className="text-gray-900">Show Me</span>
          <div className="flex items-center gap-2">
            <span className="text-orange-500 font-medium capitalize">
              {discoveryGender === 'male' ? 'Men' : discoveryGender === 'female' ? 'Women' : 'Everyone'}
            </span>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </div>
        </button>

        {/* Age Range */}
        <div className="px-4 py-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-900">Maximum Age</span>
            <span className="text-orange-500">{ageRange.max}</span>
          </div>

          <div className="relative h-8 flex items-center">
            {/* Track Background */}
            <div className="w-full h-1 bg-gray-200 rounded-full" />

            {/* Active Track */}
            <div
              className="absolute h-1 bg-orange-500 rounded-full left-0"
              style={{ width: `${((ageRange.max - 18) / 82) * 100}%` }}
            />

            {/* Slider Input */}
            <input
              type="range"
              min="18"
              max="100"
              aria-label="Maximum age"
              value={ageRange.max}
              onChange={(e) => {
                setAgeRange({ ...ageRange, max: Math.max(ageRange.min, Number(e.target.value)) });
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />

            {/* Visual Thumb */}
            <div
              className="absolute w-6 h-6 bg-orange-500 rounded-full shadow-md pointer-events-none z-10 flex items-center justify-center border-2 border-white"
              style={{
                left: `calc(${((ageRange.max - 18) / 82) * 100}% - 12px)`,
              }}
            >
              <div className="w-2 h-2 bg-white rounded-full" />
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <span className="text-gray-400 text-xs">18</span>
            <span className="text-gray-400 text-xs">100</span>
          </div>
        </div>

        {/* I'm Looking For */}
        <button
          onClick={() => {
            if (currentUser.isPremium) {
              setActiveSubPage('lookingFor');
            } else {
              navigate('/app/premium');
            }
          }}
          className="w-full px-4 py-4 flex items-center justify-between border-b border-gray-100 transition-colors hover:bg-gray-50 bg-white"
        >
          <div className="flex items-center gap-2">
            <span className="text-gray-900">I'm Looking For</span>
            <div className="px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs rounded-full flex items-center gap-1 shadow-sm">
              <Crown className="w-3 h-3" />
              <span className="font-bold tracking-wide text-[10px]">VIP</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-orange-500 font-medium capitalize">
              {currentUser.lookingFor ?
                (currentUser.lookingFor === 'relationship' ? 'Serious' :
                  currentUser.lookingFor === 'casual' ? 'Casual' :
                    currentUser.lookingFor === 'friends' ? 'Friends' : 'Not Sure')
                : 'Select'}
            </span>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </div>
        </button>

        {/* Verified Profiles Only */}
        <div className="px-4 py-4 flex items-center justify-between border-b border-gray-100 bg-white">
          <div className="flex items-center gap-2">
            <span className="text-gray-900">Verified profiles only</span>
            <div className="w-6 h-6 bg-yellow-900/10 rounded flex items-center justify-center">
              <div className="w-3 h-3 border-l-2 border-b-2 border-yellow-700 rotate-[-45deg] translate-y-[-1px]" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!currentUser.isPremium && (
              <div className="w-2 h-2 bg-orange-500 rounded-full" />
            )}
            <Toggle label="Verified profiles only" value={verifiedOnly} onChange={handleVerifiedToggle} />
          </div>
        </div>




      </div>



      {/* Privacy Settings */}
      <div className="px-4 py-2 flex items-center gap-2">
        <span className="text-orange-500">Privacy Settings</span>
        <span className="px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-orange-400 text-white text-xs rounded">
          VIP
        </span>
      </div>

      {/* Hide Last Seen */}
      <div className="px-4 py-4 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="text-gray-900">Hide Last Seen</span>
            <div className="px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs rounded-full flex items-center gap-1 shadow-sm">
              <Crown className="w-3 h-3" />
            </div>
          </div>
          <Toggle
            label="Hide Last Seen"
            disabled={savingPrivacy}
            value={hideLastSeen}
            onChange={(val) => {
              if (currentUser.isPremium) {
                setHideLastSeen(val);
                updatePrivacySettings({ showLastActive: !val, showOnlineStatus: !val });
              } else {
                navigate('/app/premium');
              }
            }}
          />
        </div>
        <p className="text-sm text-gray-500">People can't see when you're online</p>
      </div>

      <div className="h-4" />

      {/* App Settings */}
      <div className="px-4 py-2">
        <span className="text-orange-500">App Settings</span>
      </div>

      <div className="bg-white">
        <SettingsButton
          icon={<User className="w-5 h-5" />}
          iconBg="bg-blue-500"
          label="Personal Information"
          subtitle="Edit your name and date of birth"
          onClick={() => setActiveSubPage('personalInfo')}
        />

        <SettingsButton
          icon={<Lock className="w-5 h-5" />}
          iconBg="bg-orange-500"
          label="Privacy & Permission"
          subtitle="Contacts and My Album"
          hasVIP
          onClick={() => {
            if (currentUser.isPremium) {
              setActiveSubPage('privacy');
            } else {
              navigate('/app/premium');
            }
          }}
        />

        <SettingsButton
          icon={<MessageCircle className="w-5 h-5" />}
          iconBg="bg-green-500"
          label="Notification & Chat"
          subtitle="Chat and notification settings"
          onClick={() => setActiveSubPage('notifications')}
        />

        <SettingsButton
          icon={<HardDrive className="w-5 h-5" />}
          iconBg="bg-gray-500"
          label="Data & Storage"
          subtitle="Data preferences and storage settings"
          onClick={() => setActiveSubPage('dataStorage')}
        />

        <SettingsButton
          icon={<Shield className="w-5 h-5" />}
          iconBg="bg-blue-500"
          label="Account & Security"
          subtitle="Linked Account Management"
          onClick={() => setActiveSubPage('accountSecurity')}
        />
      </div>

      <div className="h-4" />

      {/* Other Settings */}
      <div className="bg-white">
        <SettingsButton
          icon={<Edit className="w-5 h-5" />}
          iconBg="bg-red-500"
          label="Feedback"
          subtitle="Let us know about your experience on Velvii"
          onClick={() => setActiveSubPage('feedback')}
        />

        <SettingsButton
          icon={<HelpCircle className="w-5 h-5" />}
          iconBg="bg-gray-500"
          label="Help"
          onClick={() => setActiveSubPage('help')}
        />

        <SettingsButton
          icon={<Share2 className="w-5 h-5" />}
          iconBg="bg-orange-500"
          label="Share Velvii"
          subtitle="Invite your friends to Velvii"
          onClick={async () => {
            try {
              const url = window.location.origin;
              if (navigator.share) await navigator.share({ title: 'Velvii', url });
              else {
                await navigator.clipboard.writeText(url);
                toast.success('Share link copied!');
              }
            } catch (error) {
              if (error.name !== 'AbortError') toast.error('Could not share the link.');
            }
          }}
        />

        <SettingsButton
          icon={<Info className="w-5 h-5" />}
          iconBg="bg-cyan-500"
          label="About Velvii"
          subtitle="More information about Velvii"
          onClick={() => setActiveSubPage('about')}
        />
      </div>

      <div className="h-6" />

      {/* Action Buttons */}
      <div className="px-4 space-y-3">
        <button
          onClick={handleRestorePurchases}
          className="w-full py-4 bg-white rounded-xl text-orange-500 border border-gray-200"
        >
          CHECK VIP MEMBERSHIP
        </button>

        <button
          onClick={handleSwitchAccount}
          className="w-full py-4 bg-white rounded-xl text-gray-900 border border-gray-200 flex items-center justify-center gap-2"
        >
          SWITCH ACCOUNT
        </button>

        <InstallVelvii />

        <AlertDialog.Root>
          <AlertDialog.Trigger asChild>
            <button type="button" className="w-full py-4 bg-white rounded-xl text-gray-900 border border-gray-200">
              SIGN OUT
            </button>
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Overlay className="settings-confirm-overlay" />
            <AlertDialog.Content className="settings-confirm">
              <div className="settings-confirm-icon"><LogOut size={24} aria-hidden="true" /></div>
              <AlertDialog.Title>Sign out of Velvii?</AlertDialog.Title>
              <AlertDialog.Description>You’ll need to log in again to use your account.</AlertDialog.Description>
              <div className="settings-confirm-actions">
                <AlertDialog.Cancel className="velvii-secondary">Cancel</AlertDialog.Cancel>
                <AlertDialog.Action className="velvii-primary" onClick={confirmSignOut}>Sign out</AlertDialog.Action>
              </div>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </div>

      {/* Version */}
      <div className="text-center mt-8 text-sm text-gray-400">
        Velvii 1.0.0
      </div>


    </div >
  );
};

// Settings Button Component
interface SettingsButtonProps {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  subtitle?: string;
  hasVIP?: boolean;
  onClick: () => void;
}

const SettingsButton: React.FC<SettingsButtonProps> = ({
  icon,
  iconBg,
  label,
  subtitle,
  hasVIP,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      className="w-full px-4 py-4 flex items-center gap-4 bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
    >
      {/* Icon */}
      <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center text-white flex-shrink-0`}>
        {icon}
      </div>

      {/* Content */}
      <div className="flex-1 text-left">
        <div className="flex items-center gap-2">
          <span className="text-gray-900">{label}</span>
          {hasVIP && <Crown className="w-4 h-4 text-yellow-600" />}
        </div>
        {subtitle && (
          <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
        )}
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <ChevronRight className="w-5 h-5 text-gray-400" />
      </div>
    </button>
  );
};

// Toggle Component
interface ToggleProps {
  label: string;
  disabled?: boolean;
  value: boolean;
  onChange: (value: boolean) => void;
}

const Toggle: React.FC<ToggleProps> = ({ label, disabled, value, onChange }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={value}
      disabled={disabled}
      onClick={() => onChange(!value)}
      className={`relative w-12 h-7 rounded-full transition-colors ${value ? 'bg-orange-500' : 'bg-gray-300'
        }`}
    >
      <motion.div
        className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
        animate={{
          left: value ? '24px' : '4px',
        }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 30,
        }}
      />
    </button>
  );
};