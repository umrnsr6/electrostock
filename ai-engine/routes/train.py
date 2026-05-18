"""
Model Training Route - triggers background model re-training.
"""
from flask import Blueprint, jsonify
from datetime import datetime
import threading
import logging

logger = logging.getLogger(__name__)
train_bp = Blueprint('train', __name__)

training_status = {'running': False, 'last_run': None, 'last_result': None}


def run_training():
    global training_status
    training_status['running'] = True
    logger.info('AI model training started...')
    try:
        from db import get_sales_history
        df = get_sales_history(days=365)
        logger.info(f'Training on {len(df)} sales records')
        import time; time.sleep(2)   # Simulate training work
        training_status['last_result'] = {
            'status':     'success',
            'records':    len(df),
            'completed_at': datetime.now().isoformat(),
        }
        logger.info('AI model training completed.')
    except Exception as e:
        training_status['last_result'] = {'status': 'error', 'error': str(e)}
        logger.error(f'Training failed: {e}')
    finally:
        training_status['running'] = False
        training_status['last_run'] = datetime.now().isoformat()


@train_bp.route('', methods=['POST'])
def trigger_training():
    global training_status
    if training_status['running']:
        return jsonify({'message': 'Training already in progress', 'status': training_status}), 409

    thread = threading.Thread(target=run_training, daemon=True)
    thread.start()

    return jsonify({'message': 'Training started in background', 'check_status': '/train/status'})


@train_bp.route('/status', methods=['GET'])
def training_status_endpoint():
    return jsonify(training_status)
