<?php

namespace App\Concerns;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

/** Reúne las reglas para validar los datos del perfil de usuario. */
trait ProfileValidationRules
{
    /**
     * Compone las reglas de nombre y correo para una cuenta nueva o existente.
     *
     * @return array<string, array<int, ValidationRule|array<mixed>|string>>
     *
     */
    protected function profileRules(?int $userId = null): array
    {
        return [
            'name' => $this->nameRules(),
            'email' => $this->emailRules($userId),
        ];
    }

    /**
     * Limita el nombre a un texto que pueda guardarse en el perfil.
     *
     * @return array<int, ValidationRule|array<mixed>|string>
     *
     */
    protected function nameRules(): array
    {
        return ['required', 'string', 'max:255'];
    }

    /**
     * Valida el formato y la unicidad del correo excluyendo la cuenta que se edita.
     *
     * @return array<int, ValidationRule|array<mixed>|string>
     *
     */
    protected function emailRules(?int $userId = null): array
    {
        return [
            'required',
            'string',
            'email',
            'max:255',
            $userId === null
                ? Rule::unique(User::class)
                : Rule::unique(User::class)->ignore($userId),
        ];
    }
}
