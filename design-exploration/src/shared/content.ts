/**
 * Portfolio content, taken from Rudy's CV (CV_STUDENT_RUDY_TCHAMBA.pdf, received 31 December 2026).
 * The phone number and email address printed there are deliberately left out.
 *
 * The CV is a summary, not the whole story: project files may add verifiable facts, and say so where
 * they are used. Nothing else is added. Headline, positioning line and pillar sentences are copy written
 * for the site. `draft: true` marks entries the running application holds but the CV does not mention:
 * the public prototypes hide them, the dashboard prototype shows them.
 */
export type Pillar = 'software' | 'data' | 'research';
export type Link = { label: string; url: string };

const drive = (id: string) => `https://drive.google.com/file/d/${id}/view`;

export const person = {
    name: 'Rudy Tchamba',
    first: 'Rudy',
    last: 'Tchamba',
    headline: 'Software engineering, data science and research',
    line: 'I build software, work with data, and investigate the questions behind both.',
    location: 'Yaoundé, Cameroon',
    now: 'Final-year Master’s student in Computer Science, University of Yaoundé I',
    seeking: 'Looking for a graduation internship or a full-time position',
    profile: 'Final-year Master’s student (Master 2) in Computer Science at the University of Yaoundé I, and a member of MLNS2, a CNRS–Cameroon associated research team.',
    motto: 'Every challenge is a lesson, and every step is a building block.',
    strengths: 'Rigorous work, learning quickly, and collaborating in multidisciplinary teams.',
    languages: 'French and English, professional proficiency',
    softSkills: ['Communication', 'Analytical rigour', 'Project management', 'Teamwork', 'Autonomy', 'Adaptability', 'Public speaking'],
    github: 'https://github.com/RudyTchamba',
    linkedin: 'https://www.linkedin.com/in/rudy-itiel/',
    /** The picture used where one portrait stands for me (avatar, profile). */
    portrait: 'photos/cut-smile.webp',
};

export const pillars: { key: Pillar; number: string; title: string; short: string; summary: string; verbs: string }[] = [
    { key: 'software', number: '01', title: 'Software Engineering', short: 'Software', summary: 'Applications, platforms and information systems, from the data model to the interface.', verbs: 'Design · Build · Ship' },
    { key: 'data', number: '02', title: 'Data Science & AI', short: 'Data & AI', summary: 'Analysis, machine learning and experiments that turn data into usable decisions.', verbs: 'Explore · Model · Evaluate' },
    { key: 'research', number: '03', title: 'Research', short: 'Research', summary: 'Framing precise questions, testing them, and being clear about what is not yet known.', verbs: 'Question · Test · Report' },
];

export type Project = {
    slug: string; title: string; mark: string; summary: string; type: string; when: string;
    pillars: Pillar[]; skills: string[]; points: string[]; links: Link[]; draft: boolean;
};

const project = (p: Partial<Project> & Pick<Project, 'slug' | 'title' | 'mark' | 'summary' | 'type' | 'pillars'>): Project =>
    ({ when: '', skills: [], points: [], links: [], draft: false, ...p });

