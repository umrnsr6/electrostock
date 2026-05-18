<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ReceiptController extends Controller
{
    /**
     * Full receipt data for display/print in browser.
     */
    public function show(Request $request, Sale $sale): JsonResponse
    {
        // Scope: staff/manager can only see their branch receipts
        $user = $request->user();
        if (!$user->isOwner() && $sale->branch_id !== $user->branch_id) {
            return response()->json(['message' => 'You can only view receipts from your branch.'], 403);
        }

        $sale->load(['branch', 'user', 'customer', 'items.product.category']);

        $subtotal = $sale->items->sum(fn($i) => $i->unit_price * $i->quantity);
        $discount = $sale->discount ?? 0;
        $tax      = $sale->tax ?? 0;
        $total    = $sale->total_amount;

        return response()->json([
            'receipt_number' => 'RCP-' . str_pad($sale->id, 6, '0', STR_PAD_LEFT),
            'sale_number'    => 'SALE-' . str_pad($sale->id, 6, '0', STR_PAD_LEFT),
            'date'           => $sale->sale_date?->format('d M Y, h:i A') ?? $sale->created_at->format('d M Y, h:i A'),
            'branch'         => [
                'name'    => $sale->branch->name,
                'address' => $sale->branch->address,
                'phone'   => $sale->branch->phone,
            ],
            'cashier'        => $sale->user->name,
            'customer'       => $sale->customer ? [
                'name'  => $sale->customer->name,
                'phone' => $sale->customer->phone,
            ] : null,
            'items'          => $sale->items->map(fn($item) => [
                'name'      => $item->product->name,
                'sku'       => $item->product->sku,
                'qty'       => $item->quantity,
                'unit_price'=> $item->unit_price,
                'discount'  => $item->discount,
                'subtotal'  => ($item->unit_price * $item->quantity) - $item->discount,
            ]),
            'subtotal'       => $subtotal,
            'discount'       => $discount,
            'tax'            => $tax,
            'total'          => $total,
            'payment_method' => ucfirst(str_replace('_', ' ', $sale->payment_method)),
            'status'         => $sale->status,
            'footer'         => 'Thank you for shopping at ' . $sale->branch->name . '!',
        ]);
    }

    public function printData(Sale $sale): JsonResponse
    {
        return $this->show(request(), $sale);
    }
}
