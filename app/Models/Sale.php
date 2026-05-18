<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    use HasFactory;

    protected $fillable = [
        'branch_id', 'user_id', 'customer_id', 'total_amount',
        'discount', 'tax', 'payment_method', 'status', 'notes',
        'sale_date',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'discount' => 'decimal:2',
        'tax' => 'decimal:2',
        'sale_date' => 'datetime',
    ];

    // Statuses: completed, returned, partial_return
    const STATUS_COMPLETED = 'completed';
    const STATUS_RETURNED = 'returned';
    const STATUS_PARTIAL = 'partial_return';

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function items()
    {
        return $this->hasMany(SaleItem::class);
    }

    public function getSaleNumberAttribute(): string
    {
        return 'SALE-' . str_pad($this->id, 6, '0', STR_PAD_LEFT);
    }
}
