import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BookOpenText,
    Clock,
    Compass,
    FilePlus2,
    FileText,
    FolderKanban,
    History,
    Images,
    Layers,
    LayoutGrid,
    LayoutTemplate,
    Palette,
    PenSquare,
    Plug,
    ScrollText,
    Settings2,
    ShieldCheck,
    SlidersHorizontal,
    Star,
    Tags,
    Users,
} from 'lucide-react';
import AppLogo from '@/shared/ui/app-logo';
import { NavFooter } from '@/layouts/components/nav-footer';
import { NavUser } from '@/layouts/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/shared/ui/sidebar';
import { useCurrentUrl } from '@/shared/hooks/use-current-url';
import { dashboard } from '@/routes';
import type { NavItem } from '@/shared/types';

type NavGroup = {
    label?: string;
    items: NavItem[];
};

const navGroups: NavGroup[] = [
    {
        items: [
            {
                title: 'Dashboard',
                href: dashboard(),
                icon: LayoutGrid,
            },
        ],
    },
    {
        label: 'Contenido & Posts',
        items: [
            {
                title: 'Posts',
                href: '/admin/posts',
                icon: ScrollText,
                permission: 'atlas.posts.view',
            },
            {
                title: 'Nuevo post',
                href: '/admin/posts/create',
                icon: PenSquare,
                permission: 'atlas.posts.create',
            },
            {
                title: 'Posts destacados',
                href: '/admin/posts?featured=1',
                icon: Star,
                permission: 'atlas.posts.view',
            },
            {
                title: 'Categorías',
                href: '/admin/categories',
                icon: Tags,
                permission: 'atlas.taxonomies.view',
            },
            {
                title: 'Medios',
                href: '/admin/media',
                icon: Images,
                permission: 'atlas.media.view',
            },
        ],
    },
    {
        label: 'Estructura & Páginas',
        items: [
            {
                title: 'Páginas',
                href: '/admin/pages',
                icon: FileText,
                permission: 'atlas.pages.view',
            },
            {
                title: 'Nueva página',
                href: '/admin/pages/create',
                icon: FilePlus2,
                permission: 'atlas.pages.create',
            },
            {
                title: 'Módulos de contenido',
                href: '/admin/content-modules',
                icon: Layers,
                permission: 'atlas.content_modules.view',
            },
            {
                title: 'Menús',
                href: '/admin/menus',
                icon: FolderKanban,
                permission: 'atlas.menus.view',
            },
            {
                title: 'Campos personalizados',
                href: '/admin/custom-fields',
                icon: SlidersHorizontal,
            },
        ],
    },
    {
        label: 'Diseño & Sistema',
        items: [
            {
                title: 'Estilos & Apariencia',
                href: '/admin/settings',
                icon: Palette,
                permission: 'atlas.settings.view',
            },
            {
                title: 'Temas',
                href: '/admin/themes',
                icon: LayoutTemplate,
                permission: 'atlas.themes.view',
            },
            {
                title: 'Plugins',
                href: '/admin/plugins',
                icon: Plug,
                permission: 'atlas.plugins.view',
            },
            {
                title: 'Redirecciones',
                href: '/admin/redirects',
                icon: ArrowLeftRight,
            },
            {
                title: 'Tareas programadas',
                href: '/admin/scheduled-tasks',
                icon: Clock,
                permission: 'atlas.scheduled_tasks.view',
            },
        ],
    },
    {
        label: 'Administración & Usuarios',
        items: [
            {
                title: 'Usuarios',
                href: '/admin/users',
                icon: Users,
                permission: 'admin.users.view',
            },
            {
                title: 'Roles y permisos',
                href: '/admin/roles-permissions',
                icon: ShieldCheck,
                permission: 'admin.roles_permissions.view',
            },
            {
                title: 'Registro de actividad',
                href: '/admin/activity-logs',
                icon: History,
                permission: 'admin.activity_logs.view',
            },
            {
                title: 'Navegación admin',
                href: '/admin/navigation-management',
                icon: Compass,
                permission: 'admin.navigation.view',
            },
            {
                title: 'Configuración general',
                href: '/admin/settings',
                icon: Settings2,
                permission: 'atlas.settings.view',
            },
        ],
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Ver sitio público',
        href: '/',
        icon: BookOpenText,
    },
];

/** Construye los enlaces de navegación lateral del usuario. */
export function AppSidebar() {
    const { auth } = usePage().props;
    const permissions = new Set(auth.permissions ?? []);
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {navGroups.map((group, groupIndex) => {
                    const visibleItems = group.items.filter(
                        (item) => !item.permission || permissions.has(item.permission)
                    );

                    if (!visibleItems.length) return null;

                    return (
                        <SidebarGroup key={group.label || `group-${groupIndex}`} className="px-2 py-1">
                            {group.label && (
                                <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                                    {group.label}
                                </SidebarGroupLabel>
                            )}
                            <SidebarMenu>
                                {visibleItems.map((item) => (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isCurrentUrl(item.href)}
                                            tooltip={{ children: item.title }}
                                        >
                                            <Link href={item.href} prefetch>
                                                {item.icon && <item.icon className="size-4 shrink-0" />}
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroup>
                    );
                })}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
