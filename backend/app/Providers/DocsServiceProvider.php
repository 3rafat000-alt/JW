<?php

namespace App\Providers;

use Dedoc\Scramble\Scramble;
use Dedoc\Scramble\Support\Generator\Contact;
use Dedoc\Scramble\Support\Generator\InfoObject;
use Dedoc\Scramble\Support\Generator\License;
use Dedoc\Scramble\Support\Generator\OpenApi;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\SecurityRequirement;
use Dedoc\Scramble\Support\Generator\SecurityScheme;
use Dedoc\Scramble\Support\Generator\Server;
use Dedoc\Scramble\Support\Generator\Types\ArrayType;
use Dedoc\Scramble\Support\Generator\Types\ObjectType;
use Dedoc\Scramble\Support\Generator\Types\StringType;
use Dedoc\Scramble\Support\Generator\Types\UnknownType;
use Illuminate\Support\ServiceProvider;

/**
 * OpenAPI 3.1 documentation, generated from routes, FormRequests, API Resources
 * and attributes by dedoc/scramble. See docs/ARCHITECTURE.md and docs/API.md.
 */
class DocsServiceProvider extends ServiceProvider
{
    private const DESCRIPTION = <<<'MD'
Backend API for **JW** (Jawaher Al Bandar): a public site chat assistant, WhatsApp bridge, lead tracking
and the owner's admin console.

## Areas
* **Public** - unauthenticated, rate-limited endpoints used by the website widget (`/public/*`).
* **WhatsApp bridge** - server-to-server webhook protected by the `X-Bridge-Secret` header.
* **Admin** - owner console, protected by a Laravel Sanctum bearer token (`/admin/*`).

## Authentication
`POST /admin/login` returns a Sanctum personal access token (valid 14 days). Send it as
`Authorization: Bearer <token>` on every admin request. SPA cookie authentication is not used.

## Errors
All errors are JSON. Validation errors use HTTP 422 with `{"message": "...", "errors": {"field": ["..."]}}`;
other errors use `{"message": "..."}` (401 unauthenticated, 403 bridge secret mismatch, 404, 429 throttled, 502 bridge unreachable).

## Conventions
* Timestamps are ISO-8601 (`2026-11-22T09:30:00+00:00`).
* Rate limits are per client IP and returned as `429 Too Many Requests` with a `Retry-After` header.
* Only the conversations list is paginated (`page`, 20 per page, `meta` object); the other lists are bounded and unpaginated.
MD;

    public function boot(): void
    {
        Scramble::configure()
            ->expose(ui: '/docs', document: '/docs/openapi.json')
            ->withDocumentTransformers(function (OpenApi $openApi): void {
                $openApi->setInfo(
                    InfoObject::make('JW API')
                        ->setVersion((string) config('scramble.info.version'))
                        ->setSummary('Chat assistant, WhatsApp bridge, tracking and admin console')
                        ->setDescription(self::DESCRIPTION)
                        ->setContact((new Contact)->setName('JW / Zanjour engineering')->setUrl('https://jw.zanjour.com'))
                        ->setLicense((new License('Proprietary', 'LicenseRef-Proprietary'))),
                );
                $openApi->servers = [];
                $openApi->addServer(Server::make((string) config('jw.docs.server_url'))->setDescription('Production'));
                $openApi->addServer(Server::make('http://localhost:8000/api')->setDescription('Local (php artisan serve)'));
                $openApi->components->addSecurityScheme('bridgeSecret', SecurityScheme::apiKey('header', 'X-Bridge-Secret'));
                $this->secureBridgeOperations($openApi);
                $this->mapPropertiesAsObjects($openApi);
                $this->pruneUnusedSchemas($openApi);
            });
    }

    /** The bridge webhook is guarded by the `bridge` middleware (shared secret header), not by Sanctum. */
    private function secureBridgeOperations(OpenApi $openApi): void
    {
        foreach ($openApi->paths as $path) {
            foreach ($path->operations as $operation) {
                if (str_starts_with((string) $operation->operationId, 'whatsappWebhook.')) {
                    $operation->security = [new SecurityRequirement(['bridgeSecret' => []])];
                }
            }
        }
    }

    /** Free-form key/value request fields are validated with the `array` rule but are JSON objects, not lists. */
    private function mapPropertiesAsObjects(OpenApi $openApi): void
    {
        $asObjects = ['utm' => 'string', 'params' => null];

        foreach ($openApi->components->schemas as $schema) {
            $type = $schema instanceof Schema ? $schema->type : null;
            if (! $type instanceof ObjectType) {
                continue;
            }
            foreach ($asObjects as $name => $valueType) {
                $prop = $type->properties[$name] ?? null;
                if (! $prop instanceof ArrayType) {
                    continue;
                }
                $object = (new ObjectType)->nullable($prop->nullable)->setDescription($prop->description)->examples($prop->examples);
                $object->additionalProperties($valueType === 'string' ? new StringType : new UnknownType);
                $type->properties[$name] = $object;
            }
        }
    }

    /** Remove component schemas that nothing references (inline `#[Response(type: ...)]` shapes leave orphans behind). */
    private function pruneUnusedSchemas(OpenApi $openApi): void
    {
        do {
            $json = json_encode($openApi->toArray(), JSON_UNESCAPED_SLASHES);
            $removed = false;
            foreach (array_keys($openApi->components->schemas) as $name) {
                // Keys holding a FQCN are renamed on serialization; only named (short) schemas are safe to check.
                if (! str_contains($name, '\\') && ! str_contains($json, '#/components/schemas/'.$name.'"')) {
                    unset($openApi->components->schemas[$name]);
                    $removed = true;
                }
            }
        } while ($removed);
    }
}
