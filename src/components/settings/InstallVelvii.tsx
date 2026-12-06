import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download } from 'lucide-react';

import { takeInstallPrompt, wasInstalled } from '../pwa/installPrompt';

export function InstallVelvii() {
    const [showInstructions, setShowInstructions] = useState(false);
    const [isInstalled, setInstalled] = useState(false);
    const [pending, setPending] = useState(false);
    const mobileSafari = /iPhone|iPad|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = (navigator as Navigator & { standalone?: boolean }).standalone;
    if (Capacitor.isNativePlatform() || wasInstalled() || isInstalled || standalone
        || window.matchMedia('(display-mode: standalone)').matches) return null;

    async function handleInstall() {
        const prompt = takeInstallPrompt();
        if (!prompt) {
            setShowInstructions(value => !value);
            return;
        }
        setPending(true);
        try {
            const { outcome } = await prompt.prompt();
            setInstalled(outcome === 'accepted');
        } catch {
            setShowInstructions(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <div>
            <button type="button" className="velvii-secondary w-full" onClick={handleInstall} disabled={pending}>
                <Download size={18} aria-hidden="true" /> Install Velvii
            </button>
            {showInstructions && (
                <p role="status" className="mt-2 rounded-xl bg-orange-50 p-3 text-sm text-gray-700">
                    {mobileSafari
                        ? 'Open Velvii in Safari, tap Share, then choose Add to Home Screen.'
                        : 'Open your browser menu and choose Install app or Add to Home screen.'}
                </p>
            )}
        </div>
    );
}
