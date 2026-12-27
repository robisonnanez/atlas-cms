<?php

namespace App\Http\Requests\Settings;

use App\Concerns\ProfileValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/** Valida los datos editables del perfil. */
class ProfileUpdateRequest extends FormRequest
{
    use ProfileValidationRules;

    /**
     * Aplica la validación de nombre y correo con exclusión del usuario actual.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     *
     */
    public function rules(): array
    {
        return $this->profileRules($this->user()->id);
    }
}
