# Auditoría de accesibilidad de AtlasCMS

## Alcance y entorno

La auditoría cubre el panel Atlantis y los flujos de acceso, recuperación, confirmación de contraseña, edición de contenido y ajustes. La copia de QA usa SQLite y una cuenta sintética. Incluye los plugins Atlas Forge, OAuth y formulario de contacto. El diseño de los sitios públicos se configura por separado.

## PrimeReact y Tailwind

AtlasCMS usa PrimeReact 10.9.7 en modo styled con Lara y Tailwind 4. Las hojas Lara se cargan según el tema efectivo. La declaración de capas debe aparecer antes de las hojas de tema para que Preflight quede por debajo de PrimeReact. Los ajustes del panel se aplican en `app/appearance/prime-components.css` y las utilidades de Tailwind pueden seguir ajustando vistas concretas.

Se normalizaron superficies, cabeceras y bordes de tablas, filas seleccionadas, paginación, controles de formulario, variantes de botones, interruptores, menús, diálogos y etiquetas de estado. Las tablas que necesitan más ancho tienen un área desplazable con foco y nombre accesible. Los portales toman los tokens del documento.

En PrimeReact 10, los dropdowns incluyen un selector interno para el formulario y un indicador visual adicional. Pass Through conserva el control de teclado y retira del árbol accesible la duplicación decorativa. Los interruptores exponen un único control de tipo switch. Las vistas asignan nombres a las acciones de icono, vinculan los campos con sus etiquetas y anuncian errores de validación en páginas y entradas.

## Reproducción

- Ejecuta `npm run types:check`, `npm run build` y `php vendor/bin/pest --compact` con las dependencias del proyecto.
- Para la auditoría de navegador, usa Playwright Core y axe-core como herramientas externas. Define `ATLAS_AUDIT_URL`, `ATLAS_THEME_TEST_EMAIL` y `ATLAS_THEME_TEST_PASSWORD` para una instalación desechable. `ATLAS_PLAYWRIGHT_MODULE` y `ATLAS_AXE_PATH` permiten indicar rutas externas. Usa `ATLAS_BROWSER_CHANNEL=msedge` y `ATLAS_VERIFY_KEYBOARD=1` para reproducir las comprobaciones de foco y el envío inválido.
- Ejecuta `node tests/Browser/wcag-audit.mjs evidencia`. Para los pasos del instalador, configura `ATLAS_INSTALLER_AUDIT_URL` y ejecuta `node tests/Browser/wcag-installer.mjs evidencia` antes de crear su marca de instalación.

## Interpretación de resultados

Las reglas automáticas se ejecutan para WCAG 2.0, 2.1 y 2.2 A y AA. Cada registro conserva la ruta, el modo, el ancho, los hallazgos y las verificaciones que axe dejó para revisión humana. Se complementan con comprobaciones de foco, reflujo, navegación y contraste de los componentes. La conformidad de procesos completos y contenido editorial requiere evaluación manual y pruebas con tecnología de asistencia.

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Instalación de PrimeReact 10](https://v10.primereact.org/installation/) · [PrimeReact y Tailwind](https://v10.primereact.org/tailwind/)
