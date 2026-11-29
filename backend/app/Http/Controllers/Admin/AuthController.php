<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Identity\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LoginRequest;
use App\Http\Resources\UserResource;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

#[Group('Admin - Auth', description: 'Owner login and Sanctum token management.', weight: 4)]
class AuthController extends Controller
{
    /** Failed logins allowed per client IP, and per account across all IPs, before a lock. */
    public const MAX_PER_IP = 5;

    public const MAX_PER_ACCOUNT = 20;

    public const LOCK_SECONDS = 900;

    public static function accountKey(int|string $userId): string
    {
        return 'jw:login:account:'.$userId;
    }

    #[Endpoint(title: 'Log in', description: 'Exchanges the owner password for a Sanctum bearer token (valid 14 days). `email` is optional (single owner account). Rate limit: 8/min per IP. A wrong password returns 422 on the `password` field. 5 failures from one IP, or 20 on the account from any IP, lock login for 15 minutes (429 with `Retry-After`).')]
    #[Response(200, description: 'Token and user', type: 'array{token: string, user: array{id: int, name: string, email: string}}', examples: [['token' => '12|mR1q0m3Zx0f1k3tOkEnExAmPlE', 'user' => ['id' => 1, 'name' => 'المالكة', 'email' => 'admin@jw.local']]])]
    public function login(LoginRequest $r)
    {
        $d = $r->validated();
        // حساب مالكة واحد: كلمة المرور وحدها تكفي. إن أُرسل بريد يُستعمل لتحديد الحساب.
        $user = isset($d['email']) ? User::where('email', $d['email'])->first() : User::orderBy('id')->first();
        $limits = [
            'jw:login:ip:'.sha1((string) $r->ip()) => self::MAX_PER_IP,
            self::accountKey($user?->id ?? 'unknown') => self::MAX_PER_ACCOUNT,
        ];

        // Serialised so that parallel requests cannot slip past the counters (file cache increments are not atomic).
        try {
            Cache::lock('jw:login', 15)->block(10, function () use ($limits, $user, $d) {
                foreach ($limits as $key => $max) {
                    if (RateLimiter::tooManyAttempts($key, $max)) {
                        abort(429, 'محاولات كثيرة. انتظري ثم أعيدي المحاولة.', ['Retry-After' => RateLimiter::availableIn($key)]);
                    }
                }
                if (! $user || ! Hash::check($d['password'], $user->password)) {
                    foreach (array_keys($limits) as $key) {
                        RateLimiter::hit($key, self::LOCK_SECONDS);
                    }
                    throw ValidationException::withMessages(['password' => 'كلمة المرور غير صحيحة.']);
                }
                foreach (array_keys($limits) as $key) {
                    RateLimiter::clear($key);
                }
            });
        } catch (LockTimeoutException) {
            abort(429, 'محاولات كثيرة. انتظري ثم أعيدي المحاولة.', ['Retry-After' => 10]);
        }

        return ['token' => $user->createToken('admin', ['*'], now()->addDays(14))->plainTextToken, 'user' => new UserResource($user)];
    }

    #[Endpoint(title: 'Log out', description: 'Revokes the bearer token used for this request.')]
    #[Response(200, description: 'Token revoked', type: 'array{ok: bool}', examples: [['ok' => true]])]
    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()->delete();

        return ['ok' => true];
    }

    #[Endpoint(title: 'Current user', description: 'Returns the authenticated admin user.')]
    public function me(Request $r)
    {
        return new UserResource($r->user());
    }
}
