<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::with(['category', 'supplier', 'inventory.branch']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%")
                  ->orWhere('brand', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        return response()->json($query->where('is_active', true)->paginate(50));
    }

    public function store(Request $request): JsonResponse
    {
        // FIX #4: Validate with clear messages
        $validated = $request->validate([
            'name'        => 'required|string|max:255|min:2',
            'sku'         => 'required|string|unique:products,sku|max:100',
            'description' => 'nullable|string|max:1000',
            'category_id' => 'required|exists:categories,id',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'price'       => 'required|numeric|min:0.01',
            'cost_price'  => 'nullable|numeric|min:0',
            'brand'       => 'nullable|string|max:100',
            'model'       => 'nullable|string|max:100',
        ], [
            'name.required'       => 'Product name is required.',
            'name.min'            => 'Product name must be at least 2 characters.',
            'sku.required'        => 'SKU (barcode) is required.',
            'sku.unique'          => 'This SKU already exists. Please use a unique SKU.',
            'category_id.required'=> 'Please select a category.',
            'category_id.exists'  => 'Selected category does not exist.',
            'price.required'      => 'Selling price is required.',
            'price.min'           => 'Price must be greater than 0.',
            'price.numeric'       => 'Price must be a valid number.',
        ]);

        $product = Product::create($validated + ['is_active' => true]);

        return response()->json([
            'message' => 'Product "' . $product->name . '" created successfully!',
            'product' => $product->load(['category', 'supplier']),
        ], 201);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json($product->load(['category', 'supplier', 'inventory.branch']));
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'sometimes|string|max:255|min:2',
            'sku'         => 'sometimes|string|unique:products,sku,' . $product->id . '|max:100',
            'price'       => 'sometimes|numeric|min:0.01',
            'cost_price'  => 'sometimes|numeric|min:0',
            'category_id' => 'sometimes|exists:categories,id',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'brand'       => 'nullable|string|max:100',
            'description' => 'nullable|string|max:1000',
        ], [
            'sku.unique'   => 'This SKU is already used by another product.',
            'price.min'    => 'Price must be greater than 0.',
        ]);

        $product->update($validated);

        return response()->json([
            'message' => 'Product updated successfully.',
            'product' => $product->fresh()->load(['category', 'supplier']),
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->update(['is_active' => false]);
        return response()->json(['message' => 'Product "' . $product->name . '" has been deactivated.']);
    }

    public function findByBarcode(string $sku): JsonResponse
    {
        $product = Product::where('sku', $sku)
            ->where('is_active', true)
            ->with(['category', 'inventory.branch'])
            ->first();

        if (!$product) {
            return response()->json(['message' => 'No product found with SKU: ' . $sku], 404);
        }

        return response()->json($product);
    }
}
