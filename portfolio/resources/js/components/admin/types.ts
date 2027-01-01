export type Option = { value: string | number; label: string };
export type Field = {
    name: string;
    label: string;
    type: string;
    localized?: boolean;
    required?: boolean;
    help?: string;
    options?: Option[];
    source?: string;
    kind?: 'image' | 'document';
    fields?: Field[];
    item?: string;
    max?: number;
    min?: number;
    default?: unknown;
    showIf?: [string, string];
    group?: string;
};
export type Values = Record<string, any>;
export type Options = Record<string, Option[]>;
export type Errors = Record<string, string>;
export type MediaItem = {
    id: string;
    name: string;
    kind: 'image' | 'document';
    url: string;
    thumb: string | null;
    size: number;
    public: boolean;
    alt: { en?: string; fr?: string };
    caption: { en?: string; fr?: string };
    focus: string | null;
    cutout: boolean;
    mime: string;
    width: number | null;
    height: number | null;
    version: number;
};

export function emptyFor(field: Field): unknown {
    if (field.default !== undefined) return field.default;
    switch (field.type) {
        case 'boolean': return false;
        case 'select': return field.options?.[0]?.value ?? '';
        case 'media': case 'relation': return null;
        case 'mediaList': case 'relationList': case 'pillars': case 'list': return [];
        case 'number': return 0;
        default: return field.localized ? {} : '';
    }
}

export const emptyRecord = (fields: Field[]): Values => Object.fromEntries(fields.map((f) => [f.name, emptyFor(f)]));
