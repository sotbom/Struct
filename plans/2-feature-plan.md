# Deep work app: the feature plan

> Copy made on 29 December 2026. The living Doc is here: [Deep work app: the feature plan](https://claude.ai/artifact/1kxv7PcoYpL5X9H6eMzQNp). If the two differ, go by the Doc. This copy leaves out three short mentions of another app.

Dec 28, 2026

## What the first version does

You plan your workday, the phone asks how it’s going every 30 minutes, and the app shows your plan beside what really happened.

- **Plan:** every work minute gets a job, and your big goals get time first.
- **Ask:** a floating screen checks in every 30 minutes. In deep work it stays away, and only a small silent dot appears.
- **Write:** one line in the journal each time you switch tasks.
- **Repair:** when a block runs over, one tap fixes the rest of the day.
- **Close:** a short shutdown ends the workday and stops the questions.
- **Look back:** a week screen and a month screen show where your deep hours went.

There is no AI, no account and no server. It’s all timers, fixed rules and sums, and your records stay on your phone.

### What you’ve already chosen

1. **Deep blocks:** silent until they end. The dot offers On it, Something else or On a break. Something else opens your task list, with “add new” at the end.
2. **Hours:** work hours planned by the minute, with a light plan for the evening.
3. **First version:** the eight core techniques. The rest come later, and none are cut.
4. **A good day:** deep hours first, then how closely you followed the plan.
5. **Month screen:** progress on big goals, plus deep blocks booked four weeks ahead.
6. **Devices:** your phone first, then the PC.

Everything else here is my suggestion. The ones you’d notice most are listed near the end, so you can change them.

### Five kinds of block

- **Deep:** hard work that needs your full focus.
- **Shallow:** calls, messages, admin and routine work. Jobs under 30 minutes share one “small tasks” block.
- **Break:** 10 to 15 minutes of rest.
- **Personal:** lunch, travel, errands.
- **Buffer:** spare time that soaks up a block that runs over.

## One ordinary day in the app

This is a made-up day with work hours from 9:00 to 17:30 and 2 hours 30 minutes of deep work booked.

![The example day, planned and real](pictures/example-day.svg)

*The example day, planned and real*

1. **8:55, look:** Today shows the plan you made at last night’s shutdown. You tap **Start**.
2. **9:00, deep work:** the phone goes quiet. At 9:30 a small dot appears. You tap it, then **On it**, and it goes away. It returns around 10:00, and you ignore it.
3. **10:30, the block ends:** the full screen appears. The proposal isn’t finished, so you tap **Still going** and **+30**. The buffer after it covers that, and nothing else moves.
4. **11:00, switch:** you tap **Done** and write one line: “Pricing table still needs the shipping cost.” Then you take the 10-minute break.
5. **11:40, check-in:** you’ve left your small tasks for an urgent client request. You tap **Something else**, pick it from the list, set it to the last 10 minutes, and choose Stay on this.
6. **12:10, deep work again:** the start screen shows the first step you wrote for the website plan, so you begin at once.
7. **16:15, missed:** you leave the phone on your desk for half an hour. At 16:45 one card covers the whole gap. You skip it, so it stays as “no record”.
8. **17:15, shutdown:** you sort two captured notes, look at tomorrow, pick a walk for the evening, and tap **Shutdown complete**. The questions stop until morning.

The app then shows **3 h deep** against 2 h 30 min booked, and **92% plan match**. By the rules below, that’s a great day.

## The check-in, the dot and the journal

This pairing is the point of the app: the plan says what should happen, and the check-in and journal record what did.

![One check-in, from start to finish](pictures/check-in.svg)

*One check-in, from start to finish*

If you ignore the dot, the full screen at the end of the block asks instead.

### When the app asks

- **The clock:** a check-in is due 30 minutes after your last answer or log entry. Write something at 10:20, and the next one comes at 10:50.
- **Which hours:** from the start of work until you tap **Shutdown complete**. If you never tap it, the questions stop 60 minutes after your finish time.
- **In deep blocks:** only the dot. The full screen waits for the end.
- **In breaks and personal time:** nothing until the block ends.
- **Close to an end:** a check-in due in the last 10 minutes of a block is skipped, because the end of the block asks anyway.
- **Two at once:** shutdown comes before a block end, and a block end comes before a check-in. You never see two screens in a row.

### The dot, in deep blocks

- It appears with no sound and no vibration, 30 minutes into the block.
- It sits at the edge of the screen, about the size of a fingertip. You can drag it anywhere, and it remembers the place.
- It stays until you tap it or the block ends. After you answer, it comes back 30 minutes later.
- Ignoring it costs nothing. The end of the block asks about that time instead.

### The check-in screen, the rest of the day

- It covers the screen with one card, and the phone vibrates once.
- It shows the task planned for now and the time since your last answer.
- If you don’t touch it for 60 seconds, it shrinks to the dot, so it never blocks your phone for long.
- **Not now** closes it at once and leaves the time unanswered. The next check-in comes 30 minutes later, as it does after a card you ignore.
- If the screen is off, the phone vibrates once and the card waits for your next unlock.
- During a phone or internet call, it waits until the call ends.

### What each answer does

- **On it:** logs the planned task from your last answer until now. One tap, finished.
- **Something else:** opens your tasks in this order: the rest of today’s plan, then what you logged most in the last 7 days, then **All tasks**, then **Add new**. A new one needs only a name and a deep or shallow tap.
  - Then you say how long: **all of it**, **20 min**, **10 min** or **just now**. It starts on “all of it”.
  - Then **Back to the plan** or **Stay on this**. Staying opens the repair screen, so the rest of the day still fits.
- **On a break:** asks how long ago it began, then runs a 10-minute break timer. One short vibration marks its end, even in a deep block, because you started that break yourself. Break minutes never count as deep.

### When a block ends

A soft sound plays and the full screen appears with three parts:

1. **What happened:** the block as a bar of 30-minute pieces, already coloured as planned. Tap a piece to change what you were doing. Leave it alone if the plan held.
2. **Two journal lines:** “Where did you stop?” and “First small step of what’s next?” Both can be skipped.
3. **Where to go:** **Done** ticks the task off. **More to do** keeps it on your list. **Still going** adds 15, 30, 45 or 60 minutes and repairs the day.

Your answer here also settles any dots you ignored. Until you answer, those deep minutes stay unconfirmed and don’t count.

After a break or lunch, the same screen shows only **Start** and the name of the next block.

### The journal

- **What it is:** one running list for the day, oldest at the top.
- **What the app writes:** the time, the task, and how long you were on it. You never type a time.
- **What you write:** a line at a switch, or any time with the **Write** button.
- **Why the two questions:** in a [2018 study covered in the analysis](https://claude.ai/artifact/KC2Qx2xzQsvve1YDwiLwyn), a one-minute note on where you stopped helped people focus on the next task.
- **Where it pays off:** when you come back to a task, even days later, its start screen shows your last “where I stopped” line and your first step.
- **Finding things:** search by word, task or date.

### Time with no answer

- Missed check-ins join into one gap, so you get one question and not five.
- A gap offers **Same as the plan** in one tap, or lets you split it between tasks.
- Gaps wait on Today, and shutdown offers them once more.
- What you leave stays as **no record**. The app shows it openly and never guesses.

## The screens

Four tabs sit at the bottom: **Today**, **Week**, **Month** and **Goals**. A **+** button on each one catches a stray thought in one tap.

### Today

**Shows:** two columns side by side, the plan on the left and what happened on the right. Deep hours and plan match sit at the top, and the journal is below.

**You tap:** Start, Running over, Finished early, Write, +, or any gap to fill it.

**Rules:**

- The next block begins by the clock. The right column moves only when you answer.
- **Finished early** offers three things: start the next block now, take a break, or do a small task.
- You can correct any past entry, and the sums update.

### Plan the day

**Shows:** your work hours as an empty strip, with your tasks below. Running totals show deep time, shallow time and minutes without a job.

**You tap:** drag a task onto the strip, type an exact time, or tap **Fill my day**.

**Rules for blocks:**

- Work blocks are 30 minutes or longer, breaks are 10 or longer, and shutdown is 15. Dragging moves in 5-minute steps, and you can type any minute.
- Blocks can’t overlap, and nothing lands after your finish time.
- Minutes without a job are allowed, but the app shows how many are left.
- It warns you above 4 hours of deep work, because Newport puts even experts at about four.

**Fill my day places things in this order:**

1. Fixed items, such as meetings and lunch.
2. The 15-minute shutdown at the end.
3. Deep blocks already booked for today.
4. More deep time if you’re under the day’s share of your weekly target: 90 minutes in the first free stretch, or 60 if that’s all there is.
5. One 30-minute buffer for every 4 hours of work, the first one after the longest deep block.
6. Small tasks, added up and rounded up to 30 minutes. Up to an hour goes in one block after the first deep block. Anything above that goes in a second block before shutdown.
7. A 10-minute break wherever more than 2 hours of work would run without one.
8. Other tasks from your active projects, by due date and then by your own order.

Whatever doesn’t fit stays on the list, and the app says by how much: “1 h 20 min too much for today.”

### Repair the day

**Opens:** when you tap Running over, Still going or Stay on this.

**Rules, in this order:**

1. Fixed items never move.
2. The extra time comes from the next buffer, if it falls before the next fixed item. Blocks in between slide later.
3. If that isn’t enough, breaks shrink to 10 minutes.
4. If it still doesn’t fit, you choose what gives way. The app lists shallow blocks to shorten first (to 30 minutes at least), then shallow tasks to drop, and last a deep block to move to another day.
5. Work never slides past your finish time by itself. **Work later today** is there, and you have to tap it.

Changing the plan never lowers your score. The app keeps the first plan too, only so you can learn from it.

### Shutdown and evening

**Opens:** 15 minutes before your finish time, or whenever you tap it.

**Steps:**

1. Fill any gaps, or leave them.
2. Give each captured note a home: a project, a small task, a date, or delete. **Sort tomorrow** puts the rest in tomorrow’s first small tasks block.
3. Send each unfinished task to tomorrow, another day, the holding list, or drop it.
4. Mark up to three daily habits you chose, each a tick or a number.
5. Look at tomorrow and tap **Fill my day**, or leave it for the morning.
6. Pick one or two things for the evening from your own list. They have no times, and nothing checks on them.
7. Tap **Shutdown complete**. It lights up once every captured note has a home.

### Week

**Shows:** deep hours done against the weekly target, a bar for each day, and time spent on each goal.

**Once a week, a guided review and plan:**

1. **Look:** planned and real deep hours, plan match, and where time leaked.
2. **Why:** two lines in your own words, on what helped and what got in the way.
3. **Clear:** keep, move or drop each unfinished task.
4. **Share out:** the app shows your free hours and asks how many go to each goal.
5. **Place:** it puts those deep blocks at your usual deep time, on the days with the most room. You can move any of them.
6. **Look ahead:** book deep blocks for the new week that has just come into view, four weeks out.

**Rules:** free hours are work hours minus fixed items, lunch and shutdown. The weekly target starts at 1 hour a workday and then repeats last week’s until you change it. There are no streaks, so a missed day resets nothing.

### Month

**Top half, your big goals:** each goal shows milestones done, deep hours this month, and the date you last worked on it. A goal with no time for 14 days gets a small flag.

**Bottom half, the next four weeks:** each week shows its booked deep hours against the target. Tap a week to add a block.

**Rule:** moving a booked block means choosing its new place first, so it can’t quietly disappear. If you must drop one, the app asks you to confirm.

### Goals and projects

**Shows:** the season plan at the top, active projects under it, then the holding list.

**Rules for the season:**

- A season is three calendar months, with two or three goals.
- Each goal has a name, one line on why, and three to seven milestones you tick yourself.
- Every deep block links to a goal, or to “no goal”, which the app also counts.

**Rules for projects:**

- Three can be active, and you can lower that to two.
- To start a fourth, you finish or pause one first. A paused project goes to the top of the holding list, and the app asks what to do with its booked blocks.
- One-off tasks don’t need a project.

## The sums behind the numbers

Every number is a count, a division or a middle value. The examples use the day above: 510 work minutes, 180 of them deep. You were off plan for 10 minutes before you fixed it, and 30 have no record.

- **Deep hours:** all minutes you confirmed on a deep task, without breaks. Deep work outside the plan counts too. *Example: 120 + 60 = 180 minutes, or 3 h.*
- **Today’s deep target:** the deep minutes booked when the day started. Replanning later doesn’t lower it. *Example: 90 + 60 = 150 minutes.*
- **Plan match:** minutes that went as planned ÷ minutes planned. *Example: (510 − 10 − 30) ÷ 510 = 92%.*
- **Deep share:** deep minutes ÷ all deep and shallow minutes. *Example: 180 ÷ 405 = 44%.*
- **No record:** minutes with no answer ÷ work minutes. *Example: 30 ÷ 510 = 6%.*
- **Your time habit:** real time ÷ planned time for each finished task. The app takes the middle value of the last ten in the same project and kind, once you have three. *Example: tasks like this take you 1.4 times the plan, so 60 minutes becomes a suggested 85.*
- **Where time leaks:** the hour of the day with the most “something else” minutes over the last 14 days, once you have five logged days.

### Fine print for plan match

- Each minute is compared with the plan as it stood at that minute. Fixing the plan is free, and rewriting the past does nothing.
- Time with no record counts as not matched, so a thin log never looks like a good day.
- Buffers you didn’t use are left out.
- In a small tasks block, any job on its list counts as on plan.
- Working through a planned break counts as off plan, because rest is part of the plan.

### What makes a good day

| Label | Deep hours | Plan match |
| --- | --- | --- |
| Great day | Target met | 70% or more |
| Good day | Target met | Under 70% |
| Fair day | Half the target or more | 70% or more |

Any other day shows its numbers with no label. So does a day with no deep work booked. The 70% line is my starting guess, and two weeks of real use should tune it.

## When the day doesn’t go to plan

| What happens | What the app does |
| --- | --- |
| A block runs over | You tap Still going, and the repair rules move the rest. |
| You ignore the end of a block | The screen shrinks to the dot after 60 seconds. The next block begins by the clock, and the time stays unanswered until you fill it. |
| You miss several check-ins | One card covers the whole gap. Past 2 hours, it also offers “fill in later”. |
| Nothing is planned | Check-ins still run and ask “What are you on?” with your task list. Deep hours count, and plan match shows “no plan”, not 0%. |
| You didn’t plan last night | At the start of work the app offers **Fill my day** once. Skip it and the day runs without a plan. |
| You skip shutdown | Questions stop 60 minutes after your finish time. The next morning begins with a short tidy of what was left open. |
| You skip the weekly review | It’s offered once more the next morning. Blocks you booked earlier still stand. |
| You work past midnight | A day runs until 4 AM, so late work counts for the day it began. A block still running at 4 AM stays with that day too. |
| It’s a day off | No questions, unless you switch on **Work today**. |
| The phone restarts | Plans and running blocks are saved by clock time, so they carry on correctly. The app sets its timers again, and the time it was off shows as a gap. |
| The phone stops the app | On its next start, the app shows the hours it was stopped and opens the setting that prevents it. |
| The clock or time zone changes | Past entries keep their real moment. Coming timers are set again for the new time. |
| An app hides the floating screen | Banking apps are allowed to do this. The question comes as a normal notification with the same three buttons. |
| You switch the permission off | The app falls back to notifications and says so on Today. |

## What the app keeps, and where

Everything lives in one database file on your phone. The first version uses the internet only to check for a new version of itself.

**It keeps:**

- **Goals, projects and tasks:** names, milestones, deep or shallow, time estimates and what’s done.
- **Plans:** the first plan of each day and every repair after it, with the time of each change.
- **The log:** when each stretch began and ended, the task, and whether you confirmed it.
- **Journal lines and captured notes.**
- **Check-ins:** when each was due, when it showed and when you answered. This tells us whether your phone is delaying them.
- **Daily habits, evening list and settings.**

**It never sees:** which apps you open, what’s on your screen, your messages, your contacts or your location. It only checks whether a call is on.

**Size:** about 3 MB a year, if a day holds around 40 entries. That’s my estimate.

**Backups:**

- Once a week the app saves a copy to a folder you choose, and **Save a copy now** does it at once. A copy can be opened on a new phone.
- Android can also back up apps to your Google account, [up to 25 MB each](https://developer.android.com/identity/data/autobackup?hl=en). I couldn’t confirm that it restores an app installed from a file, so the weekly copy is the one to rely on.
- **A note for each day:** the app can save each day’s plan, log and journal as a plain text file that Obsidian opens. This is my suggestion, since you already keep project notes there.

## Phone permissions and setup

Android 15 allows the floating screen, but you have to switch on several settings by hand. The app walks you through them one at a time. Each step says why it’s needed, has a button that opens the right page where Android allows one, and turns green when the app can see it’s done.

1. **Install from a file:** Android asks you to allow installs from your browser or file app.
2. **Allow restricted settings:** Android 15 [blocks “Display over other apps”](https://androidauthority.com/android-15-restricted-settings-sideloading-3481098) for apps installed from a file. Open the app’s info page, tap the three dots, then [Allow restricted settings](https://intercom.help/deploygate/en/articles/10319085-what-should-i-do-when-allow-display-over-other-apps-is-disabled-for-android-15-devices).
3. **Display over other apps:** this is what lets the dot and the check-in screen appear.
4. **Notifications:** for the backup questions, and for the small notice that shows the current block all day.
5. **Xiaomi’s extra permissions:** on a Redmi 13C they’re under Settings, Privacy protection, [Other permissions](https://www.mi.com/global/support/faq/details/KA-497759/). Allow “Display pop-up windows” and “Open new windows while running in the background”.
6. **Xiaomi’s battery limits:** set the app’s battery to [No restrictions, allow Background autostart, and turn off “Pause app activity”](https://drivequant.com/hubfs/Tuto%20Smartphones%20-%20EN/Xiaomi/Xiaomi%20-%20HyperOS%202.0%20-%20EN.pdf). Then [lock the app in the recent apps view](https://dontkillmyapp.com/xiaomi).

**The last step is a real test.** The app asks a question in 2 minutes while you lock the phone, then unlock it. Xiaomi offers [no official way](https://dontkillmyapp.com/xiaomi) for an app to read some of these settings, so seeing it work is the only proof.

After that, setup asks for your workdays, start and finish times, usual deep time, and review day.

### How the timing works

- **Exact timers:** Android has a permission for exact alarms that is [granted automatically](https://developer.android.com/training/scheduling/alarms), so you’d have one step fewer. Google Play limits it to certain kinds of app. That matters only if the app goes on Play one day.
- **While the phone sleeps:** these timers can fire [once every nine minutes at most](https://developer.android.com/training/monitoring-device-state/doze-standby), which is plenty for a 30-minute check-in.
- **During work hours:** a small permanent notice keeps the app alive and shows the current block and the minutes left. Android calls this a foreground service, and the [kind this app would use](https://developer.android.com/develop/background-work/services/fgs/service-types) has no daily time limit listed.
- **After a restart:** Android [clears all timers](https://developer.android.com/training/scheduling/alarms), so the app sets them again when the phone starts.
- **After a Force stop:** Android 15 [keeps the app off](https://developer.android.com/about/versions/15/behavior-changes-all?hl=en) until you open it yourself.

### What only your phone can show

- Whether Xiaomi’s system leaves the app running for a full workday.
- Whether the card appears on the first unlock, every time.
- Whether the floating screen returns after a restart without you opening the app.
- Which of your apps hide it.
- Whether these menus have the same names on your version.

### One rule to watch

Google is starting to require that apps installed from a file come from a [registered developer](https://developer.android.com/developer-verification). It began in four countries in September 2026 and expands worldwide in “2027 and beyond”. I found no date for Pakistan. A free account for hobbyists covers up to 50 devices with no government ID. You’d open it yourself when the time comes, so nothing is needed now.

## How to build it

I suggest Kotlin with Compose Multiplatform. The floating screen and the timers have to be written in Android’s own language anyway, and the same code can later run on Windows.

**Why it fits:**

- The dot, the check-in, the screens and the rules share one language and one set of code.
- JetBrains lists both [Android and desktop as stable](https://kotlinlang.org/docs/multiplatform/_llms/supported-platforms.txt).
- The rules sit apart from the screens, so tests can check midnight, overruns and restarts without a phone.

**Why not Tauri 2:**

- Tauri draws its screens as a web page. The dot and the check-in must work while that page is closed, so they’d be [a separate Kotlin part](https://v2.tauri.app/develop/plugins/develop-mobile/) next to it. The heart of the app would be split in two.
- I found one ready-made background add-on, by a single author. The [version I read](https://docs.rs/crate/tauri-plugin-background-service/0.5.3) uses a kind of service that Android 15 stops after 6 hours a day, which is shorter than a workday.
- Tauri would still do the job.

**What Kotlin costs you:** the Windows download will be larger because it carries its own Java.

**On Windows later:** borderless and see-through windows [are supported](https://kotlinlang.org/docs/multiplatform/compose-desktop-top-level-windows-management.html). I haven’t confirmed how well one stays above every other app, so that gets its own small test. Phone and PC will also need a way to share data, which we’d choose then.

**Your part stays small:** I do the GitHub work and the builds. You install, try and tell me what felt wrong.

## Where all 40 techniques land

The numbers match [the analysis](https://claude.ai/artifact/KC2Qx2xzQsvve1YDwiLwyn). Thirteen are in version 1, and the other 27 each have a place.

### Version 1: plan, log, repair, review (13)

**The core you chose:** time blocks (1), repairing the plan (2), shutdown (5), deep hours (6), the weekly plan and review (9, 10), the season plan (14) and the project limit (16). The journal joins them, and it isn’t one of the 40.

**Needed to make those work:** batching small tasks (3), a fixed finish time (4), deep blocks booked four weeks ahead (13), a light evening plan (35), and one deep or shallow tap in place of the depth score Newport dropped (27).

### Version 2: better deep work (12)

- **7, one main project a day:** asked first, with a warning when deep blocks belong to more than one.
- **11, a template week:** protected times and day themes that each new week starts from.
- **12, a shallow work budget:** a weekly share, with a warning before you pass it.
- **15, a natural pace:** bigger estimates and a “quiet week” switch.
- **18, your deep work style:** sets where deep blocks go by default.
- **19, a starting ritual:** a short checklist before a deep block.
- **22, race the clock:** a shorter countdown for one deep task a week.
- **23, clear your head:** a gap added after meetings, and a count of switches.
- **24, stretch your skill:** a 1 to 5 focus rating after deep blocks.
- **25, decide what “done” means:** one line on each project, shown when a block ends.
- **38, stop completely:** the weekly target rises only after good weeks.
- **39, good breaks:** a list of breaks that don’t break focus, and real against planned length.

### Version 3: focus and distraction (8)

- **28, schedule the internet:** internet blocks and a “next online at” clock.
- **29, think while you walk:** a problem, a timer and one line at the end.
- **30, train your memory:** the card game.
- **31, test your focus:** timers for reading and thinking, with a monthly chart.
- **32, keep only useful tools:** a rating for each app, added up.
- **33, the 30-day break:** a counter, then the questions.
- **34, keep the phone away:** a reminder at home, and longer gaps between check-ins if you want them.
- **40, time alone:** a weekly slot and a tick.

### Version 4: the longer view (7)

- **8, the Two Plus Five page:** a card for overloaded weeks.
- **17, the life you’re aiming at:** a page shown at each season’s plan.
- **20, a big gesture:** suggested when a goal has stalled.
- **21, work together, then alone:** a pair of linked blocks.
- **26, think on paper:** a deep block with his steps as a checklist.
- **36, be harder to reach:** reply templates and message times.
- **37, say no with numbers:** “no free deep hours until this date”.

## Build order

The first step is a tiny test app, because everything depends on your Redmi letting the floating screen through.

### Step 1: the floating screen test

It has the setup steps, the dot, one card with three buttons, and a timer you can set to 2 or 30 minutes. It notes when each question was due and when it showed.

**You try it:**

1. Over WhatsApp, YouTube and your browser.
2. With the screen off for 35 minutes.
3. During a call.
4. After swiping the app away from recent apps.
5. After a restart, without opening the app.
6. Through one full workday at 30 minutes.

**It passes if** no question is missed in that full day, and each one shows within a minute of its time or on your next unlock. If it fails, we try stronger alarms and notifications before anything else gets built.

### Steps 2 to 7: version 1

- **2, the daily loop:** a task list, a plan made by hand, the check-in, the dot, the block end and the journal. You can use it from here.
- **3, repair:** buffers, Running over, Finished early and Fill my day.
- **4, the close:** shutdown, the evening list, deep hours, plan match and the day’s label.
- **5, goals:** the season plan, projects, the limit of three and the holding list.
- **6, the longer view:** the week and month screens.
- **7, finishing:** backups, daily notes and a smoother setup.

The look and the animations are planned separately and join from step 2.

### After version 1

1. Use it for two weeks, then tune the numbers.
2. Bring it to your PC.
3. Add versions 2, 3 and 4, one at a time.

## What you may want to change

I picked a default for each of these. None of them holds up the test in step 1.

1. **When check-ins come:** 30 minutes after your last answer. The other way is every half hour by the clock, even if you’ve just written something.
2. **How long the dot stays:** until you tap it or the block ends. It could also fade after 5 minutes.
3. **Sounds:** one vibration for a check-in, and a soft sound only when a block ends.
4. **The good day line:** 70% plan match, and a first target of 1 deep hour a workday.
5. **When a day ends:** 4 AM, so late work counts for the day it began.
6. **Minutes without a job:** allowed and counted. A stricter app would refuse to start the day.
7. **Obsidian:** one note a day, saved to a folder you choose.
8. **The app’s name:** it needs one before step 2.

## Sources, and what I couldn’t check

**Read on 28 December 2026:**

- **Techniques:** [the analysis Doc](https://claude.ai/artifact/KC2Qx2xzQsvve1YDwiLwyn), which lists its own sources.
- **Android:** [what Android 15 changed for every app](https://developer.android.com/about/versions/15/behavior-changes-all?hl=en), [and for new apps](https://developer.android.com/about/versions/15/behavior-changes-15?hl=en), [alarms](https://developer.android.com/training/scheduling/alarms), [sleep mode](https://developer.android.com/training/monitoring-device-state/doze-standby), [background services](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start), [service types](https://developer.android.com/develop/background-work/services/fgs/service-types), [apps that hide floating screens](https://developer.android.com/security/fraud-prevention/activities?hl=en), [backups](https://developer.android.com/identity/data/autobackup?hl=en) and [developer registration](https://developer.android.com/developer-verification).
- **Your phone:** [Xiaomi’s page for the Redmi 13C](https://www.mi.com/global/support/faq/details/KA-497759/), [Don’t Kill My App](https://dontkillmyapp.com/xiaomi) and [DriveQuant’s HyperOS 2 guide](https://drivequant.com/hubfs/Tuto%20Smartphones%20-%20EN/Xiaomi/Xiaomi%20-%20HyperOS%202.0%20-%20EN.pdf).
- **Building:** [Kotlin’s supported platforms](https://kotlinlang.org/docs/multiplatform/_llms/supported-platforms.txt), [desktop windows](https://kotlinlang.org/docs/multiplatform/compose-desktop-top-level-windows-management.html), [Tauri’s phone add-ons](https://v2.tauri.app/develop/plugins/develop-mobile/) and [one background add-on](https://docs.rs/crate/tauri-plugin-background-service/0.5.3).

**Not checked:**

- Nothing here has run on your Redmi yet.
- That a floating screen can’t show over the lock screen is general Android knowledge. I couldn’t open the page that states it.
- Don’t Kill My App covers Xiaomi’s older system, so its menu names may differ on yours.
