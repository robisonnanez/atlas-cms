import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Head, router, useForm } from '@inertiajs/react';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { MultiSelect } from 'primereact/multiselect';
import { Tag } from 'primereact/tag';
import { Toast } from 'primereact/toast';
import { useRef, useState } from 'react';

type Testimonial = {
    name?: string;
    role?: string;
    quote?: string;
    rating?: number;
};

/** Opciones compartidas por los tipos de módulos que administra este formulario. */
type ModuleContent = {
    html?: string;
    menu_id?: number | null;
    layout?: string;
    limit?: number;
    show_date?: boolean;
    show_excerpt?: boolean;
    show_count?: boolean;
    placeholder?: string;
    email?: string;
    phone?: string;
    address?: string;
    hours?: string;
    whatsapp?: string;
    whatsapp_message?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    github?: string;
    twitter?: string;
    youtube?: string;
    is_floating?: boolean;
    heading?: string;
    subheading?: string;
    button_label?: string;
    button_url?: string;
    background_color?: string;
    text_color?: string;
    items?: Testimonial[] | string;
};

/** Comprueba los campos que utiliza el tema antes de guardar testimonios como lista. */
function isTestimonial(value: unknown): value is Testimonial {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }

    /** Comprueba si una propiedad de texto del testimonio tiene un valor válido. */
    const validText = (key: 'name' | 'role' | 'quote') =>
        !(key in value) || typeof (value as Record<string, unknown>)[key] === 'string';

    return validText('name') && validText('role') && validText('quote') &&
        (!('rating' in value) || typeof value.rating === 'number');
}

type ModuleTypeDefinition = {
    type: string;
    label: string;
    description: string;
    icon: string;
    default_content: Record<string, unknown>;
};

type PositionDefinition = {
    key: string;
    label: string;
    description?: string;
};

type ContentModuleItem = {
    id: number;
    title: string;
    show_title: boolean;
    type: string;
    position: string;
    theme_slug?: string | null;
    order: number;
    is_active: boolean;
    content: ModuleContent;
    assignment: { rule?: string; pages?: string[] };
    custom_classes?: string | null;
    created_at: string;
};

type PageItem = { id: number; title: string; slug: string };
type MenuItem = { id: number; name: string; location?: string | null };

type Props = {
    modules: ContentModuleItem[];
    positions: PositionDefinition[];
    types: ModuleTypeDefinition[];
    menus: MenuItem[];
    pages: PageItem[];
    activeTheme?: { name: string; slug: string } | null;
    filters: { position?: string | null; status?: string | null };
    stats: { total: number; active: number; positions_count: number };
};

