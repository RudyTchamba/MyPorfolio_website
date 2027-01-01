/**
 * Every interaction the public site records. Part of the contract: the report answers with these ids, the
 * dashboard supplies the words. The server's list is app/Analytics/Events.php: keep the two in step.
 *
 * Only what a visitor does counts. Pointing at something, automatic slideshows, animations and things
 * merely coming into view are not interactions.
 */
export type CategoryKey = 'contact' | 'profiles' | 'outbound' | 'content' | 'cta' | 'documents' | 'navigation' | 'presentation';

export const CATEGORIES: Record<CategoryKey, string> = {
    contact: 'Contact', profiles: 'GitHub and LinkedIn', outbound: 'Project links', content: 'Opening work',
    cta: 'Calls to action', documents: 'Documents', navigation: 'Navigation', presentation: 'Display controls',
};

export type EventDef = {
    id: string;
    label: string;
    category: CategoryKey;
    /** A click shows an intention. `completed` means the server confirmed the result. */
    kind: 'click' | 'completed';
    /** A session with one of these counts towards the contact action rate. */
    contactAction?: boolean;
    /** Why the report may leave it out: nothing on the site can trigger it. Shown as "not measured". */
    missing?: string;
};

const click = (id: string, label: string, category: CategoryKey, more: Partial<EventDef> = {}): EventDef => ({ id, label, category, kind: 'click', ...more });

export const EVENTS: EventDef[] = [
    click('cta-touch', '“Get in touch” button', 'contact', { contactAction: true }),
    click('cta-closing', 'Closing invitation button', 'contact', { contactAction: true }),
    click('email-link', 'Email address link', 'contact', { contactAction: true, missing: 'No email address is shown on the site.' }),
    click('contact-start', 'Contact form started', 'contact'),
    { id: 'contact-sent', label: 'Contact form accepted', category: 'contact', kind: 'completed', contactAction: true },
    click('linkedin', 'LinkedIn link', 'profiles'),
    click('github', 'GitHub link', 'profiles'),
    click('profile-link', 'Other profile link', 'profiles'),
    click('source', 'Project source code link', 'outbound'),
    click('hackathon', 'Hackathon page link', 'outbound'),
    click('external-link', 'Other outside link', 'outbound'),
    click('project-open', 'Project opened from a list', 'content'),
    click('research-open', 'Research entry opened', 'content'),
    click('cta-work', '“See the work” button', 'cta'),
    click('cta-about', '“More about me” link', 'cta'),
    click('certificate', 'Certificate opened', 'documents'),
    click('cv-download', 'CV download', 'documents', { missing: 'No CV is published.' }),
    click('menu', 'Menu link', 'navigation'),
    click('nav-mode', 'Navigation layout switched', 'navigation'),
    click('theme', 'Theme changed', 'navigation'),
    click('language', 'Language changed', 'navigation'),
    click('pillar', 'Pillar chosen in the hero', 'presentation'),
    click('curtain', 'About photograph chosen', 'presentation'),
    click('slides-pause', 'Slideshow paused or resumed', 'presentation'),
    click('covers-pause', 'Project animations paused or resumed', 'presentation'),
];

export const eventDef = (id: string) => EVENTS.find((e) => e.id === id);
