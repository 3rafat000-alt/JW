<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Ads\Models\AdsProposal;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Learning\Models\LearningLog;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - Stats', description: 'Dashboard aggregates.', weight: 5)]
class BadgesController extends Controller
{
    #[Endpoint(title: 'Sidebar badges', description: 'Small counters for the console navigation: conversations with unread visitor messages, and daily-learning runs waiting for the owner\'s approval.')]
    #[Response(200, description: 'Counters', type: 'array{unread_conversations: int, pending_learning: int, pending_ads: int}', examples: [['unread_conversations' => 3, 'pending_learning' => 1, 'pending_ads' => 4]])]
    public function __invoke()
    {
        return [
            'unread_conversations' => Conversation::where('unread', '>', 0)->count(),
            'pending_learning' => LearningLog::where('status', 'pending')->count(),
            'pending_ads' => AdsProposal::where('status', 'pending')->where('kind', '!=', 'advice')->count(),
        ];
    }
}
