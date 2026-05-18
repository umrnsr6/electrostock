<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use App\Models\Branch;
use App\Models\Inventory;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function sales(Request $request): JsonResponse
    {
        $query = Sale::with(['branch', 'user', 'items.product'])
            ->where('status', 'completed');

        if ($request->filled('branch_id')) $query->where('branch_id', $request->branch_id);
        if ($request->filled('date_from'))  $query->whereDate('sale_date', '>=', $request->date_from);
        if ($request->filled('date_to'))    $query->whereDate('sale_date', '<=', $request->date_to);

        $sales   = $query->get();
        $total   = $sales->sum('total_amount');
        $count   = $sales->count();
        $byBranch= $sales->groupBy('branch_id')->map(fn($s,$id) => ['branch_id'=>$id,'total'=>$s->sum('total_amount'),'count'=>$s->count()]);

        return response()->json(['sales'=>$sales,'total_revenue'=>$total,'total_orders'=>$count,'by_branch'=>$byBranch]);
    }

    public function inventory(Request $request): JsonResponse
    {
        $query = Inventory::with(['product.category', 'branch']);
        if ($request->filled('branch_id')) $query->where('branch_id', $request->branch_id);
        $inventory = $query->get();
        $lowStock  = $inventory->filter(fn($i) => $i->current_stock <= $i->min_stock);
        $stockValue= $inventory->sum(fn($i) => $i->current_stock * ($i->product->cost_price ?? 0));

        return response()->json(['inventory'=>$inventory,'low_stock_items'=>$lowStock->values(),'total_stock_value'=>$stockValue]);
    }

    public function branch(Request $request, Branch $branch): JsonResponse
    {
        $sales    = Sale::where('branch_id',$branch->id)->where('status','completed');
        $monthly  = (clone $sales)->selectRaw("DATE_FORMAT(sale_date,'%Y-%m') as month, SUM(total_amount) as revenue, COUNT(*) as orders")
            ->groupBy('month')->orderBy('month')->get();

        return response()->json([
            'branch'         => $branch,
            'total_revenue'  => $sales->sum('total_amount'),
            'total_orders'   => $sales->count(),
            'monthly_sales'  => $monthly,
            'inventory'      => Inventory::where('branch_id',$branch->id)->with('product')->get(),
        ]);
    }

    public function products(Request $request): JsonResponse
    {
        $top = DB::table('sale_items')
            ->join('products','sale_items.product_id','=','products.id')
            ->join('sales','sale_items.sale_id','=','sales.id')
            ->selectRaw('products.id, products.name, products.sku, SUM(sale_items.quantity) as units_sold, SUM(sale_items.unit_price*sale_items.quantity) as revenue')
            ->where('sales.status','completed')
            ->groupBy('products.id','products.name','products.sku')
            ->orderByDesc('revenue')
            ->get();

        return response()->json(['products'=>$top]);
    }

    public function consolidated(Request $request): JsonResponse
    {
        $branches = Branch::where('is_active',true)->get()->map(function($branch) {
            $sales = Sale::where('branch_id',$branch->id)->where('status','completed');
            return [
                'branch'        => $branch,
                'total_revenue' => $sales->sum('total_amount'),
                'total_orders'  => $sales->count(),
                'stock_value'   => DB::table('inventories')->join('products','inventories.product_id','=','products.id')
                    ->where('inventories.branch_id',$branch->id)
                    ->selectRaw('SUM(inventories.current_stock * products.cost_price) as val')->value('val') ?? 0,
            ];
        });

        return response()->json(['branches'=>$branches,'generated_at'=>now()]);
    }

    public function branchComparison(): JsonResponse
    {
        return $this->consolidated(request());
    }

    public function profitability(Request $request): JsonResponse
    {
        $data = DB::table('sales')
            ->join('sale_items','sales.id','=','sale_items.sale_id')
            ->join('products','sale_items.product_id','=','products.id')
            ->selectRaw('sales.branch_id, SUM(sale_items.unit_price*sale_items.quantity) as revenue, SUM(products.cost_price*sale_items.quantity) as cost')
            ->where('sales.status','completed')
            ->groupBy('sales.branch_id')
            ->get()
            ->map(fn($r) => array_merge((array)$r, ['profit'=>$r->revenue - $r->cost]));

        return response()->json(['profitability'=>$data]);
    }

    public function export(Request $request, string $type): JsonResponse
    {
        // Placeholder – integrate barryvdh/laravel-dompdf for PDF export
        return response()->json(['message'=>"Export type '{$type}' – integrate PDF/CSV library here."]);
    }
}
