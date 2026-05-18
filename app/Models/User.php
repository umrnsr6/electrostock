<?php

namespace App\Models;

use App\Notifications\VerifyEmailNotification;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name', 'email', 'password', 'role', 'branch_id', 'is_active',
    ];

    protected $hidden = [
        'password', 'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password'          => 'hashed',
        'is_active'         => 'boolean',
    ];

    const ROLE_OWNER   = 'owner';
    const ROLE_MANAGER = 'branch_manager';
    const ROLE_STAFF   = 'sales_staff';

    /**
     * Use our custom branded verification email.
     */
    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new VerifyEmailNotification());
    }

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function sales()
    {
        return $this->hasMany(Sale::class);
    }

    public function notifications()
    {
        return $this->hasMany(Notification::class);
    }

    public function isOwner(): bool   { return $this->role === self::ROLE_OWNER; }
    public function isManager(): bool { return $this->role === self::ROLE_MANAGER; }
    public function isStaff(): bool   { return $this->role === self::ROLE_STAFF; }
}
