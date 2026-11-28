<?php

namespace Database\Seeders;

use App\Models\SlaRule;
use Illuminate\Database\Seeder;

class SlaRuleSeeder extends Seeder
{
    public function run(): void
    {
        // priority => [first response (min), resolution (min)]
        $rules = [
            'low' => [1440, 7200],    // 24h / 5 days
            'normal' => [480, 2880],  // 8h / 2 days
            'high' => [120, 960],     // 2h / 16h
            'urgent' => [30, 240],    // 30m / 4h
        ];

        foreach ($rules as $priority => [$first, $resolution]) {
            SlaRule::updateOrCreate(
                ['priority' => $priority],
                ['first_response_minutes' => $first, 'resolution_minutes' => $resolution],
            );
        }
    }
}
