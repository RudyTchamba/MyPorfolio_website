// Settles the "system" theme before the first paint. A file rather than an inline script, for the CSP.
(function () {
    var root = document.documentElement;
    if (root.dataset.themeChoice === 'system') {
        root.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
})();
