<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request; use Illuminate\Http\JsonResponse;
class NotificationController extends Controller {
    public function index(Request $request): JsonResponse {
        $notifications = Notification::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')->paginate(20);
        return response()->json($notifications);
    }
    public function markRead(Request $request, Notification $notification): JsonResponse {
        $notification->update(['is_read'=>true,'read_at'=>now()]);
        return response()->json(['message'=>'Marked as read']);
    }
    public function markAllRead(Request $request): JsonResponse {
        Notification::where('user_id',$request->user()->id)->update(['is_read'=>true,'read_at'=>now()]);
        return response()->json(['message'=>'All marked as read']);
    }
    public function destroy(Notification $notification): JsonResponse {
        $notification->delete();
        return response()->json(['message'=>'Deleted']);
    }
}
