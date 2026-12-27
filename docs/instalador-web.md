# Instalador web de Atlas CMS

El asistente está disponible en /install cuando el operador habilita la configuración inicial. Funciona como sitio web en cualquier navegador compatible con Atlas y se puede añadir como aplicación desde Chromium si se cumplen los requisitos del navegador.

## Preparar una instancia

1. Despliega el paquete con dependencias PHP, los recursos compilados de Vite y la raíz web apuntando al directorio public. Prepara los directorios privados de storage y bootstrap/cache con permisos de escritura para el proceso de PHP.
2. Configura APP_KEY y APP_URL. Mantén APP_DEBUG=false en el entorno que recibe tráfico y sirve el asistente por HTTPS. El acceso HTTP se admite únicamente en loopback para entornos local y testing.
3. Crea una base vacía de MySQL o MariaDB y un usuario dedicado. Otorga directamente SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP y REFERENCES sobre la base. Conserva los permisos de esquema para las actualizaciones o usa una cuenta de migraciones separada en el procedimiento de operación. La comprobación del asistente reconoce permisos directos, incluidos los concedidos sobre todas las bases.
4. Configura ATLAS_INSTALL_KEY con un valor aleatorio de al menos 32 caracteres. Entrégalo al operador por el canal habitual de secretos. El valor puede generarse con el generador aleatorio de PHP y no debe incluirse en enlaces.
5. Abre /install, introduce la clave y completa requisitos, conexión y datos iniciales. Comprueba que puedes iniciar sesión y abrir /dashboard. Retira ATLAS_INSTALL_KEY de la configuración del proceso y vuelve a generar la caché de configuración si se usa.

La configuración de conexión se cifra con APP_KEY y se guarda en storage/app/private/atlas-database.enc. Respáldala junto con la clave y la base de datos. El archivo se carga también en procesos CLI. Si el usuario actual del motor requiere permisos sutilmente distintos por política de infraestructura, valida su configuración con una instancia de ensayo antes de abrir el asistente.

## Recuperar una instalación interrumpida

Si falla una comprobación antes de confirmar, corrige la conexión desde el formulario. Si ya se inició la creación del esquema, vuelve a usar la misma conexión. Atlas conserva la reserva y Laravel conserva el registro de migraciones completadas. Para un fallo de DDL a mitad de una misma migración, inspecciona el estado del esquema y recupera la base vacía desde un respaldo antes de reintentar. Las migraciones de MySQL y MariaDB pueden dejar cambios aplicados antes de que Laravel registre el final de un archivo.

Si se agota el tiempo de espera del navegador, vuelve a abrir /install para consultar el estado antes de repetir la confirmación. El servidor puede seguir aplicando migraciones después de que el cliente se desconecte.

El asistente rechaza bases que ya contienen tablas antes de reservarlas. Si el CMS ya tiene usuarios en la conexión activa, el instalador queda cerrado aunque se pierda el marcador local. En una instalación que ya existe, aplica la migración de contraseñas mediante el procedimiento habitual de actualización, revisa la retención de copias e historial, y coordina con el equipo de operaciones la rotación que corresponda. Retirar la columna no recupera sus valores al revertir la migración.

## PWA

El manifest y el service worker se limitan a /install/. El aviso de desconexión es un recurso estático. Las peticiones dinámicas y los formularios se procesan en el servidor. Si se perdió la conexión en un paso, vuelve a la página de inicio del asistente y consulta el estado actual. El navegador sale del asistente al pasar al inicio de sesión y retira el registro del service worker de instalación.

