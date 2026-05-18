<?php namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PurchaseOrderItem extends Model {
    use HasFactory;
    protected $fillable = ['purchase_order_id','product_id','quantity','unit_cost','received_qty'];
    protected $casts = ['unit_cost'=>'decimal:2','quantity'=>'integer','received_qty'=>'integer'];
    public function purchaseOrder() { return $this->belongsTo(PurchaseOrder::class); }
    public function product() { return $this->belongsTo(Product::class); }
    public function getSubtotalAttribute() { return $this->unit_cost * $this->quantity; }
}
