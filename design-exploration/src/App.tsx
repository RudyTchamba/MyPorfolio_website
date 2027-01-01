import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import Stage from './a/Stage';
import Index from './c/Index';
import { useRoute } from './shared/router';
import { ThemeSwitch } from './shared/ui';

const DIRECTIONS = [
    { key: 'a', name: 'Stage', idea: 'Organised around you. The portrait and name are the stage; choosing a pillar re-stages it.', Component: Stage },
    { key: 'c', name: 'Index', idea: 'Organised around the work. One cross-referenced index; your portrait moves into the side column.', Component: Index },
];

export default function App() {
    const route = useRoute();
    const direction = DIRECTIONS.find((d) => d.key === route[0]);

    useEffect(() => {
        document.documentElement.dataset.direction = direction?.key ?? 'menu';
        document.title = direction ? `${direction.name} — design exploration` : 'Design exploration — two directions';
    }, [direction]);

    return (
        <MotionConfig reducedMotion="user">
            {direction ? <direction.Component route={route.slice(1)} /> : (
                <main className="menu">
                    <ThemeSwitch scope="menu" />
                    <h1>Two directions for the redesign</h1>
                    <p>Each one is a working prototype: public pages, both navigation modes, both themes and a dashboard. None of it touches the current site.</p>
                    <ul>
                        {DIRECTIONS.map((d) => (
                            <li key={d.key} className={`menu-${d.key}`}>
                                <h2>{d.key.toUpperCase()} · {d.name}</h2>
                                <p>{d.idea}</p>
                                <p className="menu-links"><a href={`#/${d.key}`}>Public site →</a><a href={`#/${d.key}/admin`}>Dashboard →</a></p>
                            </li>
                        ))}
                    </ul>
                </main>
            )}
            <nav className="proto" aria-label="Prototype switcher">
                <a href="#/" aria-current={!direction ? 'page' : undefined}>All</a>
                {DIRECTIONS.map((d) => (
                    <a key={d.key} href={`#/${[d.key, ...route.slice(1)].join('/')}`} aria-current={direction?.key === d.key ? 'page' : undefined}>{d.key.toUpperCase()}<span className="long"> · {d.name}</span></a>
                ))}
            </nav>
        </MotionConfig>
    );
}
