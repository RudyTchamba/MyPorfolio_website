import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Monitor, Moon, PanelLeft, PanelTop, Sun } from 'lucide-react';
import { Fragment, useCallback, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { morph } from './morph';
import { useTheme, type ThemeChoice } from './theme';

export type NavMode = 'horizontal' | 'vertical';

/** One attribute on <html> decides the mode. The engine measures, flips it, and animates the difference. */
export function useNavMode() {
    const [mode, setMode] = useState<NavMode>(() => (document.documentElement.dataset.nav as NavMode) || 'horizontal');
    const toggle = useCallback(() => {
        const next: NavMode = mode === 'vertical' ? 'horizontal' : 'vertical';
        localStorage.setItem('dx-nav', next);
        morph(() => {
            flushSync(() => setMode(next));
            document.documentElement.dataset.nav = next;
        });
    }, [mode]);
    return { mode, toggle };
}

export function ModeSwitch({ mode, toggle, className = '' }: { mode: NavMode; toggle: () => void; className?: string }) {
    const vertical = mode === 'vertical';
    return (
        <button type="button" className={`ctl mode-switch ${className}`} onClick={toggle} aria-pressed={vertical} aria-label="Vertical navigation" title={vertical ? 'Switch to top navigation' : 'Switch to side navigation'} data-flip="move">
            {vertical ? <PanelTop size={18} aria-hidden /> : <PanelLeft size={18} aria-hidden />}
            <span className="ctl-text">{vertical ? 'Top bar' : 'Side rail'}</span>
        </button>
    );
}

const THEMES: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
    { value: 'light', label: 'Light theme', Icon: Sun },
    { value: 'system', label: 'Use system theme', Icon: Monitor },
    { value: 'dark', label: 'Dark theme', Icon: Moon },
];

/** `scope` keeps the sliding thumb of one switch from animating into another one. */
export function ThemeSwitch({ scope = 'main', className = '' }: { scope?: string; className?: string }) {
    const { choice, choose } = useTheme();
    return (
        <LayoutGroup id={`theme-${scope}`}>
            <div className={`theme-switch ${className}`} role="radiogroup" aria-label="Colour theme" data-flip="move">
                {THEMES.map(({ value, label, Icon }) => (
                    <button key={value} type="button" role="radio" aria-checked={choice === value} aria-label={label} title={label} onClick={(e) => choose(value, e)}>
                        {choice === value ? <motion.span className="theme-thumb" layoutId="thumb" transition={{ type: 'spring', stiffness: 500, damping: 34 }} /> : null}
                        <Icon size={15} aria-hidden />
                    </button>
                ))}
            </div>
        </LayoutGroup>
    );
}

/** Each word is tracked separately, so headlines fly to their new lines when the mode changes. */
export function Words({ text, className = '' }: { text: string; className?: string }) {
    return (
        <>
            {text.split(' ').map((word, i) => (
                <Fragment key={`${word}${i}`}>
                    {i ? ' ' : null}
                    <span className={`w ${className}`} data-flip="move">{word}</span>
                </Fragment>
            ))}
        </>
    );
}

/** Content rises into place once, when it first comes into view. */
export function Reveal({ children, delay = 0, y = 28, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
    const reduced = useReducedMotion();
    return (
        <motion.div className={className} initial={reduced ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}>
            {children}
        </motion.div>
    );
}

export const Draft = () => <span className="draft-tag" title="Not published yet: shown here so the layout can be judged">Draft</span>;
