<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** An address that used to be public, so that old links keep working. */
class SlugRedirect extends Model
{
    public const UPDATED_AT = null;

    protected $guarded = [];
}
