<?php

namespace Database\Seeders;

use App\Models\Ticket;
use App\Models\TicketReply;
use App\Models\User;
use Illuminate\Database\Seeder;

class TicketSeeder extends Seeder
{
    public function run(): void
    {
        $customers = User::where('role', User::ROLE_CUSTOMER)->orderBy('id')->get();
        $agents = User::where('role', User::ROLE_AGENT)->orderBy('id')->get();

        // [subject, description, category, priority, status, agent index|null, age in hours, replies]
        // reply kinds: c = customer, a = agent (public), n = agent internal note
        $rows = [
            ['Wrong grind size on my Ethiopian Yirgacheffe order',
                'I ordered whole bean but received a fine espresso grind. I only own a French press, so I cannot use it.',
                'order_issue', 'normal', 'open', null, 5, []],
            ['Charged twice for my monthly subscription',
                'My card was charged twice on 3 November for the Dark Roast subscription. Please refund the duplicate payment.',
                'payment_billing', 'high', 'in_progress', 0, 30, [
                    ['a', 'Sorry about that! I can see two charges. I have asked finance to refund the duplicate.'],
                    ['n', 'Confirmed duplicate in the payment gateway log. Refund requested, ref #REF-2291.'],
                    ['c', 'Thank you, I will wait for the refund.'],
                ]],
            ['Order has not arrived after 9 days',
                'Tracking has shown "out for delivery" since last Monday. I ordered two bags of Colombian beans and a milk frother.',
                'delivery', 'high', 'open', null, 26, []],
            ['Descaler missing from espresso machine bundle',
                'The bundle page says a descaling kit is included but the box only had the machine and a tamper.',
                'equipment', 'low', 'resolved', 1, 70, [
                    ['a', 'You are right, the kit was left out of that batch. A descaler is on its way to you today.'],
                    ['c', 'Received it, thanks!'],
                ]],
            ['Password reset email never arrives',
                'I requested a password reset three times and nothing arrives in my inbox or spam folder.',
                'account', 'normal', 'waiting_on_customer', 1, 20, [
                    ['a', 'Could you confirm the email address on your account? It may differ from the one you are checking.'],
                ]],
            ['Milk frother arrived cracked',
                'The glass jug of the electric frother was cracked when I opened the box. I have photos of the damage.',
                'product_quality', 'urgent', 'in_progress', 0, 2, [
                    ['a', 'So sorry! Please send the photos here and we will ship a replacement right away.'],
                ]],
            ['Pause my subscription for December',
                'I am travelling for most of December. How can I pause the subscription and resume in January?',
                'subscription', 'low', 'open', null, 12, []],
            ['Gift card code not accepted at checkout',
                'The code printed on the gift card says it is invalid. The card was bought in your store last week.',
                'payment_billing', 'normal', 'closed', 0, 120, [
                    ['a', 'The card had not been activated at the till. It is active now, please try again.'],
                    ['c', 'Works now, thank you.'],
                ]],
            ['Beans arrived stale, roast date over six weeks old',
                'The roast date on the bag of Single Origin Kenya is 14 September. Coffee should be much fresher than this.',
                'product_quality', 'high', 'open', null, 31, []],
            ['Wrong delivery address on my order',
                'I entered my old address by mistake and the parcel is about to be dispatched. Please change it urgently.',
                'delivery', 'urgent', 'in_progress', 1, 1, [
                    ['n', 'Parcel not yet handed to courier, asking the warehouse to hold it.'],
                ]],
            ['Need a VAT invoice for a corporate order',
                'We bought 12 bags for our office. Please send a proper invoice with our company name and tax number.',
                'payment_billing', 'low', 'resolved', 0, 48, [
                    ['a', 'Invoice attached to your order confirmation email, please check.'],
                ]],
            ['Cold brew kit is missing filter bags',
                'The kit arrived without the reusable filter bags, so I cannot brew anything with it.',
                'order_issue', 'normal', 'open', null, 9, []],
        ];

        foreach ($rows as $i => [$subject, $description, $category, $priority, $status, $agentIdx, $ageHours, $replies]) {
            $customer = $customers[$i % $customers->count()];
            $agent = $agentIdx !== null ? $agents[$agentIdx % $agents->count()] : null;
            $created = now()->subHours($ageHours)->startOfSecond();

            $ticket = new Ticket([
                'subject' => $subject,
                'description' => $description,
                'category' => $category,
                'priority' => $priority,
                'status' => $status,
            ]);
            $ticket->customer_id = $customer->id;
            $ticket->assigned_agent_id = $agent?->id;
            $ticket->created_at = $created;

            if (in_array($status, [Ticket::STATUS_RESOLVED, Ticket::STATUS_CLOSED], true)) {
                $ticket->resolved_at = $created->copy()->addHours(20);
            }
            if (collect($replies)->contains(fn ($r) => $r[0] === 'a')) {
                $ticket->first_responded_at = $created->copy()->addMinutes(45);
            }
            $ticket->save();

            foreach ($replies as $n => [$kind, $body]) {
                $reply = new TicketReply(['body' => $body, 'is_internal' => $kind === 'n']);
                $reply->ticket_id = $ticket->id;
                $reply->user_id = $kind === 'c' ? $customer->id : ($agent ?? $agents[0])->id;
                $reply->created_at = $created->copy()->addMinutes(45 + $n * 30);
                $reply->save();
            }
        }
    }
}
