<?php

namespace App\Application\Tracking;

use App\Domain\Tracking\Models\Conversion;
use App\Domain\Tracking\Models\GoogleSheetConnection;
use App\Infrastructure\Google\GoogleSheetsClient;
use App\Support\Deferred;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

/**
 * يكتب كل إحالة فور وقوعها في Google Sheets بحساب خدمة تشاركه المالكة الورقة:
 * «السجل» (قراءة المالكة) و«Ads» (قالب Google Ads الذي يستورد منه Ads بجدولة).
 */
class SheetsSync
{
    public function __construct(private ConversionFeed $feed) {}

    /** يُنفَّذ بعد إرسال الرد للزائرة، ولا يُفشل أي محادثة مهما حدث. */
    public function queue(Conversion $conversion): void
    {
        try {
            if (! config('jw.outbound_enabled') || ! GoogleSheetConnection::active()) {
                return;
            }
            $id = $conversion->id;
            Deferred::run(fn () => $this->pushById($id));
        } catch (Throwable $e) {
            Log::warning('sheets_queue_failed', ['error' => $e->getMessage()]);
        }
    }

    public function pushById(int $id): void
    {
        if ($c = Conversion::with('conversation.messages', 'conversation.conversions')->find($id)) {
            $this->push($c);
        }
    }

    /** يكتب ما لم يُكتب بعد من الورقتين. @return bool لا أخطاء */
    public function push(Conversion $c): bool
    {
        $conn = GoogleSheetConnection::active();
        if (! $conn || ! config('jw.outbound_enabled')) {
            return false;
        }

        try {
            $client = new GoogleSheetsClient($conn->credentials);

            if (! $c->sheet_synced_at && in_array($c->type, $this->feed->sheetTypeValues(), true)) {
                $client->append($conn->sheet_id, $this->quote($conn->tab_name).'!A:K', [$this->feed->logRow($c)]);
                $c->sheet_synced_at = now();
            }
            if (! $c->ads_synced_at && $this->feed->isAdsEligible($c)) {
                $client->append($this->adsSheetId($conn), $this->quote($conn->ads_tab_name).'!A:E', [$this->feed->adsRow($c, $conn->ads_currency)]);
                $c->ads_synced_at = now();
            }
            $c->save();
            $conn->forceFill(['last_synced_at' => now(), 'last_error' => null])->save();

            return true;
        } catch (Throwable $e) {
            $c->save(); // ما نجح قبل الخطأ لا يُكرَّر
            Log::warning('sheets_push_failed', ['conversion' => $c->id, 'error' => $e->getMessage()]);
            $conn->forceFill(['last_error' => mb_substr($e->getMessage(), 0, 490)])->save();

            return false;
        }
    }

    /** عدد الإحالات التي ينقصها كتابة في السجل أو في Ads. */
    public function pendingCount(): int
    {
        return $this->pendingQuery()->count();
    }

    /** يرسل ما لم يُرسل بعد (الأقدم أولاً). @return array{sent:int, failed:int} */
    public function backfill(int $limit = 300): array
    {
        $sent = $failed = 0;
        if (! config('jw.outbound_enabled')) {
            return ['sent' => 0, 'failed' => 0];
        }
        foreach ($this->pendingQuery()->with('conversation.messages', 'conversation.conversions')->orderBy('occurred_at')->limit($limit)->get() as $c) {
            $this->push($c) ? $sent++ : $failed++;
            if ($failed >= 3) {
                break; // خطأ دائم (صلاحية/ورقة): لا نكرره مئات المرات
            }
        }

        return ['sent' => $sent, 'failed' => $failed];
    }

