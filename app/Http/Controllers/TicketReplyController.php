<?php

namespace App\Http\Controllers;

use App\Http\Resources\ReplyResource;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class TicketReplyController extends Controller
{
    public function index(Request $request, Ticket $ticket): AnonymousResourceCollection
    {
        Gate::authorize('view', $ticket);

        $user = $request->user();

        $replies = $ticket->replies()
            ->with('author:id,name,role')
            ->when($user->isCustomer(), fn ($q) => $q->where('is_internal', false))
            ->oldest()
            ->get();

        return ReplyResource::collection($replies);
    }

    public function store(Request $request, Ticket $ticket): JsonResponse
    {
        Gate::authorize('reply', $ticket);

        $user = $request->user();

        $data = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:5000'],
            // customers can never write internal notes
            'is_internal' => $user->isCustomer() ? ['prohibited'] : ['sometimes', 'boolean'],
        ]);

        $isInternal = (bool) ($data['is_internal'] ?? false);

        $reply = DB::transaction(function () use ($ticket, $user, $data, $isInternal) {
            $reply = $ticket->replies()->create([
                'user_id' => $user->id,
                'body' => $data['body'],
                'is_internal' => $isInternal,
            ]);

            if ($user->isStaff() && ! $isInternal) {
                // first public staff reply = first response (SLA)
                $ticket->first_responded_at ??= now();

                if ($ticket->status === Ticket::STATUS_OPEN) {
                    $ticket->status = Ticket::STATUS_IN_PROGRESS;
                }
                if ($ticket->assigned_agent_id === null && $user->isAgent()) {
                    $ticket->assigned_agent_id = $user->id;
                }
            } elseif ($user->isCustomer()
                && in_array($ticket->status, [Ticket::STATUS_WAITING, Ticket::STATUS_RESOLVED], true)) {
                $ticket->status = Ticket::STATUS_OPEN; // customer answered -> back to the queue
            }

            $ticket->save();

            return $reply;
        });

        return (new ReplyResource($reply->load('author:id,name,role')))
            ->response()
            ->setStatusCode(201);
    }
}
