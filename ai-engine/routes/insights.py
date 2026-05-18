"""
Performance Insights Route
"""
from flask import Blueprint, request, jsonify
from datetime import datetime
import logging

logger = logging.getLogger(__name__)
insights_bp = Blueprint('insights', __name__)


@insights_bp.route('', methods=['GET'])
def performance_insights():
    branch_id = request.args.get('branch_id', type=int)
    try:
        from db import query_df
        # Top products by revenue
        sql_top = """
            SELECT p.id, p.name, SUM(si.quantity) AS units_sold,
                   SUM(si.unit_price * si.quantity) AS revenue
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            JOIN sales s ON si.sale_id = s.id
            WHERE s.status = 'completed'
            {branch_filter}
            GROUP BY p.id, p.name
            ORDER BY revenue DESC
            LIMIT 10
        """.format(branch_filter=f'AND s.branch_id = {branch_id}' if branch_id else '')

        # Slow movers (no sales in 30 days)
        sql_slow = """
            SELECT p.id, p.name, i.current_stock,
                   COALESCE(recent.sales_count, 0) AS recent_sales
            FROM products p
            JOIN inventory i ON p.id = i.product_id
            LEFT JOIN (
                SELECT si.product_id, COUNT(*) AS sales_count
                FROM sale_items si
                JOIN sales s ON si.sale_id = s.id
                WHERE s.status = 'completed'
                  AND s.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                  {branch_filter}
                GROUP BY si.product_id
            ) recent ON p.id = recent.product_id
            WHERE recent.sales_count IS NULL OR recent.sales_count = 0
            {inv_branch}
            LIMIT 10
        """.format(
            branch_filter=f'AND s.branch_id = {branch_id}' if branch_id else '',
            inv_branch=f'AND i.branch_id = {branch_id}' if branch_id else '',
        )

        top   = query_df(sql_top)
        slow  = query_df(sql_slow)

        return jsonify({
            'top_products': top.to_dict('records'),
            'slow_moving':  slow.to_dict('records'),
            'generated_at': datetime.now().isoformat(),
        })
    except Exception as e:
        logger.error(f'Insights error: {e}')
        return jsonify({'error': str(e)}), 503
