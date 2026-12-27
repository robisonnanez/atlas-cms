<?php

use Atlas\Content\Application\ContentRenderer;

it('provides accessible editorial alternatives for a decorative image and an embedded video', function () {
    $html = app(ContentRenderer::class)->render([
        ['type' => 'image', 'data' => ['url' => '/fixture.svg', 'alt' => 'Previous description', 'decorative' => true, 'caption' => 'Nota editorial']],
        ['type' => 'video', 'data' => ['url' => 'https://example.test/video', 'title' => 'Demostración del editor', 'transcript_url' => '/transcripcion']],
    ]);

    expect($html)
        ->toContain('alt=""', '<figcaption>Nota editorial</figcaption>', 'title="Demostración del editor"', 'href="/transcripcion"')
        ->not->toContain('Previous description');
});
