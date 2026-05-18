<?php namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class Category extends Model {
    use HasFactory;
    protected $fillable = ['name','description'];
    public function products() { return $this->hasMany(Product::class); }
    public function getProducts() { return $this->products()->with('inventory')->get(); }
}
