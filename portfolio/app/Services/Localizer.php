<?php

namespace App\Services;

use Illuminate\Support\Str;

/**
 * Picks the language of stored {en, fr} values. A missing French text falls back to English and is
 * reported, so the page can say so instead of passing it off as translated.
 */
final class Localizer
{
    public string $locale = 'en';

    public bool $fellBack = false;

    public function text(mixed $value): string
    {
        if (! is_array($value)) {
            return (string) $value;
        }
        if (! empty($value[$this->locale])) {
            return $value[$this->locale];
        }
        $english = (string) ($value['en'] ?? '');
        if ($this->locale !== 'en' && $english !== '') {
            $this->fellBack = true;
        }

        return $english;
    }

    /** Markdown to HTML. Raw HTML is stripped and unsafe link schemes are refused. */
    public function html(mixed $value): string
    {
        $text = $this->text($value);

        return $text === '' ? '' : trim(Str::markdown($text, ['html_input' => 'strip', 'allow_unsafe_links' => false]));
    }

    public function path(string $path): string
    {
        if ($this->locale === 'en' || ! str_starts_with($path, '/') || preg_match('#^/(media|admin|fr)(/|$)#', $path)) {
            return $path;
        }

        return $path === '/' ? '/fr' : "/fr$path";
    }
}
