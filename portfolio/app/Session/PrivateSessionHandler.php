<?php

namespace App\Session;

use Illuminate\Session\DatabaseSessionHandler;

/** Database sessions that keep neither the visitor's address nor their browser's name. */
class PrivateSessionHandler extends DatabaseSessionHandler
{
    protected function addRequestInformation(&$payload)
    {
        return $this;
    }
}
