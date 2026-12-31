# Day and night in Struct: how to build it

For the session that owns android/ and prototype/. The user loved the first version and asked on 31 December 2026 for this second one: light by day, sunlight from the right in the sun's real color, the sun on the line as a choice, the moon's real face. They also said that one purpose of the app is to keep people aligned with nature, so true sun, moon and light win over decoration. Wait for their word on the page before building: https://claude.ai/artifact/2Mo9qvT6xJxKBPcyKzjpqZ (source: page/). Based on branch claude/project-thread-jzsmtl at 6d9f886.

## The app's pages
1. Copy page/js/sun.js, page/js/zones.js, page/js/sky.js and page/css/sky.css into prototype/. Leave out demo.js and demo.css.
2. index.html: sky.css as the last stylesheet, zones.js and sun.js after routine.js, sky.js after menu.js.
3. One-line hooks (compare page/ with prototype/): `skyIsle?.()` at the end of paintIsle (checkin.js), `skyPage?.(day, at, O)` in draw() before nowLine() (plan.js), and in menu.js the look() change, skyRow, skyActs and the #thm wrapper.
4. Still to write: SKY.on is only in memory. Keep it as dw-sky with SKY.line (both off by default, offered once after the first questions), together with a city for people without Salah, and keep the last colors so the first frame isn't white. Set the status bar's icons light or dark at the turn.
5. sky.js repaints from showTime, so once a minute while visible, and at once on return. About 0.6 ms a step on a slowed-down test browser. The light to dark turn is one 3-second fade of the whole screen (0.5 in the demo), none with reduced motion.

## The sun and the moon (sun.js, port to Kotlin as it is)
- `Sun.high` gives the sun's height for a place and minute, `Sun.glow(height, moonlight)` the light: color, strength, how far down it stands, and the open sky's color (`air`). The colors are computed from air thickness and scattering, with nothing added. At noon sunlight is nearly white. Below 1 degree it stays the orange of 1 degree, to keep apart from the orange-red of now. Gone at 7 degrees below the horizon. It can't know clouds.
- `Sun.moon(night)` gives tonight's face: share lit, growing or shrinking, and how it leans at that latitude (it lies on its back near the tropics and is mirrored south of the equator, by itself). One face per night. Checked against 16 dates of the US Naval Observatory for 2027: all within 7 minutes. Shares lit agree with NASA's table to 0.1.
- `Sun.moonlight(now)` is the share lit times whether the moon is above the horizon. The face stays all night, the glow only while the moon is up.
- `Sun.lit(face, R)` is the lit part as a path: a half circle and half an ellipse of width R·|1−2k|, never thinner than 1.25dp. Under 1% lit: dark moon with a slightly brighter rim. Over 98.5%: full.

## The bubble (Island.kt)
The service must work all of this out alone, so the page hands over { on, line, lat, lng } next to the days.
- **Day** (from 4.5 degrees below the horizon, about 20 minutes before sunrise until 20 after sunset): ground from `raise` at the left to 85% `air` at the right. Words `ink`, small words 65% ink and 35% mute. Passed part: 36% of the task's color for deep, 17% for shallow, over `raise`. Mark: solid or outline in the full color.
- **Night**: k1 to k2 as before, white words, small words #eef3f2, passed shallow part = mix(color, #20282a, 62% color), opaque.
- **On a white app** the light bubble stays clear through a 1dp ring (70% mute, 30% raise: at least 3.4 to 1 on white), the shadow, and a breath of the sun's color past the right end (16dp blur, 5dp to the right, inside the 12dp margin).
- **Glow**: above the passed part, below the words. An ellipse around a point 3% past the right edge, `y` down the height, radii 56% of the width and 150% of the height. Stops: half-white color at 95%, color at 90% (24% out), color paled by 60% at 50% (60% out), the same at 0. By night no paling, the first stop only 10% white, and the afterglow at 35% strength.
- **The moon** with the line off: middle at 45 degrees on the top right corner, (w − .29r, .29r). Setting r 10 #161b36, dark face r 8.5 #2b3258 with a rim of #8f9ac4, lit part #f0f2f8, four faint patches. Scale .86 small, 1 open. It comes and goes over 10 minutes.
- **The line** (off by default): as in the first version, along the left corner, the top and the right corner, and the place of the sun is the share of daylight passed along the path. Ahead: #b87608 by day, #5f65ab after sunset while still light, #b9c4ee at night. Sun r 5.2 in the sun's real color, in a ring of r 7.4. The moon rides at 78% size then.
- Salah keeps its gradient and sheen: no glow, no line. The moon stays, and the sun too when the line is on. At Maghrib the bubble before it is orange at the right end, so the two meet by themselves.
- The turn from light to dark is one 3-second crossfade of the whole bubble, never color by color.
- Redraw: the countdown already draws each second while the screen is on. Work the sky out once a minute and keep it. Nothing runs with the screen off.

## With the Salah checkbox (salah-checkbox/, being designed next to this)
- Small bubble: the ring sits about 20dp in from the right end and 22dp down, r about 9. The moon's middle is 6.4dp in and 6.4dp down, r 8.6. That leaves about 3dp between them, so both fit without moving. No sun sits there by day with the line off.
- The ring and its fill are white in that work. On the light bubble use `ink` for the ring, its fill and the countdown, and `raise` for the check. Over the glow that keeps at least 4.5 to 1.
- The pill of the last 30 minutes brings its own ground, so it goes above the glow. The moon goes above the pill's corner.
- When a Salah row opens under the task, the glow covers the whole height and stays under the row.

## The notification
- Android: an app that targets 12 or later only gets the content area inside the system's frame, as low as 48dp closed and 252dp open (developer.android.com, custom notifications). So: a 41dp pill with 7dp above it for the moon or the sun, and about 136dp open.
- FrameLayout: an ImageView with a bitmap (ground, passed part, glow, ring, moon, line if on, drawn by the same Kotlin as the bubble), then name, words and the Chronometer on top. Their color is set with each post: ink by day, white by night. The bitmap brings its own ground, so words stay readable in a light or dark panel.
- The exact width isn't known. Draw for the screen width less the margins, scaleType fitXY, and correct it from a screenshot of the real Redmi. If Xiaomi cuts or refuses the picture, keep today's plain layout and only add "Daylight until 17:54".
- Post again when a task changes, when the screen goes on, and every 10 minutes while it's on. In the hour around sunset and sunrise every 3, because the color moves faster then. The countdown is Android's own.
- Xiaomi's own focus island needs a permission that the phone reports per app (dev.mi.com, focus notifications), so it's not used.

## Without a city
Salah's city first, then a city picked in the menu, then the place the phone's time zone is named after (zones.js, no location). For Lahore on Karachi's zone sunset is 45 minutes off in winter, so the menu names the place and lets you pick. An unknown zone gets light from about 6 to 18. Where the sun doesn't set or rise, the line runs all 24 hours.

## Checks
look/contrast.js: every 5 minutes of four days, Karachi and Oslo, words over every ground and over the glow at its strongest: at least 4.5, the now line and the ring at least 3. look/shots.js takes the pictures (GitHub Actions, day-and-night.yml), and the last set is in pictures/. Never tried on a real Redmi.
