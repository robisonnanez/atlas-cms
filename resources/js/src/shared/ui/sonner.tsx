import { useFlashToast } from '@/app/hooks/use-flash-toast';
import { useAppearance } from '@/app/hooks/use-appearance';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

/** Monta las notificaciones emergentes con la apariencia activa del sitio. */
function Toaster({ ...props }: ToasterProps) {
    const { resolvedAppearance } = useAppearance();

    useFlashToast();

    return (
        <Sonner
            theme={resolvedAppearance}
            className="toaster group"
            position="bottom-right"
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
