<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Ticket extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUS_OPEN = 'open';
    public const STATUS_IN_PROGRESS = 'in_progress';
    public const STATUS_WAITING = 'waiting_on_customer';
    public const STATUS_RESOLVED = 'resolved';
    public const STATUS_CLOSED = 'closed';

    public const STATUSES = [
        self::STATUS_OPEN, self::STATUS_IN_PROGRESS, self::STATUS_WAITING,
        self::STATUS_RESOLVED, self::STATUS_CLOSED,
    ];

    /** Tickets that still need work. */
    public const ACTIVE_STATUSES = [self::STATUS_OPEN, self::STATUS_IN_PROGRESS, self::STATUS_WAITING];

    public const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

    public const CATEGORIES = [
        'order_issue', 'payment_billing', 'delivery', 'product_quality',
        'subscription', 'equipment', 'account', 'other',
    ];

    // customer_id is set through the relation ($user->tickets()->create()), never from request input.
    protected $fillable = ['subject', 'description', 'category', 'priority', 'status', 'assigned_agent_id'];

    protected $attributes = [
        'priority' => 'normal',
        'status' => self::STATUS_OPEN,
    ];

    protected function casts(): array
    {
        return [
            'first_response_due_at' => 'datetime',
            'resolution_due_at' => 'datetime',
            'first_responded_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Ticket $ticket) {
            if (! $ticket->reference) {
                $ticket->reference = static::generateReference();
            }
            if (! $ticket->created_at) {
                $ticket->created_at = now()->startOfSecond();
            }
            $ticket->applySla();
        });

        static::updating(function (Ticket $ticket) {
            if ($ticket->isDirty('priority')) {
                $ticket->applySla();
            }
            if ($ticket->isDirty('status')) {
                $done = in_array($ticket->status, [self::STATUS_RESOLVED, self::STATUS_CLOSED], true);
                $ticket->resolved_at = $done ? ($ticket->resolved_at ?? now()) : null;
            }
        });
    }

    public static function generateReference(): string
    {
        do {
            $reference = 'BB-' . strtoupper(Str::random(6));
        } while (static::withTrashed()->where('reference', $reference)->exists());

        return $reference;
    }

    /** Copy the SLA rule for the current priority and compute the due dates from created_at. */
    public function applySla(): void
    {
        $rule = SlaRule::where('priority', $this->priority)->first();
        $base = $this->created_at ?? now();

        $this->sla_rule_id = $rule?->id;
        $this->first_response_due_at = $rule ? $base->copy()->addMinutes($rule->first_response_minutes) : null;
        $this->resolution_due_at = $rule ? $base->copy()->addMinutes($rule->resolution_minutes) : null;
    }

    public function firstResponseBreached(): bool
    {
        if (! $this->first_response_due_at) {
            return false;
        }

        return ($this->first_responded_at ?? now())->gt($this->first_response_due_at);
    }

    public function resolutionBreached(): bool
    {
        if (! $this->resolution_due_at) {
            return false;
        }

        return ($this->resolved_at ?? now())->gt($this->resolution_due_at);
    }

    /** Customers: own tickets. Agents: assigned to them + the unassigned queue. Admins: everything. */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return match ($user->role) {
            User::ROLE_ADMIN => $query,
            User::ROLE_AGENT => $query->where(function (Builder $q) use ($user) {
                $q->where('assigned_agent_id', $user->id)->orWhereNull('assigned_agent_id');
            }),
            default => $query->where('customer_id', $user->id),
        };
    }

    /**
     * Tickets that are past an SLA deadline: still active, and either no first reply was sent
     * before its due time, or the resolution due time has passed.
     */
    public function scopeOverdue(Builder $query): Builder
    {
        return $query
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->where(function (Builder $q) {
                $q->where(function (Builder $noReply) {
                    $noReply->whereNull('first_responded_at')->where('first_response_due_at', '<', now());
                })->orWhere('resolution_due_at', '<', now());
            });
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_agent_id');
    }

    public function slaRule(): BelongsTo
    {
        return $this->belongsTo(SlaRule::class);
    }

    public function replies(): HasMany
    {
        return $this->hasMany(TicketReply::class);
    }
}
