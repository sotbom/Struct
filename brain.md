# Brain: deep work app

Every decision about the app, newest state first. "Yours" means you said it. "Suggested" means Claude proposed it and you haven't confirmed it yet. Working title only, since the app has no name yet.

Last updated: 30 December 2026, 21:40 PKT

## What we are building

A phone app that runs Cal Newport's deep work techniques and tracks how the day really went against the plan. It pairs time blocking with interstitial journaling (a short note each time you switch tasks).

## Where things stand

| Stage | State |
| --- | --- |
| 1. Analyze the techniques | Done: 40 techniques |
| 2. Plan the features | Written, waits for your read |
| 2b. Design the look and motion | Version 14 joins the work of all eleven agents, version 15 adds two fixes to Salah timing, and version 16 fixes a closed box that stayed over other screens. You tried it on your phone on 30 December, and version 17 brings the real date and time (86) and only general tasks (88). You said the day and time are right |
| 2c. Routines and Salah times | Planned and settled (67 to 75, 79 to 83), and in the prototype since version 14 |
| 3. Build | The first test app for your phone is ready to try (77) and updates itself (85): [0.1.19](https://github.com/sotbom/struct/releases/tag/test-0.1.19), with version 17 of the design. After using it you asked for a new bubble (91 to 98), which is being built now. The finished app comes later |

## Decisions

| No. | Date | Decision | Whose |
| --- | --- | --- | --- |
| 1 | 28 Dec 2026 | No AI in the app. Everything runs on rules, timers and sums. | Yours |
| 2 | 28 Dec 2026 | Cover everything in Deep Work, plus Newport's newer techniques where they work better. | Yours |
| 3 | 28 Dec 2026 | A floating screen asks what you were doing every 30 minutes. (Replaced by 94.) | Yours |
| 4 | 28 Dec 2026 | Order of work: analysis, then features, then building. | Yours |
| 5 | 28 Dec 2026 | Deep blocks stay silent until they end. | Yours |
| 6 | 28 Dec 2026 | A small dot appears with three options: on it, something else, on a break. (The options stay, but they open only on your tap, see 94.) | Yours |
| 7 | 28 Dec 2026 | "Something else" opens the tasks already listed, or lets you add a new one. | Yours |
| 8 | 28 Dec 2026 | Work hours are planned by the minute, with a light plan for the evening. | Suggested, you agreed |
| 9 | 28 Dec 2026 | The first version holds the eight core techniques. The rest come later. | Suggested, you agreed |
| 10 | 28 Dec 2026 | A good day is judged by deep hours first, then how closely you followed the plan. | Suggested, you agreed |
| 11 | 28 Dec 2026 | The month screen shows progress on big goals and deep blocks booked four weeks ahead. | Suggested, you agreed |
| 12 | 28 Dec 2026 | Phone first, then the PC. | Suggested, you agreed |
| 13 | 28 Dec 2026 | The design is minimalist yet interactive, with lots of cool animations and fluidity. | Yours |
| 14 | 28 Dec 2026 | This file records every decision. | Yours |
| 15 | 28 Dec 2026 | The project gets its own repo to keep versions. You create it. | Yours |
| 16 | 28 Dec 2026 | The app is calmer and simpler than the first prototype. More tabs, or tabs within tabs, are fine as long as everything is clear. | Yours |
| 17 | 28 Dec 2026 | A guided tutorial teaches the app, so a new user understands it properly. | Yours |
| 18 | 28 Dec 2026 | Each task has its own color, and deep work looks different from shallow work. | Yours |
| 19 | 28 Dec 2026 | Planning a day looks like a lined notebook page: 24 rows, one for each hour, each split into two 30-minute halves. (The halves are replaced by 25.) | Yours |
| 20 | 28 Dec 2026 | You glide a finger down the page to make a time box of at least 30 minutes. A day can hold many. | Yours |
| 21 | 28 Dec 2026 | A fast glide picks whole hours. Slowing or stopping makes that row grow, so you can pick a 30-minute half. Gliding on moves to the next hour. (Replaced by 24 and 25.) | Yours |
| 22 | 28 Dec 2026 | The hour labels on the left are drawn to the finger and form a bell curve that follows it. | Yours |
| 23 | 28 Dec 2026 | Each box then gets its task and a deep or shallow mark, and that step is interactive too. | Yours |
| 24 | 29 Dec 2026 | A fast glide always picks whole hours. | Yours |
| 25 | 29 Dec 2026 | Tap and hold makes the hour grow into four quarters. Holding on a quarter splits it into three 5-minute steps. | Yours |
| 26 | 29 Dec 2026 | Letting go sets the start. Gliding again then lengthens the box 30 minutes at a time, as far as you want. | Yours |
| 27 | 29 Dec 2026 | A box can start at any time, not only on the hour or half past, but its length always goes in steps of 30 minutes. | Yours |
| 28 | 29 Dec 2026 | When another task is in the way, the pointer stops with the box at the last available time, and the phone gives haptic feedback. | Yours |
| 29 | 29 Dec 2026 | The pause for hold and glide feels just right, so its timing stays. | Yours |
| 30 | 29 Dec 2026 | A held hour opens into four colored quarter blocks in slightly different shades. Holding one makes it a little larger and opens three 5-minute blocks to its right, in shades of that quarter. Glide right to pick one, or left to change the quarter. | Yours |
| 31 | 29 Dec 2026 | Blocks on the right move away from the bell curve like magnets, further where the curve is higher. They never touch it, and they flow back once it passes. | Yours |
| 32 | 29 Dec 2026 | The plan page scrolls normally, with bigger hour rows. A double tap turns on glide scheduling, and normal scrolling returns once a box is assigned. | Yours |
| 33 | 29 Dec 2026 | A master view shows the whole day as one sheet. | Yours |
| 34 | 29 Dec 2026 | Week and month planning work in a similar way. Everything should be glanceable and glideable on a phone. | Yours |
| 35 | 29 Dec 2026 | The quarter and 5-minute blocks move with the bell curve, just like the time boxes, even while planning. | Yours |
| 36 | 29 Dec 2026 | The quarter blocks are narrower, so the 5-minute blocks sit further left and your thumb doesn't hide the one you're choosing. | Yours |
| 37 | 29 Dec 2026 | The black box is see-through and shows only the length, like "1hr 30min". | Yours |
| 38 | 29 Dec 2026 | The start and end times show in orange-red on the hour column. While you glide, the end time follows the peak of the bell curve. | Yours |
| 39 | 29 Dec 2026 | Both times stay on the hour column after a block is placed, so you can see exactly when each task starts and stops. | Yours |
| 40 | 29 Dec 2026 | A double tap that goes straight into a glide works as before. If you let go without gliding, a small notice says that gliding now adds a time block and the page doesn't scroll. (The first part is replaced by 47.) | Yours |
| 41 | 29 Dec 2026 | The whole app's UI gets redesigned one screen at a time, with more creative and interactive design. | Yours |
| 42 | 29 Dec 2026 | It reads like Google Calendar with tasks, but you add tasks by gliding, as on the day page. | Yours |
| 43 | 29 Dec 2026 | The app is privacy first. | Yours |
| 44 | 29 Dec 2026 | One app to schedule the day, week and month, support deep work and track progress. | Yours |
| 45 | 29 Dec 2026 | You can see trends and your progress over time, as an active feedback loop that builds discipline. | Yours |
| 46 | 29 Dec 2026 | Moving a schedule to Google Calendar or another calendar comes in the future, not now. | Yours |
| 47 | 29 Dec 2026 | A double tap only switches the page from scroll to plan. The second tap never starts a box. The next touch glides. | Yours |
| 48 | 29 Dec 2026 | You can change your mind: there is an obvious way to cancel or remove a block you began. | Yours |
| 49 | 29 Dec 2026 | If your finger slips into the next hour, going back to the first hour and holding briefly opens the quarters and 5-minute blocks again. | Yours |
| 50 | 29 Dec 2026 | A slight glide right selects the 5-minute blocks, and a slight glide left goes back to the quarters. | Yours |
| 51 | 29 Dec 2026 | You can add events to the calendar, like Eid, New Year, Muharram and Bakra Eid, and national and international holidays like Labour Day and Defence Day. | Yours |
| 52 | 29 Dec 2026 | The Month section can show a full year. | Yours |
| 53 | 29 Dec 2026 | Later: to-dos or reminders that appear in free time, breaks and buffers. Urgent against important puts them in four quadrants, which decide whether they may also appear over shallow work or only in breaks. | Yours |
| 54 | 29 Dec 2026 | To-dos get a proper checklist, for general to-dos and ones tied to a task. | Yours |
| 55 | 29 Dec 2026 | The Month screen uses goal threads: each goal is a colored thread you draw across mornings to book deep work, and a long gap hangs loose. (Now optional, see 62.) | Suggested, you agreed |
| 56 | 29 Dec 2026 | In Month, days that have passed are moons that fill with their deep hours, full when the target is met. Days to come carry the threads. The year view shows the moons too. (Dropped, see 63.) | Suggested, you agreed |
| 57 | 29 Dec 2026 | Every transition in the app is fluid: things morph into one another and nothing jumps. The standard is what an Apple engineer would do. | Yours |
| 58 | 29 Dec 2026 | The bold outline morphs from block to block, and the change between quarters and 5-minute blocks is fluid. | Yours |
| 59 | 29 Dec 2026 | After the double tap, an hour gets a quick, fluid pop as your finger takes charge of it. | Yours |
| 60 | 29 Dec 2026 | While you choose a quarter or a 5-minute block, the bell curve sits at that block's real time on the hour column, not at your thumb. | Yours |
| 61 | 29 Dec 2026 | Month shows blocks in the style of Google Calendar, just like the Week tab, which works much better. | Yours |
| 62 | 29 Dec 2026 | The goal threads stay, but only as an option. | Yours |
| 63 | 29 Dec 2026 | The moons are removed completely. (From Month only: the year view keeps them, see 64.) | Yours |
| 64 | 29 Dec 2026 | The year view keeps its moons, for deep work only: a full dark moon is a day that reached its deep work goal, and a pale grey one had only shallow work or none. | Yours |
| 65 | 29 Dec 2026 | In the year view, planned days, unplanned days and days with deep work all look different. Unplanned days are grey dots. | Yours |
| 66 | 29 Dec 2026 | An Analytics tab shows your deep work in numbers: today against yesterday, this week against last week, this month against the previous month, and personal deep work reports. | Yours |
| 67 | 29 Dec 2026 | Now and Journal come next, designed together with the to-dos. | Yours |
| 68 | 29 Dec 2026 | The app suggests ready routines (templates), so people don't start from an empty day. | Yours |
| 69 | 29 Dec 2026 | For Muslims, the day can be shaped by Salah: work sessions sit between the prayers, and the laptop closes at every adhaan for wudu, the mosque and the congregation. | Yours |
| 70 | 29 Dec 2026 | The Salah day: Fajr, Quran and morning dhikr, then deep work until Zuhr with at most one break for breakfast. Work again until Asr, with lunch right after Zuhr or just before Asr. Asr to Maghrib is for yourself, reading or exercise. After Maghrib come evening dhikr, then family, lectures, hobbies or side projects. | Yours |
| 71 | 29 Dec 2026 | After Esha: dinner and a full hour for family, then 30 minutes to an hour to look at today and plan tomorrow, then sleep. Daytime is for work, and night is for you and your family. | Yours |
| 72 | 29 Dec 2026 | The app asks a few questions first: employed, self-employed (freelancer) or business owner, remote or on site, and how long the commute is one way. The answers pick the routine. | Yours |
| 73 | 29 Dec 2026 | It asks whether you are nocturnal, and suggests a deep work routine for night owls. | Yours |
| 74 | 29 Dec 2026 | Techniques fit the person. Limits on checking email suit an office employee, but not someone who works remotely with clients. | Yours |
| 75 | 29 Dec 2026 | The Salah schedule is only for those who want it. Others may not need it. | Yours |
| 76 | 29 Dec 2026 | The project continues in your GitHub repo, named struct. (Public since 78.) | Yours |
| 77 | 29 Dec 2026 | A test app for your phone is built through GitHub Actions and put in a pre-release. | Yours |
| 78 | 29 Dec 2026 | The struct repo is public. No keys and no client details go in it. | Yours, the second part suggested |
| 79 | 29 Dec 2026 | On short summer nights, dinner moves before Isha and a rest comes after Zuhr. | Suggested, you agreed |
| 80 | 29 Dec 2026 | A new routine books two deep sessions, but at first only the first one counts toward the day's target. | Suggested, you agreed |
| 81 | 29 Dec 2026 | Freelancers get two blocks a day for client messages, with no rule against looking in between. | Suggested, you agreed |
| 82 | 29 Dec 2026 | The app keeps no record or score of prayers. | Suggested, you agreed |
| 83 | 29 Dec 2026 | The first version has the first questions, the six routines, daily Salah and Fridays. Ramadan, travel and far-north places come right after. | Suggested, you agreed |
| 84 | 29 Dec 2026 | One agent works on each feature in parallel, and one only on motion and fluidity. They look at real pictures of their work. | Yours |
| 85 | 29 Dec 2026 | New releases reach the installed app by themselves, with no download from GitHub by hand. They come straight from struct's public releases on GitHub. | Yours |
| 86 | 30 Dec 2026 | The app goes by the phone's own clock and date, not a sample day. | Yours |
| 87 | 30 Dec 2026 | The test app doesn't save your boxes on the phone yet. | Yours |
| 88 | 30 Dec 2026 | The app starts with only general tasks: Small tasks, Read a hard book, Break, and Lunch by day or Dinner by night. Everything else people add themselves, so the sample work tasks go. | Yours |
| 89 | 30 Dec 2026 | A box that starts before 17:00 offers Lunch, and one from 17:00 on offers Dinner. | Suggested |
| 90 | 30 Dec 2026 | With Salah on, the app's day turns at Fajr, not at midnight. | Yours |
| 91 | 30 Dec 2026 | You can always tell which task is running now, which one has ended and which is about to start. | Yours |
| 92 | 30 Dec 2026 | When a new task begins, the bubble opens into a rounded cylinder at the top of the screen. It tells the time allocated for the block and starts the countdown. | Yours |
| 93 | 30 Dec 2026 | Swiping the cylinder away moves the task and its countdown to the notification panel, where they stay. | Yours |
| 94 | 30 Dec 2026 | The dot no longer appears every 30 minutes. The same options open when you tap the cylinder or the running task's notification. | Yours |
| 95 | 30 Dec 2026 | At the adhaan the bubble comes back and tells you to close your laptop and make wudu and get ready. | Yours |
| 96 | 30 Dec 2026 | During Salah the bubble shows the name of the Salah. | Yours |
| 97 | 30 Dec 2026 | The phone is put on silent during Salah. | Yours |
| 98 | 30 Dec 2026 | "Something else" on the bubble shows no sample tasks. | Yours |

## The eight core techniques in the first version

1. Time blocks for the day
2. Repairing the plan without guilt
3. A log between tasks (the journal)
4. The shutdown routine
5. A deep hours scoreboard
6. The weekly plan and review
7. A limit on active projects
8. The season plan

## Not settled yet

- Salah times. Suggested: the routine moves with the prayer times through the year, the times are worked out on the phone from a city you pick, and you can set your own mosque's times.
- The Week screen. Suggested: seven days hang from one line that sinks as a day fills. A dashed line marks a full day, set at 7 hours. You carry a block to another day by holding it.
- Small choices in Now, To-dos and Journal. Suggested:
  - Now, To-dos and Journal, ready to try. To-dos is a small tab under Today, with the groups Do first, Do next, Fit in and If there's time.
  - Only Do first may show during shallow work, and each group can be changed. Deep work shows none, except the steps of the task you're on.
  - Stopping a box keeps the part you did, and the rest moves to later, even if it's under 30 minutes. A fixed stop may interrupt deep work and offers 5 more minutes, but not for an adhaan.
- Small choices in Month. Suggested:
  - Threads are off by default, with a switch in the menu. Each workday a thread crosses books 90 minutes.
  - In the year view, a planned day is an orange-red dot, and a past day with some deep work is a partly filled moon.
  - For 2027, Eid al-Fitr is expected on 10 March and Bakra Eid on 17 May. Sources differ by a day.
- Events. Suggested: ready-made sets you switch on (Pakistan's holidays, Islamic dates, international days), built into the app. Moon-based dates are marked as expected and can be moved a day.
- To-dos. Suggested: only urgent and important ones may appear during shallow work, the rest wait for breaks and buffers, and deep work is never interrupted. Designed together with Now.
- Small choices in Analytics. Suggested:
  - Five tabs: Today, Week, Month, Analytics and Goals.
  - A running day, week or month is compared with the same part of the previous one. The percent is left out when the earlier number is zero or tiny.
  - Weekly and monthly reports show the total against the target, best hours, time per goal and one change to try.
  - Doing less than before is stated plainly, with no red.
- The day's deep work goal, for a full moon in the year view. Suggested: a fifth of the weekly target.
- The weekly deep hours target. The prototype shows 12 hours as a sample, while the feature plan starts at 1 hour a workday.
- What privacy first means in practice. Suggested: no account, and the schedule stays on the phone. How the phone and PC would share it privately is still open.
- The app's name. Suggested: Struct in the test app, after your repo.
- The tool used to build it. Suggested: Kotlin with Compose Multiplatform instead of Tauri 2, because the floating screen and timers need Android's own code anyway.
- Defaults suggested in the feature plan, yours to change:
  - A soft sound only when a block ends. (The three defaults about the 30-minute check-in are gone with 94.)
  - A great day needs the deep hours target and at least 70% plan match. The first target is 1 deep hour a workday.
  - A day ends at 4 AM, so late work counts for the day it began.
  - Minutes without a job are allowed, and counted.
  - One Obsidian note a day, saved to a folder you choose.
- The look and motion. Suggested in the current prototype, which follows decisions 16 to 65:
  - Deep boxes are solid and shallow ones are outlines. Pull a new box down for deep, leave it up for shallow.
  - All 24 lines fit on the screen, so gliding never scrolls. (Replaced by 32 and 33.)
  - Slowing down in the middle of a glide opens nothing. Only a hold does. This is Claude's reading of decisions 24 and 25.
  - The hold opens quarters after 0.45 seconds, and 5-minute steps after 0.6 more. (Timing confirmed by 29.)
  - While you glide, a strip at the bottom says "Let go here to cancel". After you lift, there is a Remove button. After a cancel, you stay in planning.
  - A single tap while planning makes nothing.
  - Resting in the first hour of a glide opens the quarters. In Week, that only happens after a slip.
  - A hold without the double tap makes no box, but on a box it picks it up to move it.
  - The "Starts at" label always sits above your thumb.
  - To pick 5 minutes, glide right past the blocks, then up or down. If you hold on the left half of the page, they open above your thumb instead.
  - The notice stays beside the tapped line until you glide or press Back to scrolling. The page has a light orange-red tint while gliding is on.
  - The 5-minute blocks sit beside their quarter where your thumb leaves room, and above your thumb where it doesn't.
  - A glide near the edge of the screen rolls the page on.
  - The whole-day sheet opens with a button or a pinch. On the week and month sheets, gliding looks and tapping a day opens it for planning.
  - With no second glide, the box waits at 30 minutes with Keep and Cancel. Holding again picks another start.
  - A box's length stops at the last full 30 minutes before the next task or midnight. With under 30 minutes free, no box is made and the app says why.
  - Next to a box that ends or starts at an odd time, a whole-hour glide starts at that box's end, or stops at the last full 30 minutes before it.
  - At a blocked edge: one short buzz that doesn't repeat, a small nudge from the task in the way, and the pointer follows again once you slide back.
  - Where a start or end time comes close to a plain hour label, the plain hour fades. Blocks that meet share one time.
  - The whole-day sheet shows the times too. Where it's crowded, some keep only a small mark.
  - The current time has the word "Now", since orange-red also marks start and end times.
  - Eight task colors. Coral is kept for "now", for your finger and for start and end times.
  - The same four tabs, each with two or three small tabs inside, and a ? on every screen.
  - The guide has eleven steps, with Show me and Skip.
- Short breaks. Boxes go in steps of 30 minutes, but the feature plan has 10-minute breaks and lets you type exact minutes.
- Whether the floating screen works reliably on a Redmi 13C. A tiny test app comes first in the build.

- Small choices by the agents in version 14, listed in full in the look and motion Doc. Suggested:
  - The guide is 5 steps, and 12 short lessons come when you first meet a screen.
  - Prayers stay out of the Journal, and Next week books at most two deep sessions a day.
  - Before dinner moves on short summer nights, the app asks once.
- Small choices in version 15. Suggested:
  - Without your mosque's time, the Jumu'ah congregation stands 40 minutes after Zuhr begins.
  - From the adhaan until you tap I'm back, no check-in, dot, break card or to-do comes up.
  - On Fridays, the At home routine shortens its summer rest when Asr comes early.
  - In the Night owl routine with fixed hours, the deep session moves to where an hour is free.
- Small choices in version 17. Suggested:
  - Dinner is offered from 17:00 through the night, until 4:00.
  - Without Salah the day turns at midnight, and for a night owl at their waking hour. With Salah on, see 90.
  - Goals, projects and habits start empty. Fill my day and Close the day use only what you added.
  - The sample stays only in the menu's examples, the lessons and Look around first.
  - Eid and other moon dates are forecasts for 2027 and 2028. Later years show none.

## Documents

- [Cal Newport's techniques, and how an app could run them](https://claude.ai/artifact/KC2Qx2xzQsvve1YDwiLwyn)
- [Deep work app: the feature plan](https://claude.ai/artifact/1kxv7PcoYpL5X9H6eMzQNp)
- [Deep work app prototype](https://claude.ai/artifact/RbTC3pMVvbmVWAUPShcjCM)
- [Deep work app: look and motion](https://claude.ai/artifact/S46dGmSUZsq4bfEKhHVTLj)
- [Deep work app: routines and Salah times](https://claude.ai/artifact/8sra9Y2kw8wf2Ay66qWiwR)
