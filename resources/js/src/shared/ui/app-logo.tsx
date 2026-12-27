import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/shared/ui/app-logo-icon';

/** Presenta el icono y el nombre de Atlas como marca del panel. */
export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <AppLogoIcon className="size-8" />
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="mb-0.5 truncate leading-tight font-semibold">
                    {typeof name === 'string' && name.trim() ? name : 'Atlas CMS'}
                </span>
            </div>
        </>
    );
}
