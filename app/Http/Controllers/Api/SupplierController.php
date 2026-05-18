<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\Request; use Illuminate\Http\JsonResponse;
class SupplierController extends Controller {
    public function index(): JsonResponse { return response()->json(Supplier::all()); }
    public function store(Request $request): JsonResponse {
        $request->validate(['name'=>'required|string','contact'=>'nullable|string','email'=>'nullable|email','phone'=>'nullable|string']);
        return response()->json(['message'=>'Supplier created','supplier'=>Supplier::create($request->all()+['is_active'=>true])],201);
    }
    public function show(Supplier $supplier): JsonResponse { return response()->json($supplier->load('products')); }
    public function update(Request $request, Supplier $supplier): JsonResponse {
        $supplier->update($request->only('name','contact','email','phone','address','is_active'));
        return response()->json(['message'=>'Updated','supplier'=>$supplier->fresh()]);
    }
    public function destroy(Supplier $supplier): JsonResponse { $supplier->update(['is_active'=>false]); return response()->json(['message'=>'Deactivated']); }
}
