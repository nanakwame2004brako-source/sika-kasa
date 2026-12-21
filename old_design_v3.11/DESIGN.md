# Sika Kasa design language

Read this before changing any screen. Every screen follows it.

**Genre:** quiet, with data at its centre. People open a money app to get an answer and leave.
**Gap we own:** other money apps show the figure. *Sika kasa* means "money talks", so ours says what the figure means, in one plain sentence.
**Material we own:** *sika* also means gold. The app is one cast-gold piece, made like an Akan goldweight, floating in the sky where the sun would be.

## The piece
Adinkrahene, rendered in 3D (`build/gold.py`, `build/ring.py`, then `build/sky_pack.py`). On Home it is a working gauge:
- The ring is how much of this month's money is used. Gold pours round it. Copper red when spending runs ahead of the month.
- The beads are the days of this month, one each. Gold when the day has come. Today's is larger.
The same piece marks account cards and a reached goal. The app icon is a gold cowrie on a brass goldweight against the blue sky, picked by N.K. on 15 December 2026 and made by `build/app_icon.py`. Never redraw it as a flat icon.

## The sky
N.K., 15 December 2026, on version 2.2: "the ui looks too dark i want something more bright with the beaustiful blue sky and sunset for dark and light mode with nice clouds."
- Light mode is a blue day. Dark mode is a sunset, never black. Auto follows the phone, and Settings can fix either one.
- The clouds are rendered in 3D (`build/sky.py`) with the light of their own sky. Never draw a cloud in code.
- They float in once when the app opens, then stay still. They fade back when you scroll and on every screen except Home, so words stay easy to read.

## Frosted glass
N.K., the same day: "make it frosted translocent". On version 2.1: "its too flat with too many solid colors". So:
1. A panel is frosted glass: the sky shows through it, blurred, with a light edge on top.
2. Anything you press is raised. Anything you type in is sunk.
3. Colour arrives as light or as material: gold metal, enamel badges for the mobile money networks, warm light on things that need you. Never a block of colour.
4. Long text never sits straight on a cloud. Put it on glass.
5. Words on glass and words on bare sky use different inks (`--quiet`, `--press` and `--on-sky`, `--press-sky`). Run `python tests/contrast.py` after touching any colour: it checks the worst cloud behind the glass, and nothing may fall below 4.5.

## Categories
250 kinds of spending in 21 groups (`assets/categories.js`), asked for by N.K. on 15 December 2026.
- The form shows seven: the chosen one, then what you use most. The rest sit behind "All 250", with search that knows other words for the same thing.
- What you type picks the category until you pick one yourself.
- Stats adds up groups. Open one to see what is inside.
- A message gets an exact category only when its words are clear. If not, it keeps the broad one.
- Never rename a category after release: the name is stored with every entry.

## Amounts, dates and the reminder
- Every big amount box takes a sum, like 12.50+3×4, and shows the answer under it. Times and divide go first.
- Stats opens on this month, with Week, Month, Year and Custom on top. Weeks start on Sunday, like the calendar. Over two months, the bars become months.
- Charts use --c1 to --c5 for the five biggest groups and grey for the rest. Both sets passed the colour-blind check, so test again before changing one.
- Your own categories sit inside one of the groups and take its icon. They are in the backup.
- The reminder is one notification a day and never shows an amount, because a lock screen is public.

## Goals, cash and transfers (3.9 and 3.10)
- Goals list urgent ones first, then by date. Labels are urgent or not, and short or long term.
- Cash taken out is a transfer to Cash. It stays on Home as "to explain" until you say what it bought.
- A transfer between your own wallets never counts as spending or income.
- Two reports of one payment count once. Both stay visible, and it can be undone.
- In Stats, tap a category to see, edit or delete what is in it.

## Names (3.11)
- Three uses of a category decide the next message from that name, marked "Auto". One or two only suggest, as a chip you tap.
- By name shows money in and money out apart, never as one sum.
- Alerts with no name sit under "Unknown recipient" and are changed one at a time.

## Rules
1. One job and one big number per screen. Home: what is safe to spend today once it is set up, otherwise what you have. Transactions: what went out. Stats: where it went. Settings: messages and backup.
2. Colour means something. Green: money in. Red: warning or delete. Gold: money used, and what you can press.
3. One font: Instrument Sans, with a cedi sign made from its own letters (`build/make_cedi.py`).
4. One icon set: Lucide lines.
5. Spacing steps: 4, 8, 12, 16, 20, 28. Corners: pill for buttons, 16 for fields, 24 for cards, 32 for sheets.
6. Motion settles once and stops: the light comes up on the piece, beads drop in, gold pours, the balance rolls, sheets rise. All off when the phone asks for reduced motion.
7. Bars that compare amounts use one colour. The label names the thing, never the colour.

## Voice
Deadpan, direct, no scolding. Say the fact, then what it means. No exclamation marks. Amounts stay exact.
- Good: "You are ahead of the month. 23% of what came in is used, and December is 48% gone."
- Bad: "Great job! Keep it up!"

## The moments most apps skip
- Empty: say what will appear here and how to start.
- Error: say what happened, whether anything was lost, and the next step.
- Win: a reached goal gets its own screen, the one time the whole piece is gold.

## Sources
Store screens of Opal, Bevel, Flighty, Structured, Copilot Money and Accrue, December 2026. Genre thinking: Buildercult, "Why Your Vibe-Coded App Looks Cheap".
