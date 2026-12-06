interface InstallPrompt extends Event {
    prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let installPrompt: InstallPrompt | undefined;
let installed = false;

window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event as InstallPrompt;
});
window.addEventListener('appinstalled', () => {
    installed = true;
    installPrompt = undefined;
});

export function takeInstallPrompt() {
    const prompt = installPrompt;
    installPrompt = undefined;
    return prompt;
}

export function wasInstalled() {
    return installed;
}
