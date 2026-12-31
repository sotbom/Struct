# Task sounds in Struct: how to build them

For the session that owns android/ and prototype/.

> **New files, 31 December 2026, 23:33 PKT.** The user heard 0.1.63 on their Redmi ("Too quiet", the deep work sound), chose "Deep work sound 3", and then sent new settings for all of it: **"Wood: pitch 1, softness 10, damping 10, hollow 10, space 3, pace 6, deep 3"** (decision 138, replaces 133). Everything below about pitch 3 describes the files in 0.1.53 to 0.1.63. What is new stands in the last section, "The new files".
>
> **One thing is open: which of two folders goes in.** Don't build before the user has answered.

About the first files: **The sounds are settled (decision 133), 31 December 2026, 09:59 PKT: "Wood: pitch 3, softness 9, damping 9, hollow 8, space 4, pace 5".** The files below are final. The page they chose on: https://claude.ai/artifact/9qiA1LnrfUJuumhsxugETX (source page/). How the sounds act on a silent phone, in a call and with music is still my suggestion, shown on that page. Based on main at 4ff9103.

**Which release:** the files go into res/raw, so they need a real app update, not a page update. They depend on nothing else, so the next one can carry them, with Sounds.kt and the two switches below. struct_salah has to be there with the Salah checkbox, and struct_wake, struct_ready, struct_errand and struct_habit with the alarms.

## The files
`sounds/wood/`: 12 files, Ogg Vorbis, mono, 48 kHz, 250 KB together. Copy every .ogg into `android/app/src/main/res/raw/`. The names are already valid resource names. Leave settings.txt out.

| File | When |
| --- | --- |
| struct_end | a task ends and nothing follows |
| struct_end_deep, struct_end_shallow, struct_end_break | a task ends and the next begins at the same moment. One file each, so the second sound always comes at the right time |
| struct_deep, struct_shallow, struct_break | a task begins and nothing ran right before it |
| struct_salah | the Salah reminder, see below |
| struct_wake, struct_ready, struct_errand, struct_habit | the alarms, see alarms/BUILD.md. The knock of struct_wake starts far away and comes closer for 50 seconds, then plays again |

All is worked out from how wood swings, nothing is sampled. The page and the files come from the same code, page/synth.js. Unpacked again, the task sounds and the Salah reminder differ from what the page played by 32 to 38 dB less than the sound itself, which is only the packing.

To make them again: `node make-wood.mjs pitch=3 softness=9 damping=9 hollow=8 space=4 pace=5`, then `node make-alarms.mjs page/synth.js OUT` with the same six, and copy its .ogg files over. make-alarms.mjs is alarms/sound/alarms.mjs, unchanged. The files in alarms/sound/ are still at the start settings: don't use those. The pages of alarms/ and settings/ still play the start settings too.

