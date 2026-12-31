# Day and night in Struct: how to build it

For the session that owns android/ and prototype/. This is the second version, of 31 December 2026: light by day, sunlight from the right in the sun's real color, the sun on the line as a choice, the moon's real face, large and soft behind the timer (no longer on the corner). Where true sun, moon and light and decoration differ, the true light wins. The go-ahead came on 31 December 2026, 08:39 PKT. The page: https://claude.ai/artifact/2Mo9qvT6xJxKBPcyKzjpqZ (source: page/).

**Merge by hand:** page/ is based on 6d9f886 (version 18). main is at version 19 (task colors), which changed base.css, checkin.js, plan.js and menu.js. So take only sun.js, zones.js, sky.js and sky.css as files, and put the hooks into version 19's own files. Version 19 takes a box's color from `tone(b)`, not `hueB(b)`, and a rest can have a color too: sky.css has a rule of its own for `.rest .pass` and `.rest .mk`, look at those with a colored rest. look/contrast.js knows all twelve colors of version 19.

## The app's pages
1. Copy page/js/sun.js, page/js/zones.js, page/js/sky.js and page/css/sky.css into prototype/. Leave out demo.js and demo.css.
2. index.html: sky.css as the last stylesheet, zones.js and sun.js after routine.js, sky.js after menu.js.
3. One-line hooks (compare page/ with prototype/): `skyIsle?.()` at the end of paintIsle (checkin.js), `skyPage?.(day, at, O)` in draw() before nowLine() (plan.js), and in menu.js the look() change, skyRow, skyActs and the #thm wrapper.
4. Still to write: SKY.on is only in memory. Keep it as dw-sky with SKY.line (both off by default, offered once after the first questions), together with a city for people without Salah, and keep the last colors so the first frame isn't white. Set the status bar's icons light or dark at the turn.
5. sky.js repaints from showTime, so once a minute while visible, and at once on return. About 0.6 ms a step on a slowed-down test browser. The light to dark turn is one 3-second fade of the whole screen (0.5 in the demo), none with reduced motion.

## The sun and the moon (sun.js, port to Kotlin as it is)
- `Sun.high` gives the sun's height for a place and minute, `Sun.glow(height, moonlight)` the light: color, strength, how far down it stands, and the open sky's color (`air`). The colors are computed from air thickness and scattering, with nothing added. At noon sunlight is nearly white. Below 1 degree it stays the orange of 1 degree, to keep apart from the orange-red of now. Gone at 7 degrees below the horizon. It can't know clouds.
- `Sun.moon(night)` gives tonight's face: share lit, growing or shrinking, and how it leans at that latitude (it lies on its back near the tropics and is mirrored south of the equator, by itself). One face per night. Checked against 16 dates of the US Naval Observatory for 2027: all within 7 minutes. Shares lit agree with NASA's table to 0.1.
- `Sun.moonUp(now)` is 0 while the moon is below the horizon and 1 from 8 degrees above it. The moon behind the timer stays all night: `Sun.shine(up, lit)` gives its two colors (`c` behind the numbers, `x` toward the rim) and the strength of its halo. Below the horizon it's dimmer and has no halo. `Sun.moonlight` is only for the app's own sky.
- `Sun.seen(height of the sun)` is how much of the moon is seen: 0 until the sun is 3 degrees below the horizon, 1 from 7 below. The sun's glow goes to 0 over the same minutes, so at dusk one gives way to the other, and at dawn the other way round. About 20 minutes in Karachi.
- `Sun.lit(face, R)` is the lit part as a path: a half circle and half an ellipse of width R·|1−2k|, never thinner than `fine`. Under 1% lit: dark moon with a slightly brighter rim. Over 98.5%: full.

