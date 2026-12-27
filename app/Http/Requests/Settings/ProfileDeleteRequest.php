<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/** Valida la confirmación requerida para eliminar la cuenta propia. */
class ProfileDeleteRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Exige la contraseña actual antes de autorizar el borrado.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     *
     */
    public function rules(): array
    {
        return [
            'password' => $this->currentPasswordRules(),
        ];
    }
}
