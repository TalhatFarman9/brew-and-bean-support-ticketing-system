<?php

namespace App\Policies;

use App\Models\Ticket;
use App\Models\User;

class TicketPolicy
{
    public function view(User $user, Ticket $ticket): bool
    {
        return match ($user->role) {
            User::ROLE_ADMIN => true,
            User::ROLE_AGENT => $ticket->assigned_agent_id === null
                || (int) $ticket->assigned_agent_id === (int) $user->id,
            default => (int) $ticket->customer_id === (int) $user->id,
        };
    }

    public function update(User $user, Ticket $ticket): bool
    {
        if (! $this->view($user, $ticket)) {
            return false;
        }

        // customers cannot touch a ticket once it is closed
        return $user->isCustomer() ? $ticket->status !== Ticket::STATUS_CLOSED : true;
    }

    public function delete(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    public function reply(User $user, Ticket $ticket): bool
    {
        return $this->view($user, $ticket) && $ticket->status !== Ticket::STATUS_CLOSED;
    }
}
