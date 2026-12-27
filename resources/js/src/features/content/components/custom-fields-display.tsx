import { ExternalLink, Mail, CheckCircle2, XCircle, Calendar, Hash, Tag as TagIcon, Sparkles } from 'lucide-react';

export type CustomFieldPayloadItem = {
    name: string;
    slug: string;
    type: string;
    group_name?: string;
    value: any;
};

interface CustomFieldsDisplayProps {
    fields?: Record<string, CustomFieldPayloadItem>;
    className?: string;
    title?: string;
}

/** Presenta en el sitio los valores de campos personalizados agrupados. */
export default function CustomFieldsDisplay({
    fields = {},
    className = '',
    title = 'Atributos & Especificaciones del Post',
}: CustomFieldsDisplayProps) {
    if (!fields || Object.keys(fields).length === 0) {
        return null;
    }

    // Filter out fields with null, undefined, or empty string values
    const validEntries = Object.entries(fields).filter(([_, item]) => {
        if (item.value === null || item.value === undefined || item.value === '') {
            return false;
        }
        return true;
    });

    if (validEntries.length === 0) {
        return null;
    }

    // Group fields by group_name
    const grouped: Record<string, CustomFieldPayloadItem[]> = {};
    for (const [_, item] of validEntries) {
        const group = (item.group_name && item.group_name.trim()) ? item.group_name.trim() : 'General';
        if (!grouped[group]) {
            grouped[group] = [];
        }
        grouped[group].push(item);
    }

    const groupNames = Object.keys(grouped);

    /** Da formato al valor según el tipo del campo personalizado. */
    const renderValue = (item: CustomFieldPayloadItem) => {
        const val = item.value;

        switch (item.type) {
            case 'url':
                return (
                    <a
                        href={String(val)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-sky-800 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 underline underline-offset-2 break-all text-xs"
                    >
                        <span>{String(val)}</span>
                        <ExternalLink className="size-3.5 shrink-0" />
                    </a>
                );

            case 'email':
                return (
                    <a
                        href={`mailto:${String(val)}`}
                        className="inline-flex items-center gap-1.5 font-medium text-sky-800 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 underline underline-offset-2 text-xs"
                    >
                        <Mail className="size-3.5 shrink-0 text-slate-600" />
                        <span>{String(val)}</span>
                    </a>
                );

            case 'color':
                return (
                    <div className="inline-flex items-center gap-2">
                        <span
                            className="size-4 rounded-full border border-slate-300 shadow-sm"
                            style={{ backgroundColor: String(val) }}
                        />
                        <span className="font-mono text-xs text-slate-700 dark:text-slate-300">{String(val)}</span>
                    </div>
                );

            case 'boolean':
                return val ? (
                    <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 text-xs font-semibold">
                        <CheckCircle2 className="size-4" /> Sí
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 text-xs">
                        <XCircle className="size-4" /> No
                    </span>
                );

            case 'date':
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        <Calendar className="size-3.5 text-slate-600" />
                        {String(val)}
                    </span>
                );

            case 'number':
                return (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-white">
                        <Hash className="size-3.5 text-slate-600" />
                        {Number(val).toLocaleString()}
                    </span>
                );

            case 'select':
                if (Array.isArray(val)) {
                    return (
                        <div className="flex flex-wrap gap-1">
                            {val.map((opt, i) => (
                                <span
                                    key={i}
                                    className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-700 dark:text-slate-300"
                                >
                                    {String(opt)}
                                </span>
                            ))}
                        </div>
                    );
                }
                return (
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                        {String(val)}
                    </span>
                );

            case 'textarea':
                return (
                    <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                        {String(val)}
                    </p>
                );

            case 'media':
                return (
                    <a
                        href={String(val)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-sky-800 hover:underline"
                    >
                        <TagIcon className="size-3.5" /> Ver recurso multimedia
                    </a>
                );

            default:
                return (
                    <span className="text-xs text-slate-800 dark:text-slate-200 font-medium">
                        {String(val)}
                    </span>
                );
        }
    };

    return (
        <section className={`rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 shadow-sm ${className}`}>
            <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <Sparkles className="size-5 text-[var(--site-accent,#0284c7)]" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {title}
                </h3>
            </div>

            <div className="space-y-6">
                {groupNames.map((group) => {
                    const items = grouped[group];
                    return (
                        <div key={group} className="space-y-3">
                            {group !== 'General' && (
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                    {group}
                                </h4>
                            )}
                            <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {items.map((item) => (
                                    <div
                                        key={item.slug}
                                        className="rounded-2xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/40 p-3.5 flex flex-col justify-between"
                                    >
                                        <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                                            {item.name}
                                        </dt>
                                        <dd className="mt-1">
                                            {renderValue(item)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
