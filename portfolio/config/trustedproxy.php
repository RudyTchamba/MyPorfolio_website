<?php

/*
 * Behind a reverse proxy, list its addresses (comma separated) so that the visitor's own address is
 * used by the rate limits and addresses are built with https. Empty when nothing stands in front.
 * Never use "*" if the application can be reached directly.
 */
return ['proxies' => env('TRUSTED_PROXIES')];
