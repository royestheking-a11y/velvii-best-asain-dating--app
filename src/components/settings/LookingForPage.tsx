import React, { useState } from 'react';
import { ChevronLeft, Heart, Search, Coffee, Smile, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface LookingForPageProps {
    onClose: () => void;
}

const LOOKING_FOR_OPTIONS = [
    { id: 'relationship', label: 'Serious relationship', icon: Heart },
    { id: 'casual', label: 'Casual dating', icon: Coffee },
    { id: 'friends', label: 'New friends', icon: Smile },
    { id: 'not_sure', label: 'Not sure yet', icon: Search }
];

export const LookingForPage: React.FC<LookingForPageProps> = ({ onClose }) => {
    const { currentUser, updateCurrentUser } = useAuth();
    const [selected, setSelected] = useState(currentUser?.lookingFor || 'relationship');
    const [saving, setSaving] = useState(false);

    const handleSave = async (event: React.FormEvent) => {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        try {
            await updateCurrentUser({ lookingFor: selected });
            toast.success('Updated successfully');
            onClose();
        } catch (error) {
            toast.error('Could not save your relationship preference.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="velvii-settings-screen fixed inset-0 z-50 bg-white overflow-y-auto">
            <header className="flex items-center gap-3 border-b border-gray-200 p-4">
                <button type="button" onClick={onClose} aria-label="Back to settings"
                    className="grid h-11 w-11 place-items-center rounded-full hover:bg-orange-50">
                    <ChevronLeft aria-hidden="true" />
                </button>
                <h1 className="text-xl font-semibold">I'm Looking For</h1>
            </header>
            <form onSubmit={handleSave} className="relationship-settings">
                <fieldset disabled={saving}>
                    <legend>What are you looking for?</legend>
                    <div className="relationship-choices">
                        {LOOKING_FOR_OPTIONS.map(({ id, label, icon: Icon }) => (
                            <label key={id} className="relationship-choice">
                                <input type="radio" name="relationship-goal" value={id} checked={selected === id}
                                    onChange={() => setSelected(id)} />
                                <Icon size={21} aria-hidden="true" />
                                <span>{label}</span>
                                <Check size={18} className="relationship-check" aria-hidden="true" />
                            </label>
                        ))}
                    </div>
                </fieldset>
                <button type="submit" className="velvii-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </form>
        </div>
    );
};
