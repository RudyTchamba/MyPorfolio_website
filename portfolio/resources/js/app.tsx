import { createInertiaApp } from '@inertiajs/react';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/geist';
import '../css/app.css';
import PublicLayout from './layouts/PublicLayout';

createInertiaApp({
    pages: './pages',
    // Public pages share one persistent layout. Dashboard pages bring their own.
    layout: (name) => (name.startsWith('Public/') ? PublicLayout : undefined),
    strictMode: true,
    progress: false,
});
