<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/** Valida las credenciales al cambiar una contraseña desde el perfil. */
class PasswordUpdateRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Exige la contraseña actual y una nueva contraseña válida y confirmada.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     *
     */
    public function rules(): array
    {
        return [
            'current_password' => $this->currentPasswordRules(),
            'password' => $this->passwordRules(),
        ];
    }
}
