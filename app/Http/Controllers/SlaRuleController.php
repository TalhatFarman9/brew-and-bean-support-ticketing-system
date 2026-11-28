<?php

namespace App\Http\Controllers;

use App\Models\SlaRule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SlaRuleController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => SlaRule::orderBy('first_response_minutes')->get()]);
    }

    /** Changing a rule affects new tickets and future priority changes; existing due dates are not rewritten. */
    public function update(Request $request, SlaRule $slaRule): JsonResponse
    {
        $data = $request->validate([
            'first_response_minutes' => ['required', 'integer', 'min:1', 'max:43200'],
            'resolution_minutes' => ['required', 'integer', 'gte:first_response_minutes', 'max:525600'],
        ]);

        $slaRule->update($data);

        return response()->json(['data' => $slaRule->fresh()]);
    }
}
