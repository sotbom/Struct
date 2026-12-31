# Task sounds in Struct: how to build them

For the session that owns android/ and prototype/. The user chose the wood clacks alone, lower (31 Dec, 08:22 PKT), and is trying pitches. Wait for their number. The user picks the set first (page: https://claude.ai/artifact/9qiA1LnrfUJuumhsxugETX, source page/index.html). Nothing here is agreed until then. Based on main at 4ff9103.

## The files
`sounds/wood/` holds the final files at one pitch, now 5, my suggestion. With the user's number: `python3 make.py wood NUMBER`, which makes the same files that the page plays at that number. A half step like 4.5 works too. Ogg Vorbis, mono, 48 kHz, 8 to 26 KB each, at most 2.6 seconds. `round-1/` is what they turned down, don't use it. Copy the chosen folder into `android/app/src/main/res/raw/`. The names are already valid resource names.

| File | When |
| --- | --- |
| struct_end | a task ends and nothing follows |
| struct_end_deep, struct_end_shallow, struct_end_break | a task ends and the next begins at the same moment. One file each, so the second sound always comes at the right time |
| struct_deep, struct_shallow, struct_break | a task begins and nothing ran right before it |
| struct_salah | 10 minutes before a Salah's time ends (the Salah checkbox session needs this one) |

All were made by make.py, which works out how a drum skin, a piece of wood, bubbles and wind sound. Nothing is sampled. measure.py reads the files back.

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

- **Silent or vibrate, Do Not Disturb, Salah:** no sound. The code asks first, and the notification usage follows the phone's own silent setting as well. Decision 97 is safe twice: the phase gives no sound, and Quiet holds.
- **A call:** `mode` is not normal during phone calls and in apps that set it for theirs, as WhatsApp should. Try a real WhatsApp call. Only the buzz.
- **Recording:** a voice message to a client shouldn't have a chime in it. If the list can't be trusted on the Redmi (some phones keep a hotword recording open), leave this check out rather than lose every sound.
- **Music:** Android lowers it for the length of the sound and brings it back. Speech, like a podcast or lecture, isn't lowered, so both are heard for 1 to 5 seconds. (developer.android.com/media/optimize/audio-focus)
- **Volume:** the phone's notification volume. No volume of our own.
- **Android 15:** focus needs a running foreground service, which BubbleService is. (behavior-changes-15)
- **Android 17:** sound from the background needs a foreground service too. An app that targets 37 needs one with "while in use" rights, and otherwise is silenced with no error. Not a matter today at target 35. Look again before raising it. (about/versions/17/changes/bg-audio)

## The switches
In the bubble's rows in Struct's menu: "Task sounds" and "Salah reminder sound", both on at first, kept in Store. Turning one on plays a sample (struct_end_deep, struct_salah), which also shows how loud it is. If `why` says no, show it in words, like "Your phone is on silent". The tests screen can have a button for each file.

## The Salah reminder
Same Sounds.play with struct_salah and its own switch. Not while that Salah's own quiet time runs, since the person is most likely praying: look again when it ends, and play then only if it's unchecked and time is left. Once for each Salah. On a silent phone the bubble and a buzz have to do, and that includes the night: Isha's last reminder comes 10 minutes before Fajr (decision 111), and with the phone's own night-time Do Not Disturb on, it makes no sound. Tell the user so beside that switch.

## Not checked, and how to
- Nobody has listened yet. measure.py knows length, loudness, peaks, clicks at the end and what a small speaker leaves, on a rough model of one, not the Redmi 13C. No measured spectrum of a real duff could be opened, so the drum follows the theory of a round skin, not a recording. A low drum stroke loses its lowest part on a phone: about 5 dB of what an ear finds loud, which is already made up for.
- On the emulator: `dumpsys audio` shows each player with its usage and state. Try normal, vibrate, silent, Do Not Disturb, Salah, `cmd audio` or a fake call mode, and two changes within one sound.
- On the Redmi: with the screen off for an hour, at low battery, with Bluetooth earphones.
- The sounds are part of the installed app, so they need a real update, not a page update.
