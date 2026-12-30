# Day and night in Struct: how to build it

For the session that owns android/ and prototype/. Nothing here is agreed until the user likes the page: https://claude.ai/artifact/2Mo9qvT6xJxKBPcyKzjpqZ (source: page/). Based on branch claude/project-thread-jzsmtl at 6d9f886.

## The app's pages
1. Copy page/js/sun.js, page/js/zones.js, page/js/sky.js and page/css/sky.css into prototype/. Leave out demo.js and demo.css.
2. index.html: sky.css as the last stylesheet, zones.js and sun.js after routine.js, sky.js after menu.js.
3. One-line hooks (compare page/ with prototype/): `skyIsle?.()` at the end of paintIsle (checkin.js), `skyPage?.(day, at, O)` in draw() before nowLine() (plan.js), and in menu.js the look() change, skyRow, skyActs and the #thm wrapper.
4. Still to write: SKY.on is only in memory. Keep it as dw-sky (off by default, offered once after the first questions), together with a city for people without Salah, and keep the last colors so the first frame isn't white. Set the status bar's icons light or dark at the turn.
5. sky.js repaints from showTime, so once a minute while visible, and at once on return. About 0.6 ms a step on a slowed-down test browser. The light to dark turn is one 3-second fade of the whole screen (0.5 in the demo), none with reduced motion.

## The bubble (Island.kt)
- Port Sun.day, Sun.at, Sun.light (k1, k2, edge) and Sun.way. The service must work it out alone, so the page hands over { on, lat, lng, face } next to the days.
- Path: from (0, r) along the left corner, the top and the right corner to (w, r), r being the live corner radius. That is why it morphs with every size. Place of the sun = share of daylight passed, along the path's length. Sunrise left, sunset right. The moon goes the same way from sunset to sunrise. They swap over 10 minutes.
- Line: 2dp, 1dp inside the edge. Passed: white at 20%. Ahead: `edge` by day, #b9c4ee at night. Both fade out from 45% to 98% of r downwards.
- Bead: setting r 7.4 in k2, sun r 5.2 #ffc53d, moon crescent #e8edf8. Scale .82 small, up to 1 open. It needs 8dp outside the shape, and M is 12dp, so the window doesn't grow.
- Ground: gradient k1 to k2, plus a glow at the bead (#ffdf9c, 34%, radius 78dp, moon #b9c6ff at half).
- The shallow part that has passed: mix(color, #20282a, 62% color) and opaque, in place of 45% alpha, or it turns muddy on a tinted ground. Small words #e3ebe9 in place of #c4d0ce.
- Salah keeps its gradient and sheen. The line goes, the sun or moon stays. At Maghrib the sun sits at the right end.
- Redraw: the countdown already draws each second while the screen is on. Work the sky out once a minute and keep it. The bead moves about 1dp in 2 to 3 minutes. Nothing runs with the screen off.

## The notification
- Android: an app that targets 12 or later only gets the content area inside the system's frame, as low as 48dp closed and 252dp open (developer.android.com, custom notifications). So: a 41dp pill with 7dp above it for the bead, and about 136dp open.
- FrameLayout: an ImageView with a bitmap (ground, passed part, line, bead, drawn by the same Kotlin as the bubble), then name, words and the Chronometer on top in fixed light colors. The bitmap brings its own ground, so words stay readable in a light or dark panel.
- The exact width isn't known. Draw for the screen width less the margins, scaleType fitXY, and correct it from a screenshot of the real Redmi. If Xiaomi cuts or refuses the picture, keep today's plain layout and only add "Daylight until 17:54".
- Post again when a task changes, when the screen goes on, and every 10 minutes while it's on. The countdown is Android's own.
- Xiaomi's own focus island needs a permission that the phone reports per app (dev.mi.com, focus notifications), so it's not used.

## Without a city
Salah's city first, then a city picked in the menu, then the place the phone's time zone is named after (zones.js, no location). For Lahore on Karachi's zone sunset is 45 minutes off in winter, so the menu names the place and lets you pick. An unknown zone gets light from about 6 to 18. Where the sun doesn't set or rise, the line runs all 24 hours.

## Checks
look/contrast.js: every 5 minutes of four days, Karachi and Oslo, all good. Words at least 4.5, the now line at least 3. look/shots.js takes the pictures (GitHub Actions, day-and-night.yml).
