/*
 * Living covers: a featured project acts out what it does, step by step. They are drawings of the
 * project's description, labelled as such, never screenshots or results. Which drawing a project uses,
 * and the words under it, are chosen in the dashboard.
 */
import { motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import type { Project } from '../types';

const on = (value: boolean) => ({ 'data-on': value });

/** Wide enough to reach the edges of the broadest card. */
const RIPPLES = 't40 0 '.repeat(27);

/** AI agents read knowledge bases while a flood scenario plays, until a gap shows. */
function Alerte({ step }: { step: number }) {
    const agents = [[62, 74], [124, 46], [186, 84], [112, 118]];
    const links = [[0, 1], [1, 2], [0, 3], [3, 2]];
    return (
        <svg viewBox="0 0 240 200" className="sc-alerte">
            {[34, 206].map((x) => (
                <g key={x} className="sc-base" {...on(step >= 1)}>
                    {[0, 1, 2].map((n) => <rect key={n} x={x - 17} y={14 + n * 11} width="34" height="8" rx="4" />)}
                </g>
            ))}
            {links.map(([a, b], i) => <line key={i} x1={agents[a][0]} y1={agents[a][1]} x2={agents[b][0]} y2={agents[b][1]} className="sc-link" data-on={step >= 1} data-gap={step === 3 && i === 3} />)}
            <line x1="34" y1="46" x2="62" y2="74" className="sc-link" {...on(step >= 1)} />
            <line x1="206" y1="46" x2="186" y2="84" className="sc-link" {...on(step >= 1)} />
            {agents.map(([x, y], i) => (
                <g key={i} className="sc-agent" {...on(step >= 1)} style={{ transitionDelay: `${i * 90}ms` }}>
                    <circle cx={x} cy={y} r="13" />
                    <circle cx={x} cy={y} r="4" className="sc-core" />
                </g>
            ))}
            <g className="sc-gap" {...on(step === 3)}>
                <circle cx="149" cy="101" r="15" />
                <text x="149" y="108" textAnchor="middle">!</text>
            </g>
            <g className="sc-water" style={{ translate: `0 ${[34, 18, 2, 2][step]}px` }}>
                <path className="sc-wave" d={`M-400 152 q20 -12 40 0 ${RIPPLES} V420 H-400 Z`} />
                <path className="sc-wave sc-wave-2" d={`M-400 166 q20 -10 40 0 ${RIPPLES} V420 H-400 Z`} />
            </g>
        </svg>
    );
}

/** A sentence becomes LaTeX, and the code is checked by compiling it. */
function Latex({ step }: { step: number }) {
    return (
        <div className="sc-latex">
            <p className="sc-say">“the integral of x squared from 0 to 1”</p>
            <p className="sc-code" {...on(step >= 1)}><span>{'\\int_{0}^{1} x^{2}\\,dx'}</span></p>
            <p className="sc-math" {...on(step >= 2)}>
                <span className="sc-int">∫<sup>1</sup><sub>0</sub></span><i>x</i><sup>2</sup> d<i>x</i>
                <b>✓</b>
            </p>
        </div>
    );
}

/** Two identical branches compare a reference with a new image. Drawn heads, no real face. */
function FaceId({ step }: { step: number }) {
    const other = step === 3;
    const head = (x: number, alt: boolean) => (
        <g>
            <rect x={x} y="28" width="86" height="104" rx="14" className="sc-frame" />
            {alt ? <><rect x={x + 26} y="52" width="34" height="42" rx="8" className="sc-head" /><path d={`M${x + 14} 132 q4 -34 29 -34 t29 34`} className="sc-head" /></>
                : <><circle cx={x + 43} cy="70" r="21" className="sc-head" /><path d={`M${x + 10} 132 q6 -38 33 -38 t33 38`} className="sc-head" /></>}
        </g>
    );
    return (
        <svg viewBox="0 0 240 200" className="sc-face">
            {head(20, false)}
            <motion.g key={other ? 'other' : 'same'} initial={{ opacity: 0, x: 14 }} animate={{ opacity: step >= 1 ? 1 : 0.18, x: 0 }}>{head(134, other)}</motion.g>
            {step >= 1 ? <line x1="138" x2="216" y1="34" y2="34" className="sc-scan" /> : null}
            {[63, 177].map((x) => <path key={x} d={`M${x} 134 V150 Q${x} 164 120 164`} className="sc-link" {...on(step >= 1)} />)}
            <g className="sc-verdict" data-on={step >= 2} data-refused={other}>
                <circle cx="120" cy="164" r="22" />
                <path d={other ? 'M111 155 l18 18 M129 155 l-18 18' : 'M109 165 l8 8 l15 -17'} />
            </g>
        </svg>
    );
}

/** One night to build, as a team. */
function PaperLive({ step }: { step: number }) {
    return (
        <svg viewBox="0 0 240 200" className="sc-night">
            <path d="M30 156 Q120 8 210 156" className="sc-arc" />
            {[[40, 44], [78, 22], [128, 34], [178, 20], [204, 62], [58, 84]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" className="sc-star" style={{ animationDelay: `${i * 0.35}s` }} {...on(step < 2)} />)}
            <g className="sc-moon" style={{ translate: `${[52, 120, 190][step]}px ${[122, 82, 122][step]}px` }} data-dawn={step >= 2}>
                <circle r="15" />
            </g>
            <line x1="20" y1="158" x2="220" y2="158" className="sc-ground" />
            {[70, 103, 137, 170].map((x, i) => (
                <g key={x} className="sc-mate" {...on(step >= 1)} style={{ transitionDelay: `${i * 110}ms` }}>
                    <circle cx={x} cy="170" r="7" />
                    <rect x={x - 11} y="180" width="22" height="15" rx="7" />
                </g>
            ))}
            <g className="sc-first" {...on(step === 2)}>
                <circle cx="120" cy="104" r="32" />
                <text x="120" y="116" textAnchor="middle">1<tspan dy="-10" fontSize="15">st</tspan></text>
            </g>
        </svg>
    );
}

/** Each drawing has its own number of beats. */
const SCENES: Record<string, { beats: number; Draw: (props: { step: number }) => ReactNode }> = {
    alerte: { beats: 4, Draw: Alerte },
    latex: { beats: 3, Draw: Latex },
    'face-id': { beats: 4, Draw: FaceId },
    night: { beats: 3, Draw: PaperLive },
};

/** The finished picture shows first; while playing, the steps follow one another. */
function useBeat(count: number, playing: boolean) {
    const [step, setStep] = useState(count - 1);
    useEffect(() => {
        if (!playing) return;
        const timer = setInterval(() => setStep((s) => (s + 1) % count), 2200);
        return () => clearInterval(timer);
    }, [count, playing]);
    return Math.min(step, count - 1);
}

export function LivingCover({ project, play, sizes = '(max-width: 767px) 100vw, 640px' }: { project: Project; play?: boolean; sizes?: string }) {
    const reduced = useReducedMotion();
    const { t } = useI18n();
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInView(ref, { amount: 0.35 });
    const scene = SCENES[project.illustration ?? ''];
    // Runs only while on screen. A visitor who asked for less motion starts paused and may press play.
    const playing = !!scene && (play ?? !reduced) && inView;
    const step = useBeat(scene?.beats ?? 1, playing);
    const tiltX = useMotionValue(0);
    const tiltY = useMotionValue(0);
    const rotateX = useSpring(tiltX, { stiffness: 180, damping: 18 });
    const rotateY = useSpring(tiltY, { stiffness: 180, damping: 18 });

    const point = (e: PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== 'mouse' || reduced) return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        tiltX.set((0.5 - y) * 7);
        tiltY.set((x - 0.5) * 7);
        e.currentTarget.style.setProperty('--mx', `${x * 100}%`);
        e.currentTarget.style.setProperty('--my', `${y * 100}%`);
    };
    const rest = () => { tiltX.set(0); tiltY.set(0); };
    // A cover picture chosen in the dashboard replaces the drawing.
    const cover = project.cover;

    return (
        <motion.div ref={ref} className="a-plate" data-pillar={project.pillars[0]} style={{ rotateX, rotateY, transformPerspective: 900 }} onPointerMove={point} onPointerLeave={rest}>
            <div className="a-plate-box" data-flip="box" data-scene={!!scene && !cover} data-playing={playing && !cover}>
                {cover ? (
                    <img className="a-plate-cover" src={cover.src} srcSet={cover.srcset} sizes={sizes} alt={cover.alt} loading="lazy" style={{ objectPosition: cover.focus }} />
                ) : scene ? (
                    <>
                        <span className="sc-caption" aria-hidden>
                            <span className="sc-dots">{Array.from({ length: scene.beats }, (_, i) => <i key={i} data-on={i <= step} />)}</span>
                            {project.steps[step] ? <motion.b key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{project.steps[step]}</motion.b> : null}
                        </span>
                        <div className="sc-stage" aria-hidden><scene.Draw step={step} /></div>
                        <span className="sc-foot" aria-hidden><span className="a-plate-mark">{project.mark}</span><small>{t('illustration')}</small></span>
                        <span className="sc-light" aria-hidden />
                    </>
                ) : (
                    <span className="a-plate-mark" aria-hidden>{project.mark}</span>
                )}
            </div>
        </motion.div>
    );
}
