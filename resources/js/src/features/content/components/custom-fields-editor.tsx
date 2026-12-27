import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Folder, Link as LinkIcon, Mail, Palette, Layers } from 'lucide-react';

export type CustomFieldDefinition = {
    id: number;
    name: string;
    slug: string;
    type: 'text' | 'textarea' | 'number' | 'boolean' | 'date' | 'url' | 'select' | 'media' | 'color' | 'email';
    target_type?: 'all' | 'page' | 'post';
    group_name?: string | null;
    options?: string[] | null;
    placeholder?: string | null;
    description?: string | null;
    is_required: boolean;
    sort_order?: number;
    is_active?: boolean;
};

interface CustomFieldsEditorProps {
    fields?: CustomFieldDefinition[];
    values?: Record<string, any>;
    onChange: (slug: string, value: any) => void;
    title?: string;
    description?: string;
}

/** Agrupa campos personalizados y elige el control según la definición del CMS. */
export default function CustomFieldsEditor({
    fields = [],
    values = {},
    onChange,
    title,
    description,
}: CustomFieldsEditorProps) {
    const { t } = useAtlasLocale();

    if (!fields || fields.length === 0) {
        return null;
    }

    // Group fields by group_name (defaulting to 'General')
    const groupedFields: Record<string, CustomFieldDefinition[]> = {};
    for (const field of fields) {
        const group = (field.group_name && field.group_name.trim()) ? field.group_name.trim() : 'General';
        if (!groupedFields[group]) {
            groupedFields[group] = [];
        }
        groupedFields[group].push(field);
    }

    const groupNames = Object.keys(groupedFields);

    /** Adapta el valor guardado, incluso si contiene metadatos, al control del campo. */
    const renderFieldInput = (field: CustomFieldDefinition) => {
        // Extract field value (handling object format from customFieldsPayload if present)
        const rawValue = values[field.slug];
        const value = (rawValue !== null && typeof rawValue === 'object' && 'value' in rawValue)
            ? rawValue.value
            : rawValue;

        let parsedOptions: Array<{ label: string; value: string }> = [];
        if (field.type === 'select') {
            if (Array.isArray(field.options)) {
                parsedOptions = field.options.map((opt) => ({ label: String(opt), value: String(opt) }));
            } else if (typeof field.options === 'string') {
                try {
                    const parsed = JSON.parse(field.options);
                    if (Array.isArray(parsed)) {
                        parsedOptions = parsed.map((opt) => ({ label: String(opt), value: String(opt) }));
                    }
                } catch {
                    parsedOptions = (field.options as string).split(',').map((opt) => {
                        const trimmed = opt.trim();
                        return { label: trimmed, value: trimmed };
                    });
                }
            }
        }

        return (
            <div key={field.id} className="grid gap-1.5">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-foreground">
                        {field.name}
                        {field.is_required && <span className="ml-1 text-danger-text">*</span>}
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">{field.slug}</span>
                </div>

                {field.type === 'text' && (
                    <InputText
                        value={value ?? ''}
                        onChange={(e) => onChange(field.slug, e.target.value)}
                        placeholder={field.placeholder ?? ''}
                        className="w-full"
                    />
                )}

                {field.type === 'textarea' && (
                    <InputTextarea aria-label={field.name}
                        value={value ?? ''}
                        onChange={(e) => onChange(field.slug, e.target.value)}
                        placeholder={field.placeholder ?? ''}
                        rows={3}
                        autoResize
                        className="w-full"
                    />
                )}

                {field.type === 'number' && (
                    <InputNumber aria-label={field.name}
                        value={value !== undefined && value !== null && value !== '' ? Number(value) : null}
                        onValueChange={(e) => onChange(field.slug, e.value)}
                        placeholder={field.placeholder ?? ''}
                        className="w-full"
                    />
                )}

                {field.type === 'boolean' && (
                    <div className="flex items-center gap-3 pt-1">
                        <InputSwitch aria-label={field.name}
                            checked={Boolean(value)}
                            onChange={(e) => onChange(field.slug, Boolean(e.value))}
                        />
                        <span className="text-xs text-muted-foreground">
                            {Boolean(value) ? t('Sí / Activo', 'Yes / Active') : t('No / Inactivo', 'No / Inactive')}
                        </span>
                    </div>
                )}

                {field.type === 'date' && (
                    <InputText
                        type="date"
                        value={value ?? ''}
                        onChange={(e) => onChange(field.slug, e.target.value)}
                        className="w-full"
                    />
                )}

                {field.type === 'url' && (
                    <div className="relative">
                        <InputText
                            type="url"
                            value={value ?? ''}
                            onChange={(e) => onChange(field.slug, e.target.value)}
                            placeholder={field.placeholder ?? 'https://'}
                            className="w-full pl-9"
                        />
                        <LinkIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    </div>
                )}

                {field.type === 'email' && (
                    <div className="relative">
                        <InputText
                            type="email"
                            value={value ?? ''}
                            onChange={(e) => onChange(field.slug, e.target.value)}
                            placeholder={field.placeholder ?? 'contacto@ejemplo.com'}
                            className="w-full pl-9"
                        />
                        <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    </div>
                )}

                {field.type === 'color' && (
                    <div className="flex items-center gap-3">
                        <input
                            type="color"
                            value={value && String(value).startsWith('#') ? value : '#0284c7'}
                            onChange={(e) => onChange(field.slug, e.target.value)}
                            className="h-10 w-14 cursor-pointer rounded-xl border border-border bg-card p-1"
                        />
                        <InputText
                            value={value ?? ''}
                            onChange={(e) => onChange(field.slug, e.target.value)}
                            placeholder="#0284c7"
                            className="flex-1 font-mono text-sm"
                        />
                        <Palette className="size-5 text-slate-400" />
                    </div>
                )}

                {field.type === 'select' && (
                    <Dropdown aria-label={field.name}
                        value={value ?? ''}
                        options={parsedOptions}
                        onChange={(e) => onChange(field.slug, e.value)}
                        placeholder={field.placeholder ?? t('Selecciona una opción', 'Select an option')}
                        className="w-full"
                    />
                )}

                {field.type === 'media' && (
                    <InputText
                        value={value ?? ''}
                        onChange={(e) => onChange(field.slug, e.target.value)}
                        placeholder={field.placeholder ?? '/storage/uploads/...'}
                        className="w-full"
                    />
                )}

                {field.description && (
                    <p className="text-[11px] text-muted-foreground">{field.description}</p>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
                    <div>
                        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                            <Layers className="size-5 text-link" />
                            {title ?? t('Campos Personalizados (Estilo Joomla)', 'Custom Fields (Joomla Style)')}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {description ?? t('Atributos estructurados y metadatos dinámicos organizados por grupos.', 'Structured attributes and dynamic metadata organized by field groups.')}
                        </p>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                        {fields.length} {fields.length === 1 ? 'campo' : 'campos'}
                    </span>
                </div>

                <div className="space-y-6">
                    {groupNames.map((group) => {
                        const groupItems = groupedFields[group];
                        const isGeneral = group === 'General';

                        return (
                            <div
                                key={group}
                                className={`rounded-2xl border p-5 ${
                                    isGeneral ? 'border-border/80 bg-muted/50' : 'border-sky-100 bg-accent/30'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/50">
                                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Folder className="size-4 text-link" />
                                        {group}
                                    </h4>
                                    <span className="text-[11px] text-slate-400 font-medium">
                                        {groupItems.length} {groupItems.length === 1 ? 'campo' : 'campos'}
                                    </span>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
                                    {groupItems.map(renderFieldInput)}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
