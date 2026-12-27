# Apariencia del panel de AtlasCMS

AtlasCMS usa Laravel e Inertia para servir páginas React. Las vistas del panel se organizan por funcionalidad en `resources/js/src/features`. El servidor de prueba usa el layout Atlantis. El arranque también admite el layout Laravel con barra lateral y una variante con navegación horizontal. Tailwind 4 define las utilidades. Radix/shadcn aporta los menús y controles compartidos, PrimeReact las tablas y muchos formularios, Sonner las notificaciones, FullCalendar el calendario y Atlas Forge el editor.

La implementación anterior aplicaba una clase a partir de una cookie o de un valor en `localStorage`. Atlantis todavía usaba colores oscuros fijos, PrimeReact cargaba siempre la variante clara y las preferencias se editaban desde Ajustes. Se conservaron el hook existente de apariencia y las primitivas del menú.

## Comportamiento

- El selector aparece en el encabezado y en el acceso. Su icono indica la preferencia. El menú marca la opción activa y se puede manejar con Enter, flechas y Escape.
- `useAppearance` suscribe a React mediante `useSyncExternalStore`. El almacén publica la preferencia y el tema efectivo. Los consumidores incluyen el selector, Ajustes, Sonner y el modal de doble factor.
- La clave `atlascms.theme` acepta `light`, `dark` y `system`. En la primera lectura se migra la clave local anterior `appearance` cuando procede. Un valor inválido equivale a Sistema. Si el navegador bloquea el almacenamiento, el selector sigue funcionando durante la visita.
- El evento `storage` sincroniza pestañas del mismo origen. La consulta `prefers-color-scheme` actualiza el tema efectivo cuando la preferencia es Sistema. El almacén se inicializa una vez por documento y libera los listeners al reemplazar el módulo durante el desarrollo.
- Blade establece `data-atlas-theme` antes de cargar React. Vite empaqueta las dos hojas Lara de PrimeReact y el arranque mantiene una sola activa. La navegación de Inertia retira el atributo al entrar a una página pública y lo restaura al volver al panel. Los portales de PrimeReact y Radix heredan la apariencia de la raíz del documento.
- Los tokens centralizan superficies, texto, bordes, foco, sombras y estados en `app/appearance/theme.css`. Usa las utilidades semánticas como `bg-card`, `text-muted-foreground` y `border-input` para nuevas vistas del panel. Los colores de marca de ilustraciones y los colores configurados para el sitio se conservan.

## Validación reproducible

Ejecuta `npm run build`, `npm run types:check` y `php vendor/bin/pest --compact` en una copia con las dependencias ya instaladas. Pest usa SQLite en memoria según `phpunit.xml`. La prueba de navegador requiere una instalación aislada con datos sintéticos, un usuario de prueba con acceso al panel y Chromium o Edge. Se probó el arranque con `VITE_UI_THEME=atlantis`.

Ejecuta `node tests/Browser/appearance.mjs` con `ATLAS_THEME_BASE_URL`, `ATLAS_THEME_TEST_EMAIL` y `ATLAS_THEME_TEST_PASSWORD`. Si Playwright está instalado fuera del repositorio, indica su ruta absoluta en `ATLAS_PLAYWRIGHT_MODULE`. Para usar Edge indica `ATLAS_BROWSER_CHANNEL=msedge`. La variable `ATLAS_THEME_EVIDENCE` permite elegir el directorio de capturas.

Se verificaron en Edge el acceso, el dashboard, páginas, el editor, medios, los ajustes de cuenta y la configuración del sitio. Las pruebas cubren la selección con teclado, el foco, el tooltip, el arranque antes de React, la sincronización entre pestañas, la persistencia tras recarga y cierre de sesión, y el aislamiento del sitio público. Se probaron anchos de 360, 768 y 1440 píxeles.

El texto y los enlaces principales de los tokens superan 4.5:1 sobre sus superficies de referencia. El indicador de foco supera 3:1. Queda pendiente una auditoría WCAG 2.2 AA de todos los estados y módulos. ECharts figura entre las dependencias, pero no se encontró un gráfico activo en el dashboard revisado.
