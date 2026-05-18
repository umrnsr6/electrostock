<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PurchaseOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'po_number', 'branch_id', 'supplier_id', 'user_id',
        'total_cost', 'status', 'notes', 'expected_delivery', 'received_at',
    ];

    protected $casts = [
        'total_cost' => 'decimal:2',
        'expected_delivery' => 'date',
        'received_at' => 'datetime',
    ];

    // Statuses: draft, sent, confirmed, received, cancelled
    const STATUS_DRAFT = 'draft';
    const STATUS_SENT = 'sent';
    const STATUS_CONFIRMED = 'confirmed';
    const STATUS_RECEIVED = 'received';
    const STATUS_CANCELLED = 'cancelled';

    public function branch() { return $this->belongsTo(Branch::class); }
    public function supplier() { return $this->belongsTo(Supplier::class); }
    public function user() { return $this->belongsTo(User::class); }
    public function items() { return $this->hasMany(PurchaseOrderItem::class); }

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            $model->po_number = 'PO-' . strtoupper(uniqid());
        });
    }
}
