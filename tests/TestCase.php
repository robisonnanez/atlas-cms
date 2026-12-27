<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Fortify\Features;

/** Proporciona la base común para las pruebas de aplicación de Atlas. */
abstract class TestCase extends BaseTestCase
{
    /** Omite el escenario cuando la función de Fortify que prueba está desactivada. */
    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }
}
