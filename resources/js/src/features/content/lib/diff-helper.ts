export type DiffPart = {
    type: 'added' | 'removed' | 'unchanged';
    value: string;
};

/**
 * Compara palabras mediante la subsecuencia común más larga y conserva los espacios.
 */
export function diffWords(oldStr: string = '', newStr: string = ''): DiffPart[] {
    if (!oldStr && !newStr) return [];
    if (!oldStr) return [{ type: 'added', value: newStr }];
    if (!newStr) return [{ type: 'removed', value: oldStr }];
    if (oldStr === newStr) return [{ type: 'unchanged', value: oldStr }];

    // Separa las palabras conservando los espacios del original.
    const oldTokens = oldStr.split(/(\s+)/);
    const newTokens = newStr.split(/(\s+)/);

    const m = oldTokens.length;
    const n = newTokens.length;

    // Tabla de longitudes de las subsecuencias comunes.
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            if (oldTokens[i] === newTokens[j]) {
                dp[i + 1][j + 1] = dp[i][j] + 1;
            } else {
                dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
        }
    }

    // Recorre la tabla hacia atrás para reconstruir las diferencias.
    const result: DiffPart[] = [];
    let i = m;
    let j = n;

    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && oldTokens[i - 1] === newTokens[j - 1]) {
            result.unshift({ type: 'unchanged', value: oldTokens[i - 1] });
            i--;
            j--;
        } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
            result.unshift({ type: 'added', value: newTokens[j - 1] });
            j--;
        } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
            result.unshift({ type: 'removed', value: oldTokens[i - 1] });
            i--;
        }
    }

    // Agrupa cambios contiguos del mismo tipo para facilitar la lectura del resultado.
    const merged: DiffPart[] = [];
    for (const part of result) {
        if (merged.length > 0 && merged[merged.length - 1].type === part.type) {
            merged[merged.length - 1].value += part.value;
        } else {
            merged.push({ ...part });
        }
    }

    return merged;
}

/**
 * Retira las etiquetas HTML para comparar el contenido como texto.
 */
export function stripHtml(html: string = ''): string {
    return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
