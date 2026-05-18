<?php namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Supplier extends Model {
    use HasFactory;
    protected $fillable = ['name','contact','email','phone','address','is_active'];
    protected $casts = ['is_active'=>'boolean'];
    public function products() { return $this->hasMany(Product::class); }
    public function purchaseOrders() { return $this->hasMany(PurchaseOrder::class); }
    public static function addSupplier(array $data): self { return self::create($data); }
}
