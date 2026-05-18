<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\Inventory;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PurchaseOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = PurchaseOrder::with(['branch', 'supplier', 'user', 'items.product']);

        if ($request->user()->isManager()) {
            $query->where('branch_id', $request->user()->branch_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        return response()->json($query->orderByDesc('created_at')->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id'   => 'required|exists:branches,id',
            'supplier_id' => 'required|exists:suppliers,id',
            'notes'       => 'nullable|string',
            'expected_delivery' => 'nullable|date',
            'items'       => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity'   => 'required|integer|min:1',
            'items.*.unit_cost'  => 'required|numeric|min:0',
        ]);

        DB::beginTransaction();
        try {
            $totalCost = collect($request->items)->sum(fn($i) => $i['unit_cost'] * $i['quantity']);

            $po = PurchaseOrder::create([
                'branch_id'   => $request->branch_id,
                'supplier_id' => $request->supplier_id,
                'user_id'     => $request->user()->id,
                'total_cost'  => $totalCost,
                'status'      => PurchaseOrder::STATUS_DRAFT,
                'notes'       => $request->notes,
                'expected_delivery' => $request->expected_delivery,
            ]);

            foreach ($request->items as $item) {
                PurchaseOrderItem::create([
                    'purchase_order_id' => $po->id,
                    'product_id'  => $item['product_id'],
                    'quantity'    => $item['quantity'],
                    'unit_cost'   => $item['unit_cost'],
                    'received_qty'=> 0,
                ]);
            }

            // Notify owner
            User::where('role', 'owner')->each(function($owner) use ($po) {
                Notification::sendToUser($owner->id,
                    "New Purchase Order {$po->po_number} created for Rs. {$po->total_cost}",
                    'purchase_order', ['po_id' => $po->id]
                );
            });

            DB::commit();

            return response()->json([
                'message' => 'Purchase order created',
                'order'   => $po->load(['branch', 'supplier', 'items.product']),
            ], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed: ' . $e->getMessage()], 500);
        }
    }

    public function show(PurchaseOrder $order): JsonResponse
    {
        return response()->json($order->load(['branch', 'supplier', 'user', 'items.product']));
    }

    public function updateStatus(Request $request, PurchaseOrder $order): JsonResponse
    {
        $request->validate(['status' => 'required|in:draft,sent,confirmed,received,cancelled']);
        $order->update(['status' => $request->status]);
        return response()->json(['message' => 'Status updated', 'order' => $order->fresh()]);
    }

    public function receiveOrder(Request $request, PurchaseOrder $order): JsonResponse
    {
        $request->validate([
            'items' => 'required|array',
            'items.*.item_id'      => 'required|exists:purchase_order_items,id',
            'items.*.received_qty' => 'required|integer|min:0',
        ]);

        DB::beginTransaction();
        try {
            foreach ($request->items as $receivedItem) {
                $item = PurchaseOrderItem::find($receivedItem['item_id']);
                $item->update(['received_qty' => $receivedItem['received_qty']]);

                // Add to inventory
                $inventory = Inventory::firstOrCreate(
                    ['branch_id' => $order->branch_id, 'product_id' => $item->product_id],
                    ['current_stock' => 0, 'min_stock' => 5, 'max_stock' => 100]
                );
                $inventory->increment('current_stock', $receivedItem['received_qty']);
            }

            $order->update(['status' => PurchaseOrder::STATUS_RECEIVED, 'received_at' => now()]);
            DB::commit();

            return response()->json(['message' => 'Order received and inventory updated', 'order' => $order->fresh()->load('items.product')]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed: ' . $e->getMessage()], 500);
        }
    }

    public function suggestions(Request $request): JsonResponse
    {
        // Get low stock items with recommended reorder quantities
        $query = \App\Models\Inventory::with(['product.supplier', 'branch'])
            ->whereColumn('current_stock', '<=', 'min_stock');

        if ($request->user()->isManager()) {
            $query->where('branch_id', $request->user()->branch_id);
        }

        $suggestions = $query->get()->map(fn($inv) => [
            'product'          => $inv->product,
            'branch'           => $inv->branch,
            'current_stock'    => $inv->current_stock,
            'min_stock'        => $inv->min_stock,
            'suggested_order'  => max($inv->max_stock - $inv->current_stock, $inv->min_stock * 2),
            'supplier'         => $inv->product->supplier,
        ]);

        return response()->json($suggestions);
    }
}
