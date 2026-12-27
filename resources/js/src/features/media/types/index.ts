export type DirectoryRecord = {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    media_count?: number;
};

export type MediaRecord = {
    id: number;
    filename: string;
    mime_type: string;
    size?: number | null;
    title?: string | null;
    alt_text?: string | null;
    directory_id?: number | null;
    directory?: DirectoryRecord | null;
    metadata?: { url?: string; directory?: string };
    preview_url?: string | null;
};
