# Renowned Path

An interactive biographical atlas of 109 people in science, medicine, technology, public life, literature, arts, business and sport. The chart opens in Year. Select any calendar year to read its documented events, dates, sources and relevant period context. Every profile lists its important events in chronological order, with the date, a description and a source. Choose a decade to narrow the list, or select a year to open it on the chart. Open a quarter from a year’s event list or switch to Age to explore the original milestones. Each view supports bookmarks.

## Influence on the United States

[Browse the U.S. influence ranking](https://xiaowen-chen-learner.github.io/Renowned-Path/#collection)

The collection ranks all 109 figures by the reach, depth and duration of their effects on American life and institutions. It includes people born abroad and considers both harmful and beneficial consequences. Each profile links to a source for its U.S. impact. The ordering is an editorial judgment. Orville and Wilbur Wright share a rank for their joint achievement.

Open **U.S. ranking** to browse the list or narrow it by name, field and birthplace. Filters preserve each person’s overall rank. The home page opens at the highest-ranked figure, and existing links open their selected figure and year. The life chart measures milestones within one person’s career on its own scale.

`catalog/us-influence.js` stores the rank, explanation and historical source keyed by profile ID.

## Run locally

Serve the directory containing `index.html` with any static web server. From that directory, run the following command and open `http://localhost:8000`.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

## Content

[Explore Warren Buffett’s timeline](https://xiaowen-chen-learner.github.io/Renowned-Path/?figure=warren-buffett#timeline)

`catalog/warren-buffett.js` documents Buffett’s investment partnerships, acquisitions, philanthropy and succession at Berkshire. `catalog/important-events.js` adds dated historical context to the existing profiles. These entries appear in the annual and quarterly readers and in each person’s Important events list. They carry no editorial score.


`profiles.js` contains the profiles and event sources. Each profile names its metric and includes a unique ID, a default opening year, and a list of events ordered by year. Each event has a score, headline, explanation, source name and URL.

The four modules in `catalog/` contain the expanded collection. Each record has an ID, a field, a role, life dates, a list of sources and dated milestones. Source indexes are zero-based per profile. Optional birth/death source indexes and notes preserve attribution and uncertainty. Dates use year, month or day precision. `catalog.js` adapts these records to the same timeline and computes ages when the dates establish them. New profiles feature their selected peak in the header.

`quarter-data.js` adds dated versions of existing milestones, extra events and documented periods. Each dated event uses the precision supported by its source, from a quarter to a specific day. An event with a new editorial score can also include a scoring rationale. A period has inclusive first and last calendar quarters. It supplies background for those quarters.

Quarterly charts show the latest scored event in each quarter. Dashed segments carry forward the last dated score. A year-level score interrupts the carry until the collection has another dated score. The birth boundary applies to its own quarter. Year-only milestones stay in the annual record and are labeled in the quarterly reader. A quarter without a dated entry displays relevant period context or earlier and later documented events.

Birth and death both score zero. A personal peak scores 100. Intermediate scores express an editorial interpretation of the chosen metric. The Year chart connects all documented event scores, including multiple scores in a calendar year. A separate row of diamonds marks years with events. An event can appear without an editorial score. The Age chart connects the original milestones.

## Portraits and birthplaces

Each profile has a local WebP in `assets/portraits/`. The same image appears in the profile, collection and search results. Open a portrait to see its creator, source and licensing terms. The entries in `catalog/profile-media.js` hold image credits, original file links and sourced birthplaces, keyed by profile ID. For disputed localities the profile uses the most specific place supported by the evidence.

## Navigation

Use Find a figure or press `/` to search by name, role, field or birthplace. Choose any year or jump to an earlier or later documented year. Use the decade selector to scan event titles and dates. In Quarter, choose a year and quarter or jump to the previous or next documented quarter. Focus the chart and press the arrow keys to step in the current view. Home and End visit the endpoints. The collection combines search with field and birth-country filters. Locations use present-day countries. Profiles display the town or region when documented and link to a biographical source. Search accepts unaccented spellings, and selected profiles include pen names, birth names and common abbreviations. Wilbur and Orville Wright have individual timelines.
