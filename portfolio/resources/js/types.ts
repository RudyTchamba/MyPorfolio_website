/* The contracts of the public pages, as App\\Services\\PublicContent returns them (docs/data-contracts.md). */
export type NavMode = 'horizontal' | 'vertical';
export type ThemeChoice = 'light' | 'dark' | 'system';
export type Pillar = 'software' | 'data' | 'research';
export type Image = { src: string; srcset: string; width: number; height: number; alt: string; caption: string; focus: string; cut: boolean };
export type Link = { label: string; url: string };
export type NavLink = Link & { key: string; external: boolean };

export type Site = {
    name: string;
    person: string;
    mark: string;
    locale: 'en' | 'fr';
    alternate: string | null;
    origin: string;
    path: string;
    home: string;
    nav: (NavLink & { children: NavLink[] })[];
    footer: NavLink[];
    copyright: string;
    socials: (Link & { kind: string })[];
    email: string | null;
    location: string;
    photo: Image | null;
    documents: { title: string; purpose: string; url: string }[];
    privacyUrl: string | null;
    preview: boolean;
};

export type SharedProps = {
    navMode: NavMode;
    theme: ThemeChoice;
    flash: { status: string | null; sent: boolean | null };
    site: Site;
    untranslated: boolean;
    desk: { unread: number } | null;
    meta?: { title: string; description: string; image: string | null };
    errors: Record<string, string>;
};

export type Tool = { name: string; logos: string[]; glyph: string | null; description: string; url: string | null };
export type Section = { key: string; html: string };
export type Seo = { title: string; description: string };
export type Heading = { heading: string; intro: string; seo: Seo };

export type Project = {
    slug: string;
    url: string;
    title: string;
    summary: string;
    typeLabel: string;
    period: string;
    status: string;
    featured: boolean;
    pillars: Pillar[];
    tools: Tool[];
    cover: Image | null;
    mark: string;
    illustration: string | null;
    steps: string[];
};

export type ProjectDetail = Project & {
    highlights: string[];
    sections: Section[];
    collaborators: { name: string; role: string }[];
    gallery: Image[];
    links: Link[];
};

export type PillarInfo = {
    key: Pillar;
    number: string;
    title: string;
    short: string;
    summary: string;
    verbs: string;
    photo: Image | null;
    feature: { kind: 'text' | 'project' | 'skills'; label: string; note: string; text: string; url: string | null; tools: Tool[] };
};

export type Closing = { title: string; button: string; url: string | null; secondary: Link | null; note: string };

export type Output = {
    type: string;
    typeLabel: string;
    title: string;
    authors: string | null;
    venue: string | null;
    date: string;
    note: string;
    abstract: string;
    doi: string | null;
    url: string | null;
    urlLabel: string;
    researchSlug: string | null;
    organisationSlug: string | null;
    from: { title: string; url: string } | null;
};

export type OrganisationRef = { slug: string; url: string; name: string; kind: string; relation: string };
export type Organisation = OrganisationRef & {
    id: number;
    affiliated: boolean;
    longName: string | null;
    note: string;
    lead: string | null;
    link: string | null;
    linkLabel: string;
    partners: string[];
    parent: OrganisationRef | null;
    researchCount: number;
};

export type Research = {
    slug: string;
    url: string;
    title: string;
    titleLang: string | null;
    gloss: string | null;
    shortTitle: string;
    summary: string;
    nature: string;
    status: string;
    statusLabel: string;
    period: string;
    pillars: Pillar[];
    figure: string | null;
    image: Image | null;
    context: string;
    objective: string;
    questions: string[];
    contributions: string[];
    activities: string[];
    methods: string[];
    sections: Section[];
    where: OrganisationRef[];
    people: { name: string; role: string; url: string | null }[];
    tools: Tool[];
    links: Link[];
    related: Link[];
    outputs: Output[];
};

export type Certification = {
    slug: string;
    url: string;
    href: string;
    name: string;
    title: string;
    issuer: string | null;
    kind: string;
    issued: string;
    expires: string;
    credentialId: string | null;
    verificationUrl: string | null;
    topic: string;
    description: string;
    outcomes: string;
    image: Image | null;
    documentUrl: string | null;
    tools: Tool[];
};

export type Job = {
    id: number;
    org: string;
    role: string;
    type: string;
    place: string | null;
    start: string | null;
    end: string | null;
    current: boolean;
    period: string;
    summary: string;
    points: string[];
    html: string;
    tools: Tool[];
    images: Image[];
    related: Link[];
    link: string | null;
};

export type Degree = {
    id: number;
    degree: string;
    field: string;
    institution: string;
    location: string | null;
    start: string | null;
    end: string | null;
    ongoing: boolean;
    period: string;
    html: string;
    researchUrl: string | null;
};

export type PathData = { experience: { url: string | null; items: Job[] }; education: { url: string | null; items: Degree[] } };

export type Achievement = {
    id: number;
    title: string;
    kind: string;
    rank: number | null;
    scope: string;
    date: string;
    detail: string;
    issuer: string | null;
    links: Link[];
    image: Image | null;
    pillars: Pillar[];
};

export type Involvement = { id: number; role: string; what: string; period: string; url: string | null };
export type StoryChapter = { id: number; title: string; html: string; photo: Image | null };
export type ToolGroup = { group: string; pillar: Pillar | null; items: Tool[] };

export type HomeData = {
    sections: string[];
    hero: {
        name: string;
        first: string;
        last: string;
        line: string;
        availability: string;
        actions: { kind: 'primary' | 'secondary' | 'tertiary'; label: string; url: string; external: boolean }[];
        pillars: PillarInfo[];
    };
    work: { title: string; url: string | null; items: Project[] };
    about: { title: string; text: string; photo: Image | null; url: string | null };
    path: PathData;
    research: { label: string; title: string; url: string | null; items: Research[] };
    results: { title: string; url: string | null; items: Achievement[] };
    certifications: { title: string; text: string; url: string | null; items: Certification[] };
    cta: Closing;
};

export type AboutData = Heading & {
    summary: string;
    biography: string;
    gallery: Image[];
    pillars: PillarInfo[];
    how: { title: string; strengths: string; motto: string; availability: string; languages: string; softSkills: string[] };
    story: { title: string; motto: string; chapters: StoryChapter[] };
    path: PathData;
    community: { title: string; items: Involvement[] };
    cta: Closing;
};

// Blocks arrive already localised; each type uses its own keys.
export type Block = { id: string; type: string; tone: 'plain' | 'quiet' | 'ink'; hideOnMobile: boolean } & Record<string, any>;
