<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Connects the browser extension, which fills in employers' application
 * forms in the user's own browser. It signs in with a token of its own,
 * handed to it by the settings page, so disconnecting it leaves the user's
 * other sign-ins alone.
 */
class BrowserExtensionController extends Controller
{
    public const TOKEN_NAME = 'browser-extension';

    public function show(Request $request): JsonResponse
    {
        $token = $request->user()
            ->tokens()
            ->where('name', self::TOKEN_NAME)
            ->latest()
            ->first();

        return response()->json([
            'data' => [
                'connected' => $token !== null,
                'connectedAt' => $token?->created_at,
                'lastUsedAt' => $token?->last_used_at,
            ],
        ]);
    }

    /**
     * A new token for the extension, replacing the one it had.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->tokens()
            ->where('name', self::TOKEN_NAME)
            ->delete();

        return response()->json([
            'message' => 'Extension Connected',
            'token' => $user->createToken(self::TOKEN_NAME)->plainTextToken,
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->user()
            ->tokens()
            ->where('name', self::TOKEN_NAME)
            ->delete();

        return response()->json(['message' => 'Extension Disconnected']);
    }
}
