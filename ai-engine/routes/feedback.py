"""
Customer Feedback Sentiment Analysis Route
Uses VADER / TextBlob if available, otherwise keyword-based fallback.
"""
from flask import Blueprint, request, jsonify
import logging

logger = logging.getLogger(__name__)
feedback_bp = Blueprint('feedback', __name__)

POSITIVE_WORDS = {'good','great','excellent','amazing','love','best','perfect','awesome','fantastic','happy','recommend','quality','fast','reliable','satisfied'}
NEGATIVE_WORDS = {'bad','poor','terrible','awful','hate','worst','broken','slow','disappointing','useless','defective','cheap','horrible','avoid','waste'}


def keyword_sentiment(text: str) -> dict:
    words = set(text.lower().split())
    pos   = len(words & POSITIVE_WORDS)
    neg   = len(words & NEGATIVE_WORDS)
    if pos > neg:
        label, score = 'positive', 0.6 + min(pos * 0.05, 0.35)
    elif neg > pos:
        label, score = 'negative', -(0.6 + min(neg * 0.05, 0.35))
    else:
        label, score = 'neutral', 0.0
    return {'sentiment': label, 'score': round(score, 3), 'method': 'keyword'}


def advanced_sentiment(text: str) -> dict:
    try:
        from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
        analyzer = SentimentIntensityAnalyzer()
        scores   = analyzer.polarity_scores(text)
        compound = scores['compound']
        if compound >= 0.05:   label = 'positive'
        elif compound <= -0.05: label = 'negative'
        else:                  label = 'neutral'
        return {'sentiment': label, 'score': round(compound, 3), 'method': 'vader'}
    except ImportError:
        return keyword_sentiment(text)


@feedback_bp.route('', methods=['POST'])
def analyze_feedback():
    """POST /feedback  body: { text: "..." } or { feedbacks: [...] }"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON body'}), 400

    if 'text' in data:
        result = advanced_sentiment(data['text'])
        return jsonify(result)

    if 'feedbacks' in data:
        results = []
        for fb in data['feedbacks']:
            text   = fb.get('comments', '') or ''
            rating = fb.get('rating', 3)
            sent   = advanced_sentiment(text) if text else {'sentiment': 'neutral', 'score': 0, 'method': 'none'}
            # Adjust sentiment based on rating
            if rating >= 4 and sent['sentiment'] == 'neutral':
                sent['sentiment'] = 'positive'
            elif rating <= 2 and sent['sentiment'] == 'neutral':
                sent['sentiment'] = 'negative'
            results.append({'id': fb.get('id'), **sent})
        return jsonify({'results': results})

    return jsonify({'error': 'Provide text or feedbacks array'}), 400


@feedback_bp.route('/product/<int:product_id>', methods=['GET'])
def product_feedback_analysis(product_id: int):
    """GET /feedback/product/5 - aggregate sentiment for a product."""
    try:
        from db import get_feedback
        df = get_feedback()
        df = df[df['product_id'] == product_id]
        if df.empty:
            return jsonify({'product_id': product_id, 'message': 'No feedback'})

        df['sentiment'] = df['comments'].fillna('').apply(
            lambda x: advanced_sentiment(x)['sentiment']
        )
        counts = df['sentiment'].value_counts().to_dict()
        avg_rating = float(df['rating'].mean())

        return jsonify({
            'product_id':  product_id,
            'avg_rating':  round(avg_rating, 2),
            'total_reviews': len(df),
            'sentiment_distribution': counts,
            'recommendation': 'restock' if avg_rating >= 4 else ('review' if avg_rating >= 3 else 'discontinue'),
        })
    except Exception as e:
        logger.error(f'Feedback analysis error: {e}')
        return jsonify({'error': str(e)}), 503
