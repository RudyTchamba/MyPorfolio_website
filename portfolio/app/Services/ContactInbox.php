<?php

namespace App\Services;

use App\Models\ContactMessage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

/** A message from the contact form: validated, filtered and kept for the dashboard. */
final class ContactInbox
{
    public function __construct(private Localizer $l) {}

    /** Closed outside a local or test environment until switched on and reviewed (config/contact.php). */
    public static function isOpen(): bool
    {
        return app()->environment('local', 'testing')
            || (config('contact.enabled') === true && LegalReview::date(config('contact.legal_review')) !== null);
    }

    public function receive(Request $request): RedirectResponse
    {
        abort_unless(self::isOpen(), 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:160'],
            'subject' => ['nullable', 'string', 'max:140'],
            'message' => ['required', 'string', 'min:10', 'max:4000'],
            'website' => ['nullable', 'string'],
        ]);

        // Honeypot: people never see this field, so a filled one is a bot. Answer as if it worked.
        if (! empty($data['website'])) {
            return back()->with('sent', true);
        }
        // Count first, then compare, so parallel requests cannot all slip under the limit.
        $who = hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'));
        if (RateLimiter::hit("contact:$who", 600) > 3 || RateLimiter::hit('contact:all', 3600) > 30) {
            return back()->withErrors(['form' => 'rate']);
        }
        unset($data['website']);
        ContactMessage::create($data + ['locale' => $this->l->locale]);
        $this->measure($request);

        return back()->with('sent', true);
    }

    /** The one contact action the server can confirm. Recorded only when measurement allows it. */
    private function measure(Request $request): void
    {
        $recorder = 'App\\Analytics\\ContactAccepted';
        if (class_exists($recorder)) {
            app($recorder)->record($request);
        }
    }
}
