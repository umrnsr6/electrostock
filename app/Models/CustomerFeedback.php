<?php namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class CustomerFeedback extends Model {
    use HasFactory;
    protected $fillable = ['product_id','customer_id','user_id','rating','comments','sentiments'];
    protected $casts = ['rating'=>'integer','sentiments'=>'array'];
    public function product() { return $this->belongsTo(Product::class); }
    public function customer() { return $this->belongsTo(Customer::class); }
    public function recordedBy() { return $this->belongsTo(User::class,'user_id'); }
    public function analyzeSentiment(): array {
        // Real analysis done by Python AI Engine if online
        $commentsText = $this->comments ?? '';
        if (!empty($commentsText)) {
            try {
                $aiUrl   = config('services.ai_engine.url', env('AI_ENGINE_URL', 'http://localhost:5000'));
                $aiToken = config('services.ai_engine.token', env('AI_ENGINE_TOKEN', 'your-ai-engine-token'));

                $response = \Illuminate\Support\Facades\Http::timeout(3)
                    ->withToken($aiToken)
                    ->post("{$aiUrl}/feedback", ['text' => $commentsText]);

                if ($response->successful()) {
                    $res = $response->json();
                    return [
                        'sentiment'      => $res['sentiment'] ?? 'neutral',
                        'score'          => $res['score'] ?? 0.0,
                        'positive_count' => $res['sentiment'] === 'positive' ? 1 : 0,
                        'negative_count' => $res['sentiment'] === 'negative' ? 1 : 0,
                        'method'         => $res['method'] ?? 'vader',
                    ];
                }
            } catch (\Exception $e) {
                // Fail silently and use fallback below
            }
        }

        // Robust Local Keyword-based Fallback Sentiment Score
        $positive = ['good','great','excellent','amazing','love','best','perfect','awesome','fantastic','happy','recommend','quality','fast','reliable','satisfied'];
        $negative = ['bad','poor','terrible','awful','hate','worst','broken','slow','disappointing','useless','defective','cheap','horrible','avoid','waste'];
        
        $text = strtolower($commentsText);
        $pos = 0;
        $neg = 0;
        
        foreach ($positive as $word) {
            if (str_contains($text, $word)) {
                $pos++;
            }
        }
        foreach ($negative as $word) {
            if (str_contains($text, $word)) {
                $neg++;
            }
        }

        if ($pos > $neg) {
            $sentiment = 'positive';
            $score = 0.6 + min($pos * 0.05, 0.35);
        } elseif ($neg > $pos) {
            $sentiment = 'negative';
            $score = -(0.6 + min($neg * 0.05, 0.35));
        } else {
            $sentiment = 'neutral';
            $score = 0.0;
        }

        // Adjust slightly based on rating if available
        if ($this->rating >= 4 && $sentiment === 'neutral') {
            $sentiment = 'positive';
            $score = 0.5;
        } elseif ($this->rating <= 2 && $sentiment === 'neutral') {
            $sentiment = 'negative';
            $score = -0.5;
        }

        return [
            'sentiment'      => $sentiment,
            'positive_count' => $pos,
            'negative_count' => $neg,
            'score'          => round($score, 3),
            'method'         => 'keyword_local_fallback'
        ];
    }
}
