<?php

namespace App\Http\Requests;

use App\Models\Ticket;
use App\Models\User;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('ticket'));
    }

    /** Which fields you may send depends on your role; everything else is "prohibited" (422). */
    public function rules(): array
    {
        $user = $this->user();

        if ($user->isCustomer()) {
            return [
                'subject' => ['sometimes', 'string', 'min:5', 'max:150'],
                'description' => ['sometimes', 'string', 'min:20', 'max:5000'],
                'status' => ['sometimes', Rule::in([Ticket::STATUS_CLOSED])],
                'category' => ['prohibited'],
                'priority' => ['prohibited'],
                'assigned_agent_id' => ['prohibited'],
            ];
        }

        if ($user->isAgent()) {
            return [
                'status' => ['sometimes', Rule::in(Ticket::STATUSES)],
                'priority' => ['sometimes', Rule::in(Ticket::PRIORITIES)],
                'assigned_agent_id' => [
                    'sometimes', 'nullable',
                    function (string $attribute, mixed $value, Closure $fail) use ($user) {
                        if ($value !== null && (int) $value !== (int) $user->id) {
                            $fail('Agents can only assign a ticket to themselves.');
                        }
                    },
                ],
                'subject' => ['prohibited'],
                'description' => ['prohibited'],
                'category' => ['prohibited'],
            ];
        }

        // admin
        return [
            'subject' => ['sometimes', 'string', 'min:5', 'max:150'],
            'description' => ['sometimes', 'string', 'min:20', 'max:5000'],
            'category' => ['sometimes', Rule::in(Ticket::CATEGORIES)],
            'status' => ['sometimes', Rule::in(Ticket::STATUSES)],
            'priority' => ['sometimes', Rule::in(Ticket::PRIORITIES)],
            'assigned_agent_id' => [
                'sometimes', 'nullable',
                Rule::exists('users', 'id')->where('role', User::ROLE_AGENT)->where('is_active', true),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'status.in' => $this->user()?->isCustomer()
                ? 'Customers can only close their own ticket (status = closed).'
                : 'The status must be one of: ' . implode(', ', Ticket::STATUSES) . '.',
            'assigned_agent_id.exists' => 'The selected user is not an active agent.',
            '*.prohibited' => 'Your role is not allowed to change this field.',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                if (! $this->hasAny(array_keys($this->rules()))) {
                    $validator->errors()->add('payload', 'Provide at least one field to update.');
                    return;
                }

                $ticket = $this->route('ticket');
                if ($this->user()->isCustomer()
                    && $ticket->status !== Ticket::STATUS_OPEN
                    && $this->hasAny(['subject', 'description'])) {
                    $validator->errors()->add('ticket', 'You can only edit the subject or description while the ticket is open.');
                }
            },
        ];
    }
}
