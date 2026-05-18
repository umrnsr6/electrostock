<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\CustomerFeedback;
use Illuminate\Http\Request; use Illuminate\Http\JsonResponse;
class CustomerFeedbackController extends Controller {
    public function index(Request $request): JsonResponse {
        $q = CustomerFeedback::with(['product','customer','recordedBy']);
        if ($request->filled('product_id')) $q->where('product_id',$request->product_id);
        return response()->json($q->orderByDesc('created_at')->paginate(20));
    }
    public function store(Request $request): JsonResponse {
        $request->validate(['product_id'=>'required|exists:products,id','customer_id'=>'nullable|exists:customers,id','rating'=>'required|integer|min:1|max:5','comments'=>'nullable|string']);
        $feedback = CustomerFeedback::create($request->all()+['user_id'=>$request->user()->id]);
        $feedback->update(['sentiments'=>$feedback->analyzeSentiment()]);
        return response()->json(['message'=>'Feedback recorded','feedback'=>$feedback->load(['product','customer'])],201);
    }
    public function show(CustomerFeedback $feedback): JsonResponse { return response()->json($feedback->load(['product','customer'])); }
    public function update(Request $request, CustomerFeedback $feedback): JsonResponse {
        $feedback->update($request->only('rating','comments'));
        $feedback->update(['sentiments'=>$feedback->analyzeSentiment()]);
        return response()->json(['message'=>'Updated','feedback'=>$feedback->fresh()]);
    }
    public function destroy(CustomerFeedback $feedback): JsonResponse { $feedback->delete(); return response()->json(['message'=>'Deleted']); }
}
