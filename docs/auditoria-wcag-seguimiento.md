# Seguimiento de accesibilidad de AtlasCMS

## Alcance

Se revisaron las páginas y entradas públicas disponibles, navegación, búsqueda, taxonomías, portafolio y formulario de contacto. La cuenta de QA y el cliente OAuth ficticio se usaron únicamente en una copia aislada con SQLite.

## Lectores de pantalla

El recorrido con NVDA portátil 2026.3.3 y Edge comprueba el anuncio del aviso de retorno OAuth, la lectura del campo Correo y el estado expandido de los detalles de proyectos. El registro de voz se conserva como texto. El visor usa una copia portátil con síntesis silenciosa para evitar audio durante la prueba.

## OAuth

Ambas vistas de acceso muestran el enlace al proveedor cuando está habilitado y anuncian el mensaje de retorno con el foco. AtlasCMS conserva el acceso por correo y contraseña como alternativa. Las pruebas cubren cancelación, interrupción, caída del proveedor, alternativa cuando el proveedor está deshabilitado y retorno al dashboard mediante un doble de Socialite.

La autorización y el consentimiento en la interfaz real de Google requieren un cliente configurado y una cuenta de QA autorizada. Google está deshabilitado en servidor-prueba y no hay un cliente de pruebas disponible.

## Publicación

Se corrigió el contraste de colores editoriales, se añadieron nombres y foco visible a los controles y se repararon enlaces de categorías en el sitemap. Los detalles técnicos de Proyectos usan controles nativos expandibles. Contacto usa el endpoint activo y anuncia el resultado real del envío. El portafolio enlaza a ese formulario desde su sección de contacto.

El editor dispone de texto alternativo, marca de imagen decorativa, pie de imagen, título de vídeo y transcripción. Los medios externos conservan la responsabilidad editorial sobre el significado de esas alternativas, los subtítulos y la audiodescripción.

## Reproducción

- Ejecuta `php vendor/bin/pest --compact`, `npm run types:check` y `npm run build`.
- Ejecuta `node tests/Browser/wcag-public.mjs evidencia-publica` con Playwright Core y axe-core instalados como herramientas de QA. Configura `ATLAS_PUBLIC_URL`, `ATLAS_PUBLIC_PATHS`, `ATLAS_BROWSER_CHANNEL`, `ATLAS_PLAYWRIGHT_MODULE` y `ATLAS_AXE_PATH` si procede.
- Ejecuta `node tests/Browser/wcag-external-flows.mjs evidencia-flujos` únicamente contra una copia de QA en `ATLAS_AUDIT_URL` con el cliente ficticio indicado por la prueba. El formulario de contacto escribe un mensaje sintético y requiere SQLite aislado.

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Guía de NVDA](https://download.nvaccess.org/releases/stable/documentation/en/userGuide.html) · [Configuración de OAuth de Google](https://developers.google.com/identity/protocols/oauth2/web-server)

## Revisión manual del 27 de diciembre de 2026

- Se corrigió el contraste de la superficie en modo oscuro en el blog y las páginas editoriales. Se revisaron la portada, publicaciones, contacto, navegación por categorías y etiquetas, búsqueda y portafolio a 320 y 1440 px.
- Los enlaces dentro del texto y los títulos de artículos enlazados se distinguen mediante subrayado permanente. Se comprobó la navegación con Tab y el indicador de foco en claro y oscuro.
- Se inspeccionaron el DOM y los registros de cinco páginas y cuatro entradas publicadas. No había reproductores externos ni medios sincronizados en la muestra. Para futuras publicaciones con audio sincronizado, valida los subtítulos en el reproductor y comprueba la sincronización, el diálogo y los sonidos relevantes.
- El error MySQL 2002 ocurrió a las 10:13:03, tras el arranque de Apache a las 10:11:11 y antes de que MySQL abriera su puerto a las 10:13:07. Después de que MySQL quedó listo, la portada, el blog, Contacto y el acceso devolvieron HTTP 200. Horas locales UTC−05:00.

[Contraste mínimo](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) · [Subtítulos](https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html)

## Verificación del arranque tras reiniciar

27 de diciembre de 2026 · `servidor-prueba`

Se instaló `/etc/systemd/system/apache2.service.d/atlas-cms-mysql.conf` con `Requires=mysql.service` y `After=mysql.service`. MySQL usa `Type=notify` y señala a systemd cuándo está listo. Apache es compartido por otros sitios del entorno de pruebas, que quedan sujetos al mismo orden. [Documentación de systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html)

Se apagó Ubuntu de forma ordenada, se confirmó el estado `Stopped` en WSL y se volvió a iniciar la distribución. En las primeras 93 sondas Apache permaneció inactivo mientras MySQL arrancaba. Ninguna recibió respuesta HTTP.

| Hora local (UTC−05:00) | Evidencia |
| --- | --- |
| 10:45:03 | Comienza el arranque de MySQL. |
| 10:46:50 | MySQL queda activo y systemd permite iniciar Apache. |
| 10:47:01 | Apache queda activo. |
| 10:47:59 | Primera respuesta HTTP 200 observada. La respuesta contiene la portada de AtlasCMS. |

Los tiempos monotónicos de systemd sitúan el proceso principal de Apache 11,333 segundos después de la señal de disponibilidad de MySQL. Varias sondas de cuatro segundos expiraron durante la primera carga de la aplicación. Se registraron **cero errores SQLSTATE 2002** en Laravel desde el nuevo arranque hasta completar la comprobación.

WSL puede cerrar Ubuntu cuando termina su última sesión aunque systemd tenga servicios activos. Se dejó una sesión WSL en segundo plano durante la sesión de Windows para mantener el entorno disponible. Con esa sesión activa, la portada volvió a devolver HTTP 200 a las 10:54:46, con cero errores 2002 en el registro de Laravel desde el arranque. El orden de arranque de Apache y MySQL queda guardado en Ubuntu. [Segunda comprobación](evidencias/portada-atlas-cms-2026-12-27.log) · [Comportamiento de WSL con systemd](https://devblogs.microsoft.com/commandline/systemd-support-is-now-available-in-wsl/)

[Registro de sondas y journal](evidencias/arranque-atlas-cms-2026-12-27.log)