    /**
     * يعيد كتابة التبويبين كاملين من قاعدة البيانات (يمسح القيم A:Z ثم يكتب العناوين والصفوف مرتبة بالزمن).
     * التنسيق لا يُمسّ.
     *
     * @return array{rows:int, ads_rows:int}
     */
    public function rebuild(GoogleSheetConnection $conn): array
    {
        $client = new GoogleSheetsClient($conn->credentials);

        $log = Conversion::with('conversation.messages', 'conversation.conversions')->whereIn('type', $this->feed->sheetTypeValues())->orderBy('occurred_at')->get();
        $values = [$this->feed->logHeader(), ...$log->map(fn (Conversion $c) => $this->feed->logRow($c))->all()];
        $tab = $this->quote($conn->tab_name);
        $client->clear($conn->sheet_id, $tab.'!A:Z');
        $client->write($conn->sheet_id, $tab.'!A1:K'.count($values), $values);

        $ads = Conversion::whereIn('type', $this->feed->adsTypeValues())->whereNotNull('gclid')->where('gclid', '!=', '')
            ->where('occurred_at', '>=', $this->feed->windowStart())->orderBy('occurred_at')->get();
        $adsValues = [$this->feed->adsHeader(), ...$ads->map(fn (Conversion $c) => $this->feed->adsRow($c, $conn->ads_currency))->all()];
        $adsTab = $this->quote($conn->ads_tab_name);
        $client->clear($this->adsSheetId($conn), $adsTab.'!A:Z');
        $client->write($this->adsSheetId($conn), $adsTab.'!A1:E'.count($adsValues), $adsValues);

        Conversion::whereIn('id', $log->modelKeys())->update(['sheet_synced_at' => now()]);
        Conversion::whereIn('id', $ads->modelKeys())->update(['ads_synced_at' => now()]);
        $conn->forceFill(['last_synced_at' => now(), 'last_error' => null])->save();

        return ['rows' => $log->count(), 'ads_rows' => $ads->count()];
    }

    /**
     * يتحقق من الوصول إلى الورقتين، وينشئ تبويب Ads إن لزم، ويكتب صفوف العناوين إن كانت فارغة.
     *
     * @return array{title:string, tab:string, ads_title:string}
     */
    public function test(GoogleSheetConnection $conn): array
    {
        $client = new GoogleSheetsClient($conn->credentials);
        $info = $client->inspect($conn->sheet_id);
        if (! in_array($conn->tab_name, $info['tabs'], true)) {
            throw new RuntimeException('اسم تبويب السجل غير موجود. التبويبات المتاحة: '.implode('، ', $info['tabs']));
        }
        // نُحدّث صف عناوين السجل دائماً حتى تظهر الأعمدة الجديدة (التصنيف، عدد الدفعات، الإجمالي، المرجع).
        $this->writeHeader($client, $conn->sheet_id, $conn->tab_name, 'K', $this->feed->logHeader());

        $adsId = $this->adsSheetId($conn);
        if ($adsId === $conn->sheet_id && $conn->ads_tab_name === $conn->tab_name) {
            throw new RuntimeException('تبويب Ads يجب أن يختلف عن تبويب السجل (أو استعملي ملفاً منفصلاً).');
        }
        $adsInfo = $adsId === $conn->sheet_id ? $info : $client->inspect($adsId);
        if (! in_array($conn->ads_tab_name, $adsInfo['tabs'], true)) {
            $client->addTab($adsId, $conn->ads_tab_name);
        }
        $this->ensureHeader($client, $adsId, $conn->ads_tab_name, 'E', $this->feed->adsHeader());

        return ['title' => $info['title'], 'tab' => $conn->tab_name, 'ads_title' => $adsInfo['title']];
    }

    /** @param  array<int, string>  $header */
    private function ensureHeader(GoogleSheetsClient $client, string $sheetId, string $tabName, string $lastCol, array $header): void
    {
        $range = $this->quote($tabName).'!A1:'.$lastCol.'1';
        if ($client->read($sheetId, $range) === []) {
            $client->write($sheetId, $range, [$header]);
        }
    }

    /** @param  array<int, string>  $header */
    private function writeHeader(GoogleSheetsClient $client, string $sheetId, string $tabName, string $lastCol, array $header): void
    {
        $client->write($sheetId, $this->quote($tabName).'!A1:'.$lastCol.'1', [$header]);
    }

    private function pendingQuery()
    {
        $feed = $this->feed;

        return Conversion::where(function ($q) use ($feed) {
            $q->where(fn ($w) => $w->whereNull('sheet_synced_at')->whereIn('type', $feed->sheetTypeValues()))
                ->orWhere(fn ($w) => $w->whereNull('ads_synced_at')->whereIn('type', $feed->adsTypeValues())
                    ->whereNotNull('gclid')->where('gclid', '!=', '')->where('occurred_at', '>=', $feed->windowStart()));
        });
    }

    private function adsSheetId(GoogleSheetConnection $conn): string
    {
        return $conn->ads_sheet_id ?: $conn->sheet_id;
    }

    private function quote(string $tab): string
    {
        return "'".str_replace("'", "''", $tab)."'";
    }
}
