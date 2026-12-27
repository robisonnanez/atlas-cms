import { AtlasForgeEditor } from '@/features/content';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Head, useForm } from '@inertiajs/react';
import {
    Check,
    Code,
    Eye,
    Globe,
    Layout,
    Paintbrush,
    Palette,
    RefreshCw,
    Share2,
    Shield,
    Sparkles,
    Type,
    ExternalLink,
} from 'lucide-react';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import type { CSSProperties } from 'react';
import { useState } from 'react';

function previewTextColor(background: string): '#000' | '#fff' {
    const hex = background.replace(/^#/, '');
    const normalized = hex.length === 3 ? [...hex].map(channel => channel.repeat(2)).join('') : hex;
    if (!/^[\da-f]{6}$/i.test(normalized)) {
        return '#000';
    }

    const channels = [0, 2, 4].map(offset => Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255);
    const [red, green, blue] = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? '#000' : '#fff';
}

const robotsOptions = [
    { label: 'Indexar y Seguir (index, follow - Recomendado)', value: 'index, follow' },
    { label: 'No Indexar, pero Seguir enlaces (noindex, follow)', value: 'noindex, follow' },
    { label: 'No Indexar ni Seguir (noindex, nofollow - Ocultar sitio)', value: 'noindex, nofollow' },
];

const twitterCardOptions = [
    { label: 'Tarjeta Grande con Imagen (summary_large_image - Recomendado)', value: 'summary_large_image' },
    { label: 'Tarjeta Resumen Compacta (summary)', value: 'summary' },
];

const timezoneOptions = [
    { label: 'America/Bogota (UTC-5)', value: 'America/Bogota' },
    { label: 'UTC', value: 'UTC' },
    { label: 'America/New_York (UTC-4)', value: 'America/New_York' },
    { label: 'America/Mexico_City (UTC-6)', value: 'America/Mexico_City' },
    { label: 'Europe/Madrid (UTC+1)', value: 'Europe/Madrid' },
];

const localeOptions = [
    { label: 'Español (es)', value: 'es' },
    { label: 'English (en)', value: 'en' },
];

const accentPresets = [
    { name: 'Azul Atlas', hex: '#2563eb' },
    { name: 'Cian Sky', hex: '#0284c7' },
    { name: 'Esmeralda', hex: '#10b981' },
    { name: 'Índigo Moderno', hex: '#6366f1' },
    { name: 'Violeta Cyber', hex: '#8b5cf6' },
    { name: 'Ámbar Cálido', hex: '#f59e0b' },
    { name: 'Rosa Rubí', hex: '#f43f5e' },
    { name: 'Slate Grafito', hex: '#475569' },
    { name: 'Obsidiana', hex: '#0f172a' },
];

const surfacePresets = [
    { name: 'Blanco Puro', hex: '#ffffff' },
    { name: 'Gris Nieve', hex: '#f8fafc' },
    { name: 'Gris Frío', hex: '#f1f5f9' },
    { name: 'Gris Cálido', hex: '#fafaf9' },
];

const fontOptions = [
    { label: 'Plus Jakarta Sans (Geométrica Moderna)', value: 'Plus Jakarta Sans' },
    { label: 'Inter (Estándar UI)', value: 'Inter' },
    { label: 'Poppins (Curvas Llamativas)', value: 'Poppins' },
    { label: 'Roboto (Universal & Neutra)', value: 'Roboto' },
    { label: 'JetBrains Mono (Técnica / Código)', value: 'JetBrains Mono' },
];

const radiusOptions = [
    { id: 'rounded-none', label: 'Recto', value: 'rounded-none', px: '0px' },
    { id: 'rounded-lg', label: 'Suave', value: 'rounded-lg', px: '8px' },
    { id: 'rounded-2xl', label: 'Moderno (Atlas)', value: 'rounded-2xl', px: '16px' },
    { id: 'rounded-3xl', label: 'Orgánico / Píldora', value: 'rounded-3xl', px: '24px' },
];

const headerStyleOptions = [
    { id: 'glass', label: 'Glassmorphism', desc: 'Fondo translúcido con desenfoque de cristal', value: 'glass' },
    { id: 'solid', label: 'Sólido Blanco', desc: 'Fondo blanco nítido con sombra ligera', value: 'solid' },
    { id: 'dark', label: 'Oscuro Elegante', desc: 'Pizarra oscura de alto contraste', value: 'dark' },
];

type SettingsEditProps = {
    settings: {
        identity?: { value?: { name?: string; tagline?: string } };
        seo?: {
            value?: {
                title?: string;
                description?: string;
                og_image_default?: string;
                twitter_handle?: string;
                twitter_card_type?: string;
                robots?: string;
                google_site_verification?: string;
                bing_site_verification?: string;
                sitemap_enabled?: boolean;
            };
        };
        system?: { value?: { timezone?: string; locale?: string; maintenance?: boolean } };
        chrome?: {
            value?: {
                header?: { advanced_html?: string };
                footer?: { advanced_html?: string };
            };
        };
        styles?: {
            value?: {
                accent_color?: string;
                surface_color?: string;
                font_family?: string;
                border_radius?: string;
                header_style?: string;
                custom_css?: string;
            };
        };
    };
};

/** Administra la identidad, los metadatos y la apariencia del sitio público. */
export default function SettingsEdit({ settings }: SettingsEditProps) {
    const [activeTab, setActiveTab] = useState<'styles' | 'identity' | 'chrome' | 'system'>('styles');

    const form = useForm({
        site_name: settings.identity?.value?.name ?? 'Atlas CMS',
        site_tagline: settings.identity?.value?.tagline ?? '',
        timezone: settings.system?.value?.timezone ?? 'America/Bogota',
        locale: settings.system?.value?.locale ?? 'es',
        maintenance: settings.system?.value?.maintenance ?? false,
        seo_title: settings.seo?.value?.title ?? '',
        seo_description: settings.seo?.value?.description ?? '',
        og_image_default: settings.seo?.value?.og_image_default ?? '',
        twitter_handle: settings.seo?.value?.twitter_handle ?? '',
        twitter_card_type: settings.seo?.value?.twitter_card_type ?? 'summary_large_image',
        robots: settings.seo?.value?.robots ?? 'index, follow',
        google_site_verification: settings.seo?.value?.google_site_verification ?? '',
        bing_site_verification: settings.seo?.value?.bing_site_verification ?? '',
        sitemap_enabled: settings.seo?.value?.sitemap_enabled ?? true,
        header_advanced_html: settings.chrome?.value?.header?.advanced_html ?? '',
        footer_advanced_html: settings.chrome?.value?.footer?.advanced_html ?? '',
        // Styles & Appearance
        accent_color: settings.styles?.value?.accent_color ?? '#0284c7',
        surface_color: settings.styles?.value?.surface_color ?? '#ffffff',
        font_family: settings.styles?.value?.font_family ?? 'Plus Jakarta Sans',
        border_radius: settings.styles?.value?.border_radius ?? 'rounded-2xl',
        header_style: settings.styles?.value?.header_style ?? 'glass',
        custom_css: settings.styles?.value?.custom_css ?? '',
    });

    /** Recupera los valores de estilo iniciales del formulario. */
    const resetStylesToDefault = () => {
        form.setData({
            ...form.data,
            accent_color: '#0284c7',
            surface_color: '#ffffff',
            font_family: 'Plus Jakarta Sans',
            border_radius: 'rounded-2xl',
            header_style: 'glass',
        });
    };

    /** Añade un fragmento predefinido al CSS personalizado. */
    const appendCssSnippet = (snippet: string) => {
        const current = form.data.custom_css || '';
        form.setData('custom_css', current ? `${current}\n\n${snippet}` : snippet);
    };

    return (
        <>
            <Head title="Configuración & Estilos" />

            <div className="space-y-6">
                {/* Header Banner */}
                <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex size-7 items-center justify-center rounded-xl bg-accent text-link">
                                    <Sparkles className="size-4" />
                                </span>
                                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Centro de control Atlas</p>
                            </div>
                            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Configuración & Apariencia</h1>
                            <p className="max-w-2xl text-sm text-muted-foreground">
                                Personaliza los estilos visuales, paletas de colores, fuentes, SEO y la estructura pública de Atlas CMS.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button
                                label={form.processing ? 'Guardando...' : 'Guardar cambios'}
                                icon="pi pi-save"
                                type="button"
                                onClick={() => form.put('/admin/settings')}
                                loading={form.processing}
                                className="rounded-full px-6 shadow-sm"
                            />
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
                        <button
                            type="button"
                            onClick={() => setActiveTab('styles')}
                            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                                activeTab === 'styles'
                                    ? 'bg-slate-950 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            <Palette className="size-4" />
                            Estilos & Colores
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('identity')}
                            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                                activeTab === 'identity'
                                    ? 'bg-slate-950 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            <Globe className="size-4" />
                            Identidad & SEO
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('chrome')}
                            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                                activeTab === 'chrome'
                                    ? 'bg-slate-950 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            <Layout className="size-4" />
                            Cabecera & Pie (HTML)
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('system')}
                            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                                activeTab === 'system'
                                    ? 'bg-slate-950 text-white shadow-sm'
                                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            <Shield className="size-4" />
                            Sistema & Mantenimiento
                        </button>
                    </div>
                </section>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.put('/admin/settings');
                    }}
                >
                    {/* TAB 1: ESTILOS & COLORES */}
                    {activeTab === 'styles' && (
                        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                            {/* Controls Column */}
                            <div className="space-y-6">
                                {/* Color de Acento */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <div className="flex items-center gap-2">
                                            <Paintbrush className="size-5 text-link" />
                                            <CardTitle className="text-xl">Color de acento principal</CardTitle>
                                        </div>
                                        <CardDescription>
                                            Define el color de identidad que resaltará botones, badges, enlaces y acentos en todo el sitio público.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-5">
                                        <div>
                                            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Paleta de tonos predefinidos
                                            </span>
                                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                                                {accentPresets.map((preset) => {
                                                    const isSelected = form.data.accent_color.toLowerCase() === preset.hex.toLowerCase();
                                                    return (
                                                        <button
                                                            key={preset.hex}
                                                            type="button"
                                                            onClick={() => form.setData('accent_color', preset.hex)}
                                                            className={`flex items-center gap-2 rounded-2xl border p-2 text-left transition ${
                                                                isSelected
                                                                    ? 'border-slate-950 bg-muted ring-2 ring-slate-950 ring-offset-1'
                                                                    : 'border-border hover:border-slate-400 hover:bg-muted/50'
                                                            }`}
                                                        >
                                                            <span
                                                                className="relative flex size-6 shrink-0 items-center justify-center rounded-full shadow-inner"
                                                                style={{ backgroundColor: preset.hex }}
                                                            >
                                                                {isSelected && <Check className="size-3.5 text-white stroke-[3]" />}
                                                            </span>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate text-xs font-medium text-foreground">{preset.name}</p>
                                                                <p className="font-mono text-[10px] text-muted-foreground">{preset.hex}</p>
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="rounded-2xl border border-border bg-muted/80 p-4">
                                            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Tono personalizado (HEX libre)
                                            </span>
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="color" aria-label="Color de acento personalizado"
                                                    value={form.data.accent_color}
                                                    onChange={(e) => form.setData('accent_color', e.target.value)}
                                                    className="size-11 cursor-pointer rounded-xl border border-input bg-card p-1"
                                                />
                                                <InputText
                                                    value={form.data.accent_color}
                                                    onChange={(e) => form.setData('accent_color', e.target.value)}
                                                    placeholder="#0284c7"
                                                    className="w-36 font-mono text-sm uppercase"
                                                />
                                                <span className="text-xs text-muted-foreground">
                                                    Introduce cualquier código hexadecimal o haz clic en la muestra de color.
                                                </span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Tipografía & Superficie */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <div className="flex items-center gap-2">
                                            <Type className="size-5 text-link" />
                                            <CardTitle className="text-xl">Tipografía & Superficie</CardTitle>
                                        </div>
                                        <CardDescription>
                                            Selecciona la familia tipográfica principal y el tono de superficie base.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="grid gap-5 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <span className="text-sm font-medium text-foreground">Tipografía principal</span>
                                            <Dropdown aria-label="Tipografía principal"
                                                value={form.data.font_family}
                                                options={fontOptions}
                                                onChange={(e) => form.setData('font_family', e.value)}
                                                className="w-full"
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                Se carga automáticamente desde Google Fonts en alta calidad.
                                            </p>
                                        </div>

                                        <div className="space-y-2">
                                            <span className="text-sm font-medium text-foreground">Fondo de superficie base</span>
                                            <div className="flex items-center gap-2">
                                                {surfacePresets.map((sp) => (
                                                    <button
                                                        key={sp.hex}
                                                        type="button"
                                                        onClick={() => form.setData('surface_color', sp.hex)}
                                                        title={sp.name}
                                                        className={`flex size-9 items-center justify-center rounded-xl border transition ${
                                                            form.data.surface_color === sp.hex
                                                                ? 'border-slate-950 ring-2 ring-slate-950'
                                                                : 'border-input'
                                                        }`}
                                                        style={{ backgroundColor: sp.hex }}
                                                    >
                                                        {form.data.surface_color === sp.hex && <Check className="size-4 text-foreground" />}
                                                    </button>
                                                ))}
                                                <InputText
                                                    aria-label="Color de superficie"
                                                    value={form.data.surface_color}
                                                    onChange={(e) => form.setData('surface_color', e.target.value)}
                                                    className="w-28 font-mono text-xs uppercase"
                                                />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Radio de Bordes & Header */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <div className="flex items-center gap-2">
                                            <Layout className="size-5 text-link" />
                                            <CardTitle className="text-xl">Bordes & Estilo de Cabecera</CardTitle>
                                        </div>
                                        <CardDescription>
                                            Elige la curvatura visual de tarjetas y botones, y el estilo de la barra de navegación pública.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                        <div className="space-y-2">
                                            <span className="text-sm font-medium text-foreground">Curvatura de bordes (Border Radius)</span>
                                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                                {radiusOptions.map((opt) => {
                                                    const isSelected = form.data.border_radius === opt.value;
                                                    return (
                                                        <button
                                                            key={opt.id}
                                                            type="button"
                                                            onClick={() => form.setData('border_radius', opt.value)}
                                                            className={`flex flex-col items-center justify-center gap-2 border p-3 transition ${
                                                                opt.value
                                                            } ${
                                                                isSelected
                                                                    ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
                                                                    : 'border-border bg-card text-foreground hover:border-slate-400 hover:bg-muted'
                                                            }`}
                                                        >
                                                            <div
                                                                className={`size-6 border-2 ${isSelected ? 'border-sky-400 bg-sky-400/20' : 'border-slate-400 bg-muted'} ${opt.value}`}
                                                            />
                                                            <span className="text-xs font-semibold">{opt.label}</span>
                                                            <span className={`text-[10px] ${isSelected ? 'text-slate-300' : 'text-muted-foreground'}`}>{opt.px}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <span className="text-sm font-medium text-foreground">Estilo de cabecera pública</span>
                                            <div className="grid gap-3 sm:grid-cols-3">
                                                {headerStyleOptions.map((hs) => {
                                                    const isSelected = form.data.header_style === hs.value;
                                                    return (
                                                        <button
                                                            key={hs.id}
                                                            type="button"
                                                            onClick={() => form.setData('header_style', hs.value)}
                                                            className={`flex flex-col gap-1 rounded-2xl border p-3 text-left transition ${
                                                                isSelected
                                                                    ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
                                                                    : 'border-border bg-card text-foreground hover:border-slate-400 hover:bg-muted'
                                                            }`}
                                                        >
                                                            <span className="text-xs font-semibold">{hs.label}</span>
                                                            <span className={`text-[11px] leading-relaxed ${isSelected ? 'text-slate-300' : 'text-muted-foreground'}`}>
                                                                {hs.desc}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* CSS Personalizado */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Code className="size-5 text-link" />
                                                <CardTitle className="text-xl">Editor de CSS Personalizado</CardTitle>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">&lt;style&gt;</span>
                                            </div>
                                        </div>
                                        <CardDescription>
                                            Inyecta reglas CSS personalizadas directamente en el <code>&lt;head&gt;</code> de todas las páginas públicas.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex flex-wrap gap-2">
                                            <span className="text-xs text-muted-foreground">Snippets útiles:</span>
                                            <button
                                                type="button"
                                                onClick={() => appendCssSnippet('/* Tarjetas con sombra flotante */\n.prose img {\n  border-radius: 1rem;\n  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);\n}')}
                                                className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground hover:bg-muted"
                                            >
                                                + Sombra en imágenes
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => appendCssSnippet('/* Título con gradiente */\nh1 {\n  background: linear-gradient(135deg, var(--atlas-accent), #0f172a);\n  -webkit-background-clip: text;\n  -webkit-text-fill-color: transparent;\n}')}
                                                className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground hover:bg-muted"
                                            >
                                                + Gradiente en H1
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => appendCssSnippet('/* Botón con brillo sutil al hover */\n.atlas-btn-primary:hover {\n  box-shadow: 0 0 20px var(--atlas-accent);\n}')}
                                                className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground hover:bg-muted"
                                            >
                                                + Glow en botones
                                            </button>
                                        </div>

                                        <div className="relative">
                                            <textarea
                                                value={form.data.custom_css}
                                                onChange={(e) => form.setData('custom_css', e.target.value)}
                                                rows={8}
                                                placeholder="/* Escribe tus reglas CSS aquí */&#10;.mi-clase-personalizada {&#10;  border-radius: 1rem;&#10;}"
                                                className="w-full rounded-2xl border border-input bg-slate-950 p-4 font-mono text-xs text-emerald-400 placeholder:text-slate-300 focus:border-ring"
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Live Preview Column */}
                            <div className="space-y-6">
                                <div className="sticky top-6 space-y-4">
                                    <div className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm">
                                        <div className="flex items-center justify-between border-b border-border pb-3">
                                            <div className="flex items-center gap-2">
                                                <Eye className="size-4 text-link" />
                                                <h3 className="text-sm font-semibold text-foreground">Vista previa en tiempo real</h3>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={resetStylesToDefault}
                                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                                                title="Restablecer estilos a los predeterminados"
                                            >
                                                <RefreshCw className="size-3" />
                                                Restablecer
                                            </button>
                                        </div>

                                        {/* Mock Live Site Component */}
                                        <div
                                            className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-inner"
                                            style={{
                                                fontFamily: `"${form.data.font_family}", sans-serif`,
                                                backgroundColor: form.data.surface_color,
                                                '--foreground': previewTextColor(form.data.surface_color),
                                                '--muted-foreground': previewTextColor(form.data.surface_color),
                                            } as CSSProperties}
                                        >
                                            {/* Mock Header */}
                                            <div
                                                className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b ${
                                                    form.data.header_style === 'dark'
                                                        ? 'bg-slate-950 text-white border-slate-800'
                                                        : form.data.header_style === 'solid'
                                                        ? 'bg-white text-slate-950 border-border shadow-sm'
                                                        : 'bg-white text-slate-950 border-border/80'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="size-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                                                        style={{ backgroundColor: form.data.accent_color, color: previewTextColor(form.data.accent_color) }}
                                                    >
                                                        A
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold leading-none">{form.data.site_name || 'Atlas CMS'}</p>
                                                        <p className="text-[10px] text-current">{form.data.site_tagline || 'Portafolio'}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px]">
                                                    <span className="font-medium text-current">Inicio</span>
                                                    <span className="font-medium text-current">Proyectos</span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white ${form.data.border_radius}`}
                                                        style={{ backgroundColor: form.data.accent_color, color: previewTextColor(form.data.accent_color) }}
                                                    >
                                                        Contacto
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Mock Hero Content */}
                                            <div className="p-5 space-y-4">
                                                <div>
                                                    <span
                                                        className={`inline-block px-2.5 py-0.5 text-[10px] font-semibold text-white ${form.data.border_radius}`}
                                                        style={{ backgroundColor: form.data.accent_color, color: previewTextColor(form.data.accent_color) }}
                                                    >
                                                        Ingeniero de Sistemas
                                                    </span>
                                                    <h2 className="mt-2 text-lg font-bold text-foreground">
                                                        Robison Ñañez Vivas
                                                    </h2>
                                                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                                        Arquitectura Full-Stack, microservicios en Go, Laravel y aplicaciones interactivas.
                                                    </p>
                                                </div>

                                                {/* Mock Project Card */}
                                                <div
                                                    className={`border border-border bg-transparent p-3 shadow-sm ${form.data.border_radius}`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <p className="text-xs font-semibold text-foreground">Proyecto Integra ERP</p>
                                                        <span
                                                            className="size-2 rounded-full"
                                                            style={{ backgroundColor: form.data.accent_color, color: previewTextColor(form.data.accent_color) }}
                                                        />
                                                    </div>
                                                    <p className="mt-1 text-[11px] text-muted-foreground">
                                                        Facturación electrónica DIAN y plataforma cloud para IPS y empresas.
                                                    </p>
                                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                        <span className="text-[10px] font-mono text-muted-foreground">Laravel · Go · Vue</span>
                                                        <span
                                                            className={`px-3 py-1 text-[10px] font-semibold text-white transition ${form.data.border_radius}`}
                                                            style={{ backgroundColor: form.data.accent_color, color: previewTextColor(form.data.accent_color) }}
                                                        >
                                                            Ver detalle
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Metrics indicators */}
                                                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                                                    <div className="rounded-xl border border-border bg-transparent p-2">
                                                        <p className="font-mono text-xs font-bold text-foreground">
                                                            {form.data.accent_color}
                                                        </p>
                                                        <p className="text-[10px] text-muted-foreground">Color activo</p>
                                                    </div>
                                                    <div className="rounded-xl border border-border bg-transparent p-2">
                                                        <p className="font-semibold text-xs text-foreground truncate">
                                                            {form.data.font_family}
                                                        </p>
                                                        <p className="text-[10px] text-muted-foreground">Fuente activa</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <p className="mt-3 text-center text-xs text-muted-foreground">
                                            Los cambios se reflejan al guardar la configuración.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: IDENTIDAD & SEO */}
                    {activeTab === 'identity' && (
                        <div className="space-y-6">
                            <div className="grid gap-6 md:grid-cols-2">
                                {/* Identidad */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Globe className="size-5 text-link" />
                                            <span>Identidad del sitio</span>
                                        </CardTitle>
                                        <CardDescription>Define el nombre público y el eslogan general de la plataforma.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-foreground">Nombre del sitio</span>
                                            <InputText
                                                value={form.data.site_name}
                                                onChange={(event) => form.setData('site_name', event.target.value)}
                                                className="w-full"
                                            />
                                        </label>
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-foreground">Eslogan / Subtítulo</span>
                                            <InputText
                                                value={form.data.site_tagline}
                                                onChange={(event) => form.setData('site_tagline', event.target.value)}
                                                className="w-full"
                                            />
                                        </label>
                                    </CardContent>
                                </Card>

                                {/* SEO Básico & Indexación */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Shield className="size-5 text-success-text" />
                                            <span>Indexación & Buscadores</span>
                                        </CardTitle>
                                        <CardDescription>Directivas de rastreo para Googlebot y robots de búsqueda.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-foreground">Directiva Robots (Meta Robots)</span>
                                            <Dropdown aria-label="Directiva Robots (Meta Robots)"
                                                value={form.data.robots}
                                                options={robotsOptions}
                                                onChange={(event) => form.setData('robots', event.value)}
                                                className="w-full"
                                            />
                                        </label>
                                        <div className="flex items-center justify-between rounded-2xl border border-border bg-muted p-4">
                                            <div>
                                                <p className="text-sm font-semibold text-foreground">Sitemap XML Dinámico</p>
                                                <p className="text-xs text-muted-foreground">Genera automáticamente el mapa del sitio para motores de búsqueda.</p>
                                            </div>
                                            <InputSwitch
                                                aria-label="Habilitar mapa del sitio"
                                                checked={form.data.sitemap_enabled}
                                                onChange={(e) => form.setData('sitemap_enabled', Boolean(e.value))}
                                            />
                                        </div>
                                        <div className="flex gap-4 pt-1 text-xs">
                                            <a
                                                href="/sitemap.xml"
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 font-semibold text-link hover:underline"
                                            >
                                                <span>Ver sitemap.xml</span>
                                                <ExternalLink className="size-3" />
                                            </a>
                                            <a
                                                href="/robots.txt"
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 font-semibold text-link hover:underline"
                                            >
                                                <span>Ver robots.txt</span>
                                                <ExternalLink className="size-3" />
                                            </a>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="grid gap-6 md:grid-cols-2">
                                {/* SEO Metadatos Globales */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Sparkles className="size-5 text-warning-text" />
                                            <span>SEO & Metadatos globales</span>
                                        </CardTitle>
                                        <CardDescription>Valores por defecto para títulos y resúmenes en buscadores.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-foreground">Título SEO Predeterminado</span>
                                            <InputText
                                                value={form.data.seo_title}
                                                onChange={(event) => form.setData('seo_title', event.target.value)}
                                                placeholder="Atlas CMS · Arquitectura Web & Soluciones Digitales"
                                                className="w-full"
                                            />
                                        </label>
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-foreground">Descripción SEO Predeterminada</span>
                                            <InputTextarea aria-label="Descripción SEO Predeterminada"
                                                value={form.data.seo_description}
                                                onChange={(event) => form.setData('seo_description', event.target.value)}
                                                rows={3}
                                                placeholder="Resumen del portal para los resultados de búsqueda cuando una página no especifique uno particular."
                                                className="w-full"
                                            />
                                        </label>
                                    </CardContent>
                                </Card>

                                {/* Redes Sociales & OpenGraph */}
                                <Card className="rounded-3xl border border-border/80 shadow-sm">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Share2 className="size-5 text-indigo-600" />
                                            <span>OpenGraph & Redes Sociales</span>
                                        </CardTitle>
                                        <CardDescription>Optimización para enlaces compartidos en WhatsApp, Facebook, Twitter/X y LinkedIn.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <label className="block space-y-2">
                                            <span className="text-sm font-medium text-foreground">Imagen OpenGraph por defecto (URL)</span>
                                            <InputText
                                                value={form.data.og_image_default}
                                                onChange={(event) => form.setData('og_image_default', event.target.value)}
                                                placeholder="https://misitio.com/images/og-share.jpg"
                                                className="w-full font-mono text-xs"
                                            />
                                            <p className="text-[11px] text-muted-foreground">Recomendado: 1200 x 630 px en JPG o PNG.</p>
                                        </label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <label className="block space-y-1.5">
                                                <span className="text-xs font-medium text-foreground">Usuario Twitter / X</span>
                                                <InputText
                                                    value={form.data.twitter_handle}
                                                    onChange={(event) => form.setData('twitter_handle', event.target.value)}
                                                    placeholder="@usuario"
                                                    className="w-full text-xs"
                                                />
                                            </label>
                                            <label className="block space-y-1.5">
                                                <span className="text-xs font-medium text-foreground">Tipo de Twitter Card</span>
                                                <Dropdown aria-label="Tipo de Twitter Card"
                                                    value={form.data.twitter_card_type}
                                                    options={twitterCardOptions}
                                                    onChange={(event) => form.setData('twitter_card_type', event.value)}
                                                    className="w-full text-xs"
                                                />
                                            </label>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Verificación de Propiedad en Motores de Búsqueda */}
                            <Card className="rounded-3xl border border-border/80 shadow-sm">
                                <CardHeader>
                                    <CardTitle>Verificación de Herramientas para Webmasters</CardTitle>
                                    <CardDescription>Verifica la propiedad de tu dominio ante Google Search Console y Bing Webmaster.</CardDescription>
                                </CardHeader>
                                <CardContent className="grid gap-4 md:grid-cols-2">
                                    <label className="block space-y-2">
                                        <span className="text-xs font-semibold text-foreground">Google Search Console (google-site-verification)</span>
                                        <InputText
                                            value={form.data.google_site_verification}
                                            onChange={(event) => form.setData('google_site_verification', event.target.value)}
                                            placeholder="Código de verificación proporcionado por Google"
                                            className="w-full text-xs font-mono"
                                        />
                                    </label>
                                    <label className="block space-y-2">
                                        <span className="text-xs font-semibold text-foreground">Bing Webmaster (msvalidate.01)</span>
                                        <InputText
                                            value={form.data.bing_site_verification}
                                            onChange={(event) => form.setData('bing_site_verification', event.target.value)}
                                            placeholder="Código de verificación proporcionado por Bing"
                                            className="w-full text-xs font-mono"
                                        />
                                    </label>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* TAB 3: CABECERA & PIE (HTML) */}
                    {activeTab === 'chrome' && (
                        <div className="space-y-6">
                            <Card className="rounded-3xl border border-border/80 shadow-sm">
                                <CardHeader>
                                    <CardTitle>HTML Avanzado de la Cabecera (Header)</CardTitle>
                                    <CardDescription>
                                        Edita aquí el HTML exacto de la cabecera pública. Este bloque sustituye la cabecera estándar cuando esté definido.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <AtlasForgeEditor
                                        value={form.data.header_advanced_html}
                                        onChange={(value) => form.setData('header_advanced_html', value)}
                                        placeholder="Construye aquí el header exacto del sitio."
                                        config={{ defaultHeight: 320, stickyToolbar: true, allowHtmlMode: true, allowTables: true, allowMedia: true }}
                                    />
                                </CardContent>
                            </Card>

                            <Card className="rounded-3xl border border-border/80 shadow-sm">
                                <CardHeader>
                                    <CardTitle>HTML Avanzado del Pie de Página (Footer)</CardTitle>
                                    <CardDescription>
                                        Edita aquí el pie de página exacto del sitio. Este bloque sustituye el footer estándar cuando esté definido.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <AtlasForgeEditor
                                        value={form.data.footer_advanced_html}
                                        onChange={(value) => form.setData('footer_advanced_html', value)}
                                        placeholder="Construye aquí el footer exacto del sitio."
                                        config={{ defaultHeight: 320, stickyToolbar: true, allowHtmlMode: true, allowTables: true, allowMedia: true }}
                                    />
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* TAB 4: SISTEMA & MANTENIMIENTO */}
                    {activeTab === 'system' && (
                        <div className="grid gap-6 md:grid-cols-2">
                            <Card className="rounded-3xl border border-border/80 shadow-sm">
                                <CardHeader>
                                    <CardTitle>Valores del sistema</CardTitle>
                                    <CardDescription>Configuración regional aplicada al panel administrativo y al sitio público.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <label className="block space-y-2">
                                        <span className="text-sm font-medium text-foreground">Zona horaria</span>
                                        <Dropdown aria-label="Zona horaria"
                                            value={form.data.timezone}
                                            options={timezoneOptions}
                                            onChange={(event) => form.setData('timezone', event.value)}
                                            editable
                                            className="w-full"
                                        />
                                    </label>
                                    <label className="block space-y-2">
                                        <span className="text-sm font-medium text-foreground">Idioma</span>
                                        <Dropdown aria-label="Idioma"
                                            value={form.data.locale}
                                            options={localeOptions}
                                            onChange={(event) => form.setData('locale', event.value)}
                                            className="w-full"
                                        />
                                    </label>
                                </CardContent>
                            </Card>

                            <Card className="rounded-3xl border border-border/80 shadow-sm">
                                <CardHeader>
                                    <CardTitle>Modo Mantenimiento</CardTitle>
                                    <CardDescription>Pone temporalmente el sitio público en modo fuera de servicio para visitantes.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center justify-between rounded-2xl border border-border bg-muted px-4 py-4">
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium text-foreground">Activar mantenimiento</p>
                                            <p className="text-xs text-muted-foreground">
                                                Los visitantes verán una pantalla de mantenimiento mientras se realizan ajustes.
                                            </p>
                                        </div>
                                        <InputSwitch
                                            aria-label="Modo de mantenimiento"
                                            checked={form.data.maintenance}
                                            onChange={(event) => form.setData('maintenance', Boolean(event.value))}
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </form>
            </div>
        </>
    );
}
