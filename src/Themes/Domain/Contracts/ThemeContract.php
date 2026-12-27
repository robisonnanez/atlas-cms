<?php

namespace Atlas\Themes\Domain\Contracts;

/** Especifica cómo un tema expone configuración, vistas y hooks al CMS. */
interface ThemeContract
{
    /** Entrega los datos del tema que se muestran al administrarlo. */
    public function metadata(): array;

    /** Ejecuta la inicialización del tema. */
    public function boot(): void;

    /** Vincula los callbacks del tema con los puntos de extensión del CMS. */
    public function registerHooks(): void;

    /** Renderiza una vista del tema con los datos de la página. */
    public function renderView(string $view, array $data = []): string;

    /** Describe las opciones que puede editar un administrador. */
    public function settingsSchema(): array;
}
