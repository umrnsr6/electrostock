<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;

class VerifyEmailNotification extends VerifyEmail
{
    /**
     * Build the mail representation of the notification.
     * Completely custom branded email for ElectroStock.
     */
    public function toMail(mixed $notifiable): MailMessage
    {
        $verificationUrl = $this->verificationUrl($notifiable);

        return (new MailMessage)
            ->subject('⚡ Verify your ElectroStock email address')
            ->greeting('Hello ' . $notifiable->name . '!')
            ->line('Welcome to **ElectroStock** — Multi-Branch Inventory Management System.')
            ->line('Please click the button below to verify your email address and activate your account.')
            ->action('✅ Verify Email Address', $verificationUrl)
            ->line('This verification link will expire in **60 minutes**.')
            ->line('If you did not create an ElectroStock account, you can safely ignore this email.')
            ->salutation('— The ElectroStock Team | COMSATS University Islamabad, Wah Campus');
    }

    /**
     * Generate the signed verification URL pointing to our API route.
     */
    protected function verificationUrl(mixed $notifiable): string
    {
        return URL::temporarySignedRoute(
            'verification.verify',
            Carbon::now()->addMinutes(Config::get('auth.verification.expire', 60)),
            [
                'id'   => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
            ]
        );
    }
}
