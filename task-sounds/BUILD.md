# Task sounds in Struct: how to build them

For the session that owns android/ and prototype/. The user chose the wood clacks alone, lower (31 Dec), and is shaping them with six sliders on the page: https://claude.ai/artifact/9qiA1LnrfUJuumhsxugETX, source page/. Wait for their settings, a line like "Wood: pitch 5, softness 6, damping 5, hollow 5, space 4, pace 5". Nothing here is agreed until then. Based on main at 4ff9103.

## The files
`sounds/wood/` holds the final files at the settings in its settings.txt, now my start values. With the user's line: `node make-wood.mjs pitch=5 softness=6 damping=5 hollow=5 space=4 pace=5`. It runs page/synth.js, the same code that the page plays, so the files are what they heard, packed as Ogg Vorbis, mono, 48 kHz, 8 to 30 KB each. `node check-wood.mjs` looks for clipping, clicks and added tones. `round-1/` is what they turned down, don't use it. Don't copy settings.txt. Copy the chosen folder into `android/app/src/main/res/raw/`. The names are already valid resource names.

| File | When |
| --- | --- |
| struct_end | a task ends and nothing follows |
| struct_end_deep, struct_end_shallow, struct_end_break | a task ends and the next begins at the same moment. One file each, so the second sound always comes at the right time |
| struct_deep, struct_shallow, struct_break | a task begins and nothing ran right before it |
| struct_salah | 10 minutes before a Salah's time ends (the Salah checkbox session needs this one) |

All is worked out from how wood swings. Nothing is sampled.

## Which one plays
Only in `begin()` in BubbleService.kt, which runs once for each change. Pass it `what`.

1. Nothing at all if: the switch is off, `what` is EDIT, BOOT, UPDATE, ASK or BACK, or the change is more than 60 seconds old (`time() - now.from`). A late sound would lie.
2. `ended` = `now.ended`, if it is no Salah and its end is within 2 seconds of `now.from`.
3. TASK: kind deep is deep, shallow and none are shallow, rest is break. With `ended` the joined file, else the start file.
4. FREE or DONE: struct_end if there is an `ended`. If the user chooses complete silence for unplanned time, nothing. That is the only line that changes.
5. ADHAAN: struct_end if a task was cut off by it. No sound of our own for the adhaan. SALAH: nothing.
6. After Salah: only the start file of what follows. Quiet.set(false) comes first in check(), and Android needs a moment to give the sound back, so wait 1.5 seconds and look at the phone again before you play.

The buzz stays as it is. Decision 5 holds, because sounds come only when something ends or begins. The Salah reminder is the one sound that may come during a deep task. The user asked for it.

## How it plays (new file Sounds.kt)
Play it ourselves, not through a notification channel: a channel's sound can't be changed once the channel exists, and here the sound depends on the next task.

```kotlin
object Sounds {
    private val main = Handler(Looper.getMainLooper())
    private var now: MediaPlayer? = null; private var ask: AudioFocusRequest? = null
    /** null = may play, otherwise why not, for the list of what happened */
    fun why(c: Context): String? { val a = c.service<AudioManager>()
        return if (Quiet.holds(c, Store(c))) "Salah" else if (a.ringerMode != AudioManager.RINGER_MODE_NORMAL) "silent phone"
            else if (c.service<NotificationManager>().currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) "do not disturb"
            else if (a.mode != AudioManager.MODE_NORMAL) "call" else if (a.activeRecordingConfigurations.isNotEmpty()) "recording" else null }
    fun play(c: Context, res: Int): String? {
        why(c)?.let { return it }; stop(c)
        val how = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build(); val a = c.service<AudioManager>()
        val p = MediaPlayer.create(c, res, how, a.generateAudioSessionId()) ?: return "no player"
        ask = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(how).build().also { a.requestAudioFocus(it) } // refused? play anyway
        p.setWakeMode(c, PowerManager.PARTIAL_WAKE_LOCK); p.setOnCompletionListener { stop(c) }; p.setOnErrorListener { _, _, _ -> stop(c); true }
        now = p; p.start(); main.postDelayed({ if (now === p) stop(c) }, 8000); return null
    }
    fun stop(c: Context) { now?.release(); now = null; ask?.let { c.service<AudioManager>().abandonAudioFocusRequest(it) }; ask = null }
}
```
A sketch, not compiled. It needs `<uses-permission android:name="android.permission.WAKE_LOCK" />`, which asks the person nothing.

- **Silent or vibrate, Do Not Disturb, Salah:** no task sound. The Salah reminder is the exception, see below. The code asks first, and the notification usage follows the phone's own silent setting as well. Decision 97 is safe twice: the phase gives no sound, and Quiet holds.
- **A call:** `mode` is not normal during phone calls and in apps that set it for theirs, as WhatsApp should. Try a real WhatsApp call. Only the buzz.
- **Recording:** a voice message to a client shouldn't have a chime in it. If the list can't be trusted on the Redmi (some phones keep a hotword recording open), leave this check out rather than lose every sound.
- **Music:** Android lowers it for the length of the sound and brings it back. Speech, like a podcast or lecture, isn't lowered, so both are heard for 1 to 5 seconds. (developer.android.com/media/optimize/audio-focus)
- **Volume:** the phone's notification volume. No volume of our own.
- **Android 15:** focus needs a running foreground service, which BubbleService is. (behavior-changes-15)
- **Android 17:** sound from the background needs a foreground service too. An app that targets 37 needs one with "while in use" rights, and otherwise is silenced with no error. Not a matter today at target 35. Look again before raising it. (about/versions/17/changes/bg-audio)

## The switches
In the bubble's rows in Struct's menu: "Task sounds" and "Salah reminder sound", both on at first, kept in Store. Turning one on plays a sample (struct_end_deep, struct_salah), which also shows how loud it is. If `why` says no, show it in words, like "Your phone is on silent". The tests screen can have a button for each file.

## The Salah reminder
struct_salah, with its own switch. Settled by the user (121, 122): it rings on a silent phone, and Isha's comes 30 minutes before Fajr. So it plays as an alarm (USAGE_ALARM), without the silent and Do Not Disturb checks. salah-checkbox/BUILD.md has the rest, and goes first where the two differ. Not during that Salah's own quiet time, and not in a call.

## Not checked, and how to
- The user heard low pitches tear in the third round. The cause was in the files: levels pushed into a rounding step, up to half of the sound was added distortion. Now levels are only turned down, and the part under 420 Hz has a ceiling of its own. Whether the Redmi's speaker rattles at the lowest pitches is still theirs to hear.
- On the emulator: `dumpsys audio` shows each player with its usage and state. Try normal, vibrate, silent, Do Not Disturb, Salah, `cmd audio` or a fake call mode, and two changes within one sound.
- On the Redmi: with the screen off for an hour, at low battery, with Bluetooth earphones.
- The sounds are part of the installed app, so they need a real update, not a page update.
