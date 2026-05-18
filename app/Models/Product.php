<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'sku', 'description', 'category_id', 'supplier_id',
        'price', 'cost_price', 'brand', 'model', 'image', 'is_active',
        'recommended_stock',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'cost_price' => 'decimal:2',
        'is_active' => 'boolean',
        'recommended_stock' => 'integer',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function supplier()
    {
        return $this->belongsTo(Supplier::class);
    }

    public function inventory()
    {
        return $this->hasMany(Inventory::class);
    }

    public function saleItems()
    {
        return $this->hasMany(SaleItem::class);
    }

    public function purchaseOrderItems()
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }

    public function feedback()
    {
        return $this->hasMany(CustomerFeedback::class);
    }

    public function aiPredictions()
    {
        return $this->hasMany(AiPrediction::class);
    }

    public function getStockForBranch(int $branchId): int
    {
        return $this->inventory()->where('branch_id', $branchId)->value('current_stock') ?? 0;
    }
}
