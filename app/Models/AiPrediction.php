<?php namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class AiPrediction extends Model {
    use HasFactory;
    protected $fillable = ['product_id','branch_id','type','results','confidence','predicted_at'];
    protected $casts = ['results'=>'array','confidence'=>'decimal:4','predicted_at'=>'datetime'];
    // types: demand_forecast, cross_sell, performance_insight
    public function product() { return $this->belongsTo(Product::class); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function analyzeData(): array { return $this->results ?? []; }
    public function generateForecast(): array { return $this->results['forecast'] ?? []; }
    public function findAssociations(): array { return $this->results['associations'] ?? []; }
}
