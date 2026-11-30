# Renowned Path

An interactive biographical atlas of nine figures in politics, investing and sport. Select a milestone to see its date, editorial score, historical context and source. The default Quarter view lets readers explore every calendar quarter from birth through death. Switch to Year or Age for the original lifetime overview. Each view supports bookmarks.

## Run locally

Serve the directory containing `index.html` with any static web server. From that directory, run the following command and open `http://localhost:8000`.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

## Content

`profiles.js` contains the profiles and event sources. Each profile names its metric and includes a unique ID, a default opening year, and a list of events ordered by year. Each event has a score, headline, explanation, source name and URL. Set an exact age when the dates support it. Add the matching local WebP portrait to `assets/`.

`quarter-data.js` adds dated versions of existing milestones, extra events and documented periods. Each dated event uses the precision supported by its source, from a quarter to a specific day. An event with a new editorial score can also include a scoring rationale. A period has inclusive first and last calendar quarters. It supplies background for those quarters.

Quarterly charts show the latest scored event in each quarter. Dashed segments carry forward the last dated score. A year-level score interrupts the carry until the collection has another dated score. The birth boundary applies to its own quarter. Year-only milestones stay in the annual record and are labeled in the quarterly reader. A quarter without a dated entry displays relevant period context or earlier and later documented events.

Birth and death both score zero. A personal peak scores 100. Intermediate scores express an editorial interpretation of the chosen metric. The Year and Age overviews connect the original milestones with straight segments. The portraits are AI-generated editorial illustrations.

## Navigation

Use Find a figure or press `/` to search by name, role or field. Choose a year and a quarter, or jump directly to the previous or next documented quarter. Focus the chart and press the arrow keys to step in the current view. Home and End visit the endpoints. The collection can be filtered by field.
