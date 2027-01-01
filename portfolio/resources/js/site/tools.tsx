/* A tool is shown by its own logo next to its name. A method (a kind of network, a practice) has no
   logo, so it gets a plain line drawing that cannot be mistaken for one. Which is which is stored with
   each skill and chosen in the dashboard. Sources of the bundled logos: public/tools/SOURCES.md. */
import { AudioLines, Bot, ChartNoAxesColumn, Database, GitCompareArrows, Infinity as Loop, Layers, LibraryBig, SlidersHorizontal, Wrench, type LucideIcon } from 'lucide-react';
import type { Tool } from '../types';

const GLYPHS: Record<string, LucideIcon> = {
    database: Database, chart: ChartNoAxesColumn, tune: SlidersHorizontal, grid: Layers, twins: GitCompareArrows, loop: Loop, agent: Bot, book: LibraryBig, wave: AudioLines,
};

/** Decorative: the name is always written beside it. */
export function ToolMark({ tool }: { tool: Tool }) {
    const Glyph = GLYPHS[tool.glyph ?? ''] ?? Wrench;
    return (
        <span className="tm-set" aria-hidden>
            {tool.logos.length
                ? tool.logos.map((src) => <span className="tm" key={src}><img src={src} alt="" decoding="async" data-file={src.split('/').pop()!.split('.')[0]} /></span>)
                : <span className="tm" data-method><Glyph /></span>}
        </span>
    );
}

/** A short list of tools inside a page: the facts of a project, a position, a research entry. */
export function ToolTags({ tools }: { tools: Tool[] }) {
    return (
        <ul className="tool-tags">
            {tools.map((tool) => (
                <li key={tool.name} title={tool.description || undefined}>
                    <ToolMark tool={tool} />
                    {tool.url ? <a href={tool.url} target="_blank" rel="noreferrer">{tool.name}</a> : tool.name}
                </li>
            ))}
        </ul>
    );
}
