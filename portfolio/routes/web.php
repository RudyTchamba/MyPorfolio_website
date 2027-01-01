<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\DeskController;
use App\Http\Controllers\Admin\LibraryController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\PreviewController;
use App\Http\Controllers\Admin\ResourceController;
use App\Http\Controllers\Public\FileController;
use App\Http\Controllers\Public\SiteController;
use App\Http\Middleware\AdminSession;
use App\Http\Middleware\SetLocale;
use Illuminate\Support\Facades\Route;

Route::get('/media/{media}/{file}', [FileController::class, 'media'])
    ->whereUuid('media')->where('file', 'w\d+\.webp|file\.pdf');
Route::get('/sitemap.xml', [FileController::class, 'sitemap']);
Route::get('/robots.txt', [FileController::class, 'robots']);

// Audience measurement: collection, reports and the five dashboard pages (off by default).
require __DIR__.'/analytics.php';

Route::prefix('admin')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('/login', [AuthController::class, 'show'])->name('login');
        Route::post('/login', [AuthController::class, 'login']);
    });

    // Everything below requires the administrator. New admin routes belong in this group.
    Route::middleware(['auth', AdminSession::class])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/', [DeskController::class, 'overview']);
        Route::get('/search.json', [DeskController::class, 'search']);
        Route::get('/activity', [DeskController::class, 'activity']);
        Route::get('/messages', [DeskController::class, 'messages']);
        Route::post('/messages/{message}/read', [DeskController::class, 'toggleRead']);
        Route::delete('/messages/{message}', [DeskController::class, 'deleteMessage']);
        Route::get('/{which}', [DeskController::class, 'singleton'])->whereIn('which', ['profile', 'settings', 'copy']);
        Route::put('/{which}', [DeskController::class, 'saveSingleton'])->whereIn('which', ['profile', 'settings', 'copy']);

        Route::get('/media', [LibraryController::class, 'index']);
        Route::get('/media.json', [LibraryController::class, 'json']);
        Route::post('/media', [LibraryController::class, 'store']);
        Route::put('/media/{media}', [LibraryController::class, 'update']);
        Route::delete('/media/{media}', [LibraryController::class, 'destroy']);
        Route::post('/media/{media}/replace', [LibraryController::class, 'replace']);
        Route::get('/media/{media}/usage', [LibraryController::class, 'usage']);

        Route::get('/pages', [PageController::class, 'index']);
        Route::post('/pages', [PageController::class, 'store']);
        Route::get('/pages/{page}', [PageController::class, 'edit']);
        Route::put('/pages/{page}', [PageController::class, 'update']);
        Route::delete('/pages/{page}', [PageController::class, 'destroy']);
        Route::post('/pages/{page}/template', [PageController::class, 'saveTemplate']);
        Route::post('/pages/{page}/{action}', [PageController::class, 'transition'])->whereIn('action', ['publish', 'unpublish', 'archive', 'revert']);
        Route::delete('/templates/{template}', [PageController::class, 'destroyTemplate']);

        Route::prefix('content/{resource}')->group(function () {
            Route::get('/', [ResourceController::class, 'index']);
            Route::post('/', [ResourceController::class, 'store']);
            Route::get('/new', [ResourceController::class, 'create']);
            Route::post('/reorder', [ResourceController::class, 'reorder']);
            Route::post('/bulk', [ResourceController::class, 'bulk']);
            Route::get('/{id}', [ResourceController::class, 'edit'])->whereNumber('id');
            Route::put('/{id}', [ResourceController::class, 'update'])->whereNumber('id');
            Route::delete('/{id}', [ResourceController::class, 'destroy'])->whereNumber('id');
            Route::post('/{id}/{action}', [ResourceController::class, 'transition'])->whereNumber('id')->whereIn('action', ['publish', 'unpublish', 'archive', 'revert']);
        });

        Route::middleware(SetLocale::class)->group(function () {
            Route::get('/preview/pages/{page}', [PreviewController::class, 'page']);
            Route::get('/preview/{resource}/{id}', [PreviewController::class, 'item'])->whereNumber('id');
        });
    });
});

$public = function () {
    Route::get('/', [SiteController::class, 'home']);
    Route::get('/about', [SiteController::class, 'about']);
    Route::get('/projects', [SiteController::class, 'projects']);
    Route::get('/projects/{slug}', [SiteController::class, 'project']);
    Route::get('/experience', [SiteController::class, 'experience']);
    Route::get('/education', [SiteController::class, 'education']);
    Route::get('/research', [SiteController::class, 'research']);
    Route::get('/research/at/{slug}', [SiteController::class, 'affiliation']);
    Route::get('/research/{slug}', [SiteController::class, 'researchItem']);
    Route::get('/certifications', [SiteController::class, 'certifications']);
    Route::get('/certifications/{slug}', [SiteController::class, 'certification']);
    Route::get('/achievements', [SiteController::class, 'achievements']);
    Route::get('/contact', [SiteController::class, 'contact']);
    Route::post('/contact', [SiteController::class, 'send']);
    Route::get('/{slug}', [SiteController::class, 'custom'])->where('slug', '(?!admin$|fr$)[a-z0-9]+(-[a-z0-9]+)*');
};

Route::middleware(SetLocale::class)->group(function () use ($public) {
    Route::prefix('fr')->group($public);
    $public();
});
