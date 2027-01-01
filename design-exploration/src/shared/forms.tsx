import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Errors = Partial<Record<'name' | 'email' | 'message', string>>;

/** Real validation and states; nothing is sent from a prototype. */
export function useContactForm() {
    const [values, setValues] = useState({ name: '', email: '', message: '' });
    const [errors, setErrors] = useState<Errors>({});
    const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
    const set = (key: keyof typeof values) => (e: { target: { value: string } }) => {
        setValues((v) => ({ ...v, [key]: e.target.value }));
        setErrors((x) => ({ ...x, [key]: undefined }));
        setState('idle');
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        const next: Errors = {};
        if (!values.name.trim()) next.name = 'Please tell me your name.';
        if (!/^\S+@\S+\.\S+$/.test(values.email)) next.email = 'This does not look like an email address.';
        if (values.message.trim().length < 10) next.message = 'A few more words, please (at least 10 characters).';
        setErrors(next);
        if (Object.keys(next).length) return;
        setState('sending');
        setTimeout(() => setState('sent'), 900);
    };
    return { values, errors, state, set, submit };
}

export function Field({ label, name, type = 'text', rows, form }: { label: string; name: 'name' | 'email' | 'message'; type?: string; rows?: number; form: ReturnType<typeof useContactForm> }) {
    const error = form.errors[name];
    const props = { id: `f-${name}`, value: form.values[name], onChange: form.set(name), 'aria-invalid': !!error, 'aria-describedby': error ? `e-${name}` : undefined, placeholder: ' ' };
    return (
        <div className={`field field-${name}`} data-flip="move">
            {rows ? <textarea rows={rows} {...props} /> : <input type={type} {...props} />}
            <label htmlFor={`f-${name}`}>{label}</label>
            <AnimatePresence>
                {error ? <motion.p className="field-error" id={`e-${name}`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{error}</motion.p> : null}
            </AnimatePresence>
        </div>
    );
}

export function SendButton({ state, label = 'Send message' }: { state: 'idle' | 'sending' | 'sent'; label?: string }) {
    return (
        <div className="send" data-flip="move">
            <motion.button type="submit" className="btn-primary" disabled={state === 'sending'} whileTap={{ scale: 0.97 }}>
                {state === 'sending' ? <Loader2 size={18} className="spin" aria-hidden /> : state === 'sent' ? <Check size={18} aria-hidden /> : <ArrowUpRight size={18} aria-hidden />}
                {state === 'sending' ? 'Sending…' : state === 'sent' ? 'Sent' : label}
            </motion.button>
            <p role="status">{state === 'sent' ? 'Prototype: nothing was actually sent.' : ''}</p>
        </div>
    );
}
