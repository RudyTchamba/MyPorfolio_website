/* A tool is shown by its own logo next to its name. A method (a kind of network, a practice) has no
   logo, so it gets a plain line drawing that cannot be mistaken for one. Sources: public/tools/SOURCES.md. */
import { AudioLines, Bot, ChartNoAxesColumn, Database, GitCompareArrows, Infinity as Loop, Layers, LibraryBig, SlidersHorizontal, Wrench, type LucideIcon } from 'lucide-react';
import './tools.css';

type Tool = { files: string[] } | { glyph: LucideIcon };
const logo = (...files: string[]): Tool => ({ files });
const method = (glyph: LucideIcon): Tool => ({ glyph });

/** Keys are lower case, so that "Scikit-learn" and "Scikit-Learn" are one tool. */
const TOOLS: Record<string, Tool> = {
    python: logo('python.svg'), php: logo('php.svg'), javascript: logo('javascript.svg'), typescript: logo('typescript.svg'), r: logo('r.svg'), bash: logo('bash.svg'),
    pytorch: logo('pytorch.svg'), tensorflow: logo('tensorflow.svg'), 'scikit-learn': logo('scikit-learn.svg'), xgboost: logo('xgboost.png'),
    // Transformers is Hugging Face's library and carries its mark.
    transformers: logo('huggingface.svg'), 'hugging face': logo('huggingface.svg'), opencv: logo('opencv.svg'),
    laravel: logo('laravel.svg'), django: logo('django.svg'), flask: logo('flask.svg'), fastapi: logo('fastapi.svg'), react: logo('react.svg'),
    'html, css, javascript': logo('html5.svg', 'css3.svg', 'javascript.svg'),
    postgresql: logo('postgresql.svg'), mysql: logo('mysql.svg'), sqlite: logo('sqlite.svg'), chromadb: logo('chromadb.png'), docker: logo('docker.svg'), 'aws (basics)': logo('aws.svg'),
    git: logo('git.svg'), pytest: logo('pytest.svg'), jupyter: logo('jupyter.svg'), excel: logo('excel.svg'), 'power bi': logo('power-bi.svg'),
    talend: logo('talend.svg'), knime: logo('knime.svg'), hadoop: logo('hadoop.svg'), pentaho: logo('pentaho.png'),

    sql: method(Database), shap: method(ChartNoAxesColumn), 'llm fine-tuning': method(SlidersHorizontal), cnn: method(Layers),
    'siamese networks': method(GitCompareArrows), 'ci/cd': method(Loop), 'ai agents': method(Bot), 'knowledge bases': method(LibraryBig),
    whisper: method(AudioLines),
};

/** Decorative: the name is always written beside it. */
export function ToolMark({ name }: { name: string }) {
    const tool = TOOLS[name.toLowerCase()] ?? method(Wrench);
    return (
        <span className="tm-set" aria-hidden>
            {'files' in tool
                ? tool.files.map((file) => <span className="tm" key={file}><img src={`tools/${file}`} alt="" decoding="async" data-file={file.split('.')[0]} /></span>)
                : <span className="tm" data-method><tool.glyph /></span>}
        </span>
    );
}

/** A short list of tools inside a page: the facts of a project, a position, a research entry. */
export function ToolTags({ names }: { names: string[] }) {
    return <ul className="tool-tags">{names.map((name) => <li key={name}><ToolMark name={name} />{name}</li>)}</ul>;
}
