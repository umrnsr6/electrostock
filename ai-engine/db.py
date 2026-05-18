"""
Database connection helper for AI Engine.
Reads directly from MySQL for large dataset operations.
"""

import os
import mysql.connector
from mysql.connector import Error
import pandas as pd
import logging

logger = logging.getLogger(__name__)

DB_CONFIG = {
    'host':     os.getenv('DB_HOST', '127.0.0.1'),
    'port':     int(os.getenv('DB_PORT', 3306)),
    'database': os.getenv('DB_DATABASE', 'electrostock'),
    'user':     os.getenv('DB_USERNAME', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
}


def get_connection():
    """Return a read-only MySQL connection."""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        logger.error(f'Database connection failed: {e}')
        raise


def query_df(sql: str, params: tuple = ()) -> pd.DataFrame:
    """Execute SQL and return a pandas DataFrame."""
    conn = get_connection()
    try:
        df = pd.read_sql(sql, conn, params=params)
        return df
    except Exception as e:
        logger.error(f'Query failed: {e}\nSQL: {sql}')
        raise
    finally:
        conn.close()


def get_sales_history(days: int = 365) -> pd.DataFrame:
    """Return sales item history for the last N days."""
    sql = """
        SELECT
            si.product_id,
            p.name AS product_name,
            s.branch_id,
            b.name AS branch_name,
            s.sale_date,
            si.quantity,
            si.unit_price
        FROM sale_items si
        JOIN sales s ON si.sale_id = s.id
        JOIN products p ON si.product_id = p.id
        JOIN branches b ON s.branch_id = b.id
        WHERE s.status = 'completed'
          AND s.sale_date >= DATE_SUB(NOW(), INTERVAL %s DAY)
        ORDER BY s.sale_date ASC
    """
    return query_df(sql, (days,))


def get_inventory_levels() -> pd.DataFrame:
    """Return current inventory across all branches."""
    sql = """
        SELECT
            i.product_id,
            p.name AS product_name,
            i.branch_id,
            b.name AS branch_name,
            i.current_stock,
            i.min_stock,
            i.max_stock
        FROM inventory i
        JOIN products p ON i.product_id = p.id
        JOIN branches b ON i.branch_id = b.id
    """
    return query_df(sql)


def get_feedback() -> pd.DataFrame:
    """Return all customer feedback."""
    sql = """
        SELECT
            cf.id,
            cf.product_id,
            p.name AS product_name,
            cf.rating,
            cf.comments,
            cf.created_at
        FROM customer_feedback cf
        JOIN products p ON cf.product_id = p.id
    """
    return query_df(sql)
