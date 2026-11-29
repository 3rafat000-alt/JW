<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Identity\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LoginRequest;
use App\Http\Resources\UserResource;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

#[Group('Admin - Auth', description: 'Owner login and Sanctum token management.', weight: 4)]
class AuthController extends Controller
{
    #[Endpoint(title: 'Log in', description: 'Exchanges the owner password for a Sanctum bearer token (valid 14 days). `email` is optional (single owner account). Rate limit: 8/min per IP. A wrong password returns 422 on the `password` field.')]
    #[Response(200, description: 'Token and user', type: 'array{token: string, user: array{id: int, name: string, email: string}}', examples: [['token' => '12|mR1q0m3Zx0f1k3tOkEnExAmPlE', 'user' => ['id' => 1, 'name' => 'المالكة', 'email' => 'admin@jw.local']]])]
    public function login(LoginRequest $r)
    {
        $d = $r->validated();
        // حساب مالكة واحد: كلمة المرور وحدها تكفي. إن أُرسل بريد يُستعمل لتحديد الحساب.
        $user = isset($d['email']) ? User::where('email', $d['email'])->first() : User::orderBy('id')->first();
        if (! $user || ! Hash::check($d['password'], $user->password)) {
            throw ValidationException::withMessages(['password' => 'كلمة المرور غير صحيحة.']);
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
