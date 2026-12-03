<?php

namespace App\Http\Controllers;

use App\Models\Ticket;
use Carbon\CarbonPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    /**
     * Numbers for the agent dashboard, over tickets created in the last N days.
     * Agents see the tickets they can see in the inbox (their own + unassigned); admins see everything.
     */
    public function summary(Request $request): JsonResponse
    {
        $data = $request->validate([
            'days' => ['sometimes', 'integer', 'in:7,14,30,90'],
        ]);

        $days = (int) ($data['days'] ?? 30);
        $user = $request->user();
        $from = now()->subDays($days - 1)->startOfDay();

        $base = fn () => Ticket::query()->visibleTo($user)->where('created_at', '>=', $from);

        $byPriority = $base()
            ->select('priority', DB::raw('COUNT(*) AS total'))
            ->groupBy('priority')
            ->pluck('total', 'priority');

        $byStatus = $base()
            ->select('status', DB::raw('COUNT(*) AS total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        $perDay = $base()
            ->selectRaw('DATE(created_at) AS day, COUNT(*) AS total')
            ->groupBy('day')
            ->pluck('total', 'day');

        $resolved = $base()->whereNotNull('resolved_at')->get(['created_at', 'resolved_at']);

        $averageHours = $resolved->isEmpty()
            ? null
            : round($resolved->avg(fn ($t) => abs($t->created_at->diffInSeconds($t->resolved_at))) / 3600, 1);

        $priorities = [];
        foreach (Ticket::PRIORITIES as $priority) {
            $priorities[$priority] = (int) ($byPriority[$priority] ?? 0);
        }

        $statuses = [];
        foreach (Ticket::STATUSES as $status) {
            $statuses[$status] = (int) ($byStatus[$status] ?? 0);
        }

        // one entry per day, including days with no tickets, so the chart has no gaps
        $volume = [];
        foreach (CarbonPeriod::create($from, now()->startOfDay()) as $day) {
            $key = $day->format('Y-m-d');
            $volume[] = ['date' => $key, 'count' => (int) ($perDay[$key] ?? 0)];
        }

        return response()->json([
            'data' => [
                'range_days' => $days,
                'total' => $base()->count(),
                'active' => $base()->whereIn('status', Ticket::ACTIVE_STATUSES)->count(),
                'overdue' => $base()->overdue()->count(),
                'resolved' => $resolved->count(),
                'avg_resolution_hours' => $averageHours,
                'by_priority' => $priorities,
                'by_status' => $statuses,
                'volume' => $volume,
            ],
        ]);
    }
}
