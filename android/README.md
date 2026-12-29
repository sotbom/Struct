# The test app

An Android app for trying two things on a real phone. It runs on sample data and is not the finished app.

- **Struct** shows the design from [prototype](../prototype) full screen, with the phone's real vibration. The boxes you make stay until Android closes the app or the phone restarts.
- **Struct tests** starts the floating dot, and lists when each check-in was due, when it showed and what you answered.

## Updates

The app updates itself. It reads one small file, `latest.json`, when you open it and a few times a day. When that names a newer version, the app fetches it, checks its size, checksum and signature, and installs it. Android needs one switch for that, once. Phones that don't allow it without a tap ask for one.

This is the only thing it uses the internet for, and it sends nothing about you or the phone. The design's own page is cut off from the internet.

## How a build happens

[The workflow](../.github/workflows/test-app.yml) builds the app, checks the finished file, tries it on an Android 15 emulator and keeps the pictures. From `main`, it then goes into a [pre-release](https://github.com/sotbom/struct/releases), and installed apps learn about it. The design is taken from `prototype/` during the build, so a new version of it only needs a new build. Start one by hand: Actions, Test app, Run workflow. What you write there about the version is what the app shows.

## The signature

Android installs an update only when it has the same signature as the app that's there. This repo is public, so no key is in it. Instead, [key.py](key.py) makes the key from a repo secret named `TEST_KEY`: any random text of 40 characters or more, always the same one. Without that secret nothing is released, because phones would refuse the update. Changing it has the same effect, so keep a copy.

The finished app will get a real key of its own.

## The font

Figtree is in the app, under the [SIL Open Font License](app/src/main/assets/shell/figtree-license.txt).
