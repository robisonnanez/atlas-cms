<?php

namespace Atlas\Content\Domain\Contracts;

/** Define la conversión de bloques editoriales a un fragmento HTML. */
interface ContentRendererContract
{
    /** Renderiza los bloques en el orden en que se guardaron. */
    public function render(array $blocks): string;
}
