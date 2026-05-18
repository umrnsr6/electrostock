<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request; use Illuminate\Http\JsonResponse;
class CustomerController extends Controller {
    public function index(Request $request): JsonResponse {
        $q = Customer::query();
        if ($request->filled('search')) $q->where('name','like',"%{$request->search}%")->orWhere('phone','like',"%{$request->search}%");
        return response()->json($q->paginate(20));
    }
    public function store(Request $request): JsonResponse {
        $request->validate(['name'=>'required|string','phone'=>'nullable|string','email'=>'nullable|email']);
        return response()->json(['message'=>'Customer created','customer'=>Customer::create($request->all())],201);
    }
    public function show(Customer $customer): JsonResponse { return response()->json($customer->load('sales')); }
    public function update(Request $request, Customer $customer): JsonResponse {
        $customer->update($request->only('name','phone','email','address'));
        return response()->json(['message'=>'Updated','customer'=>$customer->fresh()]);
    }
    public function destroy(Customer $customer): JsonResponse { $customer->delete(); return response()->json(['message'=>'Deleted']); }
}
