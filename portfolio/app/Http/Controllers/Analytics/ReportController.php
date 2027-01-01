<?php

namespace App\Http\Controllers\Analytics;

use App\Analytics\Calendar;
use App\Analytics\Collection;
use App\Analytics\ReportBuilder;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** The dashboard's analytics screens and the versioned report they read. Administrator only. */
class ReportController extends Controller
{
    public function show(ReportBuilder $builder, Request $request)
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from', 'before_or_equal:'.Calendar::today()],
        ]);
        if ($data['from'] < Calendar::earliest() || Calendar::length($data['from'], $data['to']) > 366) {
            throw ValidationException::withMessages(['from' => 'Choose a period of one year at most, within the retention period.']);
        }

        return response()->json($builder->build($data['from'], $data['to']));
    }

    public function page(Request $request)
    {
        return Inertia::render('Admin/Analytics', [
            'view' => $request->route()->defaults['view'],
            'collection' => Collection::status(),
            'earliest' => Calendar::earliest(),
        ]);
    }
}
