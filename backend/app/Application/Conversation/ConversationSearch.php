<?php

namespace App\Application\Conversation;

use App\Domain\Conversation\Models\Conversation;
use App\Support\DateRange;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/** Admin inbox query: filter by channel/status/segment and free-text search over contact, ref code and message bodies. */
class ConversationSearch
{
    /** الشرائح: new جديدة | potential محتملة | paid دفعت | buyer مشترية | old قديمة | vip VIP (دفعت مرتين+) | fake غير جادة | unread | mine بيدها */
    public const SEGMENTS = ['new', 'potential', 'paid', 'buyer', 'old', 'vip', 'fake', 'unread', 'mine'];

    private const PAID_TYPES = ['booked', 'paid_customer'];

    /** معرّفات المحادثات التي دفعت أكثر من مرة (VIP تلقائياً). */
    private static function repeatBuyers()
    {
        return \App\Domain\Tracking\Models\Conversion::query()
            ->select('conversation_id')
            ->where('type', 'booked')
            ->groupBy('conversation_id')
            ->havingRaw('count(*) >= 2');
    }

    /** @param Builder<Conversation> $q */
    public static function applySegment(Builder $q, string $segment): Builder
    {
        $notFake = fn (Builder $b) => $b->where(fn ($w) => $w->whereNull('tags')->orWhere('tags', 'not like', '%"fake"%'));
        $unpaid = fn (Builder $b) => $b->whereDoesntHave('conversions', fn ($c) => $c->whereIn('type', self::PAID_TYPES))->where('lead_stage', '!=', 'booked');

        return match ($segment) {
            'new' => $q->where('created_at', '>=', now()->subHours(48))->whereIn('lead_stage', ['new', 'engaged'])->where(fn ($w) => $notFake($w)),
            'potential' => $q->whereIn('lead_stage', ['qualified', 'handed_off'])->where(fn ($w) => $unpaid($w))->where(fn ($w) => $notFake($w)),
            'paid' => $q->where(fn ($w) => $w->whereHas('conversions', fn ($c) => $c->whereIn('type', self::PAID_TYPES))->orWhere('lead_stage', 'booked')),
            'buyer' => $q->whereHas('conversions', fn ($c) => $c->where('type', 'booked')),
            'old' => $q->where('last_message_at', '<', now()->subDays(7))->where(fn ($w) => $unpaid($w)),
            // VIP = وُسمت يدوياً أو دفعت أكثر من مرة (التصنيف التلقائي).
            'vip' => $q->where(fn ($w) => $w->where('tags', 'like', '%"vip"%')->orWhereIn('id', self::repeatBuyers())),
            'fake' => $q->where('tags', 'like', '%"fake"%'),
            'unread' => $q->where('unread', '>', 0),
            'mine' => $q->where('human_controlled', true),
            default => $q,
        };
    }

    /** @param array{channel?:?string,status?:?string,segment?:?string,q?:?string,from?:?string,to?:?string} $filters */
    public function paginate(array $filters, int $perPage = 20): LengthAwarePaginator
    {
        $q = Conversation::query()->whereHas('messages')->orderByDesc('last_message_at')->orderByDesc('id');
        foreach (['channel', 'status'] as $f) {
            if (! empty($filters[$f])) {
                $q->where($f, $filters[$f]);
            }
        }
        if (! empty($filters['segment']) && in_array($filters['segment'], self::SEGMENTS, true)) {
            self::applySegment($q, $filters['segment']);
        }
        if (! empty($filters['from']) && ! empty($filters['to']) && ($range = DateRange::make($filters['from'], $filters['to']))) {
            $q->whereBetween('last_message_at', [$range->from, $range->to]);
        }
        if (! empty($filters['q'])) {
            // SQLite's LIKE ignores case and has no escape character; match that on PostgreSQL (ILIKE, backslash literal).
            $needle = $q->getConnection()->getDriverName() === 'pgsql' ? str_replace('\\', '\\\\', $filters['q']) : $filters['q'];
            $term = '%'.$needle.'%';
            $q->where(fn ($w) => $w->whereLike('contact_name', $term)->orWhereLike('contact_phone', $term)->orWhereLike('ref_code', $term)
                ->orWhereHas('messages', fn ($m) => $m->whereLike('content', $term)));
        }

        return $q->paginate($perPage);
    }
}
