import pandas as pd
import numpy as np
from statsmodels.tsa.holtwinters import ExponentialSmoothing

def generate_forecast(df: pd.DataFrame, date_col: str, metric_col: str, periods: int = 7) -> dict:
    """
    Generates a forecast using ETS (Exponential Smoothing).
    """
    try:
        # Prep Data
        df[date_col] = pd.to_datetime(df[date_col])
        ts = df.set_index(date_col)[metric_col].resample('D').sum().fillna(0)
        
        # Fit Model
        if len(ts) < 10:
            return None
            
        fit = ExponentialSmoothing(ts, seasonal_periods=7, trend='add', seasonal='add').fit()
        forecast = fit.forecast(periods)
        
        # Simple Confidence Interval (Heuristic based on std dev of residuals)
        resid_std = fit.resid.std()
        
        results = []
        for date, val in forecast.items():
            results.append({
                "date": date.strftime('%Y-%m-%d'),
                "value": float(val),
                "lower": float(val - 1.96 * resid_std),
                "upper": float(val + 1.96 * resid_std)
            })
            
        return {
            "available": True,
            "metric": metric_col,
            "series": results
        }
        
    except Exception as e:
        print(f"Forecast failed: {e}")
        return None
