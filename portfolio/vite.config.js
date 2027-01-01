import inertia from '@inertiajs/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        laravel({ input: ['resources/js/app.tsx'], refresh: true }),
        inertia(),
        react(),
    ],
    // Never inline assets as data: URIs; the Content Security Policy is stricter without them.
    build: { assetsInlineLimit: 0 },
    // An IPv4 address, because a Content Security Policy cannot name the IPv6 one.
    server: { host: '127.0.0.1', watch: { ignored: ['**/storage/framework/views/**', '**/.pgdata/**'] } },
});
