import { usePage } from '@inertiajs/react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Monitor, Moon, PanelLeft, PanelTop, Sun } from 'lucide-react';
import { Fragment, useCallback, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useI18n } from '../lib/i18n';
import { morph } from '../morph/engine';
import type { NavMode, SharedProps, ThemeChoice } from '../types';
import { useTheme } from './theme';

/** One attribute on <html> decides the mode. The engine measures, flips it, and animates the difference. */
export function useNavMode() {
    const server = usePage<SharedProps>().props.navMode;
    const [mode, setMode] = useState<NavMode>(() => (typeof document !== 'undefined' && (document.documentElement.dataset.nav as NavMode)) || server);
    const toggle = useCallback(() => {
        const next: NavMode = mode === 'vertical' ? 'horizontal' : 'vertical';
        document.cookie = `nav_mode=${next}; path=/; max-age=31536000; samesite=lax`;
        morph(() => {
            flushSync(() => setMode(next));
            document.documentElement.dataset.nav = next;
        });
    }, [mode]);
    return { mode, toggle };
}

export function ModeSwitch({ mode, toggle }: { mode: NavMode; toggle: () => void }) {
    const { t } = useI18n();
    const vertical = mode === 'vertical';
    return (
        <button type="button" className="ctl mode-switch" data-track="nav-mode" onClick={toggle} aria-pressed={vertical} aria-label={vertical ? `${t('topBar')} – ${t('verticalNav')}` : t('verticalNav')} title={vertical ? t('toTop') : t('toSide')} data-flip="move">
            {vertical ? <PanelTop size={18} aria-hidden /> : <PanelLeft size={18} aria-hidden />}
            <span className="ctl-text">{vertical ? t('topBar') : t('sideRail')}</span>
        </button>
    );
}

const THEMES: { value: ThemeChoice; key: string; Icon: typeof Sun }[] = [
    { value: 'light', key: 'themeLight', Icon: Sun },
    { value: 'system', key: 'themeSystem', Icon: Monitor },
    { value: 'dark', key: 'themeDark', Icon: Moon },
];

/** `scope` keeps the sliding thumb of one switch from animating into another one. */
export function ThemeSwitch({ scope = 'main' }: { scope?: string }) {
    const { theme } = usePage<SharedProps>().props;
    const { choice, choose } = useTheme(theme);
    const { t } = useI18n();
    return (
        <LayoutGroup id={`theme-${scope}`}>
            <div className="theme-switch" role="radiogroup" aria-label={t('theme.label')} data-flip="move">
                {THEMES.map(({ value, key, Icon }) => (
                    <button key={value} type="button" data-track="theme" role="radio" aria-checked={choice === value} aria-label={t(key)} title={t(key)} onClick={(e) => choose(value, e)}>
                        {choice === value ? <motion.span className="theme-thumb" layoutId="thumb" transition={{ type: 'spring', stiffness: 500, damping: 34 }} /> : null}
                        <Icon size={15} aria-hidden />
                    </button>
                ))}
            </div>
        </LayoutGroup>
    );
}

/** Each word is tracked separately, so headlines fly to their new lines when the mode changes. */
export function Words({ text }: { text: string }) {
    return (
        <>
            {text.split(/\s+/).filter(Boolean).map((word, i) => (
                <Fragment key={`${word}${i}`}>
                    {i ? ' ' : null}
                    <span className="w" data-flip="move">{word}</span>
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
