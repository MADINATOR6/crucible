# Bayside Mobile Checks: five lines

1. **Who, and then what.** An HR officer in Cebu who has to plan the yearly check-up, on a laptop at work or on a phone. They leave with a request they can send or copy, with a box for their own words; the clinic receives headcount, check-up, vans, sessions, two dates and what the site has. It is a request, not a booking.
2. **The sentence.** "You pull the end of the queue, and you see when everyone is done." Two others were left out: adding a van and watching the queue split, and choosing a session and watching the last person leave.
3. **The one value.** Headcount, 20 to 600. One sum turns it into the groups in the yard, the finish time, the slowest station, the days, the arrival groups and the request. Vans, sessions, the check-up and the staff at each station change the same sum. Tapping a station adds or takes away staff, because time depends on the staff as much as on the headcount.
4. **The first five seconds.** The yard stands finished with 80 people and 14:28. Once, the queue grows to 126 then returns to 80. The word "Example" stands beside the number until the customer sets it, and "Partly example" until people, check-up, vans and sessions are all theirs. The first touch ends it for good. With less motion nothing moves by itself.
5. **The world.** A bright morning yard in front of a teal workplace wall. A white and coral van is open at the side like a cutaway, with a height scale and cuff, a chair with arm rests and an X-ray room. Only the group whose turn it is stands in line at the van. The others wait in separate groups, each with a board that says their hour, "09:00, 15 people", exactly as the request asks them to come. The last person stands at the sign with the headcount, and the light and the palm's shadow follow the finish time.

## Fonts

Onest for reading and Onest in its heavy weights for the sentence, the van, the boards and the signs. One variable file, `onest-latin-wght-normal.woff2`, from the package `@fontsource-variable/onest`.

## The sum, worked by hand

The first person needs the whole visit. After that one person finishes every time the slowest station is free again. A session is 240 minutes, from 08:00 and from 13:00. A visit must end inside its session.

| Plan, one van | By hand | Result |
|---|---|---|
| 80 people, Core (2 + 4 + 2 min) | 8 + 4 × 58 = 240, so 59 in the morning; the other 21 need 8 + 4 × 20 = 88 min | 14:28 |
| 80 people, Extended (adds 3 min, two nurses) | 11 + 4 × 57 = 239, so 58; the other 22 need 11 + 4 × 21 = 95 min | 14:35 |
| 80 people, Full (adds 6 min X-ray) | 17 + 6 × 37 = 239, so 38 a session; 4 are left for day 2 and need 17 + 6 × 3 = 35 min | day 2, 08:35 |
| 60 people, Core, morning only | 59 fit, 1 is left; for 60 the session needs 8 + 4 × 59 = 244 min | day 2, 08:08; 4 minutes short |
| 80 people, Core, two nurses | one person every 2 min: 8 + 2 × 79 = 166 min | 10:46 |

All minutes, staff numbers and session times are samples. They stand in `SAMPLE` in `index.html`, where a clinic puts its own.
