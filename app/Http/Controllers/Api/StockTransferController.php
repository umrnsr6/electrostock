<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StockTransfer;
use App\Models\Inventory;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class StockTransferController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = StockTransfer::with(['fromBranch', 'toBranch', 'product', 'requestedBy', 'approvedBy']);

        if ($request->user()->isManager() || $request->user()->isStaff()) {
            $branchId = $request->user()->branch_id;
            $query->where(fn($q) => $q->where('from_branch_id', $branchId)->orWhere('to_branch_id', $branchId));
        }

        return response()->json($query->orderByDesc('created_at')->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'from_branch_id' => 'required|exists:branches,id',
            'to_branch_id'   => 'required|exists:branches,id|different:from_branch_id',
            'product_id'     => 'required|exists:products,id',
            'quantity'       => 'required|integer|min:1',
            'notes'          => 'nullable|string',
        ]);

        // Check source stock
        $sourceInventory = Inventory::where('branch_id', $request->from_branch_id)
            ->where('product_id', $request->product_id)->first();

        if (!$sourceInventory || $sourceInventory->current_stock < $request->quantity) {
            return response()->json(['message' => 'Insufficient stock at source branch.'], 422);
        }

        $transfer = StockTransfer::create([
            'from_branch_id' => $request->from_branch_id,
            'to_branch_id'   => $request->to_branch_id,
            'product_id'     => $request->product_id,
            'quantity'       => $request->quantity,
            'requested_by'   => $request->user()->id,
            'status'         => StockTransfer::STATUS_PENDING,
            'notes'          => $request->notes,
        ]);

        // Notify owner for approval
        User::where('role', 'owner')->each(fn($owner) =>
            Notification::sendToUser($owner->id,
                "Stock transfer request: {$transfer->quantity} units of {$transfer->product->name}",
                'transfer', ['transfer_id' => $transfer->id]
            )
        );

        return response()->json([
            'message'  => 'Transfer request submitted',
            'transfer' => $transfer->load(['fromBranch', 'toBranch', 'product']),
        ], 201);
    }

    public function approve(Request $request, StockTransfer $transfer): JsonResponse
    {
        if ($transfer->status !== StockTransfer::STATUS_PENDING) {
            return response()->json(['message' => 'Transfer is not in pending state.'], 422);
        }

        $transfer->update(['status' => StockTransfer::STATUS_APPROVED, 'approved_by' => $request->user()->id]);

        Notification::sendToUser($transfer->requested_by,
            "Your stock transfer request has been approved.",
            'transfer', ['transfer_id' => $transfer->id]
        );

        return response()->json(['message' => 'Transfer approved', 'transfer' => $transfer->fresh()]);
    }

    public function reject(Request $request, StockTransfer $transfer): JsonResponse
    {
        if ($transfer->status !== StockTransfer::STATUS_PENDING) {
            return response()->json(['message' => 'Transfer is not in pending state.'], 422);
        }

        $transfer->update(['status' => StockTransfer::STATUS_REJECTED, 'approved_by' => $request->user()->id]);

        Notification::sendToUser($transfer->requested_by,
            "Your stock transfer request has been rejected.",
            'transfer', ['transfer_id' => $transfer->id]
        );

        return response()->json(['message' => 'Transfer rejected']);
    }

    public function complete(Request $request, StockTransfer $transfer): JsonResponse
    {
        if ($transfer->status !== StockTransfer::STATUS_APPROVED) {
            return response()->json(['message' => 'Transfer must be approved first.'], 422);
        }

        DB::beginTransaction();
        try {
            // Deduct from source
            Inventory::where('branch_id', $transfer->from_branch_id)
                ->where('product_id', $transfer->product_id)
                ->decrement('current_stock', $transfer->quantity);

            // Add to destination
            $destInventory = Inventory::firstOrCreate(
                ['branch_id' => $transfer->to_branch_id, 'product_id' => $transfer->product_id],
                ['current_stock' => 0, 'min_stock' => 5, 'max_stock' => 100]
            );
            $destInventory->increment('current_stock', $transfer->quantity);

            $transfer->update(['status' => StockTransfer::STATUS_COMPLETED]);

            DB::commit();
            return response()->json(['message' => 'Transfer completed', 'transfer' => $transfer->fresh()]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed: ' . $e->getMessage()], 500);
        }
    }
}
