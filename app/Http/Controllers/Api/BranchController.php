<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BranchController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Branch::with('users')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate(['name' => 'required|string', 'address' => 'nullable|string', 'phone' => 'nullable|string']);
        $branch = Branch::create($request->all() + ['is_active' => true]);
        return response()->json(['message' => 'Branch created', 'branch' => $branch], 201);
    }

    public function show(Branch $branch): JsonResponse
    {
        return response()->json($branch->load(['users', 'inventory.product']));
    }

    public function update(Request $request, Branch $branch): JsonResponse
    {
        $branch->update($request->only('name', 'address', 'phone', 'is_active'));
        return response()->json(['message' => 'Branch updated', 'branch' => $branch->fresh()]);
    }

    public function destroy(Branch $branch): JsonResponse
    {
        $branch->update(['is_active' => false]);
        return response()->json(['message' => 'Branch deactivated']);
    }
}
