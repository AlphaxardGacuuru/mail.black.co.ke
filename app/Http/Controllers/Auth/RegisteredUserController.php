<?php

namespace App\Http\Controllers\Auth;

use App\Events\UserCreatedEvent;
use App\Http\Controllers\Controller;
use App\Models\Referral;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;

class RegisteredUserController extends Controller
{
    /**
     * Handle an incoming registration request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): Response
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'ref' => 'nullable|string|max:255',
            'terms' => 'accepted',
        ], [
            'terms.accepted' => 'Please accept the Terms of Service and Privacy Policy to continue.',
        ]);

        $user = new User;
        $user->name = $request->name;
        $user->email = $request->email;
        $user->password = Hash::make($request->password);
        $user->terms_accepted_at = now();
        $user->settings = [
            'invoicesGeneratedNotification' => true,
            'invoiceReminderNotification' => true,
        ];
        $user->save();

        Referral::record($request->input('ref'), $user);

        $token = $user
            ->createToken($request->device_name)
            ->plainTextToken;

        UserCreatedEvent::dispatch($user);
        event(new Registered($user));

        return response([
            "status" => "success",
            "message" => "Registered Successfully",
            "data" => $token,
        ], 200);
    }
}
