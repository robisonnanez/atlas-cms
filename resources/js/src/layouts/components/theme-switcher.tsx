import { appearanceOptions } from '@/app/appearance/options';
import { useAppearance } from '@/app/hooks/use-appearance';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Button } from '@/shared/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';

export function ThemeSwitcher() {
    const { appearance, updateAppearance } = useAppearance();
    const { locale, t } = useAtlasLocale();
    const label = t('Cambiar tema', 'Change theme');
    const current = appearanceOptions.find(({ value }) => value === appearance) ?? appearanceOptions[2];
    const Icon = current.icon;

    return (
        <DropdownMenu>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-11 shrink-0"
                            aria-label={label}
                            aria-description={current[locale]}
                        >
                            <Icon aria-hidden="true" />
                        </Button>
                    </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" aria-label={label} className="min-w-40">
                <DropdownMenuRadioGroup
                    value={appearance}
                    onValueChange={(value) => {
                        const option = appearanceOptions.find((item) => item.value === value);

                        if (option) {
                            updateAppearance(option.value);
                        }
                    }}
                >
                    {appearanceOptions.map(({ value, icon: OptionIcon, ...text }) => (
                        <DropdownMenuRadioItem key={value} value={value} indicator="check" className="min-h-10">
                            <OptionIcon aria-hidden="true" />
                            {text[locale]}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
