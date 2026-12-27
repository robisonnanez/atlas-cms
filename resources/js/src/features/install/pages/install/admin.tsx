import { Head } from '@inertiajs/react';
import InstallShell from '@/features/install/components/install-shell';

export default function InstallAdmin({ steps, currentStep }: {
    steps: Array<{ key: string; label: string }>;
    currentStep: string;
}) {
    return <>
        <Head title="Administrador" />
        <InstallShell
            title="Preparar el administrador"
            description="La conexión está validada. En el paso siguiente definirás el sitio y la primera cuenta con acceso al panel."
            steps={steps}
            currentStep={currentStep}
            backHref="/install/database"
            nextHref="/install/site"
        >
            <p>Ten a mano el correo de la cuenta y una contraseña única. Al confirmar, Atlas preparará el esquema y después te llevará al inicio de sesión.</p>
        </InstallShell>
    </>;
}
