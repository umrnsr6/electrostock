"""
Demand Forecasting Route
Uses Linear Regression + time-series decomposition via scikit-learn.
Falls back to moving average when insufficient data.
"""

from flask import Blueprint, request, jsonify
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)
forecast_bp = Blueprint('forecast', __name__)


def moving_average_forecast(series: pd.Series, window: int = 7, horizon: int = 30) -> dict:
    """Simple moving average forecast."""
    if len(series) < 2:
        avg = float(series.mean()) if len(series) > 0 else 0
        return {
            'forecast_30_days': round(avg * horizon),
            'daily_forecast':   [round(avg)] * horizon,
            'method':           'moving_average',
            'confidence':       0.5,
        }
    ma = series.rolling(window=min(window, len(series)), min_periods=1).mean().iloc[-1]
    return {
        'forecast_30_days': round(float(ma) * horizon),
        'daily_forecast':   [round(float(ma))] * horizon,
        'method':           'moving_average',
        'confidence':       0.65,
    }


def linear_regression_forecast(dates: pd.Series, quantities: pd.Series, horizon: int = 30) -> dict:
    """Linear regression based forecast."""
    try:
        from sklearn.linear_model import LinearRegression
        X = np.arange(len(dates)).reshape(-1, 1)
        y = quantities.values
        model = LinearRegression()
        model.fit(X, y)
        future_X = np.arange(len(dates), len(dates) + horizon).reshape(-1, 1)
        predictions = model.predict(future_X)
        predictions = np.maximum(predictions, 0)  # No negative forecasts
        r2 = model.score(X, y)
        confidence = max(0.5, min(0.95, float(r2)))
        return {
            'forecast_30_days': int(round(float(predictions.sum()))),
            'daily_forecast':   [int(round(float(p))) for p in predictions],
            'method':           'linear_regression',
            'confidence':       round(confidence, 4),
            'trend':            'increasing' if model.coef_[0] > 0.01 else ('decreasing' if model.coef_[0] < -0.01 else 'stable'),
        }
    except ImportError:
        logger.warning('scikit-learn not available, falling back to moving average')
        return moving_average_forecast(quantities)


@forecast_bp.route('', methods=['GET'])
def demand_forecast():
    """
    GET /forecast?branch_id=1&days=90
    Returns demand forecasts for all products (optionally filtered by branch).
    """
    branch_id = request.args.get('branch_id')
    days      = int(request.args.get('days', 90))

    try:
        from db import get_sales_history
        df = get_sales_history(days=days)
    except Exception as e:
        logger.error(f'DB error: {e}')
        return jsonify({'error': 'Database unavailable', 'detail': str(e)}), 503

    if branch_id:
        df = df[df['branch_id'] == int(branch_id)]

    if df.empty:
        return jsonify({'data': [], 'message': 'No sales data available for forecasting'})

    # Aggregate daily sales per product per branch
    df['sale_date'] = pd.to_datetime(df['sale_date'])
    df['date']      = df['sale_date'].dt.date
    daily = df.groupby(['product_id', 'product_name', 'branch_id', 'branch_name', 'date'])['quantity'].sum().reset_index()

    results = []
    for (prod_id, prod_name, br_id, br_name), group in daily.groupby(['product_id', 'product_name', 'branch_id', 'branch_name']):
        group = group.sort_values('date')
        qty   = group['quantity']

        if len(qty) >= 10:
            forecast = linear_regression_forecast(group['date'], qty)
        else:
            forecast = moving_average_forecast(qty)

        results.append({
            'product_id':       int(prod_id),
            'product_name':     prod_name,
            'branch_id':        int(br_id),
            'branch_name':      br_name,
            'historical_days':  len(qty),
            'avg_daily_demand': round(float(qty.mean()), 2),
            **forecast,
            'predicted_at':     datetime.now().isoformat(),
        })

    # Sort by forecast quantity descending
    results.sort(key=lambda x: x['forecast_30_days'], reverse=True)
    return jsonify({'data': results, 'count': len(results), 'forecast_horizon_days': 30})


@forecast_bp.route('/product/<int:product_id>', methods=['GET'])
def product_forecast(product_id: int):
    """GET /forecast/product/5 - forecast for a single product."""
    branch_id = request.args.get('branch_id')
    try:
        from db import get_sales_history
        df = get_sales_history(days=180)
    except Exception as e:
        return jsonify({'error': str(e)}), 503

    df = df[df['product_id'] == product_id]
    if branch_id:
        df = df[df['branch_id'] == int(branch_id)]

    if df.empty:
        return jsonify({'data': None, 'message': 'No data for this product'})

    df['sale_date'] = pd.to_datetime(df['sale_date'])
    df['date']      = df['sale_date'].dt.date
    daily = df.groupby('date')['quantity'].sum().reset_index()
    qty   = daily['quantity']

    if len(qty) >= 10:
        forecast = linear_regression_forecast(daily['date'], qty)
    else:
        forecast = moving_average_forecast(qty)

    return jsonify({
        'product_id':  product_id,
        'data_points': len(qty),
        **forecast,
    })
