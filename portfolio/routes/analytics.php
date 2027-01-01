<?php

use App\Http\Controllers\Analytics\EventController;
use App\Http\Controllers\Analytics\ReportController;
use App\Http\Middleware\AdminSession;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Facades\Route;

// Sent with sendBeacon, which cannot carry a token. The controller checks the origin instead.
Route::post('/api/v1/events', EventController::class)->withoutMiddleware(PreventRequestForgery::class);

Route::middleware(['auth', AdminSession::class])->prefix('admin')->group(function () {
    Route::get('/api/v1/analytics/report', [ReportController::class, 'show']);
    foreach (['' => 'overview', '/traffic' => 'traffic', '/page-views' => 'page-views', '/interactions' => 'interactions', '/audience' => 'audience'] as $path => $view) {
        Route::get("/analytics$path", [ReportController::class, 'page'])->defaults('view', $view);
    }
});
