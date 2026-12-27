<?php

namespace App\Actions\Fortify;

use Illuminate\Contracts\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** Reúne las reglas de contraseña que reutilizan los flujos de cuentas. */
trait PasswordValidationRules
{
    /**
     * Devuelve las reglas de validación y confirmación de una contraseña nueva.
     *
     * @return array<int, Rule|array<mixed>|string>
     *
     */
    protected function passwordRules(): array
    {
        return ['required', 'string', Password::default(), 'confirmed'];
    }
}
