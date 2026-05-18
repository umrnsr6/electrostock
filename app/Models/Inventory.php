<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Inventory extends Model
{
    use HasFactory;

    protected $fillable = [
        'branch_id', 'product_id', 'current_stock', 'min_stock', 'max_stock',
    ];

    protected $casts = [
        'current_stock' => 'integer',
        'min_stock' => 'integer',
        'max_stock' => 'integer',
    ];

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    public function isLowStock(): bool
    {
        return $this->current_stock <= $this->min_stock;
    }

    public function checkLowStock(): void
    {
        if ($this->isLowStock()) {
            // Trigger notification
            $managers = User::where('branch_id', $this->branch_id)
                ->whereIn('role', ['branch_manager', 'owner'])
                ->get();

            foreach ($managers as $manager) {
                Notification::create([
                    'user_id' => $manager->id,
                    'message' => "Low stock alert: {$this->product->name} at {$this->branch->name} - only {$this->current_stock} units left.",
                    'type' => 'low_stock',
                    'data' => json_encode([
                        'product_id' => $this->product_id,
                        'branch_id' => $this->branch_id,
                        'current_stock' => $this->current_stock,
                        'min_stock' => $this->min_stock,
                    ]),
                ]);
            }
        }
    }
}
