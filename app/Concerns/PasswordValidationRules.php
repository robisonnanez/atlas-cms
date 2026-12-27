<?php

namespace App\Concerns;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rules\Password;

/** Reúne las reglas de contraseña que reutilizan los flujos de cuentas. */
trait PasswordValidationRules
{
    /**
     * Devuelve las reglas de validación y confirmación de una contraseña nueva.
     *
     * @return array<int, ValidationRule|array<mixed>|string>
     *
     */
    protected function passwordRules(): array
    {
        return ['required', 'string', Password::default(), 'confirmed'];
    }

    /**
     * Exige que la contraseña actual sea la que corresponde a la sesión.
     *
     * @return array<int, ValidationRule|array<mixed>|string>
     *
     */
    protected function currentPasswordRules(): array
    {
        return ['required', 'string', 'current_password'];
    }
}
