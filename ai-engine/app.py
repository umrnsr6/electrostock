"""
ElectroStock AI Engine
======================
Python Flask microservice for:
  - Demand Forecasting (ARIMA / Linear Regression)
  - Product Association (Market Basket / Apriori)
  - Customer Feedback Sentiment Analysis
  - Smart Performance Insights

Run:
    pip install -r requirements.txt
    python app.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import logging
from datetime import datetime

# Route modules
from routes.forecast  import forecast_bp
from routes.crosssell import crosssell_bp
from routes.insights  import insights_bp
from routes.feedback  import feedback_bp
from routes.train     import train_bp

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

AI_TOKEN = os.getenv('AI_ENGINE_TOKEN', 'your-ai-engine-token')


def verify_token():
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return False
    return auth.split(' ', 1)[1] == AI_TOKEN


@app.before_request
def check_auth():
    if request.path in ['/health', '/']:
        return None
    if not verify_token():
        return jsonify({'error': 'Unauthorized'}), 401


# Register blueprints
app.register_blueprint(forecast_bp,  url_prefix='/forecast')
app.register_blueprint(crosssell_bp, url_prefix='/cross-sell')
app.register_blueprint(insights_bp,  url_prefix='/insights')
app.register_blueprint(feedback_bp,  url_prefix='/feedback')
app.register_blueprint(train_bp,     url_prefix='/train')


@app.route('/')
def index():
    return jsonify({
        'service': 'ElectroStock AI Engine',
        'version': '1.0.0',
        'status':  'running',
        'endpoints': ['/forecast', '/cross-sell', '/insights', '/feedback', '/train', '/health'],
        'timestamp': datetime.now().isoformat(),
    })


@app.route('/health')
def health():
    return jsonify({'status': 'ok', 'timestamp': datetime.now().isoformat()})


if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    logger.info(f'Starting ElectroStock AI Engine on port {port}')
    app.run(host='0.0.0.0', port=port, debug=debug)
