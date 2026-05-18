<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SaleItem extends Model
{
    use HasFactory;

    protected $fillable = ['sale_id', 'product_id', 'quantity', 'unit_price', 'discount', 'returned_qty'];

    protected $casts = [
        'quantity' => 'integer',
        'returned_qty' => 'integer',
        'unit_price' => 'decimal:2',
        'discount' => 'decimal:2',
    ];

    public function sale() { return $this->belongsTo(Sale::class); }
    public function product() { return $this->belongsTo(Product::class); }

    public function getSubtotalAttribute(): float
    {
        return ($this->unit_price * $this->quantity) - $this->discount;
    }
}