/** Every entry, published first and in the order they are presented. The first one leads. */
export const allProjects: Project[] = [
    project({
        slug: 'alerte', title: 'ALERTE', mark: 'ALERTE', type: 'AI platform', when: '2026', pillars: ['software', 'data'], skills: ['AI agents', 'Knowledge bases', 'Python', 'FastAPI', 'React', 'TypeScript', 'SQLite', 'ChromaDB'],
        summary: 'A platform of knowledge bases and AI agents that simulates crisis situations to find legal and institutional gaps. Case study: flood warnings.',
        // The second and third points and the tools come from the project's own README.
        points: [
            'A team of three: third place among 15 finalist teams at the ITU AI for Good hackathon in the United Arab Emirates, in a competition with over 300 projects.',
            'In a drill, each institution is played by an AI agent or a person, who may act only within its documented legal mandate and must cite the text behind each decision.',
            'Possible policy gaps are detected by explicit rules, with their chain of evidence, and left for people to review. Scenarios are fictional and labelled as such.',
        ],
        links: [{ label: 'Source code', url: 'https://github.com/RudyTchamba/ALERTE' }, { label: 'Hackathon page', url: 'https://aiforgood.itu.int/event/ai-for-good-sandbox-hackathon-united-arab-emirates/' }],
    }),
    project({
        slug: 'latex-codet5p', title: 'LaTeX generation with CodeT5p', mark: 'LaTeX', type: 'Machine learning', pillars: ['data'], skills: ['PyTorch', 'Hugging Face'],
        summary: 'A fine-tuned CodeT5p model that writes LaTeX code from a description in natural language.',
        points: ['Built the data preparation pipeline: collection, cleaning and tokenisation.', 'Fine-tuned CodeT5p with PyTorch and Hugging Face.', 'Evaluated outputs automatically by checking that the produced code compiles.'],
    }),
    project({
        slug: 'face-id', title: 'One-shot face recognition', mark: 'Face ID', type: 'Computer vision', pillars: ['data', 'software'], skills: ['Siamese networks'],
        summary: 'An authentication application that recognises a person from a single reference image.',
        points: ['Implemented one-shot learning with Siamese networks trained on the LFW dataset.', 'Validated it with face-pair similarity tests and built the verification application around the model.'],
    }),
    project({
        slug: 'paperlive', title: 'PaperLive', mark: 'Paper', type: 'Competition project', when: 'Dec 2025', pillars: ['software'],
        summary: 'Team project from Nuit de l’Info, a national overnight programming competition. First place at the Yaoundé site.',
        links: [{ label: 'Source code', url: 'https://gitlab.com/scm42225/paperlive' }, { label: 'Challenge', url: 'https://nuitdelinfo.com/defis/511' }],
    }),
    project({
        slug: 'whisper-subtitles', title: 'Automatic subtitles with Whisper', mark: 'Whisper', type: 'Speech to text', when: 'Oct 2023 – Jan 2024', pillars: ['data', 'software'], skills: ['Whisper'],
        summary: 'Turns a YouTube video into synchronised subtitle files.',
        points: ['Built the audio extraction and speech-to-text pipeline on OpenAI’s Whisper model.', 'Produced synchronised SRT files ready for video players.'],
    }),
    project({
        slug: 'health-applications', title: 'Public health business applications', mark: 'Health', type: 'Software', when: 'Oct 2024 – Sept 2025', pillars: ['software'], skills: ['Laravel', 'PHP', 'MySQL', 'PostgreSQL'],
        summary: 'Contributions to four applications at MIT-Service: student records, blood bank, vaccination tracking and planning.',
        points: ['Designed Laravel modules that improve data reliability across several national institutions.', 'Modelled relational databases and built data entry and query interfaces.', 'Took part in testing and maintenance with Git, in a development team.'],
    }),
    project({
        slug: 'tontine', title: 'Tontine management application', mark: 'Tontine', type: 'Software', when: 'Oct 2022 – Jan 2023', pillars: ['software'], skills: ['SQL'],
        summary: 'Manages a rotating savings group: members, contributions and loans.',
        points: ['Designed the database schema and developed the core features.', 'Automated contribution tracking and statistical reports for administrators.'],
    }),
    project({ slug: 'fmsb', title: 'FMSB university management system', mark: 'FMSB', type: 'Software', pillars: ['software'], summary: 'In the application, but not named in the CV. To confirm.', draft: true }),
    project({ slug: 'spoken-digits', title: 'Spoken digit recognition', mark: 'Digits', type: 'Machine learning', pillars: ['data'], skills: ['Python'], summary: 'School project: recognising spoken digits with MFCC features and a multi-layer perceptron.', draft: true }),
];

export const projects = allProjects.filter((p) => !p.draft);

/** "Computer vision · Oct 2023" */
export const meta = (p: Project) => [p.type, p.when].filter(Boolean).join(' · ');

/* ---------------- Research ---------------- */

export type OrgKind = 'University' | 'Laboratory' | 'Research team' | 'Scientific school' | 'Company' | 'Other';
export const ORG_KINDS: OrgKind[] = ['University', 'Laboratory', 'Research team', 'Scientific school', 'Company', 'Other'];

