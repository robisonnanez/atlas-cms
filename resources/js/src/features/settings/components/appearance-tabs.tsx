import type { HTMLAttributes } from 'react';
import { appearanceOptions } from '@/app/appearance/options';
import { useAppearance } from '@/app/hooks/use-appearance';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { cn } from '@/shared/lib/utils';

/** Permite elegir entre apariencia clara, oscura o del sistema. */
export default function AppearanceToggleTab({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { appearance, updateAppearance } = useAppearance();

    const { locale, t } = useAtlasLocale();

    return (
        <div
            className={cn(
                'inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1',
                className,
            )}
            role="group"
            aria-label={t('Cambiar tema', 'Change theme')}
            {...props}
        >
            {appearanceOptions.map(({ value, icon: Icon, ...text }) => (
                <button
                    key={value}
                    type="button"
                    aria-pressed={appearance === value}
                    onClick={() => updateAppearance(value)}
                    className={cn(
                        'flex items-center rounded-md px-3.5 py-1.5 transition-colors',
                        appearance === value
                            ? 'bg-card text-card-foreground shadow-xs'
                            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    )}
                >
                    <Icon aria-hidden="true" className="-ml-1 h-4 w-4" />
                    <span className="ml-1.5 text-sm">{text[locale]}</span>
                </button>
            ))}
        </div>
    );
}
