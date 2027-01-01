import { useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { consentPayload } from '../../analytics/tracker';
import { useI18n } from '../../lib/i18n';
import { Words } from '../../site/ui';
import type { Heading, SharedProps } from '../../types';

type Name = 'name' | 'email' | 'message';

export default function Contact({ heading, intro, formOpen }: Heading & { formOpen: boolean }) {
    const { t } = useI18n();
    const { site, flash } = usePage<SharedProps>().props;
    const form = useForm({ name: '', email: '', message: '', website: '' });
    const errors = form.errors as Record<string, string>;
    const sent = !!flash.sent && !form.isDirty && !form.processing;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        // The server validates again; this only saves a round trip for the obvious cases.
        form.clearErrors();
        const found: Partial<Record<Name, string>> = {};
        if (!form.data.name.trim()) found.name = t('needName');
        if (!/^\S+@\S+\.\S+$/.test(form.data.email)) found.email = t('needEmail');
        if (form.data.message.trim().length < 10) found.message = t('needMessage');
        if (Object.keys(found).length) {
            form.setError(found as never);
            return;
        }
        // Null unless the visitor agreed to be counted.
        form.transform((data) => ({ ...data, _analytics: consentPayload() }));
        form.post(`${site.locale === 'fr' ? '/fr' : ''}/contact`, { preserveScroll: true, onSuccess: (page) => { if ((page.props as unknown as SharedProps).flash.sent) form.reset(); } });
    };

    const field = (name: Name, label: string, options: { type?: string; rows?: number; autoComplete?: string; max: number }) => {
        const error = errors[name];
        const props = {
            id: `f-${name}`, name, value: form.data[name], maxLength: options.max, placeholder: ' ', autoComplete: options.autoComplete,
            onChange: (e: { target: { value: string } }) => { form.setData(name, e.target.value); form.clearErrors(name); },
            'aria-invalid': !!error, 'aria-describedby': error ? `e-${name}` : undefined,
        };
        return (
            <div className={`field field-${name}`} data-flip="move">
                {options.rows ? <textarea rows={options.rows} {...props} /> : <input type={options.type ?? 'text'} {...props} />}
                <label htmlFor={`f-${name}`}>{label}</label>
                <AnimatePresence>
                    {error ? <motion.p className="field-error" id={`e-${name}`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{error}</motion.p> : null}
                </AnimatePresence>
            </div>
        );
    };

    return (
        <section className="a-contact wrap" data-anchor>
            <div>
                <h1><Words text={heading} /></h1>
                {intro ? <p data-flip="move">{intro}</p> : null}
                <ul data-flip="move">
                    {site.socials.map((link) => <li key={link.url}><a href={link.url} target="_blank" rel="noreferrer me">{link.label} <ArrowUpRight size={15} aria-hidden /></a></li>)}
                    {site.email ? <li><a href={`mailto:${site.email}`}>{site.email}</a></li> : null}
                    {site.documents.map((doc) => <li key={doc.url}><a data-track={doc.purpose === 'cv' ? 'cv-download' : undefined} href={doc.url} target="_blank" rel="noreferrer">{doc.title} <ArrowUpRight size={15} aria-hidden /></a></li>)}
                    {site.location ? <li>{site.location}</li> : null}
                </ul>
            </div>
            {!formOpen ? <p data-flip="move">{t('formClosed')}</p> : (
                <form onSubmit={submit} noValidate data-track-start>
                    {field('name', t('yourName'), { autoComplete: 'name', max: 80 })}
                    {field('email', t('emailAddress'), { type: 'email', autoComplete: 'email', max: 160 })}
                    {field('message', t('yourMessage'), { rows: 5, max: 4000 })}
                    {/* A field people never see; a filled one is a bot. */}
                    <div className="trap" aria-hidden="true">
                        <label htmlFor="website">Website</label>
                        <input id="website" tabIndex={-1} autoComplete="off" value={form.data.website} onChange={(e) => form.setData('website', e.target.value)} />
                    </div>
                    <div className="send" data-flip="move">
                        <motion.button type="submit" className="btn-primary" disabled={form.processing} whileTap={{ scale: 0.97 }}>
                            {form.processing ? <Loader2 size={18} className="spin" aria-hidden /> : sent ? <Check size={18} aria-hidden /> : <ArrowUpRight size={18} aria-hidden />}
                            {form.processing ? t('sending') : sent ? t('sentShort') : t('send')}
                        </motion.button>
                        <p role="status">{errors.form ? <span className="field-error">{t('rate')}</span> : sent ? t('sent') : ''}</p>
                    </div>
                </form>
            )}
        </section>
    );
}