/** A place or group research happens in. `relation` is what I am or was there, and nothing more. */
export type Organisation = { id: string; name: string; long?: string; kind: OrgKind; relation: string; note?: string; lead?: string; partners?: string[]; url?: string; urlLabel?: string };

export const organisations: Organisation[] = [
    { id: 'uy1', name: 'University of Yaoundé I', kind: 'University', relation: 'Bachelor’s graduate and current Master’s student', note: 'Yaoundé, Cameroon.' },
    { id: 'ummisco', name: 'UMMISCO', kind: 'Laboratory', relation: 'Data intern and laboratory technician, Jul – Oct 2025', note: 'At the University of Yaoundé I.' },
    { id: 'mlns2', name: 'MLNS²', long: 'Machine Learning, Network, System and Security', kind: 'Research team', relation: 'Member since 2024', note: 'CNRS–Cameroon associated team.', lead: 'Prof. Alain Tchana (Grenoble INP)', partners: ['University of Yaoundé I', 'Polytechnique Yaoundé', 'Université Grenoble Alpes', 'ENSEEIHT Toulouse', 'CNRS'], url: 'https://mlns2.org', urlLabel: 'mlns2.org' },
    { id: 'i3afd', name: 'I3AFD-LLM School', kind: 'Scientific school', relation: 'Participant and local organising committee, 2026', note: 'International school on generative AI, 30 March to 11 April 2026, University of Yaoundé I, with UCA-LIMOS, CNRS and CAIS.' },
];

export type ResearchStatus = 'Planned' | 'Ongoing' | 'Completed';
export type OutputType = 'Poster' | 'Publication' | 'Presentation' | 'Report' | 'Software' | 'Dataset' | 'Other';
export const OUTPUT_TYPES: OutputType[] = ['Poster', 'Publication', 'Presentation', 'Report', 'Software', 'Dataset', 'Other'];
export type Output = { type: OutputType; title: string; venue?: string; note?: string; url?: string; urlLabel?: string };
export type Figure = '' | 'costs' | 'replication' | 'stack';

export type Research = {
    slug: string; title: string; titleLang?: 'fr'; gloss?: string; summary: string;
    /** A few words, for places the full title does not fit. */
    short: string;
    nature: string; status: ResearchStatus; start: string; end: string;
    context: string; objective: string; questions: string[];
    /** What I did or established. Empty until it can be stated truthfully. */
    contribution: string[];
    /** Training, seminars and other participation. Not a research contribution. */
    activities: string[];
    methods: string[]; tools: string[];
    where: string[]; people: { name: string; role: string }[];
    outputs: Output[]; related: { label: string; path: string }[];
    figure: Figure; draft: boolean;
    pillars: Pillar[];
};

export const researchEntries: Research[] = [
    {
        slug: 'cost-sensitive-credit-scoring', short: 'Cost-sensitive credit scoring', nature: 'Master’s research', status: 'Ongoing', start: '2025', end: '2026', figure: 'costs', draft: false, pillars: ['data', 'research'],
        title: 'Modèles de régression logistique pour le credit scoring tenant compte des coûts et pertes/gains de prédiction', titleLang: 'fr',
        gloss: 'Logistic regression models for credit scoring that account for prediction costs, losses and gains',
        summary: 'Credit scoring where a wrong prediction has a price, and the two kinds of error do not cost the same.',
        context: 'Lending to someone who will default and refusing someone who would have repaid are different mistakes, with different losses and missed gains.',
        objective: '', questions: [], contribution: [], activities: [],
        methods: ['Logistic regression', 'Accounting for the costs, losses and gains of predictions'], tools: [],
        where: ['uy1'], people: [], outputs: [], related: [],
    },
    {
        slug: 'mlns2', short: 'Work with the MLNS² team', nature: 'Research team', status: 'Ongoing', start: '2024', end: '', figure: 'stack', draft: false, pillars: ['research'],
        title: 'Research with the MLNS² team',
        summary: 'A CNRS–Cameroon associated team working on machine learning, networks, systems and security.',
        context: '', objective: '', questions: [], contribution: [],
        activities: ['Training sessions and seminars on virtualisation, operating systems and networking.', 'Scientific talks by the KrakOS team.'],
        methods: [], tools: [],
        where: ['mlns2'], people: [{ name: 'Prof. Alain Tchana', role: 'Leads the team' }], outputs: [], related: [],
    },
    {
        slug: 'ummisco-reproduction', short: 'Laboratory work at UMMISCO', nature: 'Laboratory work', status: 'Completed', start: '2025-07', end: '2025-10', figure: 'replication', draft: false, pillars: ['data', 'research'],
        title: 'Reproducing published methods, and building credit scoring models',
        summary: 'Laboratory internship: implementing methods from scientific papers, then designing and validating predictive models.',
        context: 'Work carried out as a data intern and laboratory technician.',
        objective: 'Reproduce the results reported in scientific papers, and leave implementations the laboratory can reuse.', questions: [],
        contribution: [
            'Implemented methodologies and models from scientific papers to reproduce the authors’ results.',
            'Produced documented, reusable implementations for the laboratory.',
            'Designed and validated predictive credit scoring models, with data cleaning, feature engineering and iterative improvement.',
            'Added interpretability so that end users can understand a model’s decisions.',
        ],
        activities: [], methods: ['Reproduction of published results', 'Feature engineering', 'Model interpretability'], tools: ['Scikit-learn', 'XGBoost'],
        where: ['ummisco', 'uy1'], people: [],
        outputs: [{ type: 'Software', title: 'Reusable implementations of published methods', note: 'Made for the laboratory. Not public.' }],
        related: [{ label: 'The internship', path: '/experience' }],
    },
];

