<?php

// Only the rules the public contact form uses; anything else falls back to English.
return [
    'required' => 'Le champ « :attribute » est obligatoire.',
    'string' => 'Le champ « :attribute » doit être un texte.',
    'email' => 'Saisissez une adresse e-mail valide.',
    'max' => ['string' => 'Le champ « :attribute » ne doit pas dépasser :max caractères.'],
    'min' => ['string' => 'Le champ « :attribute » doit contenir au moins :min caractères.'],
    'attributes' => ['name' => 'nom', 'email' => 'e-mail', 'subject' => 'objet', 'message' => 'message'],
];
