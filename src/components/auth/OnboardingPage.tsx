import { useState, type FormEvent } from 'react';
import { CalendarDays, Check, MapPin, ShieldCheck } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import type { User } from '@/types';
import { getAdultAge } from '@/utils/helpers';
import { LocationService } from '@/utils/location';
import { AuthEntryLayout } from './AuthEntryLayout';
import { getPendingGoogleCredential, setPendingGoogleCredential } from './googleOnboarding';

const genderOptions = { male: 'Man', female: 'Woman', other: 'Other' } as const;
const interestOptions = { women: 'Women', men: 'Men', everyone: 'Everyone' } as const;

export default function OnboardingPage() {
  const { currentUser, isLoading, login, updateCurrentUser, logout } = useAuth();
  const navigate = useNavigate();
  const credential = getPendingGoogleCredential();
  const [gender, setGender] = useState<User['gender']>();
  const [interestedIn, setInterestedIn] = useState<User['interestedIn']>();
  const [birthday, setBirthday] = useState('');
  const [location, setLocation] = useState<User['location']>();
  const [locationError, setLocationError] = useState('');
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const age = getAdultAge(birthday);
  const birthdayError = birthday && age === null ? 'Enter a valid birthday. You must be at least 18 to join.' : '';

  if (isLoading && !credential) return null;
  if (currentUser?.isProfileComplete) return <Navigate to="/app" replace />;
  if (!currentUser && !credential) return <Navigate to="/login" replace />;

  async function chooseLocation() {
    setLocationError('');
    setLocating(true);
    try {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('Geolocation unavailable'));
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 12000, maximumAge: 60000 });
      });
      const place = await LocationService.reverseGeocode(coords.latitude, coords.longitude);
      setLocation({ city: place.city, country: place.country, coordinates: { lat: coords.latitude, lng: coords.longitude } });
    } catch {
      setLocationError('Could not get your location. Allow location access in your browser and try again.');
    } finally {
      setLocating(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (age === null || !gender || !interestedIn || !location || saving) return;
    const profile = { gender, interestedIn, location, dateOfBirth: birthday, age, isProfileComplete: true };
    setSaving(true);
    setError('');
    try {
      if (credential) {
        const { data } = await api.post('/auth/google', { credential, profile });
        login(data);
        setPendingGoogleCredential(undefined);
      } else {
        await updateCurrentUser(profile);
      }
      navigate('/app', { replace: true });
    } catch (error) {
      setError(error.response?.data?.error || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function cancel() {
    setPendingGoogleCredential(undefined);
    if (currentUser) logout();
    navigate('/login', { replace: true });
  }

  return (
    <AuthEntryLayout title="Finish your profile" description="Set your birthday and preferences to start discovering people nearby."
      backTo="/login" backLabel="Back to login" onBack={cancel}>
      <form onSubmit={submit} className="onboarding-form">
        <label htmlFor="onboarding-birthday" className="onboarding-label"><CalendarDays size={17} /> Birthday</label>
        <div className="velvii-login-field">
          <input id="onboarding-birthday" type="date" value={birthday} onChange={event => setBirthday(event.target.value)}
            aria-describedby="onboarding-age" aria-invalid={Boolean(birthdayError)} required />
        </div>
        <p id="onboarding-age" className={birthdayError ? 'onboarding-error' : 'onboarding-age'} role={birthdayError ? 'alert' : undefined}>
          <ShieldCheck size={15} aria-hidden="true" /> {birthdayError || 'You must be 18 or older to join Velvii.'}
        </p>

        <fieldset>
          <legend>I am</legend>
          <div className="onboarding-choices">
            {Object.entries(genderOptions).map(([value, label]) => <label key={value}>
              <input type="radio" name="onboarding-gender" checked={gender === value} required
                onChange={() => setGender(value as User['gender'])} /><span>{label}</span>
            </label>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Interested in</legend>
          <div className="onboarding-choices">
            {Object.entries(interestOptions).map(([value, label]) => <label key={value}>
              <input type="radio" name="onboarding-interest" checked={interestedIn === value} required
                onChange={() => setInterestedIn(value as User['interestedIn'])} /><span>{label}</span>
            </label>)}
          </div>
        </fieldset>

        <p className="onboarding-label"><MapPin size={17} /> Location</p>
        <button type="button" className="onboarding-location" disabled={age === null || locating} onClick={chooseLocation}>
          {location ? <Check size={17} /> : <MapPin size={17} />}
          {locating ? 'Finding your location…' : location ? `${location.city}, ${location.country}` : 'Use my current location'}
        </button>
        {locationError && <p role="alert" className="onboarding-error">{locationError}</p>}
        {error && <p role="alert" className="velvii-login-error">{error}</p>}
        <button className="velvii-login-submit" disabled={age === null || !gender || !interestedIn || !location || saving}>
          {saving ? 'Saving…' : 'Start matching'}
        </button>
      </form>
    </AuthEntryLayout>
  );
}
