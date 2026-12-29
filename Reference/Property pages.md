# Property pages: what is allowed

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Property page rules
- Type: check
- Makes: A page, film or assistant about homes that keeps to the rules in New South Wales or the Philippines.
- Pick it when: Anything you build shows a home for sale or rent.
- Not for: Legal advice, or homes anywhere else.
- Cost: Free.

1. You: Get the agent's own pictures and plan, with a written yes
2. Any AI: Open the linked rules again, because they change
3. Any AI: Add and remove nothing in photos of a sale, label AI and 3D pictures
4. Any AI: Check prices and room sizes. A mail assistant only drafts, it cannot send
5. Another AI: Read the finished page against the rules
6. You (approve): It goes out after the agent or broker has confirmed it

For anyone building a page, walk-through, film or assistant about homes for sale or rent, in New South Wales or the Philippines. Read on 22 December 2026 on the pages linked below. It is research, not legal advice, and these rules are changing: open the link again before a page goes to a client. The agent or broker confirms the page before it goes out, not us. Checked twice, by two readers: the NSW price rule, the NSW picture rules, the realestate.com.au terms and RA 9646. Everything else was read once; the ACCC and ACMA pages refused the second reader.

## Before you build

1. **Whose pictures and plan?** Listing photos and floor plans belong to somebody. The High Court treated them as copyright works used under a licence ([realestate.com.au v Hardingham, 2022](https://www.hcourt.gov.au/cases-and-judgments/judgments/judgments-1998-current/realestatecomau-pty-ltd-v-hardingham)). Ask the agent for their own files and a written yes, and who took them: a photographer may have to say yes too. That a listing is public is no permission to republish its pictures, the owner's details or access information.
2. **Not from the portals.** realestate.com.au ([terms](https://about.realestate.com.au/terms-use/)) and Domain ([conditions](https://www.domain.com.au/group/conditions-of-use/)) forbid scraping. Domain's interface for programs also forbids storing or opening its data outside Australia ([terms](https://www.domain.com.au/group/api-terms-and-conditions/), clause 7.6), so none of it goes to a helper overseas or a foreign cloud without a check.
3. **An unofficial demo says so on the page itself,** uses no logo, collects nothing, and is not sent round before the owner or agent agrees. An invented address is the easier demo.

## On the page (New South Wales)

- **Pictures for a sale:** do not take away or add features by computer; a picture taken elsewhere is labelled "location shot". A photo that shows a tenant's belongings needs the tenant's written consent. [NSW advertising guidelines](https://www.nsw.gov.au/housing-and-construction/property-professionals/working-as-an-agent/advertising-guidelines)
- **AI and 3D pictures:** say on the picture that it is made or changed by AI, or a model and not a photo. It does not matter whether anybody meant to mislead ([ACCC](https://www.accc.gov.au/business/advertising-and-promotions/false-or-misleading-claims)). A duty to label changed pictures in **rental** ads has been passed and was not in force on the day we read it ([section 22B(5)](https://legislation.nsw.gov.au/view/pdf/asmade/act-2026-38)).
- **Prices:** nothing below the estimate in the agency agreement, a range of at most 10%, no "offers above" and no "+". The rule that every ad must show a price is paused until 1 December 2027; older articles say otherwise. [NSW Fair Trading](https://www.nsw.gov.au/departments-and-agencies/fair-trading/news/changes-to-property-and-stock-agents-laws)
- Room sizes, sun and distances: measured, or marked "approximate".

## Philippines

- Nobody may practise, offer real estate service or advertise being qualified for it without having passed the licence examination ([RA 9646, section 29](https://lawphil.net/statutes/repacts/ra2009/ra_9646_2009.html)). So a page is made for a licensed broker, and shows their name and licence number.
- A subdivision or condominium project needs a licence to sell and approved advertising, and what the ad promises can be claimed ([rules of PD 957](https://dhsud.gov.ph/wp-content/uploads/Laws_Issuances/02_IRR/IRRPD957.pdf)).
- Personal data needs a lawful reason, a notice and care, also when an AI service abroad handles it ([Data Privacy Act](https://privacy.gov.ph/data-privacy-act/)).

## Messages and assistants

- **No unasked sales mail or text.** In Australia consent comes first and must be provable (when a published work address counts: [Finding clients](Finding%20clients.md), section 6), a message that asks for consent already counts, the sender is named, and an unsubscribe works within 5 working days ([ACMA](https://www.acma.gov.au/avoid-sending-spam)).
- **An assistant that reads mail may draft, never send.** Take away the send tool instead of writing "never send" into the instructions; a mail from a stranger can carry orders for the assistant ([OWASP](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)). Where a tool offers a choice, sending stays on "always ask" ([Claude's own advice](https://claude.com/docs/cowork/safety)).
- Names, phone numbers and applications of buyers or tenants do not go into a public AI tool ([privacy regulator](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/guidance-on-privacy-and-the-use-of-commercially-available-ai-products)).

## What a buyer needs from the page

Main picture within 2.5 seconds, an answer to a press within 0.2 seconds, nothing that jumps ([Google's limits](https://web.dev/articles/vitals)). A phone number that dials and a form of 3 to 5 fields ([Nielsen Norman Group, 20 people](https://www.nngroup.com/articles/contact-us-pages/)). The craft is in [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) (`.claude/skills/showpiece/SKILL.md`); whether rooms, plan and model agree is checked with [Real estate, inspection](playbooks/Real%20estate.md).

## Ask a lawyer or the regulator

Labelled virtual furniture in a sale ad; a 3D model built from a listing's plan; client data sent to an AI service overseas; whether a broker's page in the Philippines needs approval of its own. We found no clear answer. Not read at all: the rules for holiday and other short stays.
