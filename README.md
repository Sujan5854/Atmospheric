# Atmospheric

Atmospheric is a web-based weather application built using Flask and Python. It provides real-time weather forecasts, air quality index (AQI) data, and weather alerts using the [WeatherAPI.com](https://www.weatherapi.com/) service. The application also features a search history caching system powered by SQLite to improve performance and track past searches.

## Features

- **Real-Time Weather Data**: Get up-to-date weather forecasts, including temperature, conditions, AQI, and alerts for any city.
- **Search Autocomplete**: Intelligent city search suggestions as you type.
- **Search History**: Automatically caches previous searches to reduce API calls and allows users to view their search history.
- **Responsive UI**: A user-friendly interface built with HTML, CSS, and JavaScript.
- **Vercel Deployment Ready**: Configured for seamless deployment on Vercel Serverless environments.

## Tech Stack

- **Backend**: Python, Flask
- **Database**: SQLite, SQLAlchemy
- **API**: [WeatherAPI](https://www.weatherapi.com/)
- **Frontend**: HTML5, CSS3, JavaScript

## Prerequisites

Before running the application, make sure you have the following installed:

- Python 3.8+
- `pip` (Python package manager)

You will also need to sign up for a free API key at [WeatherAPI.com](https://www.weatherapi.com/).

## Installation and Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Sujan5854/Atmospheric.git
   cd Atmospheric
   ```

2. **Create a virtual environment (optional but recommended):**

   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows use `venv\Scripts\activate`
   ```

3. **Install the dependencies:**

   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment Variables:**

   Create a `.env` file in the root directory and add your WeatherAPI key:

   ```env
   WEATHER_API_KEY=your_actual_api_key_here
   ```

5. **Run the Application:**

   ```bash
   python app.py
   ```

   The application will start running on `http://127.0.0.1:5000/`.

## Usage

- Navigate to the homepage to search for the current weather and forecasts for a specific city.
- You can specify the number of forecast days.
- Go to `/searches` to view and manage your previously searched cities.

## License

This project is open-source and available under the [MIT License](LICENSE).
