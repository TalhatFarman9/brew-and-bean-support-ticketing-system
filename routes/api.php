<?php

use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\SlaRuleController;
use App\Http\Controllers\TicketController;
use App\Http\Controllers\TicketReplyController;
use Illuminate\Support\Facades\Route;

// ---- Public auth ----------------------------------------------------------
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
    });
});

// ---- Any authenticated role (row-level access is enforced by TicketPolicy) --
Route::middleware(['auth:sanctum', 'role:customer,agent,admin'])->group(function () {
    Route::get('tickets', [TicketController::class, 'index']);
    Route::get('tickets/{ticket}', [TicketController::class, 'show']);
    Route::match(['put', 'patch'], 'tickets/{ticket}', [TicketController::class, 'update']);
    Route::get('tickets/{ticket}/replies', [TicketReplyController::class, 'index']);
    Route::post('tickets/{ticket}/replies', [TicketReplyController::class, 'store']);
});

// ---- Customer only ----------------------------------------------------------
Route::middleware(['auth:sanctum', 'role:customer'])->group(function () {
    Route::post('tickets', [TicketController::class, 'store']);
});

// ---- Staff ------------------------------------------------------------------
Route::middleware(['auth:sanctum', 'role:agent,admin'])->group(function () {
    Route::get('sla-rules', [SlaRuleController::class, 'index']);
    Route::get('analytics/summary', [AnalyticsController::class, 'summary']);
});

// ---- Admin only ---------------------------------------------------------------
Route::middleware(['auth:sanctum', 'role:admin'])->group(function () {
    Route::delete('tickets/{ticket}', [TicketController::class, 'destroy']);
    Route::put('sla-rules/{slaRule}', [SlaRuleController::class, 'update']);

    Route::prefix('admin')->group(function () {
        Route::get('users', [UserController::class, 'index']);
        Route::post('users', [UserController::class, 'store']);
        Route::patch('users/{user}', [UserController::class, 'update']);
    });
});
