# Renowned Path

An interactive biographical atlas of nine figures in politics, investing and sport. Select a milestone to see its date, editorial score, historical context and source. Switch between calendar years and age, or open the timeline to navigate events by name. Readers can bookmark the URL for a particular figure and event.

## Run locally

Serve the directory containing `index.html` with any static web server. From that directory, run the following command and open `http://localhost:8000`.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

## Content

`profiles.js` contains the profiles and event sources. Each profile names its metric and includes a unique ID, a default opening year, and a list of events ordered by year. Each event has a score, headline, explanation, source name and URL. Set an exact age when the dates support it. Add the matching local WebP portrait to `assets/`.

Birth and death both score zero. A personal peak scores 100. Intermediate scores express an editorial interpretation of the chosen metric. Straight segments connect documented events. The portraits are AI-generated editorial illustrations.

## Navigation

Use Find a figure or press `/` to search by name, role or field. Focus the chart and press the arrow keys to move between events, or Home and End to visit the endpoints. The collection can be filtered by field.
