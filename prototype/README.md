# The design prototype

Try it on your phone: [the latest version](https://claude.ai/artifact/RbTC3pMVvbmVWAUPShcjCM). It goes by your device's own date and time, and sample data shows only in the examples, the lessons and Look around first. The link opens only for people the owner has shared it with, but you can run the files here yourself.

- `index.html` loads the styles in `css/` and the scripts in `js/`, one file per feature and in a fixed order. There is no build step.
- `js/glide.js` holds the rules for the finger glide, `js/clock.js` the calendar and the device's own time, `js/motion.js` the springs behind the movement, `js/routine.js` the prayer times and the six ready routines, `js/shell.js` the tabs and the way from one screen to the next, and `js/sun.js` where the sun and the moon are and the light of each hour. `js/sky.js` puts that light on the screen.
- `tests/` holds the checks. `bash tests/all.sh` runs them all in a pretend page, and needs the jsdom package. A test sets the time with `__clock`, like `'2026-12-31T23:59'`.
- `look/` opens the prototype in a real browser at a phone's size, on GitHub's own machines. It takes a picture of every screen in light and dark, records the movement and measures late frames. A push to a `design/` branch starts it, and the pictures land on `look/` branches.

To run a copy from here, keep the folders together and open `index.html` in a browser.

## How things move

Springs are in `js/motion.js`, as stiffness and damping: `snap` follows a finger or a choice, `move` is for sheets and rows, `pop` for taking hold, `fly` for a box between two screens, `page` for the next day, week or month, `fade` and `gone` for coming and going.

- `slide(node, { x, y, k, o })` moves, scales or fades one thing, and `slide(node)` brings it home. Called again half way, it turns round with the speed it has.
- `turn(node, change, dir, side)` changes a title or a whole step: the old one leaves while the new one comes.
- `roll(node)` is for a few changed words, `mv(node, frames, ms, ease)` for a short movement that nobody catches.
- A thing that stands on two screens carries `data-b="box id"` or `data-same="any name"` on both. `go()` then flies it from one to the other.
- Every button gives way under the finger by itself. `data-own` switches that off.

## Versions

Every version is its own commit. The number opens the files as they were then. Dates are in 2026, Pakistan time, and the decision numbers are from [brain.md](../brain.md).

| Version | Ready | What changed | Decisions |
| --- | --- | --- | --- |
| [1](https://github.com/sotbom/struct/tree/0c07081d1b437d631fc21c713d9dd9925cc51f29/prototype) | 28 Dec, 16:25 | First look |  |
| [2](https://github.com/sotbom/struct/tree/16c391c30f1a73e006d6e2dd82532fde62b3d856/prototype) | 28 Dec, 17:09 | A calmer app with a lined notebook page | 16 to 23 |
| [3](https://github.com/sotbom/struct/tree/109a19f333873f5f5dea122ccf319bc8a94e5019/prototype) | 29 Dec, 08:28 | Fast glides for whole hours, a hold for exact starts | 24 to 28 |
| [4](https://github.com/sotbom/struct/tree/50497cf802809d875e5467127920338052f749ad/prototype) | 29 Dec, 09:02 | Colored quarters, a scrolling day and the whole-day view | 29 to 34 |
| [5](https://github.com/sotbom/struct/tree/8900982f092bb90f67aee960e483f0137443d151/prototype) | 29 Dec, 09:13 | Narrower blocks that follow the curve | 35 and 36 |
| [6](https://github.com/sotbom/struct/tree/9263de484b97bc4baf64dad7128e3fef0bde7999/prototype) | 29 Dec | Start and end times on the hour column | 37 to 39 |
| [7](https://github.com/sotbom/struct/tree/5737edb30c85e77394a46f6955ee94ca664c7fc9/prototype) | 29 Dec, 11:02 | A notice after a double tap | 40 |
| [8](https://github.com/sotbom/struct/tree/2520d3b465deed94842e26800a4b6ce236ab0b52/prototype) | 29 Dec, 11:15 | The week hangs from one line | 41 to 46 |
| [9](https://github.com/sotbom/struct/tree/24a91551931464f7f3f5c93f85cdb73fbbab8f3c/prototype) | 29 Dec, 12:48 | An easy way to cancel, and steadier blocks | 47 to 50 |
| [10](https://github.com/sotbom/struct/tree/d73c320345cff9a04f20e26bc7deeb572bae1322/prototype) | 29 Dec, 13:01 | Month with goal threads and moons, the year and events | 51, 52, 55 and 56 |
| [11](https://github.com/sotbom/struct/tree/e41d465a6d8f68ebd818dcf863dff6f474fb0f26/prototype) | 29 Dec, 13:30 | Fluid motion, and Month in plain blocks | 57 to 65 |
| [12](https://github.com/sotbom/struct/tree/954721199ecf732727f9c520e57182a69a2cacb3/prototype) | 29 Dec, 13:37 | Analytics | 66 |
| [13](https://github.com/sotbom/struct/tree/67175a98753a3570105e7a63e2e66e296fb2d2e2/prototype) | 29 Dec, 16:32 | Now, To-dos and Journal | 53, 54 and 67 |
| [14](https://github.com/sotbom/struct/tree/79de6d1f0ec7c37b9173a61646ab1303d2e73949/prototype) | 29 Dec, 23:56 | First questions, six ready routines, Salah times, a shorter guide, and every screen improved by eleven agents, looked at in a real browser | 68 to 83 |
| [15](https://github.com/sotbom/struct/tree/4732dedd7bfcde26c97bc0c0c0f0d3682472a840/prototype) | 30 Dec, 00:08 | Jumu'ah never comes before Zuhr begins, and nothing asks between an adhaan and the return | 69 |
| [16](https://github.com/sotbom/struct/tree/31384dfc6d64063deb9afd9df13f1869f46c0465/prototype) | 30 Dec, 01:34 | A box you opened no longer stays over the other screens after its sheet closes | 69 |
| [17](https://github.com/sotbom/struct/tree/80cea73f50ad933ab2ec491655441d94c4d97065/prototype) | 30 Dec, 08:13 | The phone's own date, time and time zone on every screen, a calendar that goes on over New Year, only general tasks to start with, and goals, projects and habits of your own | 86, 88 and 89 |
| [18](https://github.com/sotbom/struct/tree/440cbd5dac18d3fdb4deadc23e0ee5b05a9a5ec2/prototype) | 30 Dec, evening | A bubble with a countdown at each new task instead of the dot every 30 minutes, the same three answers when you tap it, and a bubble of its own for the adhaan and Salah | 91 to 98 |
| [19](https://github.com/sotbom/struct/tree/9d08f1ac21363b266f1aad4ed5214fce193c1306/prototype) | 31 Dec, 08:30 | Any task, meal, break or routine box can get another of twelve colors, and it changes on every screen at once. Also: "Now" is whole at midnight, holiday names get their own line, and the bubble closes in one piece | 104 |
| 20 | 31 Dec, morning | Day and night: the page has the sky of the hour, sunlight comes in from the right in the sun’s own color, and the moon lies behind the countdown with tonight’s real face. One switch in the menu, and the sun on a line if you like |  |
| 21 | 31 Dec, morning | A checkbox for each Salah, open until its time ends. After Salah you choose what comes next, or you pray later and pick when to be reminded, with a dial for any minute. Ticks stay on the phone until the next Fajr |  |
| 22 | 31 Dec, noon | Alarms that know what they're for: wake up, get ready, errand and habit. They hang on a Salah, the sun or a box in the day, wait for deep work and Salah, and stop when it's too late |  |
| 23 | 31 Dec, noon | Settings behind a gear, like a phone's own: sound, display, rules, routine, Salah times, permissions and help. Every sound can be a part of an audio file of your own, and two sliders go up to 200% |  |
