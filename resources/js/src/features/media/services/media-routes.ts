const mediaPath = '/admin/media';
const directoriesPath = `${mediaPath}/directories`;

export const mediaRoutes = {
    upload: mediaPath,
    createDirectory: directoriesPath,
    /** Construye la ruta de edición o borrado de un archivo. */
    file: (id: number) => `${mediaPath}/${id}`,
    /** Construye la ruta del directorio de medios seleccionado. */
    directory: (id: number) => `${directoriesPath}/${id}`,
};
