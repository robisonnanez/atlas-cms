import { Head, useForm } from '@inertiajs/react';
import InstallShell from '@/features/install/components/install-shell';

export default function InstallWelcome({ steps, currentStep }: {
    steps: Array<{ key: string; label: string }>;
    currentStep: string;
}) {
    const form = useForm({ setup_key: '' });

    return <>
        <Head title="Instalar Atlas CMS" />
        <InstallShell
            title="Instalar Atlas CMS"
            description="Comprueba el servidor, conecta una base ya creada y configura la primera cuenta de administración."
            steps={steps}
            currentStep={currentStep}
        >
            <form className="grid max-w-lg gap-4" onSubmit={(event) => {
                event.preventDefault();
                form.post('/install/unlock', { onFinish: () => form.reset('setup_key') });
            }}>
                <label className="grid gap-2 text-sm">
                    Clave de instalación
                    <input type="password" name="setup_key" autoComplete="off" required
                        aria-describedby={form.errors.setup_key ? 'setup-key-error' : undefined}
                        value={form.data.setup_key} onChange={(event) => form.setData('setup_key', event.target.value)}
                        className="rounded-xl border border-input bg-background px-4 py-3" />
                </label>
                {form.errors.setup_key && <p id="setup-key-error" role="alert">{form.errors.setup_key}</p>}
                <button className="justify-self-start rounded-full bg-primary px-5 py-3 font-medium text-primary-foreground" disabled={form.processing}>
                    {form.processing ? 'Comprobando…' : 'Continuar'}
                </button>
            </form>
        </InstallShell>
    </>;
}
