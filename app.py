from flask import Flask, render_template, request, jsonify, redirect, url_for, flash
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv
import os
import json
import requests
from datetime import datetime, timedelta

load_dotenv()

app=Flask(__name__)
app.secret_key="your-secret-key"

@app.template_filter('utc_to_ist')
def utc_to_ist(dt):
    if dt is None:
        return ""
    ist_dt = dt + timedelta(hours=5, minutes=30)
    return ist_dt.strftime('%Y-%m-%d %I:%M:%S %p')


# SQLite database configuration for Vercel Serverless (read-only filesystem)
if os.environ.get("VERCEL"):
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:////tmp/weather.db"
else:
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///weather.db"
    
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


class WeatherSearch(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    city = db.Column(db.String(120), nullable=False, unique=True)
    days = db.Column(db.Integer, nullable=False, default=1)
    weather_json = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "city": self.city,
            "days": self.days,
            "weather_json": json.loads(self.weather_json),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


with app.app_context():
    db.create_all()


def get_weather_data(city, days=3):
    weather_api_key = os.getenv("WEATHER_API_KEY")
    url = (
        f"https://api.weatherapi.com/v1/forecast.json"
        f"?key={weather_api_key}&q={city}&days={days}&aqi=yes&alerts=yes"
    )
    response = requests.get(url, timeout=10)
    return response.json()


def get_autocomplete(query):
    weather_api_key = os.getenv("WEATHER_API_KEY")
    url = f"https://api.weatherapi.com/v1/search.json?key={weather_api_key}&q={query}"
    response = requests.get(url, timeout=10)
    return response.json()


@app.route("/autocomplete")
def autocomplete():
    query = request.args.get("q", "")
    if len(query) < 2:
        return jsonify([])
    try:
        results = get_autocomplete(query)
        return jsonify(results)
    except Exception:
        return jsonify([])


@app.route("/", methods=["GET", "POST"])
@app.route("/home", methods=["GET", "POST"])
def home():
    weather = None
    city = ""
    error = None
    days = 3

    if request.method == "POST":
        city = request.form.get("city", "").strip()
        days = int(request.form.get("days", 3))

        if city:
            try:
                normalized_city = city.lower()

                cached = WeatherSearch.query.filter_by(city=normalized_city).first()

        
                if cached and cached.days == days:
                    weather = json.loads(cached.weather_json)

              
                else:
                    fresh_weather = get_weather_data(city, days)

                    if "error" in fresh_weather:
                        error = fresh_weather["error"]["message"]
                        weather = None
                    else:
                        weather_json = json.dumps(fresh_weather)

                        if cached:
                            cached.days = days
                            cached.weather_json = weather_json
                            cached.updated_at = datetime.utcnow()
                        else:
                            cached = WeatherSearch(
                                city=normalized_city,
                                days=days,
                                weather_json=weather_json,
                            )
                            db.session.add(cached)

                        db.session.commit()
                        weather = fresh_weather

            except Exception:
                error = "Couldn't fetch weather. Check your API key or network connection."
                weather = None

    return render_template("index.html", weather=weather, city=city, days=days, error=error)


@app.route("/searches")
def searches():
    records = WeatherSearch.query.order_by(WeatherSearch.updated_at.desc()).all()
    return render_template("searches.html", records=records)


@app.route("/delete/<int:search_id>", methods=["POST"])
def delete_search(search_id):
    record = WeatherSearch.query.get_or_404(search_id)
    db.session.delete(record)
    db.session.commit()
    flash("Search deleted successfully.", "success")
    return redirect(url_for("searches"))


if __name__ == "__main__":
    app.run(debug=True)