<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Sale;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        // Scope to user's branch if not owner, or if branch_id filter is passed for owner
        $branchFilter = $user->isOwner() ? ($request->filled('branch_id') ? (int)$request->branch_id : null) : $user->branch_id;

        $totalProducts = Product::where('is_active', true)->count();
        $totalBranches = Branch::where('is_active', true)->count();

        $stockValueQuery = DB::table('inventories')
            ->join('products', 'inventories.product_id', '=', 'products.id')
            ->selectRaw('SUM(inventories.current_stock * products.cost_price) as total_value');
        if ($branchFilter) $stockValueQuery->where('inventories.branch_id', $branchFilter);
        $stockValue = $stockValueQuery->value('total_value') ?? 0;

        $lowStockQuery = Inventory::whereColumn('current_stock', '<=', 'min_stock');
        if ($branchFilter) $lowStockQuery->where('branch_id', $branchFilter);
        $lowStockCount = $lowStockQuery->count();

        // Support filtering by today or general history
        $salesQuery = Sale::where('status', 'completed')->whereDate('sale_date', today());
        if ($branchFilter) $salesQuery->where('branch_id', $branchFilter);
        $todaySales = $salesQuery->sum('total_amount');
        $todayTransactions = $salesQuery->count();

        $recentSalesQuery = Sale::with(['branch', 'user', 'items'])
            ->where('status', 'completed');
        if ($branchFilter) $recentSalesQuery->where('branch_id', $branchFilter);
        $recentSales = $recentSalesQuery->orderByDesc('created_at')->take(5)->get();

        // Top products (Quantity Sold)
        $topProductsQuery = DB::table('sale_items')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->selectRaw('products.id, products.name, products.price, SUM(sale_items.quantity) as total_sold')
            ->where('sales.status', 'completed');
        if ($branchFilter) $topProductsQuery->where('sales.branch_id', $branchFilter);
        $topProducts = $topProductsQuery->groupBy('products.id', 'products.name', 'products.price')
            ->orderByDesc('total_sold')->take(5)->get();

        // Lowest Performing Products (Including 0-sales items)
        $lowestProductsQuery = DB::table('products')
            ->leftJoin('sale_items', 'products.id', '=', 'sale_items.product_id')
            ->leftJoin('sales', function ($join) use ($branchFilter) {
                $join->on('sale_items.sale_id', '=', 'sales.id')
                     ->where('sales.status', 'completed');
                if ($branchFilter) {
                    $join->where('sales.branch_id', $branchFilter);
                }
            })
            ->selectRaw('products.id, products.name, products.price, COALESCE(SUM(sale_items.quantity), 0) as total_sold')
            ->where('products.is_active', true);
        
        $lowestProducts = $lowestProductsQuery->groupBy('products.id', 'products.name', 'products.price')
            ->orderBy('total_sold', 'asc')->take(5)->get();

        // Customer Reviews Aggregate
        $feedbackCountQuery = DB::table('customer_feedback');
        $avgRatingQuery = DB::table('customer_feedback');
        
        $totalReviews = $feedbackCountQuery->count();
        $avgRating = round($avgRatingQuery->avg('rating') ?? 0, 2);

        $sentimentDistribution = [
            'positive' => DB::table('customer_feedback')->where('sentiments->sentiment', 'positive')->count(),
            'neutral'  => DB::table('customer_feedback')->where('sentiments->sentiment', 'neutral')->count(),
            'negative' => DB::table('customer_feedback')->where('sentiments->sentiment', 'negative')->count(),
        ];

        $branchPerformance = null;
        if ($user->isOwner()) {
            $branchPerformance = Branch::where('is_active', true)->get()->map(function($branch) {
                return [
                    'branch'   => $branch,
                    'sales'    => Sale::where('branch_id', $branch->id)->where('status', 'completed')->sum('total_amount'),
                    'products' => Inventory::where('branch_id', $branch->id)->count(),
                    'low_stock'=> Inventory::where('branch_id', $branch->id)->whereColumn('current_stock', '<=', 'min_stock')->count(),
                ];
            });
        }

        $unreadNotifications = Notification::where('user_id', $user->id)->where('is_read', false)->count();

        return response()->json([
            'total_products'       => $totalProducts,
            'total_branches'       => $totalBranches,
            'stock_value'          => $stockValue,
            'low_stock_count'      => $lowStockCount,
            'today_sales'          => $todaySales,
            'today_transactions'   => $todayTransactions,
            'recent_sales'         => $recentSales,
            'top_products'         => $topProducts,
            'lowest_products'      => $lowestProducts,
            'total_reviews'        => $totalReviews,
            'average_rating'       => $avgRating,
            'sentiment_distribution'=> $sentimentDistribution,
            'branch_performance'   => $branchPerformance,
            'unread_notifications' => $unreadNotifications,
        ]);
    }

    public function branchDashboard(Branch $branch): JsonResponse
    {
        $sales = Sale::where('branch_id', $branch->id)->where('status', 'completed');
        $inventory = Inventory::where('branch_id', $branch->id);

        return response()->json([
            'branch'          => $branch,
            'total_sales'     => $sales->sum('total_amount'),
            'total_orders'    => $sales->count(),
            'today_sales'     => (clone $sales)->whereDate('created_at', today())->sum('total_amount'),
            'low_stock_items' => $inventory->whereColumn('current_stock', '<=', 'min_stock')->with('product')->get(),
            'stock_value'     => DB::table('inventories')->join('products','inventories.product_id','=','products.id')
                ->where('inventories.branch_id', $branch->id)
                ->selectRaw('SUM(inventories.current_stock * products.cost_price) as val')->value('val') ?? 0,
        ]);
    }
}
