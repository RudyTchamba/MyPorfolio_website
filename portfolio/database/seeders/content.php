<?php

/**
 * The initial content of the site, from the owner's CV (31 December 2026) and project files. Nothing is
 * added: what is not established stays empty or in draft. The telephone number and email address printed
 * on the CV are deliberately absent. `draft` keeps a record unpublished. `$t` pairs English and French;
 * a French text left out falls back to English on the French pages.
 *
 * Used by `php artisan portfolio:import-content` and by the seeder. Edit content in the dashboard, not here.
 */
$t = fn (string $en, string $fr = '') => array_filter(['en' => $en, 'fr' => $fr]);
$lines = fn (string ...$items) => array_map(fn ($i) => ['text' => ['en' => $i]], $items);
$link = fn (string $label, string $url, string $fr = '') => ['label' => array_filter(['en' => $label, 'fr' => $fr]), 'url' => $url];
$drive = fn (string $id) => "https://drive.google.com/file/d/$id/view";

return [
    // file name (in seeders/assets/photos) => [alternative text, caption, focus point, background removed]
    'photos' => [
        'cut-suit' => ['Rudy standing in a dark suit, one hand in a pocket', 'At CRI’2025, University of Yaoundé I', '50% 0%', true],
        'cut-data' => ['Rudy explaining something, both hands raised', 'Presenting, October 2026', '50% 0%', true],
        'cut-research' => ['Rudy thinking aloud during a presentation', 'Presenting, October 2026', '50% 0%', true],
        'cut-smile' => ['Rudy smiling while climbing a flight of stairs', 'October 2026', '50% 0%', true],
        'conference' => ['Rudy in a suit next to the CRI’2025 conference banner', 'CRI’2025 conference, December 2025', '68% 50%', false],
        'speaking' => ['Rudy speaking to an audience with a hand gesture', 'Speaking to a room, October 2026', '55% 30%', false],
        'gesture' => ['Rudy making a point with both hands', 'Working through an explanation', '45% 30%', false],
        'laptop' => ['Rudy seated with a laptop, listening', 'Listening, laptop open', '55% 30%', false],
        'slide' => ['Rudy pointing at a projected slide', 'Presenting a slide on credit scoring, October 2026', '80% 50%', false],
        'travel' => ['Rudy at an airport with a suitcase', 'On the way', '45% 8%', false],
        'outdoors' => ['Rudy in a yellow shirt, sitting outside against a wall', 'Outdoors', '50% 30%', false],
        'shirt' => ['Rudy in a white shirt', 'A quick self-portrait', '50% 35%', false],
        'tree-open' => ['Rudy seated next to a decorated tree, arms open', 'At home, in December', '55% 25%', false],
    ],

    'profile' => [
        'name' => 'Rudy Tchamba', 'brand_mark' => 'RT', 'photo' => 'cut-smile',
        'headline' => $t('Software engineering, data science and research', 'Génie logiciel, science des données et recherche'),
        'positioning' => $t('I build software, work with data, and investigate the questions behind both.', 'Je construis des logiciels, je travaille les données et j’étudie les questions que les deux soulèvent.'),
        'summary' => $t('Final-year Master’s student (Master 2) in Computer Science at the University of Yaoundé I, and a member of MLNS2, a CNRS–Cameroon associated research team.', 'Étudiant en dernière année de Master (Master 2) en informatique à l’Université de Yaoundé I, et membre de MLNS2, équipe de recherche associée CNRS–Cameroun.'),
        'availability' => $t('Looking for a graduation internship or a full-time position', 'À la recherche d’un stage de fin d’études ou d’un poste à plein temps'),
        'strengths' => $t('Rigorous work, learning quickly, and collaborating in multidisciplinary teams.', 'Travail rigoureux, apprentissage rapide et collaboration en équipes pluridisciplinaires.'),
        'motto' => $t('Every challenge is a lesson, and every step is a building block.'),
        'languages' => $t('French and English, professional proficiency', 'Français et anglais, maîtrise professionnelle'),
        'soft_skills' => $lines('Communication', 'Analytical rigour', 'Project management', 'Teamwork', 'Autonomy', 'Adaptability', 'Public speaking'),
        'location' => $t('Yaoundé, Cameroon', 'Yaoundé, Cameroun'),
    ],

    'settings' => [
        'site_name' => 'Rudy Tchamba',
        'seo_description' => $t('Rudy Tchamba: software engineering, data science and research. Yaoundé, Cameroon.', 'Rudy Tchamba : génie logiciel, science des données et recherche. Yaoundé, Cameroun.'),
        'sections' => [
            'about' => ['title' => $t('About me.', 'À propos.'), 'intro' => []],
            'projects' => ['title' => $t('Work', 'Travaux'), 'intro' => $t('Software and data projects, from competition platforms to business applications.', 'Projets logiciels et data, des plateformes de compétition aux applications métier.')],
            'experience' => ['title' => $t('Where I have worked.', 'Là où j’ai travaillé.'), 'intro' => $t('Internships in software development and data. What I did at each is listed as it was, including when it was part of a team’s work.', 'Stages en développement logiciel et en données. Ce que j’y ai fait est présenté tel quel, y compris quand c’était un travail d’équipe.')],
            'education' => ['title' => $t('What I have studied.', 'Ce que j’ai étudié.'), 'intro' => $t('Degrees and academic programmes only. Courses and certificates have their own page.', 'Diplômes et cursus académiques uniquement. Cours et certificats ont leur propre page.')],
            'research' => ['title' => $t('Research', 'Recherche'), 'intro' => $t('Where I have done research, with whom, and what I did there.', 'Où j’ai fait de la recherche, avec qui, et ce que j’y ai fait.')],
            'certifications' => ['title' => $t('Certifications', 'Certifications'), 'intro' => $t('Each one opens the certificate itself.', 'Chacune ouvre le certificat lui-même.')],
            'achievements' => ['title' => $t('Recognition', 'Distinctions'), 'intro' => $t('Competition results, and the community work around them.', 'Résultats en compétition et engagement associatif.')],
            'contact' => ['title' => $t('Say hello.', 'Dites bonjour.'), 'intro' => $t('An internship, a position, a project or a research question: write and tell me about it.', 'Un stage, un poste, un projet ou une question de recherche : écrivez-moi.')],
        ],
    ],

    'copy' => [
        'certs_text' => $t('Five certificates, from generative AI to data integration and analysis with SQL and R.', 'Cinq certificats, de l’IA générative à l’intégration et l’analyse de données avec SQL et R.'),
    ],
    'gallery' => ['conference', 'speaking', 'laptop', 'cut-smile'],

    'social' => [
        ['label' => 'GitHub', 'kind' => 'github', 'url' => 'https://github.com/RudyTchamba'],
        ['label' => 'LinkedIn', 'kind' => 'linkedin', 'url' => 'https://www.linkedin.com/in/rudy-itiel/'],
    ],

    // group slug => [name, pillar, [skill => [kind, bundled logo]]]
    'skills' => [
        'languages' => [$t('Languages', 'Langages'), 'software', ['Python' => ['language', 'python.svg'], 'SQL' => ['language', 'glyph:database'], 'PHP' => ['language', 'php.svg'], 'JavaScript' => ['language', 'javascript.svg'], 'R' => ['language', 'r.svg'], 'Bash' => ['language', 'bash.svg']]],
        'machine-learning' => [$t('Machine learning', 'Apprentissage automatique'), 'data', ['PyTorch' => ['technology', 'pytorch.svg'], 'TensorFlow' => ['technology', 'tensorflow.svg'], 'Scikit-Learn' => ['technology', 'scikit-learn.svg'], 'XGBoost' => ['technology', 'xgboost.png'], 'SHAP' => ['method', 'glyph:chart']]],
        'nlp-vision' => [$t('NLP & vision', 'TAL et vision'), 'data', ['Transformers' => ['technology', 'huggingface.svg'], 'Hugging Face' => ['technology', 'huggingface.svg'], 'LLM fine-tuning' => ['method', 'glyph:tune'], 'CNN' => ['method', 'glyph:grid'], 'Siamese networks' => ['method', 'glyph:twins'], 'OpenCV' => ['technology', 'opencv.svg']]],
        'web' => [$t('Web development', 'Développement web'), 'software', ['Laravel' => ['technology', 'laravel.svg'], 'Django' => ['technology', 'django.svg'], 'Flask' => ['technology', 'flask.svg'], 'FastAPI' => ['technology', 'fastapi.svg'], 'React' => ['technology', 'react.svg'], 'HTML, CSS, JavaScript' => ['technology', 'html5.svg,css3.svg,javascript.svg']]],
        'data-infrastructure' => [$t('Data & infrastructure', 'Données et infrastructure'), 'software', ['PostgreSQL' => ['tool', 'postgresql.svg'], 'MySQL' => ['tool', 'mysql.svg'], 'Docker' => ['tool', 'docker.svg'], 'AWS (basics)' => ['tool', 'aws.svg']]],
        'tools' => [$t('Tools & methods', 'Outils et méthodes'), 'data', ['Git' => ['tool', 'git.svg'], 'CI/CD' => ['method', 'glyph:loop'], 'PyTest' => ['tool', 'pytest.svg'], 'Jupyter' => ['tool', 'jupyter.svg'], 'Excel' => ['tool', 'excel.svg'], 'Power BI' => ['tool', 'power-bi.svg'], 'Talend' => ['tool', 'talend.svg'], 'KNIME' => ['tool', 'knime.svg'], 'Hadoop' => ['tool', 'hadoop.svg'], 'Pentaho' => ['tool', 'pentaho.png']]],
    ],
    // Used by projects and positions, but not listed in the toolbox.
    'other_skills' => ['AI agents' => ['method', 'glyph:agent'], 'Knowledge bases' => ['method', 'glyph:book'], 'Whisper' => ['technology', 'glyph:wave'], 'TypeScript' => ['language', 'typescript.svg'], 'SQLite' => ['tool', 'sqlite.svg'], 'ChromaDB' => ['tool', 'chromadb.png']],

    'projects' => [
        [
            'slug' => 'alerte', 'title' => $t('ALERTE', 'ALERTE'), 'mark' => 'ALERTE', 'type' => 'hackathon', 'type_label' => $t('AI platform', 'Plateforme d’IA'), 'work_status' => 'completed', 'featured' => true,
            'pillars' => ['software', 'data'], 'start_date' => '2026', 'skills' => ['AI agents', 'Knowledge bases', 'Python', 'FastAPI', 'React', 'TypeScript', 'SQLite', 'ChromaDB'],
            'summary' => $t('A platform of knowledge bases and AI agents that simulates crisis situations to find legal and institutional gaps. Case study: flood warnings.', 'Une plateforme de bases de connaissances et d’agents IA qui simule des situations de crise pour repérer les lacunes juridiques et institutionnelles. Cas d’étude : alerte aux inondations.'),
            'highlights' => $lines(
                'A team of three: third place among 15 finalist teams at the ITU AI for Good hackathon in the United Arab Emirates, in a competition with over 300 projects.',
                'In a drill, each institution is played by an AI agent or a person, who may act only within its documented legal mandate and must cite the text behind each decision.',
                'Possible policy gaps are detected by explicit rules, with their chain of evidence, and left for people to review. Scenarios are fictional and labelled as such.',
            ),
            'links' => [$link('Source code', 'https://github.com/RudyTchamba/ALERTE', 'Code source'), $link('Hackathon page', 'https://aiforgood.itu.int/event/ai-for-good-sandbox-hackathon-united-arab-emirates/', 'Page du hackathon')],
            'illustration' => 'alerte', 'illustration_steps' => $lines('A flood scenario begins', 'AI agents consult knowledge bases', 'The situation is played through', 'A legal or institutional gap appears'),
        ],
        [
            'slug' => 'latex-codet5p', 'title' => $t('LaTeX generation with CodeT5p', 'Génération de LaTeX avec CodeT5p'), 'mark' => 'LaTeX', 'type' => 'ai-data', 'type_label' => $t('Machine learning', 'Apprentissage automatique'), 'work_status' => 'completed', 'featured' => true,
            'pillars' => ['data'], 'skills' => ['PyTorch', 'Hugging Face'],
            'summary' => $t('A fine-tuned CodeT5p model that writes LaTeX code from a description in natural language.', 'Un modèle CodeT5p affiné qui écrit du code LaTeX à partir d’une description en langage naturel.'),
            'highlights' => $lines('Built the data preparation pipeline: collection, cleaning and tokenisation.', 'Fine-tuned CodeT5p with PyTorch and Hugging Face.', 'Evaluated outputs automatically by checking that the produced code compiles.'),
            'illustration' => 'latex', 'illustration_steps' => $lines('Describe it in words', 'The model writes LaTeX', 'Checked: the code compiles'),
        ],
        [
            'slug' => 'face-id', 'title' => $t('One-shot face recognition', 'Reconnaissance faciale « one-shot »'), 'mark' => 'Face ID', 'type' => 'ai-data', 'type_label' => $t('Computer vision', 'Vision par ordinateur'), 'work_status' => 'completed', 'featured' => true,
            'pillars' => ['data', 'software'], 'skills' => ['Siamese networks'],
            'summary' => $t('An authentication application that recognises a person from a single reference image.', 'Une application d’authentification qui reconnaît une personne à partir d’une seule image de référence.'),
            'highlights' => $lines('Implemented one-shot learning with Siamese networks trained on the LFW dataset.', 'Validated it with face-pair similarity tests and built the verification application around the model.'),
            'illustration' => 'face-id', 'illustration_steps' => $lines('One reference image', 'Two identical networks compare', 'Same person: accepted', 'Someone else: refused'),
        ],
        [
            'slug' => 'paperlive', 'title' => $t('PaperLive', 'PaperLive'), 'mark' => 'Paper', 'type' => 'hackathon', 'type_label' => $t('Competition project', 'Projet de compétition'), 'work_status' => 'completed', 'featured' => true,
            'pillars' => ['software'], 'start_date' => '2025-12',
            'summary' => $t('Team project from Nuit de l’Info, a national overnight programming competition. First place at the Yaoundé site.', 'Projet d’équipe de la Nuit de l’Info, compétition nationale de programmation sur une nuit. Première place au site de Yaoundé.'),
            'links' => [$link('Source code', 'https://gitlab.com/scm42225/paperlive', 'Code source'), $link('Challenge', 'https://nuitdelinfo.com/defis/511', 'Défi')],
            'illustration' => 'night', 'illustration_steps' => $lines('Nuit de l’Info: one night', 'Built as a team', 'First place, Yaoundé site'),
        ],
        [
            'slug' => 'whisper-subtitles', 'title' => $t('Automatic subtitles with Whisper', 'Sous-titrage automatique avec Whisper'), 'mark' => 'Whisper', 'type' => 'software', 'type_label' => $t('Speech to text', 'Transcription vocale'), 'work_status' => 'completed',
            'pillars' => ['data', 'software'], 'start_date' => '2023-10', 'end_date' => '2024-01', 'skills' => ['Whisper'],
            'summary' => $t('Turns a YouTube video into synchronised subtitle files.', 'Transforme une vidéo YouTube en fichiers de sous-titres synchronisés.'),
            'highlights' => $lines('Built the audio extraction and speech-to-text pipeline on OpenAI’s Whisper model.', 'Produced synchronised SRT files ready for video players.'),
        ],
        [
            'slug' => 'health-applications', 'title' => $t('Public health business applications', 'Applications métier de santé publique'), 'mark' => 'Health', 'type' => 'software', 'type_label' => $t('Software', 'Logiciel'), 'work_status' => 'completed',
            'pillars' => ['software'], 'start_date' => '2024-10', 'end_date' => '2025-09', 'skills' => ['Laravel', 'PHP', 'MySQL', 'PostgreSQL'],
            'summary' => $t('Contributions to four applications at MIT-Service: student records, blood bank, vaccination tracking and planning.', 'Contributions à quatre applications chez MIT-Service : dossiers étudiants, banque de sang, suivi vaccinal et planification.'),
            'highlights' => $lines('Designed Laravel modules that improve data reliability across several national institutions.', 'Modelled relational databases and built data entry and query interfaces.', 'Took part in testing and maintenance with Git, in a development team.'),
        ],
        [
            'slug' => 'tontine', 'title' => $t('Tontine management application', 'Application de gestion de tontine'), 'mark' => 'Tontine', 'type' => 'software', 'work_status' => 'completed',
            'pillars' => ['software'], 'start_date' => '2022-10', 'end_date' => '2023-01', 'skills' => ['SQL'],
            'summary' => $t('Manages a rotating savings group: members, contributions and loans.', 'Gère une tontine : membres, cotisations et prêts.'),
            'highlights' => $lines('Designed the database schema and developed the core features.', 'Automated contribution tracking and statistical reports for administrators.'),
        ],
    ],

    'organisations' => [
        ['slug' => 'uy1', 'name' => 'University of Yaoundé I', 'kind' => 'university', 'relation' => $t('Bachelor’s graduate and current Master’s student', 'Licencié et étudiant en Master'), 'note' => $t('Yaoundé, Cameroon.', 'Yaoundé, Cameroun.')],
        ['slug' => 'ummisco', 'name' => 'UMMISCO', 'kind' => 'laboratory', 'relation' => $t('Data intern and laboratory technician, Jul – Oct 2025', 'Stagiaire data et technicien de laboratoire, juil. – oct. 2025'), 'note' => $t('At the University of Yaoundé I.', 'À l’Université de Yaoundé I.')],
        ['slug' => 'mlns2', 'name' => 'MLNS²', 'long_name' => 'Machine Learning, Network, System and Security', 'kind' => 'team', 'relation' => $t('Member since 2024', 'Membre depuis 2024'), 'note' => $t('CNRS–Cameroon associated team.', 'Équipe associée CNRS–Cameroun.'), 'lead' => 'Prof. Alain Tchana (Grenoble INP)', 'url' => 'https://mlns2.org', 'url_label' => $t('mlns2.org'), 'partners' => ['uy1', 'polytechnique-yaounde', 'uga', 'enseeiht', 'cnrs']],
        ['slug' => 'i3afd', 'name' => 'I3AFD-LLM School', 'kind' => 'school', 'relation' => $t('Participant and local organising committee, 2026', 'Participant et comité local d’organisation, 2026'), 'note' => $t('International school on generative AI, 30 March to 11 April 2026, University of Yaoundé I, with UCA-LIMOS, CNRS and CAIS.')],
        ['slug' => 'polytechnique-yaounde', 'name' => 'Polytechnique Yaoundé', 'kind' => 'university', 'affiliated' => false],
        ['slug' => 'uga', 'name' => 'Université Grenoble Alpes', 'kind' => 'university', 'affiliated' => false],
        ['slug' => 'enseeiht', 'name' => 'ENSEEIHT Toulouse', 'kind' => 'university', 'affiliated' => false],
        ['slug' => 'cnrs', 'name' => 'CNRS', 'kind' => 'other', 'affiliated' => false],
    ],
    'people' => [['name' => 'Prof. Alain Tchana', 'title' => $t('Grenoble INP')]],

    'research' => [
        [
            'slug' => 'cost-sensitive-credit-scoring', 'short_title' => $t('Cost-sensitive credit scoring', 'Scoring de crédit sensible aux coûts'), 'nature' => $t('Master’s research', 'Recherche de Master'), 'work_status' => 'ongoing', 'start_date' => '2025', 'end_date' => '2026', 'figure' => 'costs', 'pillars' => ['data', 'research'],
            'title' => ['fr' => 'Modèles de régression logistique pour le credit scoring tenant compte des coûts et pertes/gains de prédiction', 'en' => 'Logistic regression models for credit scoring that account for prediction costs, losses and gains'], 'title_lang' => 'fr',
            'summary' => $t('Credit scoring where a wrong prediction has a price, and the two kinds of error do not cost the same.', 'Un scoring de crédit où une mauvaise prédiction a un prix, et où les deux erreurs ne coûtent pas la même chose.'),
            'context' => $t('Lending to someone who will default and refusing someone who would have repaid are different mistakes, with different losses and missed gains.'),
            'methods' => $lines('Logistic regression', 'Accounting for the costs, losses and gains of predictions'), 'organisations' => ['uy1'], 'image' => 'slide',
        ],
        [
            'slug' => 'mlns2', 'title' => $t('Research with the MLNS² team', 'Recherche avec l’équipe MLNS²'), 'short_title' => $t('Work with the MLNS² team', 'Travail avec l’équipe MLNS²'), 'nature' => $t('Research team', 'Équipe de recherche'), 'work_status' => 'ongoing', 'start_date' => '2024', 'figure' => 'stack', 'pillars' => ['research'],
            'summary' => $t('A CNRS–Cameroon associated team working on machine learning, networks, systems and security.', 'Une équipe associée CNRS–Cameroun travaillant sur l’apprentissage automatique, les réseaux, les systèmes et la sécurité.'),
            'activities' => $lines('Training sessions and seminars on virtualisation, operating systems and networking.', 'Scientific talks by the KrakOS team.'),
            'organisations' => ['mlns2'], 'people' => [['Prof. Alain Tchana', $t('Leads the team', 'Dirige l’équipe')]],
        ],
        [
            'slug' => 'ummisco-reproduction', 'title' => $t('Reproducing published methods, and building credit scoring models', 'Reproduire des méthodes publiées et construire des modèles de scoring'), 'short_title' => $t('Laboratory work at UMMISCO', 'Travail de laboratoire à l’UMMISCO'), 'nature' => $t('Laboratory work', 'Travail de laboratoire'), 'work_status' => 'completed', 'start_date' => '2025-07', 'end_date' => '2025-10', 'figure' => 'replication', 'pillars' => ['data', 'research'],
            'summary' => $t('Laboratory internship: implementing methods from scientific papers, then designing and validating predictive models.', 'Stage en laboratoire : implémenter des méthodes d’articles scientifiques, puis concevoir et valider des modèles prédictifs.'),
            'context' => $t('Work carried out as a data intern and laboratory technician.'),
            'objective' => $t('Reproduce the results reported in scientific papers, and leave implementations the laboratory can reuse.'),
            'contributions' => $lines('Implemented methodologies and models from scientific papers to reproduce the authors’ results.', 'Produced documented, reusable implementations for the laboratory.', 'Designed and validated predictive credit scoring models, with data cleaning, feature engineering and iterative improvement.', 'Added interpretability so that end users can understand a model’s decisions.'),
            'methods' => $lines('Reproduction of published results', 'Feature engineering', 'Model interpretability'), 'skills' => ['Scikit-Learn', 'XGBoost'], 'organisations' => ['ummisco', 'uy1'],
        ],
    ],

    'outputs' => [
        ['title' => $t('Reusable implementations of published methods'), 'type' => 'software', 'note' => $t('Made for the laboratory. Not public.', 'Réalisées pour le laboratoire. Non publiques.'), 'research' => 'ummisco-reproduction'],
        ['title' => $t('LithOS: An Operating System for Efficient Machine Learning on GPUs'), 'type' => 'presentation', 'venue' => 'IAoundé Workshop', 'note' => $t('A talk on a system published by researchers at Carnegie Mellon University and Meta (SOSP 2025). Not my own research.', 'Un exposé sur un système publié par des chercheurs de Carnegie Mellon University et Meta (SOSP 2025). Ce n’est pas ma recherche.'), 'url' => 'https://arxiv.org/abs/2504.15465', 'url_label' => $t('The paper', 'L’article')],
    ],

    'education' => [
        ['degree' => $t('Master 2 in Computer Science', 'Master 2 en informatique'), 'field' => $t('Specialisation: Data Science', 'Spécialité : science des données'), 'institution' => 'University of Yaoundé I', 'start_date' => '2025', 'end_date' => '2026', 'current' => true, 'research' => 'cost-sensitive-credit-scoring'],
        ['degree' => $t('Bachelor’s degree in Computer Science', 'Licence en informatique'), 'institution' => 'University of Yaoundé I', 'start_date' => '2021', 'end_date' => '2024'],
        ['degree' => $t('GCE Advanced Level', 'GCE Advanced Level'), 'field' => $t('Science stream', 'Série scientifique'), 'institution' => 'GBHS Ekounou', 'start_date' => '2019', 'end_date' => '2020'],
    ],

    'experiences' => [
        ['organisation' => 'UMMISCO', 'role' => $t('Data Intern, Laboratory Technician', 'Stagiaire data, technicien de laboratoire'), 'location' => 'University of Yaoundé I', 'start_date' => '2025-07', 'end_date' => '2025-10',
            'summary' => $t('Reproduced methods from scientific papers; built and validated credit scoring models.', 'Reproduction de méthodes d’articles scientifiques ; construction et validation de modèles de scoring.'),
            'highlights' => $lines('Implemented methods and models from scientific papers, and documented reusable implementations for the laboratory.', 'Designed and validated predictive credit scoring models, with interpretability for end users.'),
            'skills' => ['Scikit-Learn', 'XGBoost'], 'research' => 'ummisco-reproduction', 'pillars' => ['data', 'research']],
        ['organisation' => 'MIT-Service Sarl', 'role' => $t('Developer Intern', 'Stagiaire développeur'), 'location' => 'Yaoundé, Cameroon', 'start_date' => '2024-10', 'end_date' => '2025-09',
            'summary' => $t('Contributed to four business applications for the public health sector.', 'Contribution à quatre applications métier pour le secteur de la santé publique.'),
            'highlights' => $lines('Contributed to four applications: student records management, blood bank, vaccination tracking and planning.', 'Designed Laravel/PHP modules that improve data reliability across several national institutions.', 'Modelled relational databases, built data entry and query interfaces, and took part in testing and maintenance with Git, in a team.'),
            'skills' => ['Laravel', 'PHP', 'MySQL', 'PostgreSQL', 'Git'], 'project' => 'health-applications', 'pillars' => ['software']],
        ['organisation' => 'IREX Cameroon', 'role' => $t('Intern', 'Stagiaire'), 'location' => 'Remote', 'start_date' => '2024-07', 'end_date' => '2024-10',
            'summary' => $t('Remote assignments, digital communication and collaborative tools.', 'Missions à distance, communication numérique et outils collaboratifs.'),
            'highlights' => $lines('Carried out remote assignments, strengthening digital communication, self-organisation and collaborative tools.', 'Delivered on time, with regular follow-ups with the supervising team.')],
        ['organisation' => 'TE-SEA', 'role' => $t('Developer Intern', 'Stagiaire développeur'), 'location' => 'Yaoundé, Cameroon', 'start_date' => '2023-07', 'end_date' => '2023-08',
            'summary' => $t('Modules for a CMS that lets faculty researchers publish their own website.', 'Modules d’un CMS permettant aux enseignants-chercheurs de publier leur site.'),
            'highlights' => $lines('Developed modules for an automated website generation CMS for faculty researchers.', 'Implemented user data management and dynamic templating, so a researcher can publish a site without technical skills.'), 'pillars' => ['software']],
    ],

    'achievements' => [
        ['title' => $t('ITU AI for Good Lab Hackathon UAE'), 'kind' => 'competition', 'rank' => 3, 'scope' => $t('out of 15 finalist teams', 'sur 15 équipes finalistes'), 'issuer' => 'ITU with TDRA, Dubai', 'date' => '2026-10', 'end_date' => '2026-12',
            'description' => $t('With ALERTE, among a competition of over 300 projects.', 'Avec ALERTE, dans une compétition de plus de 300 projets.'),
            'links' => [$link('Source code', 'https://github.com/RudyTchamba/ALERTE', 'Code source'), $link('Hackathon page', 'https://aiforgood.itu.int/event/ai-for-good-sandbox-hackathon-united-arab-emirates/', 'Page du hackathon')]],
        ['title' => $t('FIFA World Cup 2026 Prediction Challenge'), 'kind' => 'competition', 'rank' => 3, 'scope' => $t('out of 6,453 participants, worldwide', 'sur 6 453 participants dans le monde'), 'issuer' => 'DataCamp', 'date' => '2026-06', 'end_date' => '2026-07',
            'description' => $t('Predicted scores, corners, cards and outcomes for all 104 matches with statistical models and historical data.', 'Prédiction des scores, corners, cartons et résultats des 104 matchs avec des modèles statistiques et des données historiques.'),
            'links' => [$link('Public leaderboard', 'https://datacamp.github.io/competitions-content/', 'Classement public')]],
        ['title' => $t('Nuit de l’Info, Yaoundé site', 'Nuit de l’Info, site de Yaoundé'), 'kind' => 'competition', 'rank' => 1, 'scope' => $t('overnight programming competition', 'compétition de programmation sur une nuit'), 'issuer' => 'Nuit de l’Info, France', 'date' => '2025-12',
            'description' => $t('With the team project PaperLive.', 'Avec le projet d’équipe PaperLive.'), 'links' => [$link('Source code', 'https://gitlab.com/scm42225/paperlive', 'Code source')]],
    ],

    // The CV names no issuer or date for four of these: they stay empty rather than guessed.
    'certifications' => [
        ['slug' => 'generative-ai-i3afd', 'official_name' => 'Generative AI, I3AFD-LLM School', 'kind' => 'course', 'kind_label' => $t('Certificate of Completion'), 'issuer' => 'Université Clermont Auvergne (LIMOS) & University of Yaoundé I', 'issue_date' => '2026-04', 'category' => $t('Generative AI', 'IA générative'), 'verification_url' => $drive('167lMep53R5DredhsEAVAgsE4NtNh1FZY')],
        ['slug' => 'talend-di-etl', 'official_name' => 'Talend DI/ETL', 'kind' => 'certification', 'kind_label' => $t('Technical certification in data integration and processing'), 'category' => $t('Data integration', 'Intégration de données'), 'verification_url' => $drive('1BFARjak6sxLOO0D6CpJzDSau5GiDsJZR')],
        ['slug' => 'associate-data-analyst-sql', 'official_name' => 'Associate Data Analyst in SQL', 'kind' => 'course', 'kind_label' => $t('Certificate of Accomplishment'), 'category' => $t('SQL'), 'verification_url' => $drive('1p3xsAag8t_U46_KBQI4cX2tKWIfecMc6')],
        ['slug' => 'data-analyst-r', 'official_name' => 'Data Analyst in R', 'kind' => 'course', 'kind_label' => $t('Certificate of Accomplishment'), 'category' => $t('R'), 'verification_url' => $drive('1UZhU2IaewXu4X6YFXOsoToqa7hazqJ2k')],
        ['slug' => 'introduction-to-the-tidyverse', 'official_name' => 'Introduction to the Tidyverse', 'kind' => 'course', 'kind_label' => $t('Certificate of Accomplishment'), 'category' => $t('R'), 'verification_url' => $drive('1mORtZBy_Ur8zCevwP6q08Egn3Tnk3Ki1')],
    ],

    'involvements' => [
        ['role' => $t('Speaker', 'Intervenant'), 'what' => $t('IAoundé Workshop: “LithOS: An Operating System for Efficient Machine Learning on GPUs”')],
        ['role' => $t('Organising committee', 'Comité d’organisation'), 'what' => $t('IndabaX Cameroon, University of Ngaoundéré'), 'period' => $t('May 2026', 'mai 2026'), 'url' => $drive('1HZnWJPv-o_J5-M1_D-Mi_a45fxV-Xqu4')],
        ['role' => $t('Local organising committee', 'Comité local d’organisation'), 'what' => $t('I3AFD-LLM School on generative AI, 40 learners from several African countries'), 'period' => $t('Mar — Apr 2026', 'mars — avr. 2026'), 'url' => $drive('1Zw_sJGZhRw1mwfSVRoLlxlB6Ja5z4s6L')],
        ['role' => $t('Member', 'Membre'), 'what' => $t('MLNS2, CNRS–Cameroon associated research team'), 'period' => $t('Since 2024', 'Depuis 2024'), 'url' => 'https://mlns2.org'],
        ['role' => $t('Volunteer organiser', 'Organisateur bénévole'), 'what' => $t('IAoundé (2025, 2026) and CRI 2025 conferences'), 'period' => $t('2025 — 2026')],
        ['role' => $t('Participant', 'Participant'), 'what' => $t('Cameroon International Tech Summit (CITS26)'), 'period' => $t('Oct 2026', 'oct. 2026'), 'url' => $drive('1wcDZIhBv2cLhu7rwKolyWMWT47fXW5Ta')],
        ['role' => $t('Participant', 'Participant'), 'what' => $t('Zacharias Tanee Fomum Academic Excellence Seminar'), 'period' => $t('2023'), 'url' => $drive('1v45rAtlgCvvN7seuNvSkEYoLv5byAH5F')],
        ['role' => $t('Participant', 'Participant'), 'what' => $t('DevFest Yaoundé'), 'period' => $t('2022, 2025')],
    ],

    'story' => [
        ['title' => $t('How I got here', 'Comment j’en suis arrivé là'), 'photo' => 'travel', 'notes' => 'To add: what first drew you to computer science?',
            'body' => $t("I took a GCE Advanced Level in science at GBHS Ekounou, then a Bachelor’s degree in Computer Science at the University of Yaoundé I, from 2021 to 2024. I am now in the second year of a Master’s there, specialising in Data Science.\n\nInternships ran alongside the studies: modules for a website builder for researchers at TE-SEA, remote work with IREX Cameroon, business applications for the public health sector at MIT-Service, and laboratory work at UMMISCO.")],
        ['title' => $t('How I approach work', 'Comment j’aborde le travail'), 'photo' => 'outdoors', 'notes' => 'To add: how would the people you work with describe you?',
            'body' => $t("At UMMISCO I implemented methods from scientific papers to reproduce their authors’ results, and left documented code that the laboratory could reuse.\n\nI also built credit scoring models there, and added interpretability so that the people using them can understand a decision. I work rigorously, learn quickly and collaborate in multidisciplinary teams.")],
        ['title' => $t('What I am trying to find out', 'Ce que je cherche à comprendre'), 'photo' => 'gesture',
            'body' => $t("My Master’s research is about credit scoring when the two ways of being wrong do not cost the same: lending to someone who will default, and refusing someone who would have repaid.\n\nSince 2024 I have also been a member of MLNS², a CNRS–Cameroon associated team, where training sessions, seminars and talks cover machine learning, operating systems, virtualisation and networks.")],
        ['title' => $t('Beyond my own screen', 'Au-delà de mon écran'), 'photo' => 'shirt',
            'body' => $t("I help the community around the field meet: organising committees for IndabaX Cameroon and the I3AFD-LLM School in 2026, volunteering at IAoundé and CRI’2025, and presenting LithOS, a system published by other researchers, at the IAoundé Workshop.\n\nI have also worked against the clock in a team: the Nuit de l’Info programming night, and the AI for Good hackathon with ALERTE.")],
        ['title' => $t('Off the clock', 'En dehors du travail'), 'photo' => 'tree-open', 'draft' => true,
            'notes' => "What do you enjoy when you are not working?\nWhat kind of problems or places would you like to work on next?"],
    ],

    'pillars' => [
        'software' => ['title' => $t('Software Engineering', 'Génie logiciel'), 'short_title' => $t('Software', 'Logiciel'), 'verbs' => $t('Design · Build · Ship', 'Concevoir · Construire · Livrer'), 'photo' => 'cut-suit',
            'summary' => $t('Applications, platforms and information systems, from the data model to the interface.', 'Applications, plateformes et systèmes d’information, du modèle de données à l’interface.'),
            'feature_kind' => 'project', 'feature_project' => 'alerte', 'feature_label' => $t('Featured', 'À la une'), 'feature_note' => $t('3rd place, ITU AI for Good', '3e place, ITU AI for Good')],
        'data' => ['title' => $t('Data Science & AI', 'Science des données et IA'), 'short_title' => $t('Data & AI', 'Data et IA'), 'verbs' => $t('Explore · Model · Evaluate', 'Explorer · Modéliser · Évaluer'), 'photo' => 'cut-data',
            'summary' => $t('Analysis, machine learning and experiments that turn data into usable decisions.', 'Analyse, apprentissage automatique et expériences qui transforment des données en décisions.'),
            'feature_kind' => 'skills', 'feature_category' => 'machine-learning', 'feature_label' => $t('Working with', 'Avec')],
        'research' => ['title' => $t('Research', 'Recherche'), 'short_title' => $t('Research', 'Recherche'), 'verbs' => $t('Question · Test · Report', 'Questionner · Tester · Rapporter'), 'photo' => 'cut-research',
            'summary' => $t('Framing precise questions, testing them, and being clear about what is not yet known.', 'Poser des questions précises, les éprouver et dire clairement ce qui reste inconnu.'),
            'feature_kind' => 'text', 'feature_label' => $t('Investigating', 'En cours d’étude'), 'feature_url' => '/research', 'feature_note' => $t('All research', 'Toute la recherche'),
            'feature_text' => $t('Credit scoring that counts what a wrong prediction costs, and research with the MLNS² team.', 'Un scoring de crédit qui compte le coût d’une erreur, et la recherche avec l’équipe MLNS².')],
    ],

    // [English, French, section, shown in the footer]
    'navigation' => [
        ['Home', 'Accueil', 'home', false], ['About', 'À propos', 'about', true], ['Projects', 'Projets', 'projects', true],
        ['Experience', 'Expérience', 'experience', false], ['Education', 'Formation', 'education', false], ['Research', 'Recherche', 'research', true],
        ['Certifications', 'Certifications', 'certifications', true], ['Achievements', 'Distinctions', 'achievements', false], ['Contact', 'Contact', 'contact', true],
    ],
];
