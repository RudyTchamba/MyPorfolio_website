<?php

namespace App\Analytics;

use Illuminate\Http\Request;

/** What the contact form calls once it has accepted a message. Records nothing unless measurement allows it. */
final class ContactAccepted
{
    public function record(Request $request): void
    {
        Ingestion::contactAccepted($request);
    }
}
