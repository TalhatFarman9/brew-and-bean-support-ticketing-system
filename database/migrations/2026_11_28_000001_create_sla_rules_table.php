<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('sla_rules', function (Blueprint $table) {
            $table->id();
            $table->string('priority', 16)->unique();          // one rule per priority
            $table->unsignedInteger('first_response_minutes');
            $table->unsignedInteger('resolution_minutes');
            $table->timestamps();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE sla_rules ADD CONSTRAINT sla_rules_priority_check CHECK (priority IN ('low','normal','high','urgent'))");
            DB::statement('ALTER TABLE sla_rules ADD CONSTRAINT sla_rules_minutes_check CHECK (first_response_minutes > 0 AND resolution_minutes >= first_response_minutes)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('sla_rules');
    }
};
