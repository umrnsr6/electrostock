<?php namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class Notification extends Model {
    use HasFactory;
    protected $fillable = ['user_id','message','type','data','is_read','read_at'];
    protected $casts = ['is_read'=>'boolean','read_at'=>'datetime','data'=>'array'];
    // types: low_stock, purchase_order, sale_target, system, transfer
    public function user() { return $this->belongsTo(User::class); }
    public function sendNotification(): void { $this->save(); }
    public static function sendToUser(int $userId, string $message, string $type, array $data=[]): self {
        return self::create(['user_id'=>$userId,'message'=>$message,'type'=>$type,'data'=>$data,'is_read'=>false]);
    }
}
