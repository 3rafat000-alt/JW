<?php

namespace App\Http\Controllers\Admin;

use App\Application\Tracking\TrackingService;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Tracking\Enums\ConversionType;
use App\Domain\Tracking\Models\Conversion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreConversionRequest;
use App\Http\Resources\ConversionResource;
use App\Support\DateRange;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

#[Group('Admin - Conversions', description: 'Conversion events. Referrals flow to Google Sheets (log + Google Ads import tab) automatically.', weight: 9)]
class ConversionController extends Controller
{
    #[Endpoint(title: 'List conversions', description: 'Latest 500 conversion events, filterable by `type`. `sheet_synced_at` / `ads_synced_at` show when each row was written to the log / Google Ads sheet.')]
    #[QueryParameter('from', description: 'Only conversions on/after this day (Y-m-d, account timezone). Use with `to`.', type: 'string', example: '2026-10-23')]
    #[QueryParameter('to', description: 'Only conversions on/before this day (Y-m-d).', type: 'string', example: '2026-11-22')]
    #[QueryParameter('type', description: 'Conversion type (chat_started, qualified_lead, booking_requested, whatsapp_click, whatsapp_conversation, booked, paid_customer).', type: 'string', example: 'booked')]
    public function index(Request $r)
    {
        $q = Conversion::latest('occurred_at');
        if ($r->filled('type')) {
            $q->where('type', $r->query('type'));
        }

        if ($range = DateRange::fromRequest($r)) {
            $q->whereBetween('occurred_at', [$range->from, $range->to]);
        }

        return ConversionResource::collection($q->limit(500)->get());
    }

    #[Endpoint(title: 'Record a conversion manually', description: 'Idempotent per (conversation, type): re-posting updates the `value`. `booked` (first payment) also opens `paid_customer` and moves the lead to the `booked` stage. New rows are written to the connected sheets automatically.')]
    public function store(StoreConversionRequest $r, TrackingService $tracking)
    {
        $d = $r->validated();
        $conv = $tracking->recordManual(Conversation::findOrFail($d['conversation_id']), ConversionType::from($d['type']), $d['value'] ?? null);

        return (new ConversionResource($conv))->response()->setStatusCode(201);
    }
}
