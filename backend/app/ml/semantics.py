import pandas as pd
import numpy as np
import re
from typing import Dict, List, Tuple

# Heuristic-based Semantic Typer
def infer_semantic_type(series: pd.Series, col_name: str) -> str:
    """
    Infers the semantic type of a column based on name and values.
    Returns: 'date', 'currency', 'quantity', 'category', 'id', 'text', 'unknown'
    """
    col_lower = col_name.lower()
    
    # 1. Name-based heuristics (High confidence)
    if any(x in col_lower for x in ['date', 'time', 'year', 'month', 'day', 'created_at']):
        return 'date'
    if any(x in col_lower for x in ['id', 'sku', 'code', 'uuid']):
        return 'id'
    if any(x in col_lower for x in ['price', 'cost', 'amount', 'revenue', 'sales', 'profit', 'budget', 'expense']):
        return 'currency'
    if any(x in col_lower for x in ['qty', 'quantity', 'count', 'items', 'volume', 'units']):
        return 'quantity'
        
    # 2. Value-based heuristics
    if series.dtype == 'object':
        # Check for dates
        try:
            pd.to_datetime(series.dropna().iloc[:10], errors='raise')
            return 'date'
        except:
            pass
            
        # Check for low cardinality (Category)
        n_unique = series.nunique()
        if n_unique < 50 and n_unique < len(series) * 0.5:
            return 'category'
            
        return 'text'
        
    if pd.api.types.is_numeric_dtype(series):
        # Already checked specific names above.
        # Check uniqueness for ID
        if series.nunique() == len(series):
            return 'id'
        # Default to quantity if numeric but not currency/id
        return 'quantity'
        
    return 'unknown'

def classify_domain(df: pd.DataFrame, semantic_types: Dict[str, str]) -> str:
    """
    Classifies the domain of the dataset.
    Domains: 'sales', 'inventory', 'finite', 'hr', 'general'
    """
    col_names = " ".join(df.columns).lower()
    types = list(semantic_types.values())
    
    # Simple Keyword Bag (TF-IDF fallback styled)
    sales_keywords = ['sales', 'revenue', 'order', 'customer', 'product', 'price', 'discount']
    inventory_keywords = ['stock', 'sku', 'inventory', 'warehouse', 'quantity', 'item']
    hr_keywords = ['employee', 'salary', 'department', 'manager', 'hired', 'role']
    finance_keywords = ['budget', 'expense', 'ledger', 'tax', 'profit', 'balance']
    
    score_sales = sum(1 for k in sales_keywords if k in col_names)
    score_inventory = sum(1 for k in inventory_keywords if k in col_names)
    score_hr = sum(1 for k in hr_keywords if k in col_names)
    score_finance = sum(1 for k in finance_keywords if k in col_names)
    
    scores = {
        'sales': score_sales,
        'inventory': score_inventory,
        'hr': score_hr,
        'finance': score_finance
    }
    
    best_domain = max(scores, key=scores.get)
    if scores[best_domain] > 0:
        return best_domain
        
    return 'general'
