# SELL-1: a plan for finding clients, for every kind of project

User request, 23 Dec 2026: for each kind of project or niche a plan how to sell it and find clients, by email, social media, Facebook groups and pages and so on. Correct me if I am wrong, suggest and implement what is best.

Playbooks: none fitted. This job writes the missing one, `finding-clients`. Not `client-demos`: it is about the demo, not the buyer.

## Goal

An AI or the user finds for every kind of work: who pays, where they are, how to reach them, what to say, a test price, and when to stop. The rules for each way are read at the source.

## Write allowlist

`Reference/Finding clients.md`, `Reference/Playbooks.md`, `Reference/Client demos.md` (one bullet in section 7), `LESSONS.md`, `tasks/SELL-1.md`

## Decisions

- **One guide, not one per niche.** The way to a client, the rules and the words are the same; only buyer, offer, price and place differ. So each kind has a block of ten lines.
- **An order, not twelve equal plans.** First the three kinds where the buyer decides alone and prices are public. Six kinds only when somebody asks. Study notes are not for sale.
- **One relevant email to a published work address can be lawful.** Earlier guides said either "send it" or "never". The Act (Schedule 2, clause 4) names the conditions; section 6 lists them.
- **Nothing private here.** Names, messages to real people and the tracker are on the user's own private page.
- **`Buyer:` line** in a task that is meant to earn money, so that selling is thought of before building.

## Done When

- [x] Every kind in the project table has a buyer plan or a reason why not.
- [x] Every way the user named has its own row: good for, weekly step, never, evidence.
- [x] Spam Act clause 4, regulation 81, the calling times, the definition of work and the 2019 survey table read at the source by the writer.
- [x] `node scripts/check-playbooks.mjs` 18 of 18, its `--test` 26 of 26, `node scripts/find-work.mjs --test` 22 of 22, `node .agents/lessons-hook.mjs --check` 59 lessons.
- [x] No real prospect, client or personal detail in the diff (searched for the names, and read by the checker).
- [x] Checked by a fresh Claude helper who did not write it: 12 findings, 11 repaired; the twelfth, Philippine rules and prices, is marked as not checked. Evidence, not the review.

## What the check found

- Seven prices were not on the page they were credited to, or in another form. They came from search excerpts. Now corrected; the ones still marked (e) were never opened.
- The words for a call lacked two things the telemarketing standard asks for at once: business name and reason.
- Written templates lacked the sender's contact and the way to say no, although section 6 demands both.
- The rule for door-to-door contracts goes by the kind of goods, not by who buys: films and photos may be covered.
- Six kinds had a reason against them but no buyer and no first step.
- Two evidence marks were too high, and four ways were missing: text messages, other freelancers, search, notice boards.

Untested: whether any of it brings a client. Only the first five talks show that; next owner: the user.

Next: the user reviews or merges; after the first five talks somebody corrects section 7 with real numbers.
