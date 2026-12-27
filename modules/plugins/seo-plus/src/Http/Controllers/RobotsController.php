<?php

namespace Modules\Plugins\SeoPlus\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Response;

/** Expone las instrucciones de rastreo proporcionadas por SEO Plus. */
class RobotsController extends Controller
{
    /** Devuelve robots.txt con las restricciones del sitio y la dirección del sitemap. */
    public function index(): Response
    {
        $baseUrl = rtrim(config('app.url', url('/')), '/');

        $content = "User-agent: *\n";
        $content .= "Allow: /\n";
        $content .= "Disallow: /admin/\n";
        $content .= "Disallow: /install/\n";
        $content .= "Disallow: /api/\n\n";
        $content .= "Sitemap: {$baseUrl}/sitemap.xml\n";

        return response($content, 200, [
            'Content-Type' => 'text/plain; charset=utf-8',
        ]);
    }
}
