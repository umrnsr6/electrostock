<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request; use Illuminate\Http\JsonResponse;
class CategoryController extends Controller {
    public function index(): JsonResponse { return response()->json(Category::withCount('products')->get()); }
    public function store(Request $request): JsonResponse {
        $request->validate(['name'=>'required|string|unique:categories','description'=>'nullable|string']);
        return response()->json(['message'=>'Category created','category'=>Category::create($request->all())],201);
    }
    public function show(Category $category): JsonResponse { return response()->json($category->load('products')); }
    public function update(Request $request, Category $category): JsonResponse {
        $category->update($request->only('name','description'));
        return response()->json(['message'=>'Updated','category'=>$category->fresh()]);
    }
    public function destroy(Category $category): JsonResponse { $category->delete(); return response()->json(['message'=>'Deleted']); }
}
