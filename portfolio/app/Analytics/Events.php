<?php

namespace App\Analytics;

use Illuminate\Support\Facades\DB;

/**
 * The catalogue of interactions, part of the contract: reports answer with these ids and the dashboard
 * supplies the words. Only what a visitor does is listed: never hovering, animation or scrolling.
 * Value: whether a session with it counts towards the contact action rate.
 */
final class Events
{
    public const CLICKS = [
        'cta-touch' => true, 'cta-closing' => true, 'email-link' => true, 'contact-start' => false,
        'linkedin' => false, 'github' => false, 'profile-link' => false,
        'source' => false, 'hackathon' => false, 'external-link' => false,
        'project-open' => false, 'research-open' => false,
        'cta-work' => false, 'cta-about' => false,
        'certificate' => false, 'cv-download' => false,
        'menu' => false, 'nav-mode' => false, 'theme' => false, 'language' => false,
        'pillar' => false, 'curtain' => false, 'slides-pause' => false, 'covers-pause' => false,
    ];

    /** Recorded by the server itself, when it has accepted a message. */
    public const SENT = 'contact-sent';

    /**
     * Ids the site can currently produce. One that nothing can trigger is left out of the report, so it
     * reads as "not measured" rather than zero.
     *
     * @return list<string>
     */
    public static function available(): array
    {
        $ids = [...array_keys(self::CLICKS), self::SENT];
        $without = [];
        if (! DB::table('profiles')->where('show_email', true)->whereNotNull('email')->exists()) {
            $without[] = 'email-link';
        }
        if (! DB::table('documents')->where('purpose', 'cv')->where('status', 'published')->where('visible', true)->exists()) {
            $without[] = 'cv-download';
        }

        return array_values(array_diff($ids, $without));
    }
}
