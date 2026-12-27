import { Head, useForm } from '@inertiajs/react';
import InstallShell from '@/features/install/components/install-shell';

const connectionFields = [
    { key: 'host', label: 'Servidor', type: 'text' },
    { key: 'port', label: 'Puerto', type: 'number' },
    { key: 'database', label: 'Nombre de la base de datos', type: 'text' },
    { key: 'username', label: 'Usuario de la base de datos', type: 'text' },
    { key: 'database_password', label: 'Contraseña de la base de datos', type: 'password' },
] as const;

export default function InstallDatabase({ steps, currentStep }: {
    steps: Array<{ key: string; label: string }>;
    currentStep: string;
}) {
    const form = useForm({ driver: 'mysql', host: '127.0.0.1', port: '3306', database: '', username: '', database_password: '' });
    const inputClass = 'rounded-xl border border-input bg-background px-4 py-3';

    return <>
        <Head title="Base de datos" />
        <InstallShell
            title="Conexión a la base de datos"
            description="Usa una base vacía y un usuario con permisos sobre esa base. Atlas creará las tablas después de la confirmación."
            steps={steps}
            currentStep={currentStep}
            backHref="/install/requirements"
        >
            <form className="grid max-w-xl gap-4" onSubmit={(event) => {
                event.preventDefault();
                form.post('/install/database', { onFinish: () => form.reset('database_password') });
            }}>
                <label className="grid gap-2 text-sm">
                    Motor
                    <select className={inputClass} value={form.data.driver} onChange={(event) => form.setData('driver', event.target.value)}>
                        <option value="mysql">MySQL</option>
                        <option value="mariadb">MariaDB</option>
                    </select>
                </label>
                {form.errors.driver && <p role="alert">{form.errors.driver}</p>}
                {connectionFields.map(({ key, label, type }) => <label key={key} className="grid gap-2 text-sm">
                    {label}
                    <input name={key} type={type} required autoComplete="off"
                        min={type === 'number' ? 1 : undefined}
                        max={type === 'number' ? 65535 : undefined}
                        aria-invalid={Boolean(form.errors[key])}
                        aria-describedby={form.errors[key] ? key + '-error' : undefined}
                        className={inputClass} value={form.data[key]}
                        onChange={(event) => form.setData(key, event.target.value)} />
                    {form.errors[key] && <span role="alert" id={key + '-error'}>{form.errors[key]}</span>}
                </label>)}
                <button className="justify-self-start rounded-full bg-primary px-5 py-3 font-medium text-primary-foreground" disabled={form.processing}>
                    {form.processing ? 'Comprobando…' : 'Validar conexión'}
                </button>
            </form>
        </InstallShell>
    </>;
}
