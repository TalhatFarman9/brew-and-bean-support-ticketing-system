<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTicketRequest;
use App\Http\Requests\UpdateTicketRequest;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class TicketController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            // "active" = open + in_progress + waiting_on_customer
            'status' => ['sometimes', Rule::in([...Ticket::STATUSES, 'active'])],
            'priority' => ['sometimes', Rule::in(Ticket::PRIORITIES)],
            'category' => ['sometimes', Rule::in(Ticket::CATEGORIES)],
            'assigned' => ['sometimes', Rule::in(['me', 'unassigned'])],
            'search' => ['sometimes', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'created_from' => ['sometimes', 'date_format:Y-m-d'],
            'created_to' => array_merge(
                ['sometimes', 'date_format:Y-m-d'],
                $request->filled('created_from') ? ['after_or_equal:created_from'] : [],
            ),
            'overdue' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();

        $query = Ticket::query()
            ->visibleTo($user)
            ->with(['customer:id,name,email', 'agent:id,name,email'])
            ->latest('id');

        if (($filters['status'] ?? null) === 'active') {
            $query->whereIn('status', Ticket::ACTIVE_STATUSES);
        } elseif (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        foreach (['priority', 'category'] as $field) {
            if (isset($filters[$field])) {
                $query->where($field, $filters[$field]);
            }
        }

        if (($filters['assigned'] ?? null) === 'me') {
            $query->where('assigned_agent_id', $user->id);
        } elseif (($filters['assigned'] ?? null) === 'unassigned') {
            $query->whereNull('assigned_agent_id');
        }

        if (isset($filters['created_from'])) {
            $query->where('created_at', '>=', Carbon::parse($filters['created_from'])->startOfDay());
        }
        if (isset($filters['created_to'])) {
            $query->where('created_at', '<', Carbon::parse($filters['created_to'])->addDay()->startOfDay());
        }

        if ($request->boolean('overdue')) {
            $query->overdue();
        }

        if (isset($filters['search'])) {
            $term = '%' . mb_strtolower($filters['search']) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(subject) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(reference) LIKE ?', [$term]);
            });
        }

        return TicketResource::collection(
            $query->paginate($filters['per_page'] ?? 15)->withQueryString()
        );
    }

    public function store(StoreTicketRequest $request): JsonResponse
    {
        $ticket = $request->user()->tickets()->create($request->validated());
        $ticket->load('customer:id,name,email');

        return (new TicketResource($ticket))
            ->response()
            ->setStatusCode(201)
            ->header('Location', url("/api/tickets/{$ticket->id}"));
    }

    public function show(Request $request, Ticket $ticket): TicketResource
    {
        Gate::authorize('view', $ticket);

        $user = $request->user();

        $ticket->load([
            'customer:id,name,email',
            'agent:id,name,email',
            'replies' => fn ($q) => $q
                ->when($user->isCustomer(), fn ($q) => $q->where('is_internal', false))
                ->oldest(),
            'replies.author:id,name,role',
        ]);

        return new TicketResource($ticket);
    }

    public function update(UpdateTicketRequest $request, Ticket $ticket): TicketResource
    {
        $ticket->update($request->validated());

        return new TicketResource($ticket->load(['customer:id,name,email', 'agent:id,name,email']));
    }

    public function destroy(Ticket $ticket): JsonResponse
    {
        Gate::authorize('delete', $ticket);

        $ticket->delete(); // soft delete

        return response()->json(null, 204);
    }
}