/** Administra módulos de contenido por posición, tema y reglas de asignación. */
export default function ContentModulesIndex({
    modules = [],
    positions = [],
    types = [],
    menus = [],
    pages = [],
    activeTheme,
    filters,
    stats,
}: Props) {
    const { t } = useAtlasLocale();
    const toast = useRef<Toast>(null);

    const [modalVisible, setModalVisible] = useState(false);
    const [editingModule, setEditingModule] = useState<ContentModuleItem | null>(null);
    const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
    const [moduleToDelete, setModuleToDelete] = useState<ContentModuleItem | null>(null);

    const initialContent: ModuleContent = {
        html: '',
        menu_id: null as number | null,
        layout: 'vertical',
        limit: 5,
        show_date: true,
        show_excerpt: false,
        show_count: true,
        placeholder: 'Buscar en el sitio...',
        email: '',
        phone: '',
        address: '',
        hours: '',
    };

    const initialFormData = {
        title: '',
        show_title: true,
        type: 'custom_html',
        position: positions[0]?.key || 'sidebar',
        theme_slug: '',
        order: 0,
        is_active: true,
        custom_classes: '',
        content: initialContent,
        assignment: {
            rule: 'all',
            pages: [] as string[],
        },
    };

    const form = useForm(initialFormData);

    /** Abre un formulario limpio con una posición válida del tema actual. */
    const openCreateModal = () => {
        setEditingModule(null);
        form.setData({
            ...initialFormData,
            position: positions[0]?.key || 'sidebar',
        });
        setModalVisible(true);
    };

    /** Combina los valores guardados con los defaults que requieren los módulos antiguos. */
    const openEditModal = (item: ContentModuleItem) => {
        setEditingModule(item);
        form.setData({
            title: item.title,
            show_title: item.show_title,
            type: item.type,
            position: item.position,
            theme_slug: item.theme_slug || '',
            order: item.order,
            is_active: item.is_active,
            custom_classes: item.custom_classes || '',
            content: {
                ...initialFormData.content,
                ...(item.content || {}),
            },
            assignment: {
                rule: item.assignment?.rule || 'all',
                pages: item.assignment?.pages || [],
            },
        });
        setModalVisible(true);
    };

    /** Envía el módulo al endpoint de creación o edición según el registro seleccionado. */
    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingModule) {
            form.put(`/admin/content-modules/${editingModule.id}`, {
                /** Cierra el diálogo cuando el servidor confirma el cambio. */
                onSuccess: () => {
                    setModalVisible(false);
                    toast.current?.show({
                        severity: 'success',
                        summary: 'Guardado',
                        detail: 'Módulo actualizado correctamente.',
                        life: 3000,
                    });
                },
            });
        } else {
            form.post('/admin/content-modules', {
                /** Cierra el diálogo cuando el servidor confirma el cambio. */
                onSuccess: () => {
                    setModalVisible(false);
                    toast.current?.show({
                        severity: 'success',
                        summary: 'Creado',
                        detail: 'Módulo creado exitosamente.',
                        life: 3000,
                    });
                },
            });
        }
    };

    /** Selecciona el módulo que se mostrará en la confirmación. */
    const confirmDelete = (item: ContentModuleItem) => {
        setModuleToDelete(item);
        setDeleteDialogVisible(true);
    };

    /** Elimina el módulo seleccionado después de confirmar la operación. */
    const handleDelete = () => {
        if (!moduleToDelete) return;

        router.delete(`/admin/content-modules/${moduleToDelete.id}`, {
            /** Cierra el diálogo cuando el servidor confirma el cambio. */
            onSuccess: () => {
                setDeleteDialogVisible(false);
                toast.current?.show({
                    severity: 'info',
                    summary: 'Eliminado',
                    detail: 'El módulo ha sido eliminado.',
                    life: 3000,
                });
            },
        });
    };

    /** Cambia la visibilidad del módulo sin mover la lista. */
    const handleToggle = (item: ContentModuleItem) => {
        router.post(`/admin/content-modules/${item.id}/toggle`, {}, {
            preserveScroll: true,
            /** Notifica que el servidor guardó el cambio. */
            onSuccess: () => {
                toast.current?.show({
                    severity: 'success',
                    summary: 'Estado Actualizado',
                    detail: !item.is_active ? 'Módulo activado' : 'Módulo desactivado',
                    life: 2500,
                });
            },
        });
    };

    /** Crea una copia del módulo con la configuración que ya tiene. */
    const handleDuplicate = (item: ContentModuleItem) => {
        router.post(`/admin/content-modules/${item.id}/duplicate`, {}, {
            preserveScroll: true,
            /** Notifica que el servidor guardó el cambio. */
            onSuccess: () => {
                toast.current?.show({
                    severity: 'success',
                    summary: 'Módulo Duplicado',
                    detail: `Se creó una copia de «${item.title}».`,
                    life: 3000,
                });
            },
        });
    };

    const assignmentRuleOptions = [
        { label: 'Toda la web (Global)', value: 'all' },
        { label: 'Solo en portada (Home)', value: 'home_only' },
        { label: 'Solo en blog y posts', value: 'blog_only' },
        { label: 'Solo en páginas seleccionadas', value: 'specific_pages' },
        { label: 'En toda la web excepto páginas seleccionadas', value: 'except_pages' },
    ];

    const positionOptions = positions.map((p) => ({
        label: `${p.label} (${p.key})`,
        value: p.key,
    }));

    const typeOptions = types.map((t) => ({
        label: t.label,
        value: t.type,
    }));

    const pageOptions = pages.map((p) => ({
        label: `${p.title} (/${p.slug})`,
        value: p.slug,
    }));

    const menuOptions = menus.map((m) => ({
        label: `${m.name}${m.location ? ` [${m.location}]` : ''}`,
        value: m.id,
    }));

    return (
        <div className="space-y-6 p-4 md:p-8 max-w-7xl mx-auto">
            <Head title="Módulos de Contenido y Posiciones - Atlas CMS" />
            <Toast ref={toast} />

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground dark:text-slate-100">
                        Módulos de Contenido
                    </h1>
                    <p className="text-muted-foreground dark:text-slate-400 mt-1">
                        Organiza widgets y bloques dinámicos según las posiciones del tema visual ({activeTheme?.name ?? 'Atlas'}).
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <a
                        href="/?tp=1"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-input bg-card px-4 py-2.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-muted hover:text-link dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                        <i className="pi pi-eye text-xs text-link" />
                        <span>Ver Posiciones (?tp=1)</span>
                    </a>
                    <Button
                        label="Nuevo Módulo"
                        icon="pi pi-plus"
                        className="p-button-primary bg-primary text-primary-foreground border-none px-4 py-2.5 rounded-xl shadow"
                        onClick={openCreateModal}
                    />
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="rounded-3xl border border-border/80 shadow-sm">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                            Total de Módulos
                        </CardDescription>
                        <CardTitle className="text-3xl font-bold text-foreground dark:text-slate-100">
                            {stats.total}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs text-muted-foreground">
                        Instancias configuradas en el sistema
                    </CardContent>
                </Card>

                <Card className="rounded-3xl border border-border/80 shadow-sm">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                            Módulos Activos
                        </CardDescription>
                        <CardTitle className="text-3xl font-bold text-success-text">
                            {stats.active}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs text-muted-foreground">
                        Visibles en el sitio público
                    </CardContent>
                </Card>

                <Card className="rounded-3xl border border-border/80 shadow-sm">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                            Posiciones Disponibles
                        </CardDescription>
                        <CardTitle className="text-3xl font-bold text-link">
                            {stats.positions_count}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs text-muted-foreground">
                        Zonas soportadas por el tema activo
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-4 bg-card dark:bg-slate-900 p-4 rounded-2xl border border-border dark:border-slate-800 shadow-sm">
                <div className="w-full sm:w-64">
                    <Dropdown aria-label="Filtrar por posición"
                        value={filters.position || ''}
                        options={[{ label: 'Todas las posiciones', value: '' }, ...positionOptions]}
                        onChange={(e) => router.get('/admin/content-modules', { ...filters, position: e.value || undefined }, { preserveState: true })}
                        placeholder="Filtrar por posición"
                        className="w-full text-sm rounded-xl"
                    />
                </div>
                <div className="w-full sm:w-48">
                    <Dropdown aria-label="Filtrar por estado"
                        value={filters.status || ''}
                        options={[
                            { label: 'Todos los estados', value: '' },
                            { label: 'Solo activos', value: 'active' },
                            { label: 'Solo inactivos', value: 'inactive' },
                        ]}
                        onChange={(e) => router.get('/admin/content-modules', { ...filters, status: e.value || undefined }, { preserveState: true })}
                        placeholder="Filtrar por estado"
                        className="w-full text-sm rounded-xl"
                    />
                </div>
                {(filters.position || filters.status) && (
                    <Button
                        label="Limpiar filtros"
                        icon="pi pi-filter-slash"
                        className="p-button-text p-button-sm text-muted-foreground dark:text-slate-400"
                        onClick={() => router.get('/admin/content-modules')}
                    />
                )}
            </div>

            {/* Table */}
            <div className="bg-card dark:bg-slate-900 rounded-3xl border border-border dark:border-slate-800 overflow-hidden shadow-sm">
                <DataTable
                    value={modules}
                    emptyMessage="No se encontraron módulos de contenido configurados."
                    responsiveLayout="stack"
                    className="p-datatable-sm"
                >
                    <Column
                        field="order"
                        header="#"
                        style={{ width: '4rem', textAlign: 'center' }}
                        body={(row: ContentModuleItem) => (
                            <span className="font-mono text-xs text-slate-400 font-semibold">{row.order}</span>
                        )}
                    />
                    <Column
                        field="title"
                        header="Título y Tipo"
                        body={(row: ContentModuleItem) => {
                            const typeDef = types.find((t) => t.type === row.type);
                            return (
                                <div>
                                    <div className="font-semibold text-foreground dark:text-slate-100 flex items-center gap-2">
                                        <span>{row.title}</span>
                                        {!row.show_title && (
                                            <span className="text-[10px] uppercase font-bold text-slate-400 px-1.5 py-0.5 rounded bg-muted dark:bg-slate-800">
                                                Título oculto
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                                        <i className={`${typeDef?.icon || 'pi pi-box'} text-xs text-link`} />
                                        <span>{typeDef?.label || row.type}</span>
                                    </div>
                                </div>
                            );
                        }}
                    />
                    <Column
                        field="position"
                        header="Posición"
                        body={(row: ContentModuleItem) => (
                            <Tag
                                value={row.position}
                                severity="info"
                                className="font-mono text-xs rounded-lg px-2.5 py-1 bg-accent dark:bg-sky-950/40 text-link dark:text-sky-300 border border-sky-200 dark:border-sky-800"
                            />
                        )}
                    />
                    <Column
                        field="assignment"
                        header="Asignación"
                        body={(row: ContentModuleItem) => {
                            const rule = row.assignment?.rule || 'all';
                            const ruleObj = assignmentRuleOptions.find((r) => r.value === rule);
                            return (
                                <div className="text-xs text-muted-foreground dark:text-slate-400">
                                    <span className="font-medium">{ruleObj?.label.split('(')[0] || rule}</span>
                                    {row.assignment?.pages?.length ? (
                                        <span className="block text-[11px] text-slate-400">
                                            {row.assignment.pages.length} página(s)
                                        </span>
                                    ) : null}
                                </div>
                            );
                        }}
                    />
                    <Column
                        field="is_active"
                        header="Estado"
                        style={{ width: '8rem' }}
                        body={(row: ContentModuleItem) => (
                            <div className="flex items-center gap-2">
                                <InputSwitch
                                    aria-label={`Módulo activo: ${row.title}`}
                                    checked={row.is_active}
                                    onChange={() => handleToggle(row)}
                                />
                                <span className={`text-xs font-medium ${row.is_active ? 'text-success-text' : 'text-slate-400'}`}>
                                    {row.is_active ? 'Activo' : 'Pausado'}
                                </span>
                            </div>
                        )}
                    />
                    <Column
                        header="Acciones"
                        style={{ width: '8rem', textAlign: 'right' }}
                        body={(row: ContentModuleItem) => (
                            <div className="flex items-center justify-end gap-1">
                                <Button aria-label="Duplicar módulo (Joomla clone)"
                                    icon="pi pi-copy"
                                    className="p-button-text p-button-rounded p-button-sm text-muted-foreground hover:text-amber-600"
                                    tooltip="Duplicar módulo (Joomla clone)"
                                    onClick={() => handleDuplicate(row)}
                                />
                                <Button aria-label="Editar módulo"
                                    icon="pi pi-pencil"
                                    className="p-button-text p-button-rounded p-button-sm text-muted-foreground hover:text-link"
                                    tooltip="Editar módulo"
                                    onClick={() => openEditModal(row)}
                                />
                                <Button aria-label="Eliminar"
                                    icon="pi pi-trash"
                                    className="p-button-text p-button-rounded p-button-sm text-muted-foreground hover:text-danger-text"
                                    tooltip="Eliminar"
                                    onClick={() => confirmDelete(row)}
                                />
                            </div>
                        )}
                    />
                </DataTable>
            </div>

            {/* Create/Edit Modal */}
            <Dialog
                header={editingModule ? `Editar Módulo: ${editingModule.title}` : 'Crear Nuevo Módulo de Contenido'}
                visible={modalVisible}
                style={{ width: '90vw', maxWidth: '750px' }}
                onHide={() => setModalVisible(false)}
                footer={
                    <div className="flex justify-end gap-2 pt-4">
                        <Button
                            label="Cancelar"
                            className="p-button-text text-muted-foreground"
                            onClick={() => setModalVisible(false)}
                        />
                        <Button
                            label={editingModule ? 'Guardar Cambios' : 'Crear Módulo'}
                            icon="pi pi-check"
                            className="p-button-primary bg-primary text-primary-foreground px-4 py-2 rounded-xl"
                            loading={form.processing}
                            onClick={handleSave}
                        />
                    </div>
                }
            >
                <form onSubmit={handleSave} className="space-y-5 pt-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                Título del Módulo *
                            </label>
                            <InputText
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                placeholder="Ej: Acerca de nosotros"
                                className="w-full rounded-xl"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                Posición en el Tema *
                            </label>
                            <Dropdown aria-label="Posición en el Tema *"
                                value={form.data.position}
                                options={positionOptions}
                                onChange={(e) => form.setData('position', e.value)}
                                className="w-full rounded-xl"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                        <div>
                            <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                Tipo de Módulo *
                            </label>
                            <Dropdown aria-label="Tipo de Módulo *"
                                value={form.data.type}
                                options={typeOptions}
                                onChange={(e) => form.setData('type', e.value)}
                                className="w-full rounded-xl"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                Orden en la posición
                            </label>
                            <InputNumber aria-label="Orden en la posición"
                                value={form.data.order}
                                onValueChange={(e) => form.setData('order', e.value ?? 0)}
                                className="w-full"
                                min={0}
                            />
                        </div>

                        <div className="space-y-2 pt-2">
                            <div className="flex items-center gap-2">
                                <InputSwitch aria-label="Mostrar título"
                                    checked={form.data.show_title}
                                    onChange={(e) => form.setData('show_title', e.value)}
                                    inputId="switch-show-title"
                                />
                                <label htmlFor="switch-show-title" className="text-xs text-foreground dark:text-slate-300">
                                    Mostrar título públicamente
                                </label>
                            </div>
                            <div className="flex items-center gap-2">
                                <InputSwitch aria-label="Activo"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.value)}
                                    inputId="switch-is-active"
                                />
                                <label htmlFor="switch-is-active" className="text-xs text-foreground dark:text-slate-300 font-medium">
                                    Módulo activo
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Specific Configuration Section according to Type */}
                    <div className="p-4 bg-muted dark:bg-slate-800/60 rounded-2xl border border-border dark:border-slate-700 space-y-4">
                        <h4 className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
                            Configuración del contenido ({types.find((t) => t.type === form.data.type)?.label})
                        </h4>

                        {form.data.type === 'custom_html' && (
                            <div>
                                <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                    Código HTML / Texto enriquecido
                                </label>
                                <InputTextarea aria-label="Código HTML / Texto enriquecido"
                                    value={form.data.content?.html || ''}
                                    onChange={(e) =>
                                        form.setData('content', { ...form.data.content, html: e.target.value })
                                    }
                                    rows={6}
                                    className="w-full font-mono text-xs rounded-xl"
                                    placeholder="<div class='custom-banner'><p>Tu contenido HTML aquí</p></div>"
                                />
                            </div>
                        )}

                        {form.data.type === 'menu' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Selecciona el menú *
                                    </label>
                                    <Dropdown aria-label="Selecciona el menú *"
                                        value={form.data.content?.menu_id}
                                        options={menuOptions}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, menu_id: e.value })
                                        }
                                        placeholder="Elige un menú"
                                        className="w-full rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Disposición
                                    </label>
                                    <Dropdown aria-label="Disposición"
                                        value={form.data.content?.layout || 'vertical'}
                                        options={[
                                            { label: 'Vertical (Lista)', value: 'vertical' },
                                            { label: 'Horizontal (Fila)', value: 'horizontal' },
                                        ]}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, layout: e.value })
                                        }
                                        className="w-full rounded-xl"
                                    />
                                </div>
                            </div>
                        )}

                        {form.data.type === 'recent_posts' && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                <div>
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Cantidad de posts
                                    </label>
                                    <InputNumber aria-label="Cantidad de posts"
                                        value={form.data.content?.limit || 5}
                                        onValueChange={(e) =>
                                            form.setData('content', { ...form.data.content, limit: e.value ?? 5 })
                                        }
                                        min={1}
                                        max={20}
                                        className="w-full"
                                    />
                                </div>
                                <div className="flex items-center gap-2 pt-4">
                                    <InputSwitch
                                        aria-label="Mostrar fecha"
                                        checked={form.data.content?.show_date ?? true}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, show_date: e.value })
                                        }
                                        inputId="switch-recent-date"
                                    />
                                    <label htmlFor="switch-recent-date" className="text-xs text-foreground dark:text-slate-300">
                                        Mostrar fecha
                                    </label>
                                </div>
                                <div className="flex items-center gap-2 pt-4">
                                    <InputSwitch
                                        aria-label="Mostrar extracto"
                                        checked={form.data.content?.show_excerpt ?? false}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, show_excerpt: e.value })
                                        }
                                        inputId="switch-recent-excerpt"
                                    />
                                    <label htmlFor="switch-recent-excerpt" className="text-xs text-foreground dark:text-slate-300">
                                        Mostrar resumen
                                    </label>
                                </div>
                            </div>
                        )}

                        {form.data.type === 'categories' && (
                            <div className="flex items-center gap-2">
                                <InputSwitch
                                    aria-label="Mostrar cantidad de entradas"
                                        checked={form.data.content?.show_count ?? true}
                                    onChange={(e) =>
                                        form.setData('content', { ...form.data.content, show_count: e.value })
                                    }
                                    inputId="switch-cat-count"
                                />
                                <label htmlFor="switch-cat-count" className="text-xs text-foreground dark:text-slate-300">
                                    Mostrar contador de publicaciones por categoría
                                </label>
                            </div>
                        )}

                        {form.data.type === 'search_bar' && (
                            <div>
                                <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                    Texto de ayuda (Placeholder)
                                </label>
                                <InputText
                                    value={form.data.content?.placeholder || ''}
                                    onChange={(e) =>
                                        form.setData('content', { ...form.data.content, placeholder: e.target.value })
                                    }
                                    className="w-full rounded-xl"
                                    placeholder="Buscar en el sitio..."
                                />
                            </div>
                        )}

                        {form.data.type === 'contact_info' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Teléfono de contacto
                                    </label>
                                    <InputText
                                        value={form.data.content?.phone || ''}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, phone: e.target.value })
                                        }
                                        placeholder="+1 234 567 890"
                                        className="w-full rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Correo electrónico
                                    </label>
                                    <InputText
                                        value={form.data.content?.email || ''}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, email: e.target.value })
                                        }
                                        placeholder="contacto@empresa.com"
                                        className="w-full rounded-xl"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Dirección física
                                    </label>
                                    <InputText
                                        value={form.data.content?.address || ''}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, address: e.target.value })
                                        }
                                        placeholder="Calle 123, Oficina 400"
                                        className="w-full rounded-xl"
                                    />
                                </div>
                            </div>
                        )}

                        {form.data.type === 'social_links' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                            Número de WhatsApp (con indicativo de país)
                                        </label>
                                        <InputText
                                            value={form.data.content?.whatsapp || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, whatsapp: e.target.value })
                                            }
                                            placeholder="+573001234567"
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                            Mensaje predeterminado de WhatsApp
                                        </label>
                                        <InputText
                                            value={form.data.content?.whatsapp_message || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, whatsapp_message: e.target.value })
                                            }
                                            placeholder="¡Hola! Me gustaría obtener más información."
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Facebook URL</label>
                                        <InputText
                                            value={form.data.content?.facebook || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, facebook: e.target.value })
                                            }
                                            placeholder="https://facebook.com/..."
                                            className="w-full text-xs rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Instagram URL</label>
                                        <InputText
                                            value={form.data.content?.instagram || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, instagram: e.target.value })
                                            }
                                            placeholder="https://instagram.com/..."
                                            className="w-full text-xs rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">LinkedIn URL</label>
                                        <InputText
                                            value={form.data.content?.linkedin || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, linkedin: e.target.value })
                                            }
                                            placeholder="https://linkedin.com/in/..."
                                            className="w-full text-xs rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">GitHub URL</label>
                                        <InputText
                                            value={form.data.content?.github || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, github: e.target.value })
                                            }
                                            placeholder="https://github.com/..."
                                            className="w-full text-xs rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Twitter / X URL</label>
                                        <InputText
                                            value={form.data.content?.twitter || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, twitter: e.target.value })
                                            }
                                            placeholder="https://x.com/..."
                                            className="w-full text-xs rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">YouTube URL</label>
                                        <InputText
                                            value={form.data.content?.youtube || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, youtube: e.target.value })
                                            }
                                            placeholder="https://youtube.com/..."
                                            className="w-full text-xs rounded-xl"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 pt-2">
                                    <InputSwitch
                                        aria-label="Mostrar como botón flotante"
                                        checked={form.data.content?.is_floating ?? false}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, is_floating: e.value })
                                        }
                                        inputId="switch-social-floating"
                                    />
                                    <label htmlFor="switch-social-floating" className="text-xs font-medium text-foreground">
                                        Fijar como Botón Flotante en esquina (WhatsApp Flotante)
                                    </label>
                                </div>
                            </div>
                        )}

                        {form.data.type === 'featured_posts' && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                <div>
                                    <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                        Límite de posts destacados
                                    </label>
                                    <InputNumber aria-label="Límite de posts destacados"
                                        value={form.data.content?.limit || 3}
                                        onValueChange={(e) =>
                                            form.setData('content', { ...form.data.content, limit: e.value ?? 3 })
                                        }
                                        min={1}
                                        max={12}
                                        className="w-full"
                                    />
                                </div>
                                <div className="flex items-center gap-2 pt-4">
                                    <InputSwitch
                                        aria-label="Mostrar fecha"
                                        checked={form.data.content?.show_date ?? true}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, show_date: e.value })
                                        }
                                        inputId="switch-feat-date"
                                    />
                                    <label htmlFor="switch-feat-date" className="text-xs text-foreground dark:text-slate-300">
                                        Mostrar fecha
                                    </label>
                                </div>
                                <div className="flex items-center gap-2 pt-4">
                                    <InputSwitch
                                        aria-label="Mostrar extracto"
                                        checked={form.data.content?.show_excerpt ?? true}
                                        onChange={(e) =>
                                            form.setData('content', { ...form.data.content, show_excerpt: e.value })
                                        }
                                        inputId="switch-feat-excerpt"
                                    />
                                    <label htmlFor="switch-feat-excerpt" className="text-xs text-foreground dark:text-slate-300">
                                        Mostrar resumen
                                    </label>
                                </div>
                            </div>
                        )}

                        {form.data.type === 'cta_banner' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                            Título del Banner (Heading)
                                        </label>
                                        <InputText
                                            value={form.data.content?.heading || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, heading: e.target.value })
                                            }
                                            placeholder="Ej: Impulsa tu presencia digital"
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                            Subtítulo / Mensaje
                                        </label>
                                        <InputText
                                            value={form.data.content?.subheading || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, subheading: e.target.value })
                                            }
                                            placeholder="Breve descripción o llamado"
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Texto Botón Principal</label>
                                        <InputText
                                            value={form.data.content?.button_label || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, button_label: e.target.value })
                                            }
                                            placeholder="Comenzar ahora"
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Enlace Botón Principal (URL)</label>
                                        <InputText
                                            value={form.data.content?.button_url || ''}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, button_url: e.target.value })
                                            }
                                            placeholder="/blog o https://..."
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Color de Fondo (Hex)</label>
                                        <InputText
                                            value={form.data.content?.background_color || '#0f172a'}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, background_color: e.target.value })
                                            }
                                            placeholder="#0f172a"
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-muted-foreground mb-1">Color de Texto (Hex)</label>
                                        <InputText
                                            value={form.data.content?.text_color || '#ffffff'}
                                            onChange={(e) =>
                                                form.setData('content', { ...form.data.content, text_color: e.target.value })
                                            }
                                            placeholder="#ffffff"
                                            className="w-full rounded-xl"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {form.data.type === 'testimonials' && (
                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-foreground dark:text-slate-300">
                                    Lista de Testimonios (JSON estructurado)
                                </label>
                                <InputTextarea aria-label="Lista de Testimonios (JSON estructurado)"
                                    value={
                                        typeof form.data.content?.items === 'string'
                                            ? form.data.content.items
                                            : JSON.stringify(
                                                  form.data.content?.items || [
                                                      {
                                                          name: 'Carlos Mendoza',
                                                          role: 'CTO en InnovaTech',
                                                          quote: 'Atlas CMS transformó nuestra gestión de contenidos con la flexibilidad modular que necesitábamos.',
                                                          rating: 5,
                                                      },
                                                  ],
                                                  null,
                                                  2
                                              )
                                    }
                                    onChange={(e) => {
                                        try {
                                            const parsed: unknown = JSON.parse(e.target.value);
                                            const items = Array.isArray(parsed) && parsed.every(isTestimonial) ? parsed : e.target.value;
                                            form.setData('content', { ...form.data.content, items });
                                        } catch {
                                            form.setData('content', { ...form.data.content, items: e.target.value });
                                        }
                                    }}
                                    rows={6}
                                    className="w-full font-mono text-xs rounded-xl"
                                    placeholder='[{"name": "...", "role": "...", "quote": "...", "rating": 5}]'
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    Array JSON con name, role, quote y rating (1 al 5).
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Assignment Rules */}
                    <div className="p-4 bg-muted dark:bg-slate-800/60 rounded-2xl border border-border dark:border-slate-700 space-y-4">
                        <h4 className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
                            Reglas de Asignación y Visibilidad
                        </h4>

                        <div>
                            <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                Mostrar este módulo en:
                            </label>
                            <Dropdown aria-label="Mostrar este módulo en:"
                                value={form.data.assignment?.rule || 'all'}
                                options={assignmentRuleOptions}
                                onChange={(e) =>
                                    form.setData('assignment', { ...form.data.assignment, rule: e.value })
                                }
                                className="w-full rounded-xl"
                            />
                        </div>

                        {['specific_pages', 'except_pages'].includes(form.data.assignment?.rule || '') && (
                            <div>
                                <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                                    Seleccionar páginas:
                                </label>
                                <MultiSelect aria-label="Seleccionar páginas:"
                                    value={form.data.assignment?.pages || []}
                                    options={pageOptions}
                                    onChange={(e) =>
                                        form.setData('assignment', { ...form.data.assignment, pages: e.value })
                                    }
                                    placeholder="Elige una o más páginas"
                                    display="chip"
                                    className="w-full rounded-xl"
                                />
                            </div>
                        )}
                    </div>

                    {/* Advanced styling */}
                    <div>
                        <label className="block text-sm font-medium text-foreground dark:text-slate-300 mb-1">
                            Clases CSS adicionales (opcional)
                        </label>
                        <InputText
                            value={form.data.custom_classes || ''}
                            onChange={(e) => form.setData('custom_classes', e.target.value)}
                            placeholder="bg-muted p-4 rounded-2xl"
                            className="w-full rounded-xl text-xs font-mono"
                        />
                    </div>
                </form>
            </Dialog>

            {/* Delete Confirmation */}
            <Dialog
                header="Confirmar Eliminación"
                visible={deleteDialogVisible}
                style={{ width: '450px' }}
                onHide={() => setDeleteDialogVisible(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button
                            label="Cancelar"
                            className="p-button-text text-muted-foreground"
                            onClick={() => setDeleteDialogVisible(false)}
                        />
                        <Button
                            label="Eliminar Módulo"
                            icon="pi pi-trash"
                            className="p-button-danger bg-rose-600 px-4 py-2 rounded-xl text-white"
                            onClick={handleDelete}
                        />
                    </div>
                }
            >
                <div className="flex items-center gap-3">
                    <i className="pi pi-exclamation-triangle text-2xl text-danger-text" />
                    <p className="text-sm text-muted-foreground dark:text-slate-400">
                        ¿Estás seguro de que deseas eliminar el módulo «<strong>{moduleToDelete?.title}</strong>»?
                        Esta acción no se puede deshacer.
                    </p>
                </div>
            </Dialog>
        </div>
    );
}
