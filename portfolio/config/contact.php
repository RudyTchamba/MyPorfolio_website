<?php

/*
| Whether the contact form accepts messages. On your own machine and in tests it is always open.
| Anywhere else it stays closed until it is switched on AND the date of the legal review is recorded.
*/
return [
    'enabled' => env('CONTACT_FORM_ENABLED', false),
    'legal_review' => env('CONTACT_LEGAL_REVIEW'),
];
