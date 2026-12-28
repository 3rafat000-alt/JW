<?php

namespace App\Infrastructure\GoogleAds;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * عميل REST رسمي لواجهة Google Ads API (v26 افتراضياً):
 * قراءة الحملات المفعّلة (googleAds:search) وتغيير حالتها (campaigns:mutate).
 * المصادقة: OAuth2 refresh-token (أو access token جاهز). developer-token
 * اختياري منذ إيقافه كمتطلب في سبتمبر 2026.
 */
class GoogleAdsClient
{
    private const TOKEN_CACHE_KEY = 'jw:google_ads:access_token';

    public function configured(): bool
    {
        return $this->missing() === [];
    }

    /**
     * أسماء متغيرات البيئة الناقصة (تُعرَض للمالكة في اللوحة بلا أي قيمة سرية).
     *
     * @return array<int, string>
     */
    public function missing(): array
    {
        $missing = [];
        if ($this->customerId() === '') {
            $missing[] = 'GOOGLE_ADS_CUSTOMER_ID';
        }
        if ($this->staticAccessToken() === '') {
            if ($this->configString('client_id') === '') {
                $missing[] = 'GOOGLE_ADS_CLIENT_ID';
            }
            if ($this->configString('client_secret') === '') {
                $missing[] = 'GOOGLE_ADS_CLIENT_SECRET';
            }
            if ($this->configString('refresh_token') === '') {
                $missing[] = 'GOOGLE_ADS_REFRESH_TOKEN';
            }
        }

        return $missing;
    }

    public function customerId(): string
    {
        return preg_replace('/\D+/', '', $this->configString('customer_id')) ?? '';
    }

    /**
     * الحملات المفعّلة حالياً: [campaign_id => campaign_name].
     *
     * @return array<string, string>
     */
    public function enabledCampaigns(): array
    {
        $rows = $this->search("SELECT campaign.id, campaign.name, campaign.status FROM campaign WHERE campaign.status = 'ENABLED'");
        $out = [];
        foreach ($rows as $row) {
            $campaign = $row['campaign'] ?? [];
            $id = (string) ($campaign['id'] ?? '');
            if ($id !== '') {
                $out[$id] = (string) ($campaign['name'] ?? $id);
            }
        }

        return $out;
    }

    public function setCampaignStatus(string $campaignId, string $status): void
    {
        $customerId = $this->customerId();
        $body = [
            'operations' => [[
                'updateMask' => 'status',
                'update' => [
                    'resourceName' => "customers/{$customerId}/campaigns/{$campaignId}",
                    'status' => $status,
                ],
            ]],
        ];
        $this->request('POST', "/{$customerId}/campaigns:mutate", $body);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function search(string $query): array
    {
        $customerId = $this->customerId();
        $rows = [];
        $pageToken = null;
        for ($page = 0; $page < 20; $page++) {
            $body = ['query' => $query];
            if ($pageToken !== null && $pageToken !== '') {
                $body['page_token'] = $pageToken;
            }
            $data = $this->request('POST', "/{$customerId}/googleAds:search", $body);
            foreach ((array) ($data['results'] ?? []) as $row) {
                $rows[] = (array) $row;
            }
            $pageToken = $data['nextPageToken'] ?? null;
            if ($pageToken === null || $pageToken === '') {
                break;
            }
        }

        return $rows;
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    private function request(string $method, string $path, array $body): array
    {
        if (! config('jw.outbound_enabled')) {
            throw new RuntimeException('الاتصال الخارجي (Google Ads) معطّل في إعدادات الخادم.');
        }
        $version = $this->configString('api_version') ?: 'v26';
        $response = $this->http()->{$method}("https://googleads.googleapis.com/{$version}{$path}", $body);
        if (! $response->successful()) {
            throw new RuntimeException($this->errorMessage($response->body(), $response->status()));
        }

        return (array) $response->json();
    }

    private function http(): PendingRequest
    {
        $headers = [
            'Authorization' => 'Bearer '.$this->accessToken(),
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
        ];
        $loginCustomerId = preg_replace('/\D+/', '', $this->configString('login_customer_id')) ?? '';
        if ($loginCustomerId !== '') {
            $headers['login-customer-id'] = $loginCustomerId;
        }
        $developerToken = $this->configString('developer_token');
        if ($developerToken !== '') {
            $headers['developer-token'] = $developerToken;
        }

        return Http::withHeaders($headers)->timeout(30);
    }

    private function accessToken(): string
    {
        $static = $this->staticAccessToken();
        if ($static !== '') {
            return $static;
        }
        $cached = Cache::get(self::TOKEN_CACHE_KEY);
        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        $response = Http::asForm()->timeout(30)->post('https://oauth2.googleapis.com/token', [
            'grant_type' => 'refresh_token',
            'client_id' => $this->configString('client_id'),
            'client_secret' => $this->configString('client_secret'),
            'refresh_token' => $this->configString('refresh_token'),
        ]);
        if (! $response->successful()) {
            throw new RuntimeException($this->errorMessage($response->body(), $response->status()));
        }
        $token = (string) ($response->json('access_token') ?? '');
        $expiresIn = (int) ($response->json('expires_in') ?? 3600);
        if ($token !== '') {
            Cache::put(self::TOKEN_CACHE_KEY, $token, max(60, $expiresIn - 180));
        }

        return $token;
    }

    private function errorMessage(string $body, int $status): string
    {
        $decoded = json_decode($body, true);
        $message = is_array($decoded) ? (string) ($decoded['error']['message'] ?? '') : '';
        if ($message === '') {
            $message = is_array($decoded) ? (string) ($decoded['error'] ?? '') : '';
        }
        $message = $message !== '' ? $message : "طلب Google Ads فشل (HTTP {$status})";

        return mb_substr(trim($message), 0, 400);
    }

    private function staticAccessToken(): string
    {
        return $this->configString('access_token');
    }

    private function configString(string $key): string
    {
        return trim((string) config("jw.ads_guard.{$key}", ''));
    }
}
