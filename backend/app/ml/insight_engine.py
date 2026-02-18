import pandas as pd
import numpy as np
from typing import List, Dict, Any, Optional
from datetime import timedelta
from .forecasting import generate_forecast

# --- STAGE 1: SEMANTIC ROLE DETECTION ---

def detect_column_roles(df: pd.DataFrame) -> Dict[str, str]:
    """
    Infers role for each column: 
    time, metric, status, priority, person, category, id, text, unknown
    """
    roles = {}
    for col in df.columns:
        roles[col] = _infer_role(df[col], col)
    return roles

def _infer_role(series: pd.Series, col_name: str) -> str:
    col_lower = col_name.lower()
    
    # 0. ID / Code (High Confidence Name Match)
    if any(x in col_lower for x in ['id', 'sku', 'code', 'uuid', 'guid']):
        # If it's numeric AND unique OR string and looks like ID
        # Relaxed uniqueness check for transaction IDs (can be repeated in line items)
        if series.nunique() > 0.8 * len(series) or (pd.api.types.is_numeric_dtype(series) and series.nunique() > 100):
             return 'id'
             
    # 1. Time (Name + Type)
    if any(x in col_lower for x in ['date', 'time', 'created', 'updated', 'at', 'timestamp', 'deadline', 'due']):
        return 'time'
    if pd.api.types.is_datetime64_any_dtype(series):
        return 'time'
    # Object that parses to date
    if series.dtype == 'object':
        try:
             # Sample first non-null
             sample = series.dropna().iloc[:20]
             if not sample.empty:
                pd.to_datetime(sample, errors='raise')
                return 'time'
        except:
             pass

    # 2. Priority
    if any(x in col_lower for x in ['priority', 'severity', 'urgency', 'importance']):
        return 'priority'

    # 3. Status
    if any(x in col_lower for x in ['status', 'state', 'stage', 'phase']):
        if series.nunique() < 20: 
            return 'status'

    # 4. Person
    if any(x in col_lower for x in ['user', 'owner', 'assignee', 'author', 'creator', 'rep', 'agent', 'person']):
        if series.nunique() < 100: 
             return 'person'

    # 5. Metric (Numeric)
    if pd.api.types.is_numeric_dtype(series):
        # Exclude IDs that were missed above
        if 'id' in col_lower or 'code' in col_lower or series.nunique() == len(series):
             return 'id'
        # Exclude low cardinality numeric
        if series.nunique() < 5 and not any(x in col_lower for x in ['score', 'rating']):
             return 'category' 
        return 'metric'
    
    # 6. Category vs Text
    if series.dtype == 'object':
        n_unique = series.nunique()
        total = len(series)
        
        if n_unique <= 5:
             unique_vals = set(series.dropna().unique())
             if any('open' in str(v).lower() or 'done' in str(v).lower() for v in unique_vals):
                 return 'status'
             return 'category'

        if n_unique < 50 or (n_unique < total * 0.2):
             return 'category'
             
        return 'text' 

    return 'unknown'

# --- STAGE 2: ARCHETYPE DETECTION ---

def detect_archetype(roles: Dict[str, str]) -> str:
    role_types = list(roles.values())
    has_time = 'time' in role_types
    has_metric = 'metric' in role_types
    has_status = 'status' in role_types
    has_person = 'person' in role_types
    has_id = 'id' in role_types
    has_cat = 'category' in role_types

    # Counts
    metric_count = role_types.count('metric')

    # Archetype 1: PIPELINE_WORKFLOW (PM, Tickets, CRM)
    # Must have Status + (Person OR Time) AND NOT be purely TimeSeries
    if has_status and (has_person or has_time) and metric_count < 3:
        return 'PIPELINE_WORKFLOW'

    # Archetype 2: ROSTER_ATTENDANCE (HR, Class lists)
    # Person + Time + (Status OR Category)
    if has_person and has_time and (has_status or has_cat) and not has_metric:
        return 'ROSTER_ATTENDANCE'
    
    # Archetype 3: TRANSACTIONS (Sales, Expenses)
    # ID + Time + Metric
    if has_id and has_time and has_metric:
        return 'TRANSACTIONS'

    # Archetype 4: INVENTORY_CATALOG (Product, Stock)
    # ID + Metric (Quantity) + Category + NO Time (or weak time)
    if has_id and has_metric and has_cat and not has_time:
        return 'INVENTORY_CATALOG'

    # Archetype 5: TIME_SERIES_METRICS (Financials, Sensors)
    # Time + Metric
    if has_time and has_metric:
        return 'TIME_SERIES_METRICS'

    # Fallback
    return 'GENERAL_TABLE'

