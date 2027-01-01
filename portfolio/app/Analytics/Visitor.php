<?php

namespace App\Analytics;

/** Reduces what a browser says about itself to three coarse words; the string itself is not kept. */
final class Visitor
{
    public static function isBot(string $agent): bool
    {
        return $agent === '' || preg_match('/bot|crawl|spider|slurp|headless|phantom|lighthouse|pagespeed|preview|monitor|curl|wget|python|java\/|httpclient|facebookexternalhit|embedly/i', $agent) === 1;
    }

    /** @return array{device: string, browser: string, os: string} */
    public static function describe(string $agent): array
    {
        $os = match (true) {
            preg_match('/Android/i', $agent) === 1 => 'android',
            preg_match('/iPhone|iPad|iPod/i', $agent) === 1 => 'ios',
            preg_match('/Windows/i', $agent) === 1 => 'windows',
            preg_match('/Mac OS X|Macintosh/i', $agent) === 1 => 'macos',
            preg_match('/Linux|X11|CrOS/i', $agent) === 1 => 'linux',
            default => 'other',
        };
        $browser = match (true) {
            preg_match('#Edg(e|A|iOS)?/#', $agent) === 1 => 'edge',
            preg_match('#Firefox/|FxiOS/#', $agent) === 1 => 'firefox',
            preg_match('#OPR/|SamsungBrowser/#', $agent) === 1 => 'other',
            preg_match('#Chrome/|CriOS/#', $agent) === 1 => 'chrome',
            preg_match('#Safari/#', $agent) === 1 => 'safari',
            default => 'other',
        };
        $device = match (true) {
            preg_match('/iPad|Tablet/i', $agent) === 1 || (preg_match('/Android/i', $agent) === 1 && preg_match('/Mobile/i', $agent) !== 1) => 'tablet',
            preg_match('/Mobi|iPhone|iPod|Android/i', $agent) === 1 => 'phone',
            default => 'desktop',
        };

        return compact('device', 'browser', 'os');
    }

    public static function source(?string $referrer, string $ownHost): string
    {
        if (! $referrer || $referrer === $ownHost) {
            return 'direct';
        }
        if (preg_match('/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|yahoo\.com|ecosia\.org|qwant\.com|search\.brave\.com|yandex\.[a-z]+|baidu\.com)$/', $referrer)) {
            return 'search';
        }
        if (preg_match('/(^|\.)(linkedin\.com|lnkd\.in|x\.com|twitter\.com|t\.co|facebook\.com|instagram\.com|whatsapp\.com|t\.me|youtube\.com|reddit\.com)$/', $referrer)) {
            return 'social';
        }

        return 'referral';
    }
}
