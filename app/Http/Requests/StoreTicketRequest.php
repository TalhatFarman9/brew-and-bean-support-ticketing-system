<?php

namespace App\Http\Requests;

use App\Models\Ticket;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // role:customer middleware guards the route
    }

    public function rules(): array
    {
        return [
            'subject' => ['required', 'string', 'min:5', 'max:150'],
            'description' => ['required', 'string', 'min:20', 'max:5000'],
            'category' => ['required', Rule::in(Ticket::CATEGORIES)],
            // customers may suggest low/normal/high; "urgent" is set by staff
            'priority' => ['sometimes', Rule::in(['low', 'normal', 'high'])],
        ];
    }

    public function messages(): array
    {
        return [
            'subject.min' => 'The subject must be at least 5 characters.',
            'description.min' => 'Please describe the problem in at least 20 characters so we can help faster.',
            'category.in' => 'The category must be one of: ' . implode(', ', Ticket::CATEGORIES) . '.',
            'priority.in' => 'Priority must be low, normal or high. Urgent is set by our staff.',
        ];
    }
}
