# Nail instructor study guide

A study guide for the North Carolina nail technology (manicurist) instructor exam: the written test and the practical.

It works in this order: **learn** a topic, **say it back**, pass its **topic quiz**, and only then open the **full practice test**.

## What is inside

- 45 short lessons in 12 topics. 38 follow the official outline line by line, and 7 more come from the exam's reading list.
- 322 original practice questions with explanations, plus 8 on North Carolina rules. Missed questions come back on a schedule.
- A full practice test: 85 questions, 90 minutes, weighted like the real one.
- A finished practical: lecture plan, demonstration plan and both scripts, with notes on why each part earns points.
- A builder that scores your own plans for completeness and says what is missing and why.
- A rehearsal timer with the real stages, a delivery check and a packing list.
- A page on what the exam covers, how sure we are and what could not be confirmed.

## How to open it

Open **https://dennisazor.github.io/nc-nail-instructor-study/** on a phone or computer. No sign-in.

**Put it on a home screen**

- iPhone: open the address in Safari, tap Share, then Add to Home Screen.
- Android: open the address in Chrome, tap the menu, then Add to Home screen.

After that, always open it from the icon. A phone can keep the icon's progress apart from the browser's.

## Saving

Progress, scores and lesson plans are saved on the device, never sent anywhere. Phones can clear that storage, so make a backup once a week under **The exam > Saving and backup**. The same page brings a backup in on another device.

## How to change it

Everything on screen comes from `data/`. Plain text, one lesson or question at a time.

| File | What it holds |
| --- | --- |
| `data/lessons.js` | The 38 outline lessons and the North Carolina rules |
| `data/path.js` | The learning order, seven extra lessons and the say-it-back prompts |
| `data/questions.js`, `data/more-questions.js` | Practice questions. Add new ones at the end of a lesson's group so saved scores stay matched |
| `data/practical.js` | The practical: stages, scored lines, worked example, scripts |
| `data/exam.js` | Exam facts and what could not be confirmed |
| `data/sources.js` | Every source, by type |
| `js/scorer.js` | The rules behind the completeness score |

Checks: `node tests/check-data.js`, `node tests/scorer.test.js`, and `npm install --no-save jsdom && node tests/app.test.js`.

## Good to know

- Facts were checked on December 22, 2026. Read Prov's current bulletin again before the test.
- The questions are original. They are not real exam questions.
- The completeness score is ours. Prov does not publish how it weighs each line.
- Not made or approved by Prov, NIC, Milady or the Board. See `NOTICE` for credits.
