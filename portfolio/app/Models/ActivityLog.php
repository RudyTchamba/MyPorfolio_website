<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActivityLog extends Model
{
    protected $guarded = [];

    public const UPDATED_AT = null;

    public static function record(string $action, string $subject, string $label): void
    {
        self::create(['action' => $action, 'subject' => $subject, 'label' => mb_substr($label, 0, 250)]);
    }
}
