<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
| The React SPA handles all frontend routing. This route serves the app shell.
*/

Route::get('/{any}', function () {
    return view('app');
})->where('any', '.*');
