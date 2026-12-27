<?php

namespace Atlas\Menus\Domain\Contracts;

/** Expone los menús del sitio como árboles de enlaces. */
interface MenuResolverContract
{
    /** Busca un menú por su ubicación en el tema. */
    public function resolve(string $location): array;

    /** Busca el menú seleccionado expresamente en la configuración de un módulo. */
    public function resolveById(int $id): array;
}
