# Where computation happens

The build emits HTML and JSON. Each workspace page also loads a browser application that replaces the initial article with a table. The Python server handles only file requests.

Museum snapshot → harvest/select.py → museum.js → build.cjs → static pages. Editorial answers join at build time. In the browser app.js transforms selections into rows and files. A missing script can leave static material usable, but the itinerary requires JavaScript.
