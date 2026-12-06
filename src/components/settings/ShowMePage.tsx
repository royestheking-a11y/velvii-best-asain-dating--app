import React, { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { getFilterPreferences, setFilterPreferences } from '@/utils/storage';
import { getDefaultFilters } from '@/utils/helpers';

const options = [
    { gender: 'male', preference: 'men', criteria: 'man', label: 'Men' },
    { gender: 'female', preference: 'women', criteria: 'woman', label: 'Women' },
    { gender: 'everyone', preference: 'everyone', criteria: 'everyone', label: 'Everyone' },
] as const;

export const ShowMePage = ({ onClose }: { onClose: () => void }) => {
    const { currentUser, updateCurrentUser } = useAuth();
    const [gender, setGender] = useState(() => getFilterPreferences()?.gender ??
        options.find(option => option.preference === currentUser?.interestedIn)?.gender ?? 'everyone');
    const [saving, setSaving] = useState(false);

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        const option = options.find(option => option.gender === gender);
        if (!currentUser || !option || saving) return;
        setSaving(true);
        try {
            await updateCurrentUser({ interestedIn: option.preference, showMeCriteria: [option.criteria] });
            setFilterPreferences({ ...(getFilterPreferences() || getDefaultFilters()), gender: option.gender });
            toast.success('Discovery preferences updated');
            onClose();
        } catch {
            toast.error('Could not save your discovery preferences.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSave} className="velvii-settings-screen fixed inset-0 z-50 bg-white overflow-y-auto">
            <header className="flex items-center gap-3 border-b border-gray-200 p-4">
                <button type="button" onClick={onClose} aria-label="Back to settings" className="grid h-10 w-10 place-items-center rounded-full hover:bg-orange-50">
                    <ChevronLeft />
                </button>
                <h1 className="text-xl font-semibold">Show Me</h1>
            </header>
            <fieldset className="mx-auto max-w-lg space-y-3 p-4">
                <legend className="px-4 pt-4 text-sm text-gray-600">Choose who appears in Discover.</legend>
                {options.map(option => (
                    <label key={option.gender} className="flex cursor-pointer items-center justify-between rounded-xl border border-orange-100 px-4 py-3">
                        {option.label}
                        <input type="radio" name="discovery-gender" className="h-5 w-5 accent-orange-600"
                            checked={gender === option.gender} onChange={() => setGender(option.gender)} />
                    </label>
                ))}
                <button type="submit" disabled={saving} className="min-h-12 w-full rounded-xl bg-orange-600 font-semibold text-white disabled:opacity-60">
                    {saving ? 'Saving…' : 'Save'}
                </button>
            </fieldset>
        </form>
    );
};
