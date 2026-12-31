# The test app

An Android app for trying two things on a real phone. It runs on sample data and is not the finished app.

- **Struct** shows the design from [prototype](../prototype) full screen, with the phone's real vibration, and switches the bubble on. The boxes you make stay until Android closes the app or the phone restarts.
- **Struct tests** lists what the phone still has to allow, shows an example of the bubble and of Salah, and keeps a list of what happened.

## The bubble

Struct hands the next seven days to the bubble each time something changes. That copy stays on the phone, and holds only what the bubble needs: names, times, colors and Salah.

- `Day.kt` works out what is on now, what ended and what comes next. `BubbleService.kt` keeps it running, `Island.kt` draws it, and `Quiet.kt` silences the phone during Salah.
- The countdown in the notification is Android's own, so the app wakes only when something begins or ends.
- Silence is a Do Not Disturb rule of Struct's own, named Salah. Android gives the sound back as it was when the rule goes off, and it stays on if you switch it on yourself. Alarms still ring.
- When Struct opens without the boxes it had, the bubble keeps to the earlier plan, and the page says so and lets you choose.

## Day and night

The page tells the bubble only whether it's on and which place the sun is worked out for: the city of your Salah times, one you picked, or the place your time zone is named after. The app never asks where the phone is.

- `Sun.kt` works out the sun, its light and the moon's face, with the same numbers as `js/sun.js` in the prototype. Every build compares the two.
- `Sky.kt` holds the light of one minute and draws it, for the bubble and the notification alike. `Strips.kt` carries the page's sky on behind the phone's own bars.
- The bubble looks at the light once a minute and turns from light to dark once in the evening. The notification's picture is drawn anew every 10 minutes while the screen is on, and every 3 around sunrise and sunset.

## The checkbox of each Salah

Each Salah can be ticked, on the page or on the bubble, and both keep one list. A tick stays on the phone until the next Fajr and is gone then. There is no history and no score.

- `Day.kt` works out where each Salah stands: open, 30 minutes left, the last reminder, or over. `Salah.kt` holds the ticks and what an answer does to the day. Every build compares both with the page, at every minute of three days and after every answer.
- The last reminder comes 10 minutes before a Salah's time ends, and for Isha 30 minutes before Fajr. `Ring.kt` plays it as an alarm, so it rings on a silent phone, but not during a call. Its sound is `struct_salah` in `res/raw`.
- When the bubble changes something, it counts one up. The page then takes over what changed, and an older copy of the day from the page is refused.

## Alarms

The page works out when each alarm calls, for 120 days ahead, by the rules in `prototype/js/alarms.js`. The app keeps those moments and rings them, also while Struct is closed.

- `Bells.kt` keeps them, sets them with Android and collects the answers for the page. A wake-up and getting ready are set as real alarm clocks, which Android never moves. It all lies in the part of the storage that is open before the first unlock, so a wake-up rings even if the phone restarted at night.
- `Wake.kt` rings a wake-up and shows it over the lock screen. The sound never waits for the screen, and the screen is drawn by the app itself, not by the page.
- An errand, a habit and getting ready come in the bubble. A habit that goes with a Salah stands in the bubble of the adhaan, without a sound.
- "Will it ring?" in the app shows what the phone still has to allow, rings a real test after one minute, and lists when each alarm was due and when it rang.

## Sounds

All sounds are dry wood, worked out from how wood swings. They stand in `res/raw` as `struct_NAME.ogg`. `Now.sound()` in `Day.kt` says which one a moment has: a task that ends, one that begins, or both in one file, so the second always comes at the right time. They play only within a minute of the change and only if the phone isn't on silent, in Do Not Disturb, in a call or recording. `Ring.kt` plays them, by what you chose in Settings: the wood, a part of a file of your own, or nothing.

The page hands every choice over with `Shell.choices`, and `Choice.kt` keeps it where it can be read before the first unlock, with a copy of each file. Android's own picker opens for a file, so that needs no permission, and the copy never leaves the phone. A file that is gone, damaged or doesn't begin within two seconds gives way to the wood, and behind that stands the phone's own alarm sound.

How loud they are is one number for the Salah reminder and one for tasks, 0 to 200%. `Ring.open()` is the only place that uses it. Up to 100% the player turns the sound down. Past that `Loud.kt` makes louder files on the phone, once, when you let go of the slider: the deep part steps back, the loudest knocks get a push, and a limiter keeps them from tearing. The sums are those of `prototype/js/loud.js`, and `PUSH` belongs to these sound files: new sounds need new numbers. If a louder file is missing or damaged, the normal one plays. With earphones it stays at 100%.

## Updates

The app updates itself. It reads one small file, `latest.json`, when you open it and a few times a day. When that names a newer version, the app fetches it, checks its size, checksum and signature, and installs it. Android needs one switch for that, once. Phones that don't allow it without a tap ask for one.

When only the design changed, nothing is installed. The app reads a second small file, `pages.json`, fetches the new pages and opens them in place of the old ones, like a web page. It takes only pages that this repo's build signed, that are newer than the ones it has, and that fit the app. If new pages don't open, the ones before come back and that version isn't tried again. While you have boxes on the page, it asks before it opens new ones, because the page starts empty then.

This is the only thing it uses the internet for, and it sends nothing about you or the phone. The design's own page is cut off from the internet.

## How a build happens

[The workflow](../.github/workflows/test-app.yml) builds the app, checks the finished file, tries it on an Android 15 emulator and keeps the pictures. From `main`, the workflow then looks at what changed since the last version. If it was only `prototype/`, it sends out the [signed pages](pages.py). Otherwise the app goes into a [pre-release](https://github.com/sotbom/struct/releases), and installed apps learn about it. The design is taken from `prototype/` during the build. A push to `main` that changes it starts one. To start one by hand: Actions, Test app, Run workflow. What you write there about the version is what the app shows.

## The signature

Android installs an update only when it has the same signature as the app that's there. This repo is public, so no key is in it. Instead, [key.py](key.py) makes the key from a repo secret named `TEST_KEY`: any random text of 40 characters or more, always the same one. A second key for the pages comes from the same secret, and only its public half is in the app. Without that secret nothing is released, because phones would refuse the update. Changing it has the same effect, so keep a copy.

The finished app will get a real key of its own.

## The font

Figtree is in the app, under the [SIL Open Font License](app/src/main/assets/shell/figtree-license.txt).