/** Contributions not yet attached to a research entry. */
export const otherOutputs: Output[] = [
    { type: 'Presentation', title: 'LithOS: An Operating System for Efficient Machine Learning on GPUs', venue: 'IAoundé Workshop', note: 'A talk on a system published by researchers at Carnegie Mellon University and Meta (SOSP 2025). Not my own research.', url: 'https://arxiv.org/abs/2504.15465', urlLabel: 'The paper' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (value: string) => {
    const [year, month] = value.split('-');
    return month ? `${MONTHS[Number(month) - 1] ?? ''} ${year}`.trim() : year;
};
export const periodOf = (r: { start: string; end: string; status?: string }) =>
    !r.start ? 'Dates to add' : r.end ? `${when(r.start)} – ${when(r.end)}` : r.status === 'Ongoing' ? `Since ${when(r.start)}` : when(r.start);

/** What an entry still lacks before it tells the whole story. */
export const missingFrom = (r: Research) => ([
    ['context', r.context], ['objective', r.objective], ['research questions', r.questions.length], ['my research contribution', r.contribution.length],
    ['methods', r.methods.length], ['supervisor and collaborators', r.people.length], ['outputs', r.outputs.length],
] as const).filter(([, value]) => !value).map(([label]) => label);

/* ---------------- Education, kept apart from experience ---------------- */

export type Degree = { id: string; degree: string; field: string; institution: string; start: string; end: string; ongoing: boolean; research?: string };

export const education: Degree[] = [
    { id: 'm2', degree: 'Master 2 in Computer Science', field: 'Specialisation: Data Science', institution: 'University of Yaoundé I', start: '2025', end: '2026', ongoing: true, research: 'cost-sensitive-credit-scoring' },
    { id: 'bsc', degree: 'Bachelor’s degree in Computer Science', field: '', institution: 'University of Yaoundé I', start: '2021', end: '2024', ongoing: false },
    { id: 'gce', degree: 'GCE Advanced Level', field: 'Science stream', institution: 'GBHS Ekounou', start: '2019', end: '2020', ongoing: false },
];

export type Job = { id: string; org: string; role: string; place: string; start: string; end: string; short: string; points: string[]; tools: string[]; related: { label: string; path: string }[] };

export const experience: Job[] = [
    {
        id: 'ummisco', org: 'UMMISCO', role: 'Data Intern, Laboratory Technician', place: 'University of Yaoundé I', start: '2025-07', end: '2025-10',
        short: 'Reproduced methods from scientific papers; built and validated credit scoring models.',
        points: ['Implemented methods and models from scientific papers, and documented reusable implementations for the laboratory.', 'Designed and validated predictive credit scoring models, with interpretability for end users.'],
        tools: ['Scikit-learn', 'XGBoost'], related: [{ label: 'As research work', path: '/research/ummisco-reproduction' }],
    },
    {
        id: 'mit', org: 'MIT-Service Sarl', role: 'Developer Intern', place: 'Yaoundé, Cameroon', start: '2024-10', end: '2025-09',
        short: 'Contributed to four business applications for the public health sector.',
        points: ['Contributed to four applications: student records management, blood bank, vaccination tracking and planning.', 'Designed Laravel/PHP modules that improve data reliability across several national institutions.', 'Modelled relational databases, built data entry and query interfaces, and took part in testing and maintenance with Git, in a team.'],
        tools: ['Laravel', 'PHP', 'MySQL', 'PostgreSQL', 'Git'], related: [{ label: 'The applications', path: '/projects/health-applications' }],
    },
    {
        id: 'irex', org: 'IREX Cameroon', role: 'Intern', place: 'Remote', start: '2024-07', end: '2024-10',
        short: 'Remote assignments, digital communication and collaborative tools.',
        points: ['Carried out remote assignments, strengthening digital communication, self-organisation and collaborative tools.', 'Delivered on time, with regular follow-ups with the supervising team.'],
        tools: [], related: [],
    },
    {
        id: 'tesea', org: 'TE-SEA', role: 'Developer Intern', place: 'Yaoundé, Cameroon', start: '2023-07', end: '2023-08',
        short: 'Modules for a CMS that lets faculty researchers publish their own website.',
        points: ['Developed modules for an automated website generation CMS for faculty researchers.', 'Implemented user data management and dynamic templating, so a researcher can publish a site without technical skills.'],
        tools: [], related: [],
    },
];

export type Achievement = { place: number; suffix: string; title: string; field: string; detail: string; issuer: string; date: string; links: Link[] };

export const achievements: Achievement[] = [
    {
        place: 3, suffix: 'rd', title: 'ITU AI for Good Lab Hackathon UAE', field: 'out of 15 finalist teams', issuer: 'ITU with TDRA, Dubai', date: 'Oct — Dec 2026',
        detail: 'With ALERTE, among a competition of over 300 projects.',
        links: [{ label: 'Source code', url: 'https://github.com/RudyTchamba/ALERTE' }, { label: 'Hackathon page', url: 'https://aiforgood.itu.int/event/ai-for-good-sandbox-hackathon-united-arab-emirates/' }],
    },
    {
        place: 3, suffix: 'rd', title: 'FIFA World Cup 2026 Prediction Challenge', field: 'out of 6,453 participants, worldwide', issuer: 'DataCamp', date: 'Jun — Jul 2026',
        detail: 'Predicted scores, corners, cards and outcomes for all 104 matches with statistical models and historical data.',
        links: [{ label: 'Public leaderboard', url: 'https://datacamp.github.io/competitions-content/' }],
    },
    {
        place: 1, suffix: 'st', title: 'Nuit de l’Info, Yaoundé site', field: 'overnight programming competition', issuer: 'Nuit de l’Info, France', date: 'Dec 2025',
        detail: 'With the team project PaperLive.',
        links: [{ label: 'Source code', url: 'https://gitlab.com/scm42225/paperlive' }],
    },
];

export type Certification = { id: string; title: string; kind: string; issuer: string; date: string; topic: string; url: string };

/** The CV names no issuer or date for four of these; they stay empty rather than guessed. */
export const certifications: Certification[] = [
    { id: 'i3afd', title: 'Generative AI, I3AFD-LLM School', kind: 'Certificate of Completion', issuer: 'Université Clermont Auvergne (LIMOS) & University of Yaoundé I', date: 'April 2026', topic: 'Generative AI', url: drive('167lMep53R5DredhsEAVAgsE4NtNh1FZY') },
    { id: 'talend', title: 'Talend DI/ETL', kind: 'Technical certification in data integration and processing', issuer: '', date: '', topic: 'Data integration', url: drive('1BFARjak6sxLOO0D6CpJzDSau5GiDsJZR') },
    { id: 'sql', title: 'Associate Data Analyst in SQL', kind: 'Certificate of Accomplishment', issuer: '', date: '', topic: 'SQL', url: drive('1p3xsAag8t_U46_KBQI4cX2tKWIfecMc6') },
    { id: 'r', title: 'Data Analyst in R', kind: 'Certificate of Accomplishment', issuer: '', date: '', topic: 'R', url: drive('1UZhU2IaewXu4X6YFXOsoToqa7hazqJ2k') },
    { id: 'tidyverse', title: 'Introduction to the Tidyverse', kind: 'Certificate of Accomplishment', issuer: '', date: '', topic: 'R', url: drive('1mORtZBy_Ur8zCevwP6q08Egn3Tnk3Ki1') },
];

export type Involvement = { role: string; what: string; when: string; url?: string };

export const community: Involvement[] = [
    { role: 'Speaker', what: 'IAoundé Workshop: “LithOS: An Operating System for Efficient Machine Learning on GPUs”', when: '' },
    { role: 'Organising committee', what: 'IndabaX Cameroon, University of Ngaoundéré', when: 'May 2026', url: drive('1HZnWJPv-o_J5-M1_D-Mi_a45fxV-Xqu4') },
    { role: 'Local organising committee', what: 'I3AFD-LLM School on generative AI, 40 learners from several African countries', when: 'Mar — Apr 2026', url: drive('1Zw_sJGZhRw1mwfSVRoLlxlB6Ja5z4s6L') },
    { role: 'Member', what: 'MLNS2, CNRS–Cameroon associated research team', when: 'Since 2024', url: 'https://mlns2.org' },
    { role: 'Volunteer organiser', what: 'IAoundé (2025, 2026) and CRI 2025 conferences', when: '2025 — 2026' },
    { role: 'Participant', what: 'Cameroon International Tech Summit (CITS26)', when: 'Oct 2026', url: drive('1wcDZIhBv2cLhu7rwKolyWMWT47fXW5Ta') },
    { role: 'Participant', what: 'Zacharias Tanee Fomum Academic Excellence Seminar', when: '2023', url: drive('1v45rAtlgCvvN7seuNvSkEYoLv5byAH5F') },
    { role: 'Participant', what: 'DevFest Yaoundé', when: '2022, 2025' },
];

export const skills: { group: string; pillar: Pillar; items: string[] }[] = [
    { group: 'Languages', pillar: 'software', items: ['Python', 'SQL', 'PHP', 'JavaScript', 'R', 'Bash'] },
    { group: 'Machine learning', pillar: 'data', items: ['PyTorch', 'TensorFlow', 'Scikit-Learn', 'XGBoost', 'SHAP'] },
    { group: 'NLP & vision', pillar: 'data', items: ['Transformers', 'Hugging Face', 'LLM fine-tuning', 'CNN', 'Siamese networks', 'OpenCV'] },
    { group: 'Web development', pillar: 'software', items: ['Laravel', 'Django', 'Flask', 'FastAPI', 'React', 'HTML, CSS, JavaScript'] },
    { group: 'Data & infrastructure', pillar: 'software', items: ['PostgreSQL', 'MySQL', 'Docker', 'AWS (basics)'] },
    { group: 'Tools & methods', pillar: 'data', items: ['Git', 'CI/CD', 'PyTest', 'Jupyter', 'Excel', 'Power BI', 'Talend', 'KNIME', 'Hadoop', 'Pentaho'] },
];

export const sections = [
    { key: 'home', label: 'Home' }, { key: 'about', label: 'About' }, { key: 'projects', label: 'Projects' },
    { key: 'experience', label: 'Experience' }, { key: 'research', label: 'Research' },
    { key: 'certifications', label: 'Certifications' }, { key: 'contact', label: 'Contact' },
] as const;

export const navItems = [
    ...sections.slice(0, 6), { key: 'achievements', label: 'Achievements' }, sections[6],
];

/** A gives Experience and Education a page each; C holds both on one "Journey" page. */
export const navFor = (base: string): { key: string; label: string }[] =>
    base === 'a'
        ? navItems.flatMap((item) => (item.key === 'experience' ? [item, { key: 'education', label: 'Education' }] : [item]))
        : navItems.map((item) => (item.key === 'experience' ? { key: 'experience', label: 'Journey' } : item));
