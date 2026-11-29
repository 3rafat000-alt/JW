<?php

namespace App\Http\Controllers\Admin;

use App\Application\Tracking\SheetsSync;
use App\Domain\Tracking\Models\GoogleSheetConnection;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Throwable;

#[Group('Admin - Google Sheets', description: 'Direct Google Sheets connection through a service account the owner shares her sheet with. The service-account key is stored encrypted and is never returned.', weight: 9)]
class SheetsController extends Controller
{
    #[Endpoint(title: 'Sheets connection status', description: 'Whether a sheet is connected, the service-account email to share the sheet with, last sync time/error and how many conversions are still waiting to be written.')]
    #[Response(200, description: 'Status', type: 'array{connected: bool, enabled: bool, sheet_id: ?string, tab_name: ?string, ads_sheet_id: ?string, ads_tab_name: ?string, ads_currency: ?string, service_account_email: ?string, last_synced_at: ?string, last_error: ?string, pending: int}')]
    public function show(SheetsSync $sync)
    {
        $c = GoogleSheetConnection::latest('id')->first();

        return [
            'connected' => (bool) $c,
            'enabled' => (bool) $c?->enabled,
            'sheet_id' => $c?->sheet_id,
            'tab_name' => $c?->tab_name,
            'ads_sheet_id' => $c?->ads_sheet_id,
            'ads_tab_name' => $c?->ads_tab_name,
            'ads_currency' => $c?->ads_currency,
            'service_account_email' => $c?->serviceAccountEmail(),
            'last_synced_at' => $c?->last_synced_at?->toIso8601String(),
            'last_error' => $c?->last_error,
            'pending' => $sync->pendingCount(),
        ];
    }

    #[Endpoint(title: 'Connect a sheet', description: 'Validates the service-account JSON, checks access to the sheet and tab (writing the header row if the tab is empty) and only then saves. `sheet_id` may be the full sheet URL. Omit `credentials` to keep the saved key when only changing the tab.')]
    #[Response(200, description: 'Connected', type: 'array{ok: bool, title: string, tab: string, ads_title: string, service_account_email: string}')]
    #[Response(422, description: 'Invalid JSON key, no access, or unknown tab (message explains the fix)')]
    public function update(Request $r, SheetsSync $sync)
    {
        $d = $r->validate([
            'credentials' => 'nullable|string|max:20000',
            'sheet_id' => 'required|string|max:300',
            'tab_name' => 'required|string|max:120',
            'ads_sheet_id' => 'nullable|string|max:300',
            'ads_tab_name' => 'nullable|string|max:120',
            'ads_currency' => ['nullable', 'string', 'size:3', 'alpha'],
        ]);

        $existing = GoogleSheetConnection::latest('id')->first();
        $cred = filled($d['credentials'] ?? null) ? json_decode($d['credentials'], true) : $existing?->credentials;

        if (! is_array($cred) || ($cred['type'] ?? null) !== 'service_account' || empty($cred['client_email']) || empty($cred['private_key'])
            || ! openssl_pkey_get_private((string) $cred['private_key'])) {
            throw ValidationException::withMessages(['credentials' => 'ملف المفتاح غير صالح: الصقي محتوى ملف JSON الكامل لحساب الخدمة.']);
        }

        $extract = fn (?string $v) => blank($v) ? null : (preg_match('#/d/([A-Za-z0-9_-]+)#', $v, $m) ? $m[1] : trim($v));
        $fields = [
            'sheet_id' => $extract($d['sheet_id']),
            'tab_name' => trim($d['tab_name']),
            'ads_sheet_id' => $extract($d['ads_sheet_id'] ?? null),
            'ads_tab_name' => trim($d['ads_tab_name'] ?? '') ?: 'Ads',
            'ads_currency' => strtoupper($d['ads_currency'] ?? '') ?: 'USD',
        ];
        $probe = new GoogleSheetConnection($fields + ['credentials' => $cred]);

        try {
            $result = $sync->test($probe);
        } catch (Throwable $e) {
            throw ValidationException::withMessages(['sheet_id' => $e->getMessage()]);
        }

        $conn = $existing ?? new GoogleSheetConnection;
        $conn->fill($fields + ['credentials' => $cred, 'enabled' => true, 'last_error' => null])->save();

        return ['ok' => true, 'title' => $result['title'], 'tab' => $result['tab'], 'ads_title' => $result['ads_title'], 'service_account_email' => $conn->serviceAccountEmail()];
    }

    #[Endpoint(title: 'Write pending conversions to the sheet', description: 'Appends the conversions that were not written yet (oldest first, up to 300 per call).')]
    #[Response(200, description: 'Counts', type: 'array{sent: int, failed: int, pending: int}')]
    public function backfill(SheetsSync $sync)
    {
        abort_unless(GoogleSheetConnection::active(), 422, 'لا توجد ورقة مربوطة.');

        return $sync->backfill() + ['pending' => $sync->pendingCount()];
    }

    #[Endpoint(title: 'Rebuild the sheet', description: 'Clears the tab values (A:Z) and rewrites the header plus every real referral (send_whatsapp, accept_whatsapp, booking_request, one_payment, money_all) from the database, oldest first. Formatting is kept.')]
    #[Response(200, description: 'Rewritten', type: 'array{rows: int, ads_rows: int}')]
    public function rebuild(SheetsSync $sync)
    {
        $conn = GoogleSheetConnection::active();
        abort_unless($conn, 422, 'لا توجد ورقة مربوطة.');

        try {
            return $sync->rebuild($conn);
        } catch (Throwable $e) {
            $conn->forceFill(['last_error' => mb_substr($e->getMessage(), 0, 490)])->save();
            throw ValidationException::withMessages(['sheet_id' => $e->getMessage()]);
        }
    }

    #[Endpoint(title: 'Disconnect the sheet', description: 'Deletes the saved service-account key and connection. Conversions are kept.')]
    #[Response(200, description: 'Disconnected', type: 'array{ok: bool}')]
    public function destroy()
    {
        GoogleSheetConnection::query()->delete();

        return ['ok' => true];
    }
}
