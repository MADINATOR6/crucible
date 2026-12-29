# Existing sites

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Into the site they have
- Type: doc
- Makes: Our tool, page or a booking link inside a client's existing website, or an old site replaced without losing mail.
- Pick it when: The client already has a site and wants one thing added, linked or exchanged.
- Not for: Building the thing itself (client-demos, showpiece), or a hacked shop or checkout.
- Cost: Free to follow. A larger plan at their website service is the client's decision and money.

1. You: Ask which service the site runs on, and get invited as a helper, never with their password
2. Any AI: Write down what is there today: addresses, links, plan, records of the domain
3. You: Make the copy that brings the old state back
4. Any AI: Prepare the way in: a button with a link first, a frame only if it must be
5. You (approve): Show the client the change in words and pictures, and get their yes in writing
6. You: Put it live, and try it on a phone together with the client
7. You: Give them the list of what was changed and how to go back

Written on 29 December 2026: drafted by Gemini, then compared with the makers' own pages by a second AI. **Not tried by us yet.** Plans change: open the linked page on the day of the job. Quote, agreement and hosting: [After the yes](After%20the%20yes.md).

## 1. The way in: a link, then a frame

**First choice: a button that opens our page.** It works on every service, needs no larger plan, and keeps "Send" and saving as we built them. The page lies on its own address, such as `quote.theirshop.com.au`. That is one new line (CNAME) at their domain and touches neither their site nor their mail. At Cloudflare Pages [enter the address there first](https://developers.cloudflare.com/pages/configuration/custom-domains/), then make the line, or visitors see an error.

**Second choice: a frame (iframe), when it must sit inside their page.** Test each of these on a phone, because a frame

- has a fixed height and can cut our page off
- blocks the phone's share menu unless it carries [`allow="web-share"`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/web-share)
- can block links that open another app (`sms:`, `mailto:`, `tel:`)
- keeps saved data apart, or not at all

**A booking service they already have:** a "Book now" button with its direct link.

- **Square:** Appointments, Online Booking, Channels, ["Add your booking flow to an existing site"](https://squareup.com/help/au/en/article/5355-set-up-online-booking-with-square-appointments).
- **Fresha:** Online presence, [Direct links](https://www.fresha.com/help-center/knowledge-base/online-presence/101325-create-direct-links). One location must be listed on their marketplace.
- **Timely:** its help pages did not open for us; follow its own guide together with the client.

## 2. What each website service allows

| Service | Own code or a frame | Helper | The way back |
| --- | --- | --- | --- |
| Wix | [Embed HTML](https://support.wix.com/en/article/wix-editor-embedding-a-site-or-a-widget), only `https`; plan limit not stated. Code for the whole site: with a connected domain, which needs a paid plan | [Invite](https://support.wix.com/en/article/inviting-people-to-contribute-to-your-site) | [Site History](https://support.wix.com/en/article/viewing-and-managing-your-site-history), without the site's database |
| Squarespace | Script or frame in a code block: [Core, Plus, Advanced](https://support.squarespace.com/hc/en-us/articles/206536797-Choose-the-right-Squarespace-plan) or old Business and Commerce, not Basic | [Administrator](https://support.squarespace.com/hc/en-us/articles/206537297-Contributor-roles-and-permissions); an editor cannot add pages | [Duplicate the page](https://support.squarespace.com/hc/en-us/articles/206543627-Duplicating-pages-and-content); not for blog or shop pages |
| WordPress.com | [Any paid plan](https://wordpress.com/support/code/), with hosting features switched on; not Free. An old subscription: test first | [Invite](https://wordpress.com/support/invite-people/) | [Revisions](https://wordpress.com/support/page-post-revisions/) of a page; a [full restore](https://wordpress.com/support/restore/) only on Business and Commerce, and it overwrites everything newer |
| WordPress on their own host | [Custom HTML](https://wordpress.org/documentation/article/custom-html/), as Admin or Editor | A user of your own | The host's backup: ask to see that there is one |
| Shopify | A "Custom Liquid" section, if the theme has it: look | [Collaborator](https://help.shopify.com/en/manual/your-account/users/security/collaborator-accounts), with their 4-digit code and your Partner account | [Copy the theme](https://help.shopify.com/en/manual/online-store/themes/managing-themes/duplicating-themes), publish the copy again |

Work on a copy of the page, not on the live one. **Never let a client change the plan to make our tool fit without asking first:** who leaves an old Squarespace plan [cannot go back](https://support.squarespace.com/hc/en-us/articles/212743478-Legacy-website-billing-plans).

## 3. When the whole site is exchanged

The largest risk is not the page, it is **their mail**. The mail runs on the same domain, through records called MX, SPF, DKIM and DMARC.

1. Copy **every** record of the domain by hand, and every address of the old site.
2. A week before, lower the TTL (how long others remember the old address) to a few hours.
3. **Does the mail hang on the web address?** Look where each MX record points, and what SPF names. If that is the bare domain or the server you are about to leave, stop: the mail host has to separate them first.
4. Then change only the web record. Do not touch the mail records.
5. **Do not change the nameservers** (who keeps the records) if there is any other way; they take the mail along. Cloudflare Pages wants them for the bare address (`theirshop.com.au`), not for `www`. So: `www` to us, the bare address forwarded by their domain company, or a host that needs only an A record. If it must be: first every record in the new place and compared line by line, because the [automatic copy can miss some](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/), and DNSSEC (a lock on the domain) taken off in the right order, or the whole domain goes dark: the domain company removes the old DS record, you wait until its lifetime has run out, only then the nameservers; afterwards switch it on in the new place with its new DS record. For a first job, have somebody who has done it look on.
6. Each old address leads to its matching new page with a 301 (moved for good), [at least a year](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes), and not all to the front page.
7. The old site stays paid and untouched until nobody visits it any more.

## 4. Test and hand over

On the live page, on a phone and a computer: the client sends one real request and finds it in **their** inbox. Every button once. If a record was changed: one mail to them and one from them. Then they get a page with what was changed, where, and how to undo it, and remove your access.

**Refuse:** their password, work on the checkout or payments, a hacked site, a promise about Google or "no minute offline".

**The first real job should tell us:** which way in it was, what the service showed that this page does not say, and how long it took.
