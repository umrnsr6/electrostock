<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiPrediction;
use App\Models\Sale;
use App\Models\Inventory;
use App\Models\Branch;
use App\Models\CustomerFeedback;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Http;

class AiController extends Controller
{
    private string $aiUrl;
    private string $aiToken;

    public function __construct()
    {
        $this->aiUrl   = config('services.ai_engine.url', env('AI_ENGINE_URL', 'http://localhost:5000'));
        $this->aiToken = config('services.ai_engine.token', env('AI_ENGINE_TOKEN', ''));
    }

    public function demandForecast(Request $request): JsonResponse
    {
        // Try AI engine first, fall back to local predictions
        try {
            $response = Http::timeout(10)
                ->withToken($this->aiToken)
                ->get("{$this->aiUrl}/forecast");

            if ($response->successful()) {
                return response()->json($response->json());
            }
        } catch (\Exception $e) {}

        // Local fallback: last 30 days average per product per branch
        $forecasts = AiPrediction::with(['product', 'branch'])
            ->where('type', 'demand_forecast')
            ->orderByDesc('predicted_at')
            ->take(50)
            ->get();

        if ($forecasts->isEmpty()) {
            $forecasts = $this->generateLocalForecast();
        }

        return response()->json(['data' => $forecasts, 'source' => 'local']);
    }

    public function branchForecast(Branch $branch): JsonResponse
    {
        $predictions = AiPrediction::with('product')
            ->where('branch_id', $branch->id)
            ->where('type', 'demand_forecast')
            ->orderByDesc('predicted_at')
            ->get();

        return response()->json(['branch' => $branch, 'predictions' => $predictions]);
    }

    public function crossSell(Request $request): JsonResponse
    {
        try {
            $response = Http::timeout(10)->withToken($this->aiToken)
                ->get("{$this->aiUrl}/cross-sell", ['product_id' => $request->product_id]);
            if ($response->successful()) return response()->json($response->json());
        } catch (\Exception $e) {}

        // Local fallback: find products frequently sold together
        $associations = $this->generateLocalAssociations();
        return response()->json(['associations' => $associations, 'source' => 'local']);
    }

    public function performanceInsights(Request $request): JsonResponse
    {
        $branchFilter = $request->user()->isOwner() ? null : $request->user()->branch_id;

        $insights = [];

        // Top performing products
        $topProducts = \DB::table('sale_items')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->selectRaw('products.id, products.name, SUM(sale_items.quantity) as units_sold, SUM(sale_items.unit_price * sale_items.quantity) as revenue')
            ->where('sales.status', 'completed')
            ->when($branchFilter, fn($q) => $q->where('sales.branch_id', $branchFilter))
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('revenue')
            ->take(10)
            ->get();

        // Slow-moving items (no sales in 30 days)
        $slowMoving = \DB::table('inventories')
            ->join('products', 'inventories.product_id', '=', 'products.id')
            ->leftJoin('sale_items', 'products.id', '=', 'sale_items.product_id')
            ->leftJoin('sales', function($join) {
                $join->on('sale_items.sale_id', '=', 'sales.id')
                     ->where('sales.created_at', '>=', now()->subDays(30));
            })
            ->selectRaw('products.id, products.name, inventories.current_stock, COUNT(sales.id) as recent_sales')
            ->groupBy('products.id', 'products.name', 'inventories.current_stock')
            ->havingRaw('recent_sales = 0')
            ->when($branchFilter, fn($q) => $q->where('inventories.branch_id', $branchFilter))
            ->take(10)
            ->get();

        $insights = [
            'top_products'  => $topProducts,
            'slow_moving'   => $slowMoving,
            'generated_at'  => now(),
        ];

        return response()->json($insights);
    }

    public function feedbackAnalysis(Request $request): JsonResponse
    {
        $analysis = CustomerFeedback::with('product')
            ->selectRaw('product_id, AVG(rating) as avg_rating, COUNT(*) as total_reviews')
            ->groupBy('product_id')
            ->orderByDesc('avg_rating')
            ->with('product')
            ->get();

        $positiveProducts = $analysis->filter(fn($a) => $a->avg_rating >= 4)->values();
        $negativeProducts = $analysis->filter(fn($a) => $a->avg_rating < 3)->values();

        return response()->json([
            'positive_products' => $positiveProducts,
            'negative_products' => $negativeProducts,
            'all_feedback'      => $analysis,
        ]);
    }

    public function triggerTraining(Request $request): JsonResponse
    {
        if (!$request->user()->isOwner()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        try {
            $response = Http::timeout(5)->withToken($this->aiToken)
                ->post("{$this->aiUrl}/train");
            if ($response->successful()) return response()->json(['message' => 'Training triggered', 'response' => $response->json()]);
        } catch (\Exception $e) {}

        return response()->json(['message' => 'AI engine not reachable. Training will run on next scheduled cron.'], 202);
    }

    private function generateLocalForecast(): array
    {
        return \DB::table('sale_items')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->selectRaw('products.id as product_id, products.name, sales.branch_id, AVG(sale_items.quantity) as avg_daily_demand')
            ->where('sales.created_at', '>=', now()->subDays(30))
            ->where('sales.status', 'completed')
            ->groupBy('products.id', 'products.name', 'sales.branch_id')
            ->get()
            ->map(fn($r) => [
                'product_id'       => $r->product_id,
                'product_name'     => $r->name,
                'branch_id'        => $r->branch_id,
                'forecast_30_days' => round($r->avg_daily_demand * 30),
                'confidence'       => 0.7,
            ])
            ->toArray();
    }

    private function generateLocalAssociations(): array
    {
        // Market basket analysis: products bought in same sale
        return \DB::table('sale_items as a')
            ->join('sale_items as b', fn($j) => $j->on('a.sale_id', '=', 'b.sale_id')->whereColumn('a.product_id', '<', 'b.product_id'))
            ->join('products as p1', 'a.product_id', '=', 'p1.id')
            ->join('products as p2', 'b.product_id', '=', 'p2.id')
            ->selectRaw('a.product_id as product_1, p1.name as product_1_name, b.product_id as product_2, p2.name as product_2_name, COUNT(*) as frequency')
            ->groupBy('a.product_id', 'p1.name', 'b.product_id', 'p2.name')
            ->orderByDesc('frequency')
            ->take(20)
            ->get()
            ->toArray();
    }
}
