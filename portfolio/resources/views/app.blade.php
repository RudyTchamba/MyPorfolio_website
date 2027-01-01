@php
    $theme = \App\Http\Middleware\HandleInertiaRequests::theme(request());
@endphp
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}" data-direction="a" data-nav="{{ \App\Http\Middleware\HandleInertiaRequests::navMode(request()) }}" data-theme-choice="{{ $theme }}" data-theme="{{ $theme === 'dark' ? 'dark' : 'light' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#14463a">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <script src="/theme.js"></script>
    @viteReactRefresh
    @vite(['resources/js/app.tsx'])
    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>
