<?php

namespace Atlas\Plugins\Domain\Contracts;

/** Define el ciclo de carga y la configuración pública de un plugin de Atlas. */
interface PluginContract
{
    /** Describe la extensión para el listado de plugins. */
    public function metadata(): array;

    /** Inicializa el plugin una vez registrados sus servicios. */
    public function boot(): void;

    /** Registra las dependencias que necesita la extensión. */
    public function register(): void;

    /** Declara los permisos administrativos que usa el plugin. */
    public function permissions(): array;

    /** Describe las rutas que expone la extensión. */
    public function routes(): array;

    /** Declara las opciones configurables de la extensión. */
    public function settingsSchema(): array;
}