## The bubble (Island.kt)
The service must work all of this out alone, so the page hands over { on, line, lat, lng } next to the days.
- **Day** (from 4.5 degrees below the horizon, about 20 minutes before sunrise until 20 after sunset): ground from `raise` at the left to 85% `air` at the right. Words `ink`, small words 65% ink and 35% mute. Passed part: 42% of the task's color for deep, 17% for shallow, over `raise`. It ends in a 1dp edge, by day in the full color and by night in 60% color and 40% white, so all twelve colors of version 19 stay apart from every sky. Mark: solid or outline in the full color.
- **Night**: k1 to k2 as before, white words, small words #eef3f2, passed shallow part = mix(color, #20282a, 62% color), opaque.
- **On a white app** the light bubble stays clear through a 1dp ring (70% mute, 30% raise: at least 3.4 to 1 on white), the shadow, and a breath of the sun's color past the right end (16dp blur, 5dp to the right, inside the 12dp margin).
- **Glow**: above the passed part, below the words. An ellipse around a point 3% past the right edge, `y` down the height, radii 56% of the width and 150% of the height. Stops: half-white color at 95%, color at 90% (24% out), color paled by 60% at 50% (60% out), the same at 0. By night no paling, the first stop only 10% white, and the afterglow at 34% strength.
- **The moon** (class MoonDisc in sky.js) lies above the passed part and the glow and below every word. Its middle is the middle of the countdown. Small: r 19.5, y 22. Open and with the answers: r 48, y 53. In between r and place follow the bubble's own height from 44 to 114dp (moonSpot), so it grows with the shape and needs no spring of its own.
  - Dark part: disc #0c1130 at 55% with a rim of #8f9ac4 at 42%. New moon: 75% and 70%.
  - Lit part: `Sun.lit(face, 50, 4)` scaled, edges blurred by .75 of 50, turned by `turn`. Filled from top to bottom in the bubble's own direction: `x` at the rim, `c` in a band behind the numbers (.33 r to each side when small, .27 when open), 46% of r to go from one to the other. When a line of small words reaches the moon, the whole lit part takes `c` (class flat).
  - Six soft patches, #1b2145 at 17%, only on the lit part, turned by `lean`.
  - Halo: blur 26dp, spread 5dp, rgb(150 168 224) at 30% times shine.o.
  - Draw it once a minute into a bitmap at r 48 and scale that. Don't draw the blur each frame.
  - In the 5 or so minutes when the bubble is still light: lit part white at 85%, dark part #3a3f78 at 16%, no halo.
- **The line** (off by default): as in the first version, along the left corner, the top and the right corner, and the place of the sun is the share of daylight passed along the path. Ahead: #b87608 by day, #5f65ab after sunset while still light, #b9c4ee at night. Sun r 5.2 in the sun's real color, in a ring of r 7.4. At night a small plain bead (r 4.4 #f0f2f8 in a ring of r 6.4) shows how much of the night has passed. It has no face, because the face is behind the timer.
- Salah keeps its gradient and sheen: no glow, no line. The moon lies behind its countdown too, drawn in white: lit part 13% behind the numbers and 34% toward the rim, dark part black at 24%, no halo. With the line on, the bead stays. At Maghrib the bubble before it is orange at the right end, so the two meet by themselves.
- The turn from light to dark is one 3-second crossfade of the whole bubble, never color by color.
- Redraw: the countdown already draws each second while the screen is on. Work the sky out once a minute and keep it. Nothing runs with the screen off.

## With the Salah checkbox (salah-checkbox/, being designed next to this)
- Small bubble: the ring sits about 20dp in from the right end and 22dp down, r about 9. The corner is free. The moon goes with the task's countdown, which ends 44dp from the right end when the ring is there, so its right edge is at least 8dp away from the ring.
- The ring and its fill are white in that work. On the light bubble use `ink` for the ring, its fill and the countdown, and `raise` for the check. Over the glow that keeps at least 4.5 to 1.
- The pill of the last 30 minutes brings its own ground, so it goes above the glow. The moon stays behind the task's own countdown, not behind the Salah's.
- When a Salah row opens under the task, the glow covers the whole height and stays under the row.

## The notification
- Android: an app that targets 12 or later only gets the content area inside the system's frame, as low as 48dp closed and 252dp open (developer.android.com, custom notifications). So: a 42dp pill, with 7dp above it only when the line is on, and about 136dp open.
- FrameLayout: an ImageView with a bitmap (ground, passed part, glow, moon, ring, line if on, drawn by the same Kotlin as the bubble), then name, words and the Chronometer on top. Their color is set with each post: ink by day, white by night. The bitmap brings its own ground, so words stay readable in a light or dark panel.
- The exact width isn't known. Draw for the screen width less the margins, scaleType fitXY, and correct it from a screenshot of the real Redmi. If Xiaomi cuts or refuses the picture, keep today's plain layout and only add "Daylight until 17:54".
- Post again when a task changes, when the screen goes on, and every 10 minutes while it's on. In the hour around sunset and sunrise every 3, because the color moves faster then. The countdown is Android's own.
- The moon: middle of the Chronometer, r 18.5 closed, r 46 at y 53 open. The Chronometer gets a fixed width by its number of digits, so the picture and the numbers agree.
- Xiaomi's own focus island needs a permission that the phone reports per app (dev.mi.com, focus notifications), so it's not used.

## Without a city
Salah's city first, then a city picked in the menu, then the place the phone's time zone is named after (zones.js, no location). For Lahore on Karachi's zone sunset is 45 minutes off in winter, so the menu names the place and lets you pick. An unknown zone gets light from about 6 to 18. Where the sun doesn't set or rise, the line runs all 24 hours.

## Checks
look/contrast.js: every 5 minutes of four days, Karachi and Oslo, words over every ground and over the glow at its strongest: at least 4.5, the now line and the ring at least 3. look/shots.js takes the pictures (GitHub Actions, day-and-night.yml), and the last set is in pictures/. Never tried on a real Redmi.