def _analyze_pipeline_distribution(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    status_col = next((c for c, r in roles.items() if r == 'status'), None)
    if status_col:
        dist = df[status_col].value_counts()
        if not dist.empty:
            top_status = dist.idxmax()
            count = dist.max()
            pct = (count / len(df)) * 100
            
            insights.append({
                "type": "distribution",
                "title": "Status Breakdown",
                "summary": f"{pct:.0f}% of items are {top_status}",
                "score": 0.8,
                "data": [{"label": k, "val": v} for k, v in dist.items()],
                "chart_type": "bar"
            })
    return insights

def _analyze_pipeline_workload(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    person_col = next((c for c, r in roles.items() if r == 'person'), None)
    if person_col:
        workload = df[person_col].value_counts().head(5)
        if not workload.empty:
            top_person = workload.idxmax()
            
            insights.append({
                "type": "workload",
                "title": "Workload Distribution",
                "summary": f"{top_person} has the most active items ({workload.max()})",
                "score": 0.7,
                "data": [{"label": k, "val": v} for k, v in workload.items()],
                "chart_type": "bar"
            })
    return insights

def _analyze_pipeline_stalled(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    # TODO: Detect "stalled" based on date being far in past + status != Done
    return []

def _analyze_timeseries_trend(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    date_col = next((c for c, r in roles.items() if r == 'time'), None)
    
    # Smarter Metric Selection
    # 1. Look for 'amount', 'sales', 'revenue'
    # 2. Look for 'quantity', 'count'
    # 3. Fallback to any metric
    metrics = [c for c, r in roles.items() if r == 'metric']
    primary_metric = None
    
    for m in metrics:
        if any(x in m.lower() for x in ['amount', 'sales', 'revenue', 'price', 'profit']):
            primary_metric = m
            break
    if not primary_metric and metrics:
        for m in metrics:
             if any(x in m.lower() for x in ['qty', 'quantity', 'count']):
                 primary_metric = m
                 break
    if not primary_metric and metrics:
        primary_metric = metrics[0]

    if date_col and primary_metric:
        try:
            # Resample logic
            df = df.sort_values(date_col)
            time_span = df[date_col].max() - df[date_col].min()
            
            # Decide freq
            freq = 'ME'
            if time_span.days < 60: freq = 'D'
            if time_span.days > 365*2: freq = 'YE'
            
            ts = df.set_index(date_col)[primary_metric].resample(freq).sum()
            
            # Fill NaNs with 0 for cleaner charts? Or keep gaps? 
            # Recharts handles gaps well, but 0 might be better for sales.
            ts = ts.fillna(0)
            
            # If we aggregated to just 1 point, force finer grain
            if len(ts) < 2 and freq != 'D':
                ts = df.set_index(date_col)[primary_metric].resample('D').sum().fillna(0)

            trend_data = [{"date": str(i.date()), "val": float(v)} for i, v in ts.items()]
            
            insights.append({
                "type": "trend",
                "title": f"{primary_metric.replace('_',' ').title()} Trend",
                "summary": f"Historical performance",
                "score": 0.9,
                "data": trend_data,
                "chart_type": "line"
            })
        except Exception as e:
            print(f"Trend error: {e}")

    return insights

    return insights

def _analyze_timeseries_growth(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    date_col = next((c for c, r in roles.items() if r == 'time'), None)
    metric_col = next((c for c, r in roles.items() if r == 'metric'), None)
    
    if date_col and metric_col:
        # Resample Month End
        ts = df.set_index(date_col)[metric_col].resample('ME').sum()
        if len(ts) >= 2:
            current = ts.iloc[-1]
            prev = ts.iloc[-2]
            delta = current - prev
            pct = (delta / prev * 100) if prev != 0 else 0
            
            insights.append({
                "type": "growth",
                "title": f"Growth Analysis",
                "summary": f"{pct:+.1f}% change vs last month",
                "score": 0.85,
                "data": {"current": current, "prev": prev, "pct": pct}
            })
    return insights

import warnings

# --- STAGE 3: INSIGHT GENERATION ---

def generate_insights(df: pd.DataFrame, roles: Dict[str, str], archetype: str) -> List[Dict[str, Any]]:
    candidates = []
    
    # Pre-processing: Convert date cols without warning spam
    date_cols = [c for c, r in roles.items() if r == 'time']
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        for dc in date_cols:
            df[dc] = pd.to_datetime(df[dc], errors='coerce') # Force coerce to avoid failures

    # Run analysis functions based on archetype and available roles
    if archetype in ['TIME_SERIES_METRICS', 'TRANSACTIONS']:
        candidates.extend(_analyze_timeseries_trend(df.copy(), roles))
        candidates.extend(_analyze_timeseries_growth(df.copy(), roles))
    
    if archetype in ['TRANSACTIONS', 'INVENTORY_CATALOG', 'PIPELINE_WORKFLOW']:
        candidates.extend(_analyze_pareto(df.copy(), roles))
    
    if archetype == 'INVENTORY_CATALOG':
        candidates.extend(_analyze_inventory_stock(df.copy(), roles))

    # Add generic insights
    candidates.extend(_analyze_summary_statistics(df.copy(), roles))
    
    return candidates

def _analyze_pareto(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    metric_col = next((c for c, r in roles.items() if r == 'metric'), None)
    cat_col = next((c for c, r in roles.items() if r == 'category' or r == 'id'), None)
    
    if metric_col and cat_col:
        grouped = df.groupby(cat_col)[metric_col].sum().sort_values(ascending=False)
        total = grouped.sum()
        cumsum = grouped.cumsum()
        
        # Find 80% cutoff
        pareto_cutoff = total * 0.8
        top_items = cumsum[cumsum <= pareto_cutoff].index.tolist()
        
        # If top 20% items account for 80% value
        if len(top_items) < len(grouped) * 0.2 and len(top_items) > 0:
             insights.append({
                 "type": "pareto",
                 "title": "Pareto Principle",
                 "summary": f"Top {len(top_items)} items contribute 80% of {metric_col}",
                 "score": 0.9,
                 "data": top_items[:5]
             })
             
        # Top 5 fallback
        insights.append({
            "type": "distribution",
            "title": f"Top {cat_col}",
            "summary": f"Leading {cat_col} by {metric_col}",
            "score": 0.7,
            "data": [{"label": str(k), "val": v} for k, v in grouped.head(5).items()],
            "chart_type": "bar"
        })

    return insights

def _analyze_inventory_stock(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    qty_col = next((c for c, r in roles.items() if r == 'metric' and 'qty' in c.lower()), None)
    if not qty_col:
        qty_col = next((c for c, r in roles.items() if r == 'metric'), None)
        
    id_col = next((c for c, r in roles.items() if r == 'id'), None)
    
    if qty_col:
        # Low stock logic
        # Heuristic: < 10% of max
        threshold = df[qty_col].max() * 0.1
        low_stock = df[df[qty_col] <= threshold]
        
        if not low_stock.empty:
             count = len(low_stock)
             insights.append({
                 "type": "alert",
                 "title": "Low Stock Alert",
                 "summary": f"{count} items satisfy low stock criteria (<= {threshold:.0f})",
                 "score": 0.9,
                 "data": count
             })
    return insights

def _analyze_summary_statistics(df: pd.DataFrame, roles: Dict[str, str]) -> List[Dict]:
    insights = []
    
    # 1. Row Count
    insights.append({
        "type": "summary",
        "title": "Total Rows",
        "summary": f"{len(df)} records found",
        "score": 0.5,
        "data": len(df)
    })
    
    # 2. Metric Sums
    metric_cols = [c for c, r in roles.items() if r == 'metric']
    for m in metric_cols[:2]:
         val = df[m].sum()
         insights.append({
             "type": "summary",
             "title": f"Total {m}",
             "summary": f"{val:,.0f}",
             "score": 0.6,
             "data": val
         })
         
    return insights

# --- ENTRY POINT ---

def generate_auto_insights(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Main Entry Point.
    Orchestrates: Roles -> Archetype -> Candidates -> Scoring -> Selection -> JSON
    """
    # 1. Detect Roles
    roles = detect_column_roles(df)
    
    # 2. Detect Archetype
    archetype = detect_archetype(roles)
    
    # 3. Generate Candidates
    candidates = generate_insights(df, roles, archetype)
    
    # 4. Score & Rank (Simplified for now: Sort by score)
    candidates.sort(key=lambda x: x.get('score', 0), reverse=True)
    top_insights = candidates[:6] # Top 6
    
    # 5. Map to Existing Frontend Contract (AutoInsight)
    
    # Brief: Take top summary metrics
    brief = []
    drivers = None
    focus_chart = None
    
    for i in top_insights:
        if i['type'] == 'summary' and len(brief) < 3:
            brief.append({
                "label": str(i['summary']), 
                "description": i['title'],
                "scope": "Calculated from data"
            })
        elif i['type'] == 'growth':
            drivers = {
                "metric": "Growth",
                "period": "Last Period",
                "delta": i['summary'],
                "current_val": str(round(i['data']['current'], 2)),
                "items": [] 
            }
        elif i['type'] in ['distribution', 'trend'] and not focus_chart:
             focus_chart = {
                 "type": i['chart_type'], # 'bar' or 'trend'
                 "title": i['title'],
                 "data": i['data']
             }
        # Convert unknown types to brief if needed
        elif i['type'] in ['distribution', 'workload', 'pareto'] and len(brief) < 3:
             brief.append({
                "label": str(len(i['data'])) if isinstance(i['data'], list) else "High", 
                "description": i['title'],
                "scope": i['summary']
            })

    # Fill gaps if needed
    if not brief:
         brief.append({"label": str(len(df)), "description": "Total Rows", "scope": "All time"})
         
    # 6. Forecast
    forecast_data = None
    if archetype in ['TIME_SERIES_METRICS', 'TRANSACTIONS']:
        date_col = next((c for c, r in roles.items() if r == 'time'), None)
        metric_col = next((c for c, r in roles.items() if r == 'metric'), None)
        if date_col and metric_col:
             forecast_data = generate_forecast(df, date_col, metric_col)
    
    # Construct final object
    return {
        "domain": archetype, 
        "brief": brief,
        "drivers": drivers, 
        "focus_chart": focus_chart,
        "forecast": forecast_data, 
        "data_health": {
            "duplicates": int(df.duplicated().sum()),
            "missing_cols": [] 
        },
        "suggested_questions": _generate_questions(archetype, roles)
    }

def _generate_questions(archetype: str, roles: Dict[str, str]) -> List[str]:
    # Archetype-aware questions
    if archetype == 'PIPELINE_WORKFLOW':
        return ["How many tasks are stalled?", "Who has the most work?", "Show breakdown by status", "List high priority items"]
    elif archetype == 'TIME_SERIES_METRICS':
        return ["Show trend over time", "Compare vs last month", "Forecast next week", "Identify anomalies"]
    elif archetype == 'TRANSACTIONS':
        return ["Top 5 largest transactions", "Show daily volume", "Who are top contributors?", "Summary by category"]
    elif archetype == 'INVENTORY_CATALOG':
        return ["Which items are low stock?", "Show inventory value", "Count by category"]
    else:
        return ["Show summary stats", "List top 10 rows", "Count by category"]



