/* The longer account on the About page. A and C present it differently and share these words. */
import { photos, type Photo } from './photos';

/** Facts from the CV and project files. What only I can say is left as a marked draft. */
export const storyChapters: { key: string; title: string; photo: Photo; text: string[]; draft?: string[] }[] = [
    {
        key: 'road', title: 'How I got here', photo: photos.travel,
        text: [
            'I took a GCE Advanced Level in science at GBHS Ekounou, then a Bachelor’s degree in Computer Science at the University of Yaoundé I, from 2021 to 2024. I am now in the second year of a Master’s there, specialising in Data Science.',
            'Internships ran alongside the studies: modules for a website builder for researchers at TE-SEA, remote work with IREX Cameroon, business applications for the public health sector at MIT-Service, and laboratory work at UMMISCO.',
        ],
        draft: ['What first drew you to computer science?'],
    },
    {
        key: 'approach', title: 'How I approach work', photo: photos.outdoors,
        text: [
            'At UMMISCO I implemented methods from scientific papers to reproduce their authors’ results, and left documented code that the laboratory could reuse.',
            'I also built credit scoring models there, and added interpretability so that the people using them can understand a decision. I work rigorously, learn quickly and collaborate in multidisciplinary teams.',
        ],
        draft: ['How would the people you work with describe you?'],
    },
    {
        key: 'research', title: 'What I am trying to find out', photo: photos.gesture,
        text: [
            'My Master’s research is about credit scoring when the two ways of being wrong do not cost the same: lending to someone who will default, and refusing someone who would have repaid.',
            'Since 2024 I have also been a member of MLNS², a CNRS–Cameroon associated team, where training sessions, seminars and talks cover machine learning, operating systems, virtualisation and networks.',
        ],
    },
    {
        key: 'people', title: 'Beyond my own screen', photo: photos.shirt,
        text: [
            'I help the community around the field meet: organising committees for IndabaX Cameroon and the I3AFD-LLM School in 2026, volunteering at IAoundé and CRI’2025, and presenting LithOS, a system published by other researchers, at the IAoundé Workshop.',
            'I have also worked against the clock in a team: the Nuit de l’Info programming night, and the AI for Good hackathon with ALERTE.',
        ],
    },
    {
        key: 'off', title: 'Off the clock', photo: photos.treeOpen,
        text: [],
        draft: ['What do you enjoy when you are not working? (sport, music, reading, games…)', 'What kind of problems or places would you like to work on next?'],
    },
];
