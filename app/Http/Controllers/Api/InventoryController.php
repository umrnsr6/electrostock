<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Branch;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class InventoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Inventory::with(['product.category', 'branch']);

        if ($request->user()->isStaff() || $request->user()->isManager()) {
            $query->where('branch_id', $request->user()->branch_id);
        }

        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }

        if ($request->filled('search')) {
            $query->whereHas('product', fn($q) =>
                $q->where('name', 'like', "%{$request->search}%")
                  ->orWhere('sku', 'like', "%{$request->search}%")
            );
        }

        return response()->json($query->paginate(30));
    }

    public function byBranch(Branch $branch): JsonResponse
    {
        $inventory = Inventory::with(['product.category'])
            ->where('branch_id', $branch->id)
            ->get();

        return response()->json($inventory);
    }

    public function lowStock(Request $request): JsonResponse
    {
        $query = Inventory::with(['product', 'branch'])
            ->whereColumn('current_stock', '<=', 'min_stock');

        if ($request->user()->isManager() || $request->user()->isStaff()) {
            $query->where('branch_id', $request->user()->branch_id);
        }

        return response()->json($query->get());
    }

    public function addStock(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id'  => 'required|exists:branches,id',
            'product_id' => 'required|exists:products,id',
            'quantity'   => 'required|integer|min:1',
            'min_stock'  => 'nullable|integer|min:0',
            'max_stock'  => 'nullable|integer|min:1',
        ]);

        $inventory = Inventory::firstOrCreate(
            ['branch_id' => $request->branch_id, 'product_id' => $request->product_id],
            ['current_stock' => 0, 'min_stock' => $request->min_stock ?? 5, 'max_stock' => $request->max_stock ?? 100]
        );

        $inventory->increment('current_stock', $request->quantity);

        if ($request->filled('min_stock')) $inventory->update(['min_stock' => $request->min_stock]);
        if ($request->filled('max_stock')) $inventory->update(['max_stock' => $request->max_stock]);

        return response()->json([
            'message'   => 'Stock added successfully',
            'inventory' => $inventory->fresh()->load(['product', 'branch']),
        ]);
    }

    public function update(Request $request, Inventory $inventory): JsonResponse
    {
        $request->validate([
            'current_stock' => 'sometimes|integer|min:0',
            'min_stock'     => 'sometimes|integer|min:0',
            'max_stock'     => 'sometimes|integer|min:1',
        ]);

        $inventory->update($request->only('current_stock', 'min_stock', 'max_stock'));

        return response()->json([
            'message'   => 'Inventory updated',
            'inventory' => $inventory->fresh()->load(['product', 'branch']),
        ]);
    }
}
