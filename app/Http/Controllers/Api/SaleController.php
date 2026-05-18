<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Inventory;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user  = $request->user();
        $query = Sale::with(['branch', 'user', 'customer', 'items.product']);

        // FIX #1 & #2: Staff and managers only see their branch
        if (!$user->isOwner()) {
            $query->where('branch_id', $user->branch_id);
        }

        if ($request->filled('branch_id') && $user->isOwner()) {
            $query->where('branch_id', $request->branch_id);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('sale_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('sale_date', '<=', $request->date_to);
        }

        return response()->json($query->orderByDesc('created_at')->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'branch_id'      => 'required|exists:branches,id',
            'customer_id'    => 'nullable|exists:customers,id',
            'payment_method' => 'required|in:cash,card,bank_transfer',
            'discount'       => 'nullable|numeric|min:0',
            'notes'          => 'nullable|string|max:500',
            'items'          => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity'   => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.discount'   => 'nullable|numeric|min:0',
        ], [
            'branch_id.required'     => 'Please select a branch.',
            'payment_method.required'=> 'Please select a payment method.',
            'items.required'         => 'Cart is empty. Please add products.',
            'items.min'              => 'Cart is empty. Please add at least one product.',
            'items.*.product_id.required' => 'Invalid product in cart.',
            'items.*.quantity.min'        => 'Quantity must be at least 1.',
        ]);

        // FIX #2: Staff/manager can only sell from their own branch
        if (!$user->isOwner() && (int)$validated['branch_id'] !== (int)$user->branch_id) {
            return response()->json([
                'message' => 'You can only process sales for your assigned branch.',
            ], 403);
        }

        DB::beginTransaction();
        try {
            $totalAmount = 0;

            foreach ($validated['items'] as $item) {
                $inventory = Inventory::where('branch_id', $validated['branch_id'])
                    ->where('product_id', $item['product_id'])
                    ->first();

                if (!$inventory) {
                    DB::rollBack();
                    return response()->json([
                        'message' => 'Product not found in inventory for this branch.',
                    ], 422);
                }

                if ($inventory->current_stock < $item['quantity']) {
                    DB::rollBack();
                    return response()->json([
                        'message'   => 'Insufficient stock for "' . $inventory->product->name . '".',
                        'available' => $inventory->current_stock,
                        'requested' => $item['quantity'],
                    ], 422);
                }

                $subtotal     = ($item['unit_price'] * $item['quantity']) - ($item['discount'] ?? 0);
                $totalAmount += $subtotal;
            }

            $totalAmount -= ($validated['discount'] ?? 0);
            $totalAmount  = max(0, $totalAmount);

            $sale = Sale::create([
                'branch_id'      => $validated['branch_id'],
                'user_id'        => $user->id,
                'customer_id'    => $validated['customer_id'] ?? null,
                'total_amount'   => $totalAmount,
                'discount'       => $validated['discount'] ?? 0,
                'tax'            => 0,
                'payment_method' => $validated['payment_method'],
                'status'         => Sale::STATUS_COMPLETED,
                'notes'          => $validated['notes'] ?? null,
                'sale_date'      => now(),
            ]);

            foreach ($validated['items'] as $item) {
                SaleItem::create([
                    'sale_id'    => $sale->id,
                    'product_id' => $item['product_id'],
                    'quantity'   => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'discount'   => $item['discount'] ?? 0,
                ]);

                Inventory::where('branch_id', $validated['branch_id'])
                    ->where('product_id', $item['product_id'])
                    ->decrement('current_stock', $item['quantity']);

                $inventory = Inventory::where('branch_id', $validated['branch_id'])
                    ->where('product_id', $item['product_id'])->first();
                $inventory?->checkLowStock();
            }

            DB::commit();

            // Load receipt data immediately
            $sale->load(['branch', 'user', 'customer', 'items.product']);

            return response()->json([
                'message'        => 'Sale completed successfully!',
                'sale'           => $sale,
                'receipt_number' => 'RCP-' . str_pad($sale->id, 6, '0', STR_PAD_LEFT),
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Sale processing failed. Please try again.',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    public function show(Request $request, Sale $sale): JsonResponse
    {
        $user = $request->user();
        if (!$user->isOwner() && $sale->branch_id !== $user->branch_id) {
            return response()->json(['message' => 'You can only view sales from your branch.'], 403);
        }
        return response()->json($sale->load(['branch', 'user', 'customer', 'items.product']));
    }

    public function receipt(Request $request, Sale $sale): JsonResponse
    {
        $user = $request->user();
        if (!$user->isOwner() && $sale->branch_id !== $user->branch_id) {
            return response()->json(['message' => 'Access denied.'], 403);
        }

        $sale->load(['branch', 'user', 'customer', 'items.product']);
        $subtotal = $sale->items->sum(fn($i) => $i->unit_price * $i->quantity);

        return response()->json([
            'receipt_number' => 'RCP-' . str_pad($sale->id, 6, '0', STR_PAD_LEFT),
            'date'           => $sale->created_at->format('d M Y, h:i A'),
            'branch'         => $sale->branch,
            'cashier'        => $sale->user->name,
            'customer'       => $sale->customer,
            'items'          => $sale->items->map(fn($i) => [
                'name'       => $i->product->name,
                'sku'        => $i->product->sku,
                'qty'        => $i->quantity,
                'unit_price' => $i->unit_price,
                'subtotal'   => $i->unit_price * $i->quantity,
            ]),
            'subtotal'       => $subtotal,
            'discount'       => $sale->discount,
            'total'          => $sale->total_amount,
            'payment_method' => ucfirst(str_replace('_', ' ', $sale->payment_method)),
        ]);
    }

    public function processReturn(Request $request, Sale $sale): JsonResponse
    {
        $user = $request->user();
        if (!$user->isOwner() && $sale->branch_id !== $user->branch_id) {
            return response()->json(['message' => 'You can only process returns from your branch.'], 403);
        }

        $validated = $request->validate([
            'items'                   => 'required|array|min:1',
            'items.*.sale_item_id'    => 'required|exists:sale_items,id',
            'items.*.return_qty'      => 'required|integer|min:1',
        ], [
            'items.*.return_qty.min' => 'Return quantity must be at least 1.',
        ]);

        DB::beginTransaction();
        try {
            foreach ($validated['items'] as $returnItem) {
                $saleItem = SaleItem::find($returnItem['sale_item_id']);

                if ($saleItem->sale_id !== $sale->id) {
                    DB::rollBack();
                    return response()->json(['message' => 'Item does not belong to this sale.'], 422);
                }

                $maxReturnable = $saleItem->quantity - $saleItem->returned_qty;
                if ($returnItem['return_qty'] > $maxReturnable) {
                    DB::rollBack();
                    return response()->json([
                        'message'       => 'Return quantity exceeds what was sold.',
                        'max_returnable'=> $maxReturnable,
                    ], 422);
                }

                $saleItem->increment('returned_qty', $returnItem['return_qty']);

                Inventory::where('branch_id', $sale->branch_id)
                    ->where('product_id', $saleItem->product_id)
                    ->increment('current_stock', $returnItem['return_qty']);
            }

            $sale->update(['status' => Sale::STATUS_RETURNED]);
            DB::commit();

            return response()->json([
                'message' => 'Return processed successfully.',
                'sale'    => $sale->fresh()->load(['branch', 'user', 'customer', 'items.product']),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Return failed: ' . $e->getMessage()], 500);
        }
    }
}