## Measured (measure-wood.py, on the finished files)
| Sound | Seconds | True peak | Loudest swing under 300 Hz | Loudest 2 s (settings' measure) | Loudest 0.1 s | By ear, dB | On a small speaker, dB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| struct_break | 1.46 | 0.84 | 0.33 | 0.067 | 0.128 | -22.4 | -28.2 |
| struct_deep | 1.77 | 0.62 | 0.43 | 0.029 | 0.093 | -28.8 | -39.5 |
| struct_end | 0.52 | 0.64 | 0.39 | 0.066 | 0.126 | -23.6 | -31.8 |
| struct_end_break | 2.16 | 0.84 | 0.39 | 0.066 | 0.128 | -22.4 | -28.2 |
| struct_end_deep | 2.47 | 0.64 | 0.43 | 0.043 | 0.126 | -23.6 | -31.8 |
| struct_end_shallow | 1.26 | 0.84 | 0.39 | 0.070 | 0.134 | -18.9 | -21.6 |
| struct_errand | 0.59 | 0.79 | 0.37 | 0.060 | 0.124 | -23.7 | -31.4 |
| struct_habit | 0.33 | 0.67 | 0.34 | 0.059 | 0.110 | -25.0 | -32.9 |
| struct_ready | 2.25 | 0.84 | 0.39 | 0.075 | 0.136 | -20.2 | -23.2 |
| struct_salah | 2.08 | 0.84 | 0.39 | 0.072 | 0.160 | -21.2 | -28.6 |
| struct_shallow | 0.56 | 0.85 | 0.23 | 0.082 | 0.134 | -18.9 | -21.5 |
| struct_wake | 49.98 | 0.81 | 0.40 | 0.066 | 0.140 | -19.9 | -23.0 |

- **Nothing clips or tears:** true peak at most 0.85 of 1.0, gains only, and every file begins and ends at zero.
- **On a small speaker the low sounds are soft.** By a rough model of one (little below 650 Hz), struct_deep loses about 11 dB and ends up 18 dB softer than struct_shallow. struct_salah and struct_end lose 7 to 8. The user chose this by ear, so the files stay as chosen, and there are only 2 to 4 dB of room to lift them. Listen on the Redmi with its own speaker. If deep or the reminder gets lost, a higher pitch or less damping helps, not more volume, and that is the user's choice.
- **Evening out own files (settings/):** its measure, the loudest two seconds, gives the clacks 0.03 to 0.08, because most of those two seconds is silence. So don't compare that number with a song's. By the ear's A curve these clacks are 4 dB softer than the start settings that 0.17 was made for. Use **0.11 in place of 0.17**. Worked out, not heard.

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
- The user heard low pitches tear in an earlier round. The cause was in those files, too much gain with rounded peaks. They chose these settings after it was gone, on the page. Whether the Redmi's own speaker rattles with them from the app is still theirs to hear.
- On the emulator: `dumpsys audio` shows each player with its usage and state. Try normal, vibrate, silent, Do Not Disturb, Salah, `cmd audio` or a fake call mode, and two changes within one sound.
- On the Redmi: with the screen off for an hour, at low battery, with Bluetooth earphones.
- The sounds are part of the installed app, so they need a real update, not a page update.

## The new files
Two folders, the same twelve names in each, both checked and ready:
- `sounds/wood/`: exactly the settings they sent.
- `sounds/wood-louder/`: the same, but the five sounds that a phone's speaker nearly loses at pitch 1 (end, break, salah, errand, habit, and the end and break halves of the joined files) are carried up as the deep one was: a slightly smaller log, a touch harder, less of the lowest part.

By the rough model of a small speaker, in dB:

| | in 0.1.63 | wood | wood-louder |
| --- | --- | --- | --- |
| deep | -39.5 | -26.3 | -26.3 |
| shallow | -21.5 | -24.3 | -24.3 |
| end | -31.8 | **-38.3** | -32.8 |
| break | -28.2 | **-33.8** | -27.3 |
| salah | -28.6 | **-36.4** | -29.4 |
| errand | -31.4 | **-38.0** | -31.4 |
| habit | -32.9 | **-38.8** | -32.0 |
| ready | -23.2 | -26.8 | -26.8 |
| wake | -23.0 | -25.3 | -25.3 |

-39.5 is what they called too quiet. So in `wood/` the end of a task and the Salah reminder come close to that again. True peaks are 0.53 to 0.85 in both, nothing is clipped.

How to build them in, after the answer:
1. Copy the twelve .ogg files of the chosen folder over those in res/raw. The names are the same.
2. Copy PUSH from that folder's push.txt into js/loud.js and Loud.kt. It was solved again for these files (loud/solve.mjs) and measured: 150% and 200% are right to within 0.5 dB, peak 0.94, no tearing. The two folders have different numbers.
3. The louder copies in filesDir/loud are of the old files: make them again after the update.
4. res/raw means a full app update. A page update can't carry them.
5. Pace 6 makes them a little shorter: end 0.43 s, deep 1.60, break 1.30, end_deep 2.23, end_break 1.93, salah 1.84, wake 49.98. If a check or a timer knows the old lengths, change it.
6. 0.11 for evening out own files stays.

To make them again: `node make-wood.mjs pitch=1 softness=10 damping=10 hollow=10 space=3 pace=6 deep=3 lift=0` (lift=1 for the louder ones; OUT=DIR writes elsewhere), and `node make-alarms.mjs page/synth.js DIR` with the same words.
