import { Monitor, Moon, Sun } from 'lucide-react';

export const appearanceOptions = [
    { value: 'light', icon: Sun, es: 'Claro', en: 'Light' },
    { value: 'dark', icon: Moon, es: 'Oscuro', en: 'Dark' },
    { value: 'system', icon: Monitor, es: 'Sistema', en: 'System' },
] as const;
