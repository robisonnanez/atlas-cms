<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Devuelve la respuesta de mantenimiento cuando existe el archivo correspondiente.
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Carga el autoloader de las clases de Laravel y Atlas.
require __DIR__.'/../vendor/autoload.php';

// Inicializa Laravel antes de entregar la solicitud HTTP capturada.
/** @var Application $app */
$app = require_once __DIR__.'/../bootstrap/app.php';

$app->handleRequest(Request::capture());
