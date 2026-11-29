<?php

namespace App\Http\Controllers\Admin;

use App\Application\Knowledge\KnowledgeIndexer;
use App\Domain\Knowledge\Models\KnowledgeDocument;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\KnowledgeRequest;
use App\Http\Resources\KnowledgeDocumentResource;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - Knowledge', description: 'Knowledge base (RAG) documents; each save re-indexes the document into searchable chunks.', weight: 7)]
class KnowledgeController extends Controller
{
    public function __construct(private KnowledgeIndexer $indexer) {}

    #[Endpoint(title: 'List knowledge documents', description: 'All documents, most recently updated first (not paginated).')]
    public function index()
    {
        return KnowledgeDocumentResource::collection(KnowledgeDocument::latest('updated_at')->get());
    }

    #[Endpoint(title: 'Create a knowledge document', description: 'Creates an active document and indexes it into chunks for retrieval. `category` is one of service, price, faq, policy, style, script.')]
    public function store(KnowledgeRequest $r)
    {
        $d = KnowledgeDocument::create($r->validated() + ['is_active' => true]);
        $this->indexer->index($d);

        return (new KnowledgeDocumentResource($d))->response()->setStatusCode(201);
    }

    #[Endpoint(title: 'Update a knowledge document', description: 'Replaces the document and re-indexes it.')]
    public function update(KnowledgeRequest $r, KnowledgeDocument $knowledge)
    {
        $knowledge->update($r->validated());
        $this->indexer->index($knowledge);

        return new KnowledgeDocumentResource($knowledge->fresh());
    }

    #[Endpoint(title: 'Delete a knowledge document', description: 'Deletes the document and its chunks.')]
    #[Response(204, description: 'Deleted')]
    public function destroy(KnowledgeDocument $knowledge)
    {
        $knowledge->delete();

        return response()->noContent();
    }
}
