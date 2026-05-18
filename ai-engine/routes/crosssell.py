"""
Product Association / Cross-Sell Route
Market basket analysis using co-occurrence counting.
Optionally uses mlxtend Apriori if available.
"""

from flask import Blueprint, request, jsonify
from itertools import combinations
from collections import defaultdict
import logging

logger = logging.getLogger(__name__)
crosssell_bp = Blueprint('crosssell', __name__)


def co_occurrence_associations(transactions: list, min_support: int = 2) -> list:
    """
    Simple co-occurrence based association mining.
    transactions: list of lists of product_ids
    """
    pair_counts   = defaultdict(int)
    product_names = {}

    for tx in transactions:
        products = tx['products']
        for p in products:
            product_names[p['id']] = p['name']
        ids = [p['id'] for p in products]
        for combo in combinations(sorted(set(ids)), 2):
            pair_counts[combo] += 1

    associations = []
    for (p1, p2), count in pair_counts.items():
        if count >= min_support:
            associations.append({
                'product_1_id':   p1,
                'product_1_name': product_names.get(p1, f'Product {p1}'),
                'product_2_id':   p2,
                'product_2_name': product_names.get(p2, f'Product {p2}'),
                'frequency':      count,
                'confidence':     round(count / max(sum(1 for tx in transactions if p1 in [p['id'] for p in tx['products']]), 1), 3),
            })

    associations.sort(key=lambda x: x['frequency'], reverse=True)
    return associations


def build_transactions():
    """Build transaction list from DB."""
    from db import query_df
    sql = """
        SELECT
            si.sale_id,
            si.product_id AS id,
            p.name
        FROM sale_items si
        JOIN products p ON si.product_id = p.id
        JOIN sales s ON si.sale_id = s.id
        WHERE s.status = 'completed'
        ORDER BY si.sale_id
    """
    df = query_df(sql)
    if df.empty:
        return []

    transactions = []
    for sale_id, group in df.groupby('sale_id'):
        transactions.append({
            'sale_id':  int(sale_id),
            'products': [{'id': int(row['id']), 'name': row['name']} for _, row in group.iterrows()],
        })
    return transactions


@crosssell_bp.route('', methods=['GET'])
def cross_sell():
    """
    GET /cross-sell?product_id=5&limit=10
    Returns product association rules.
    """
    product_id  = request.args.get('product_id', type=int)
    limit       = request.args.get('limit', 20, type=int)
    min_support = request.args.get('min_support', 2, type=int)

    try:
        transactions = build_transactions()
    except Exception as e:
        logger.error(f'DB error: {e}')
        return jsonify({'error': 'Database unavailable', 'detail': str(e)}), 503

    if not transactions:
        return jsonify({'associations': [], 'message': 'No transaction data available'})

    associations = co_occurrence_associations(transactions, min_support=min_support)

    # Filter for specific product if requested
    if product_id:
        associations = [
            a for a in associations
            if a['product_1_id'] == product_id or a['product_2_id'] == product_id
        ]
        # Normalize so requested product is always product_1
        for a in associations:
            if a['product_2_id'] == product_id:
                a['product_1_id'], a['product_2_id']     = a['product_2_id'], a['product_1_id']
                a['product_1_name'], a['product_2_name'] = a['product_2_name'], a['product_1_name']

    return jsonify({
        'associations': associations[:limit],
        'total_transactions': len(transactions),
        'count': len(associations[:limit]),
    })
