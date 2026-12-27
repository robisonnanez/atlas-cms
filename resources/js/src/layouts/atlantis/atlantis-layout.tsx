import { logout } from '@/routes';
import profile from '@/routes/profile';
import security from '@/routes/security';
import { Link, router, usePage } from '@inertiajs/react';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Avatar } from 'primereact/avatar';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import type { MenuItem as PrimeMenuItem } from 'primereact/menuitem';
import type { PropsWithChildren } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ThemeSwitcher } from '@/layouts/components/theme-switcher';

type NavItem = { id: number; label: string; href: string; icon?: string | null; children?: NavItem[] };
type PageProps = {
    auth: { user?: { name?: string; avatar?: string | null; profile_photo_url?: string | null } };
    navigation?: NavItem[];
    sidebarOpen?: boolean;
    locale?: { current?: string; available?: Array<{ label?: string; value: string }> };
};

const localeMeta = {
    es: { label: 'Español', short: 'ES' },
    en: { label: 'English', short: 'EN' },
} as const;

/** Muestra el indicador visual del idioma. */
function LocaleFlag({ locale }: { locale: 'es' | 'en' }) {
    return <span className={`atlas-locale-flag atlas-locale-flag-${locale}`} aria-hidden="true" />;
}

/** Deriva las iniciales para el avatar cuando falta una imagen. */
function userInitials(name: string): string {
    const chunks = name.trim().split(/\s+/).filter(Boolean);
    if (!chunks.length) return 'U';
    if (chunks.length === 1) return chunks[0].slice(0, 2).toUpperCase();
    return `${chunks[0][0] ?? ''}${chunks[1][0] ?? ''}`.toUpperCase();
}

/** Comprueba si un enlace corresponde a la ubicación actual. */
function matchesPath(currentPath: string, href: string): boolean {
    const normalizedCurrent = currentPath.replace(/\/$/, '') || '/';
    const normalizedHref = href.replace(/\/$/, '') || '/';
    if (normalizedHref === '#' || normalizedHref === '') return false;
    if (normalizedHref === '/dashboard') return normalizedCurrent === normalizedHref;
    return normalizedCurrent === normalizedHref || normalizedCurrent.startsWith(`${normalizedHref}/`);
}

/** Busca enlaces activos en las ramas de navegación. */
function containsActive(item: NavItem, currentPath: string): boolean {
    if (matchesPath(currentPath, item.href)) return true;
    return item.children?.some((child) => containsActive(child, currentPath)) ?? false;
}

/** Guarda el estado del menú lateral para la siguiente visita. */
function persistSidebarState(value: boolean) {
    if (typeof document === 'undefined') return;
    document.cookie = `sidebar_state=${value ? 'true' : 'false'}; path=/; max-age=31536000; samesite=lax`;
}

