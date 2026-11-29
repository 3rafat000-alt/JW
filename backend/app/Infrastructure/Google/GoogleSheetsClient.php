<?php

namespace App\Infrastructure\Google;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/** عميل Google Sheets API v4 بحساب خدمة (JWT مُوقَّع بـ RS256 عبر openssl، دون مكتبات إضافية). */
class GoogleSheetsClient
{
    private const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

    private const API = 'https://sheets.googleapis.com/v4/spreadsheets';

    /** @param  array<string, mixed>  $cred */
    public function __construct(private array $cred) {}

    /** يتحقق من الوصول ويعيد عنوان الورقة وأسماء تبويباتها. @return array{title:string, tabs:array<int,string>} */
    public function inspect(string $sheetId): array
    {
        $r = $this->request('get', self::API.'/'.rawurlencode($sheetId), ['fields' => 'properties.title,sheets.properties.title']);

        return [
            'title' => (string) $r->json('properties.title'),
            'tabs' => collect($r->json('sheets', []))->pluck('properties.title')->all(),
        ];
    }

    /** @return array<int, array<int, string>> */
    public function read(string $sheetId, string $range): array
    {
        $r = $this->request('get', self::API.'/'.rawurlencode($sheetId).'/values/'.rawurlencode($range));

        return $r->json('values', []);
    }

    /** @param  array<int, array<int, string|int|float|null>>  $rows */
    public function write(string $sheetId, string $range, array $rows): void
    {
        $this->request('put', self::API.'/'.rawurlencode($sheetId).'/values/'.rawurlencode($range), ['valueInputOption' => 'RAW'], ['values' => $rows]);
    }

    /** ينشئ تبويباً جديداً إن لم يوجد (يتطلب صلاحية محرّر). */
    public function addTab(string $sheetId, string $title): void
    {
        $this->request('post', self::API.'/'.rawurlencode($sheetId).':batchUpdate', [], ['requests' => [['addSheet' => ['properties' => ['title' => $title]]]]]);
    }

    /** يمسح القيم فقط (التنسيق يبقى). */
    public function clear(string $sheetId, string $range): void
    {
        $this->request('post', self::API.'/'.rawurlencode($sheetId).'/values/'.rawurlencode($range).':clear', [], new \stdClass);
    }

    /** @param  array<int, array<int, string|int|float|null>>  $rows */
    public function append(string $sheetId, string $range, array $rows): void
    {
        $this->request('post', self::API.'/'.rawurlencode($sheetId).'/values/'.rawurlencode($range).':append', ['valueInputOption' => 'RAW', 'insertDataOption' => 'INSERT_ROWS'], ['values' => $rows]);
    }

    /**
     * @param  array<string, string>  $query
     * @param  array<string, mixed>|object|null  $json
     */
    private function request(string $method, string $url, array $query = [], array|object|null $json = null)
    {
        $http = Http::withToken($this->accessToken())->timeout(20)->acceptJson();
        $url .= $query ? '?'.http_build_query($query) : '';
        $r = $json === null ? $http->{$method}($url) : $http->{$method}($url, $json);

        if ($r->failed()) {
            throw new RuntimeException($this->explain($r->status(), (string) $r->json('error.message')));
        }

        return $r;
    }

    private function explain(int $status, string $message): string
    {
        return match (true) {
            $status === 403 => 'لا صلاحية: شاركي الورقة مع بريد حساب الخدمة بصلاحية «محرّر».',
            $status === 404 => 'لم يُعثر على الورقة: تحققي من معرّف الورقة.',
            $status === 400 && str_contains($message, 'Unable to parse range') => 'اسم التبويب غير موجود في الورقة.',
            default => 'خطأ من Google ('.$status.'): '.mb_substr($message, 0, 160),
        };
    }

    private function accessToken(): string
    {
        $email = (string) ($this->cred['client_email'] ?? '');
        $key = 'gsheets_token_'.sha1($email);

        return Cache::remember($key, 3300, function () use ($email) {
            $uri = (string) ($this->cred['token_uri'] ?? 'https://oauth2.googleapis.com/token');
            $now = time();
            $claims = ['iss' => $email, 'scope' => self::SCOPE, 'aud' => $uri, 'iat' => $now, 'exp' => $now + 3600];
            $input = $this->b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])).'.'.$this->b64(json_encode($claims));

            if (! openssl_sign($input, $sig, (string) ($this->cred['private_key'] ?? ''), OPENSSL_ALGO_SHA256)) {
                throw new RuntimeException('مفتاح حساب الخدمة غير صالح (private_key).');
            }

            $r = Http::asForm()->timeout(20)->post($uri, [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $input.'.'.$this->b64($sig),
            ]);
            if ($r->failed() || ! $r->json('access_token')) {
                throw new RuntimeException('رفض Google مصادقة حساب الخدمة: '.mb_substr((string) $r->json('error_description', $r->json('error', '')), 0, 160));
            }

            return (string) $r->json('access_token');
        });
    }

    private function b64(string $s): string
    {
        return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    }
}
