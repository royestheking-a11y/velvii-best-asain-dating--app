import { VelviiWordmark } from './VelviiWordmark';

export function RouteLoading({ fullscreen = true }: { fullscreen?: boolean }) {
    return (
        <div className={fullscreen ? 'velvii-splash' : 'velvii-route-loading'} role="status" aria-label="Loading Velvii">
            <VelviiWordmark />
        </div>
    );
}
