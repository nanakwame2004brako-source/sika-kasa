# Sikakwan design language (4.0). Named Sika Kasa until 18 Dec 2026.

Read this before changing any screen. N.K. dropped the earlier emerald, sky and glass designs on 16 December 2026. They are in `old_design_v3.11/` for reference only.

**Genre:** quiet, with data at its centre. People open a money app to get an answer and leave.
**Gap we own:** other money apps show the figure. Ours says what the figure means, in one plain sentence.

## The look
- White ground, black ink. Dark mode is black with grey cards. Colour marks a kind of thing, never decoration. Green is money in, red is warning or delete.
- One big number per screen. Pesewas are grey.
- Logo: the cowrie, drawn as drops that melted together. It stays the shell.
- Charts are comb strokes. `--c1` to `--c5` passed the colour-blind check in both modes. Test again before changing one.
- The stitch (nwomu) appears once on a page, between an amount and its details.
- Movement lives in `assets/fx.js` and only moves things. All of it is off when the phone asks for reduced motion.
- One font: Instrument Sans, with a cedi sign made from its own letters (`build/make_cedi.py`).

## Symbols
Each does one job. Names, meanings and places are in `SIGNS` in `app.js`, shown in Settings.
- Bottom bar: Kokloxɔ (Ewe) Home, Sankofa (Akan) Activity, Antswele (Ga) Goals, Gomekaɖi (Ewe) Stats, Tabono (Akan) Add. Sankofa and Gomekaɖi were chosen by N.K. Tabs always carry a word, because the signs are new to most people.
- Back, close, delete, calendar arrows and the calculator stay plain. Guessing wrong there costs money.
- Drawn on a 24 grid for small sizes. No SVG `<mask>` in the icon sheet: it is hidden, so masks do not draw.
- Names and meanings come from websites. A Ga and an Ewe speaker have not checked them yet.

## Notes and coins
- Never a photo or scan of cedi money. Bank of Ghana notice BG/GOV/SEC/2026/17 bans it without written permission. No portrait, coat of arms, serial number or "Bank of Ghana" on the drawn ones either.
- Paper, number and strip colours were measured from the Bank's pictures of the 2026 Heritage Series. The sign in the strip is that note's own.
- Add cash has two ways in, Notes and Calculator, on one total. What is typed works on top of the notes: "− 35" takes away, "× 2" doubles, "45 × 2" is added.
- GH₵1 has a gold middle and silver ring, GH₵2 the other way round. Pesewas are silver.

## Other currencies
Records stay in cedis. The rate is typed, because the app has no internet. The original amount and rate are kept on the entry and in backups. Naira and CFA rates are for 1,000.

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

## Home, senders, kinds and reset (4.1, 19 Dec 2026)
- Home answers one question, where do I stand, in four blocks: the balance with its sentence and "Safe to spend today", Income and Expenses for this month side by side (tap one to open Activity with that filter), a wallet strip you swipe, and the five latest entries with "See all →". The spending comb moved to the top of Stats. Asks (cash to explain, new senders, two SIMs) still appear on Home, because they need an answer.
- Senders: a phone number is never read. The known MoMo and bank names in `sms.js` are read unless switched off in Settings > Trusted senders. Any other name is read only after you add it there, or say "Add it" to it. Sender IDs are 2 to 11 letters and digits with at least one letter, compared without case, spaces or hyphens. Stored in `state.trustedSenders` and in backups.
- Every entry is income, an expense or a transfer (`B.kindOf`). A transfer never counts as either. Activity filters by kind; a transaction's sheet switches its kind (`B.setKind`), with Undo. Changing to Transfer asks for the other wallet.
- Reset sits at the bottom of Settings: "Clear transactions and goals" keeps wallets at their current balance, the name, rates and trusted senders, and alerts already read stay out. "Erase everything" removes every `sk_` key. Both offer a backup first and need RESET typed.
- Hidden amounts show cowries (the mark), centred where the figure was, never blocks or dots in a big figure.
- Pages glide 220 ms from the side their tab sits on (View Transition, or the `.arrive` slide where there is none), nothing with reduced motion. Taps on tabs, the eye, the keypad and kind switches give a short buzz; saving cash, a transfer, a sender or a reset gives two. The phone's buzz goes through `AndroidHaptics.trigger`, which uses the view's touch feedback, so no vibration permission.
- Phone and web share one `app.js` and `app.css`. What differs at run time checks `native()`: the no-internet wording, the sample data (web only), and the service worker (web only). Only `index.html` differs between the two folders.