/** Renderiza un enlace o una rama del menú según su jerarquía. */
function MenuNode({ item, currentPath }: { item: NavItem; currentPath: string }) {
    const hasChildren = !!item.children?.length;
    const isActive = matchesPath(currentPath, item.href);
    const childActive = item.children?.some((child) => containsActive(child, currentPath)) ?? false;
    const [open, setOpen] = useState(childActive);

    useEffect(() => {
        if (childActive) setOpen(true);
    }, [childActive]);

    return (
        <li className="atlantis-menu-node">
            {hasChildren ? (
                <button type="button" className={`atlantis-menu-item atlantis-menu-parent ${childActive ? 'atlantis-active' : ''}`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
                    <span className="atlantis-menu-left">
                        {item.icon && <i className={item.icon} aria-hidden="true" />}
                        <span>{item.label}</span>
                    </span>
                    <i className={`pi ${open ? 'pi-chevron-down' : 'pi-chevron-right'} atlantis-menu-caret`} aria-hidden="true" />
                </button>
            ) : (
                <Link href={item.href} className={`atlantis-menu-item ${isActive ? 'atlantis-active' : ''}`} aria-current={isActive ? 'page' : undefined}>
                    <span className="atlantis-menu-left">
                        {item.icon && <i className={item.icon} aria-hidden="true" />}
                        <span>{item.label}</span>
                    </span>
                </Link>
            )}
            {hasChildren && open ? <ul className="atlantis-submenu">{item.children!.map((child) => <MenuNode key={child.id} item={child} currentPath={currentPath} />)}</ul> : null}
        </li>
    );
}

/** Organiza la navegación, la barra superior y el área de contenido del panel Atlantis. */
export default function AtlantisLayout({ children }: PropsWithChildren) {
    const page = usePage<PageProps>();
    const { t } = useAtlasLocale();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [desktopOpen, setDesktopOpen] = useState(page.props.sidebarOpen ?? true);
    const sidebar = useRef<HTMLElement>(null);
    const userMenuRef = useRef<Menu>(null);
    const localeMenuRef = useRef<Menu>(null);
    const username = page.props.auth.user?.name ?? t('Usuario', 'User');
    const avatarImageValue = page.props.auth.user?.avatar ?? page.props.auth.user?.profile_photo_url ?? null;
    const hasAvatarImage = typeof avatarImageValue === 'string' && avatarImageValue.trim() !== '' && avatarImageValue.trim().toLowerCase() !== 'null';
    const avatarImage = hasAvatarImage ? avatarImageValue : undefined;
    const avatarLabel = userInitials(username);
    const navigation = page.props.navigation ?? [];
    const currentPath = page.url.split('?')[0];
    const currentLocale = (page.props.locale?.current ?? 'es') as 'es' | 'en';
    const locales = page.props.locale?.available ?? [{ label: 'Español', value: 'es' }, { label: 'English', value: 'en' }];

    useEffect(() => {
        setDesktopOpen(page.props.sidebarOpen ?? true);
    }, [page.props.sidebarOpen]);

    useEffect(() => {
        if (!mobileOpen) {
            return;
        }

        const frame = requestAnimationFrame(() => sidebar.current?.querySelector<HTMLElement>('a, button')?.focus());
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !event.defaultPrevented) {
                setMobileOpen(false);
                document.getElementById('atlas-mobile-navigation-toggle')?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [mobileOpen]);

    const breadcrumbs = useMemo(() => {
        const path = currentPath.replace(/\/$/, '');
        if (path.startsWith('/admin/pages/create')) return [t('Páginas', 'Pages'), t('Nueva página', 'New page')];
        if (path.startsWith('/admin/pages/')) return [t('Páginas', 'Pages'), t('Editar página', 'Edit page')];
        if (path === '/admin/pages') return [t('Páginas', 'Pages'), t('Listado', 'List')];
        if (path.startsWith('/admin/posts/create')) return [t('Entradas', 'Posts'), t('Nueva entrada', 'New post')];
        if (path.startsWith('/admin/posts/')) return [t('Entradas', 'Posts'), t('Editar entrada', 'Edit post')];
        if (path === '/admin/posts') return [t('Entradas', 'Posts'), t('Listado', 'List')];
        if (path.startsWith('/admin/categories')) return [t('Contenido', 'Content'), t('Taxonomías', 'Taxonomies')];
        if (path.startsWith('/admin/media')) return [t('Contenido', 'Content'), t('Media', 'Media')];
        if (path.startsWith('/admin/menus')) return [t('Contenido', 'Content'), t('Menús', 'Menus')];
        if (path.startsWith('/admin/custom-fields')) return [t('Contenido', 'Content'), t('Campos personalizados', 'Custom fields')];
        if (path.startsWith('/admin/themes')) return [t('Sistema', 'System'), t('Temas', 'Themes')];
        if (path.startsWith('/admin/plugins')) return [t('Sistema', 'System'), t('Plugins', 'Plugins')];
        if (path.startsWith('/admin/settings')) return [t('Sistema', 'System'), t('Configuración', 'Settings')];
        if (path.startsWith('/admin/redirects')) return [t('Sistema', 'System'), t('Redirecciones', 'Redirects')];
        if (path.startsWith('/admin/users')) return [t('Administración', 'Admin'), t('Usuarios', 'Users')];
        if (path.startsWith('/admin/roles-permissions')) return [t('Administración', 'Admin'), t('Roles y permisos', 'Roles & permissions')];
        if (path.startsWith('/admin/users-permissions')) return [t('Administración', 'Admin'), t('Permisos por usuario', 'User permissions')];
        if (path.startsWith('/admin/navigation-management')) return [t('Administración', 'Admin'), t('Módulos y menús', 'Modules & menus')];
        if (path.startsWith('/settings/security')) return [t('Configuración', 'Settings'), t('Seguridad', 'Security')];
        return [t('Panel de control', 'Dashboard')];
    }, [currentPath, t]);

    const avatarMenuItems: PrimeMenuItem[] = [
        { label: t('Perfil', 'Profile'), icon: 'pi pi-user', /* Abre la configuración del perfil. */ command: () => router.visit(profile.edit.url()) },
        { label: t('Seguridad', 'Security'), icon: 'pi pi-cog', /* Abre la configuración de seguridad. */ command: () => router.visit(security.edit.url()) },
        { label: t('Cerrar sesión', 'Sign out'), icon: 'pi pi-sign-out', /* Envía el cierre de sesión. */ command: () => router.post(logout.url()) },
    ];

    const localeMenuItems: PrimeMenuItem[] = locales.map((locale) => ({
        label: locale.value === 'es' ? 'ES ? Español' : 'EN - English',
        /** Guarda el idioma elegido y conserva la posición de la página. */
        command: () => router.post('/locale', { locale: locale.value }, { preserveScroll: true, preserveState: true }),
    }));

    /** Alterna el menú lateral con el estado que corresponde al ancho de pantalla. */
    const toggleSidebar = () => {
        if (typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches) {
            const next = !desktopOpen;
            setDesktopOpen(next);
            persistSidebarState(next);
            return;
        }

        setMobileOpen((value) => !value);
    };

    return (
        <div className="atlantis-theme min-h-screen">
            <a className="atlas-skip-link" href="#atlas-main">{t('Saltar al contenido', 'Skip to content')}</a>
            <div className="atlantis-shell">
                <aside id="atlas-navigation" ref={sidebar} className={`atlantis-sidebar ${mobileOpen ? 'atlantis-open' : ''} ${desktopOpen ? '' : 'atlantis-sidebar-collapsed'}`}>
                    <div className="atlantis-sidebar-brand">
                        <Link href="/dashboard" className="atlantis-brand-wrap" aria-label="Atlas CMS dashboard">
                            <img src="/atlas-cms-logo.png" alt="Atlas CMS" className="atlas-logo-backdrop atlantis-brand-logo rounded-2xl p-2" />
                        </Link>
                    </div>
                    <nav aria-label={t('Navegación principal', 'Main navigation')}>
                        <ul className="atlantis-menu">{navigation.map((item) => <MenuNode key={item.id} item={item} currentPath={currentPath} />)}</ul>
                    </nav>
                </aside>

                <div className="atlantis-main">
                    <header className="atlantis-topbar">
                        <div className="atlantis-topbar-left">
                            <Button id="atlas-mobile-navigation-toggle" type="button" className="atlantis-toggle p-button-text md:hidden" icon="pi pi-bars" aria-label={t('Alternar navegación', 'Toggle navigation')} aria-controls="atlas-navigation" aria-expanded={mobileOpen} onClick={toggleSidebar} />
                            <Button type="button" className="atlantis-toggle p-button-text hidden md:inline-flex" icon="pi pi-bars" aria-label={t('Alternar navegación', 'Toggle navigation')} aria-controls="atlas-navigation" aria-expanded={desktopOpen} onClick={toggleSidebar} />
                            <div className="atlantis-breadcrumbs">
                                {breadcrumbs.map((crumb, index) => (
                                    <span key={`${crumb}-${index}`} className="atlantis-breadcrumb-item">
                                        {index > 0 ? <span className="atlantis-breadcrumb-sep">/</span> : null}
                                        {crumb}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="atlantis-topbar-right gap-3">
                            <button type="button" className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-2.5 py-2 text-sm font-semibold text-card-foreground shadow-sm transition hover:bg-accent sm:px-4" onClick={(event) => localeMenuRef.current?.toggle(event)} aria-haspopup="menu" aria-label={t('Cambiar idioma', 'Change language')}>
                                <LocaleFlag locale={currentLocale} />
                                <span>{localeMeta[currentLocale]?.short ?? currentLocale.toUpperCase()}</span>
                                <i className="pi pi-chevron-down text-xs" />
                            </button>
                            <Menu model={localeMenuItems} popup ref={localeMenuRef} />

                            <ThemeSwitcher />
                            <button type="button" className="atlantis-avatar-button" aria-haspopup="menu" aria-label={t('Menú de usuario', 'User menu')} onClick={(event) => userMenuRef.current?.toggle(event)}>
                                <Avatar image={avatarImage} label={hasAvatarImage ? undefined : avatarLabel} className="bg-slate-500 text-white font-semibold" shape="circle" />
                            </button>
                            <Menu model={avatarMenuItems} popup ref={userMenuRef} />
                        </div>
                    </header>

                    <main id="atlas-main" tabIndex={-1} className="atlantis-content" onClick={() => setMobileOpen(false)}>
                        {children}
                    </main>
                </div>
            </div>

            {mobileOpen ? <button type="button" className="atlantis-overlay" onClick={() => setMobileOpen(false)} aria-label={t('Cerrar navegación', 'Close navigation')} /> : null}
        </div>
    );
}
