type AppLogoIconProps = {
    className?: string;
};

/** Muestra el emblema del logotipo oficial dentro de un marco cuadrado. */
export default function AppLogoIcon({ className = '' }: AppLogoIconProps) {
    return (
        <span
            aria-hidden="true"
            className={'relative inline-block aspect-square shrink-0 overflow-hidden rounded-md bg-slate-950 ' + className}
        >
            <img
                src="/atlas-cms-logo.png"
                alt=""
                className="pointer-events-none absolute top-[5%] left-[57%] w-[174%] max-w-none -translate-x-1/2 [clip-path:inset(0_0_49%_0)]"
            />
        </span>
    );
}