## Debts, profiles, sign-up and the PIN (4.2, 19 Dec 2026)
- Five kinds of entry show in Activity: All, Income, Expenses, Transfers, Debts. The tabs size to their words so all five fit at 320 px. A transaction's sheet switches between Expense, Income, Transfer and Debt.
- Debts live on the Goals page under "Debts and IOUs". Money borrowed or lent is never income or spending; repayments fill the amount lent first, and anything past it counts as Loan Fees & Interest. A loan can show with the wallets as a balance below zero, and a transfer to it logs a repayment.
- Home adds "Net worth after debts" (wallets, plus what is owed to you, less what you owe) under the balance, only while a debt is open, and a line for each debt that is late or due within 3 days. Hidden amounts cover both.
- Loan apps (Fido, QwikLoan, xtraCash and about 20 more in `sms.js` LENDERS) never become wallets: their texts ask "Log it as a debt?". A transfer that reads like a loan asks "Is this a loan?" before it counts.
- A fresh alert whose balance does not add up (wallet before + amount − fee) waits as "Check this alert" and counts for nothing until you say it is real or delete it. A pasted alert is not checked: you chose to paste it.
- Sign-up, once, on first open and for anyone upgrading: your name, then an optional 4-digit PIN. "Set it up later" skips it.
- Profiles: each keeps its own records (`sk_v3` for the first, `sk_v3_p_<id>` for the rest). Only the first reads messages and writes the auto-backup, so one alert never lands twice. Switch from Settings > Profiles and PIN, or the name on Home when there is more than one.
- PIN: PBKDF2-SHA-256, 100,000 rounds, random salt. Asked on open and after a minute away. Five wrong tries start a 30 s wait that doubles. It cannot be recovered: "Forgot the PIN?" erases that profile. It stops someone opening the app; it does not encrypt the records or a backup file. On the phone a locked profile is kept out of screenshots and the recent apps list.
- Security on the phone: the page cannot read files on the phone; a single message is read only from a named sender, never a phone number; text shared from another app opens the paste sheet and is added only when you tap Add; no Google backup copy (`allowBackup="false"`). The signing key's password is in `build/keystore.pass`, not in `build.sh`.

## Main currency (4.3, 19 Dec 2026)
- Settings > Main currency: Ghana cedi (default), US dollar, pound, euro, naira, CFA francs or yuan, in one of two ways.
- "Convert my cedis": records stay in cedis, as the alerts are. Every amount is shown in the chosen currency at your rate (cedis for 1 unit, or for 1,000 naira or CFA), and what you type is in it too. A prefilled amount left as it was keeps its exact cedis, so editing never moves it by a pesewa. The amount box still offers GH₵ for an entry typed in cedis. Switching back changes nothing in the records.
- "Count in it": nothing is converted; the same numbers show the other sign. Meant for money that is not in cedis: Ghana alerts would be counted as that currency, and the sheet says so.
- The cash counter stays in cedis, because it counts cedi notes. CSV exports and backups stay in cedis; the setting is kept per profile and is not in the backup file.

## Voice
Deadpan, direct, no scolding. Say the fact, then what it means. No exclamation marks. Amounts stay exact.
- Good: "You are ahead of the month. 23% of what came in is used, and December is 48% gone."
- Bad: "Great job! Keep it up!"

## The moments most apps skip
- Empty: say what will appear here and how to start.
- Error: say what happened, whether anything was lost, and the next step.

## Building
`bash build/build.sh <empty work folder>`, from a clean copy of this folder. `book.js` and `sms.js` stay the same in every version of the app. The storage name is `sk_v3`: never change it, or people's records vanish.
