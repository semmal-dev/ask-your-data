import pandas as pd
import numpy as np
from typing import List, Dict, Any, Optional
from .semantics import infer_semantic_type

class InsightCandidate:
    def __init__(self, type: str, score: float, content: Dict[str, Any]):
        self.type = type # 'summary', 'trend', 'outlier'
        self.score = score
        self.content = content

def mine_insights(df: pd.DataFrame, semantic_types: Dict[str, str]) -> Dict[str, Any]:
    """
    Main entry point to generate all auto-insights.
    Returns the JSON structure for the frontend.
    """
    insights = {
        "brief": [],
        "drivers": None,
        "focus_chart": None,
        "forecast": None,
        "data_health": {
            "missing_cols": [],
            "duplicates": 0
        }
    }
    
    # 1. Identify Key Columns
    date_cols = [c for c, t in semantic_types.items() if t == 'date']
    metric_cols = [c for c, t in semantic_types.items() if t in ['currency', 'quantity']]
    cat_cols = [c for c, t in semantic_types.items() if t == 'category']
    
    primary_date = date_cols[0] if date_cols else None
    primary_metric = metric_cols[0] if metric_cols else None
    
    # If no metric, try to find numeric col that isn't ID/Date
    if not primary_metric:
        nums = df.select_dtypes(include=np.number).columns
        for c in nums:
            if c not in date_cols and semantic_types.get(c) != 'id':
                 primary_metric = c
                 break
                 
    # 2. Brief Generation (Total, Avg, Count)
    if primary_metric:
        total = df[primary_metric].sum()
        insights["brief"].append({
            "label": format_metric(total, primary_metric),
            "description": f"Total {primary_metric.replace('_', ' ').title()}",
            "scope": "All time"
        })
        
        # Avg
        avg = df[primary_metric].mean()
        insights["brief"].append({
            "label": format_metric(avg, primary_metric),
            "description": f"Average {primary_metric.replace('_', ' ').title()}",
            "scope": "Per row"
        })
    else:
        insights["brief"].append({
            "label": str(len(df)),
            "description": "Total Rows",
            "scope": "All time"
        })

    # 3. Time-based Logic (Drivers & Trend)
    if primary_date and primary_metric:
        try:
            # Parse date
            df[primary_date] = pd.to_datetime(df[primary_date], errors='coerce')
            df_time = df.dropna(subset=[primary_date]).sort_values(primary_date)
            
            if not df_time.empty:
                # Brief: Date Range
                min_date = df_time[primary_date].min().strftime('%b %d')
                max_date = df_time[primary_date].max().strftime('%b %d')
                insights["brief"].append({
                    "label": f"{min_date} - {max_date}",
                    "description": "Time Range",
                    "scope": f"{len(df_time)} records"
                })

                # Drivers Analysis (Last Period vs Prev Period)
                # Resample key: guess freq (day, month)
                time_span = df_time[primary_date].max() - df_time[primary_date].min()
                if time_span.days > 60:
                    freq = 'ME' # Month End
                else:
                    freq = 'D'
                
                ts = df_time.set_index(primary_date)[primary_metric].resample(freq).sum()
                
                if len(ts) >= 2:
                    current = ts.iloc[-1]
                    prev = ts.iloc[-2]
                    delta = current - prev
                    pct = (delta / prev * 100) if prev != 0 else 0
                    
                    # Top Drivers (Breakdown by Category)
                    driver_items = []
                    if cat_cols:
                        cat = cat_cols[0]
                        # Calculate delta per category for the last two periods
                        # This is complex, simplification: Top categories in last period
                        last_period_mask = df_time[primary_date] > ts.index[-2]
                        top_cats = df_time[last_period_mask].groupby(cat)[primary_metric].sum().nlargest(3)
                        
                        for name, val in top_cats.items():
                             driver_items.append({
                                 "name": str(name),
                                 "value": format_metric(val, primary_metric),
                                 "description": "Top contributor"
                             })

                    insights["drivers"] = {
                        "metric": primary_metric.replace('_', ' ').title(),
                        "period": "Last Period vs Previous",
                        "delta": f"{pct:+.1f}%",
                        "current_val": format_metric(current, primary_metric),
                        "items": driver_items
                    }
                    
                    # Forecast Eligibility
                    if len(ts) >= 10: # Minimum for forecast check
                         insights["forecast"] = {
                             "available": True,
                             "start_date": ts.index[-1].isoformat(),
                             "metric": primary_metric
                         }

                # Focus Chart: Trend
                insights["focus_chart"] = {
                    "type": "trend",
                    "title": f"{primary_metric.title()} Over Time",
                    "data": [{"date": str(i.date()), "val": float(v)} for i, v in ts.items()]
                }
                
        except Exception as e:
            print(f"Time analysis failed: {e}")

    # 4. Fallback Focus Chart (Bar Chart)
    if not insights["focus_chart"] and primary_metric and cat_cols:
        cat = cat_cols[0]
        top = df.groupby(cat)[primary_metric].sum().nlargest(10)
        insights["focus_chart"] = {
            "type": "bar",
            "title": f"Top {cat.title()} by {primary_metric.title()}",
            "data": [{"label": str(k), "val": float(v)} for k, v in top.items()]
        }

    # 5. Data Health
    insights["data_health"]["duplicates"] = int(df.duplicated().sum())
    missing = df.isnull().sum()
    insights["data_health"]["missing_cols"] = [
        {"col": k, "count": int(v)} for k, v in missing.items() if v > 0
    ]

    return insights

def format_metric(val: float, col_name: str) -> str:
    # Basic formatting
    s = f"{val:,.0f}"
    if 'price' in col_name.lower() or 'revenue' in col_name.lower() or 'sales' in col_name.lower():
        return f"${s}" # Improve currency logic later
    return s
