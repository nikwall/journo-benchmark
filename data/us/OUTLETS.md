# US outlets: who is read, and why

The US edition reads 40 outlets: 20 national, 10 from the Boston region, 10 from Missouri. An outlet qualifies if

1. its articles can be read without login, payment or a check for bots,
2. nothing in its rules speaks against this kind of reading: no ban on automated access, on AI readers acting for a person, or on links; a ban on AI training alone is no obstacle, because no model is trained,
3. it has a feed and publishes news that makes statements about coming events,
4. the group as a whole covers left, centre and right as well as politics, business, science and sport.

**What this selection is not.** Most of the best-known US newsrooms bar automated or AI reading in their terms or shut such readers out, among them The New York Times, The Washington Post (paywall), Reuters, AP, CNN, NPR, USA Today, The Boston Globe and The Kansas City Star, and nearly all TV station groups. They are missing here. The list therefore holds more nonprofit newsrooms and more openly partisan outlets than a list by reach would. Results describe these 40 outlets, not US journalism.

**Volume.** The aim was eight articles a day for national and four for regional outlets. Several open newsrooms publish less and were taken all the same; their figures will rest on fewer forecasts.

**State of the check.** The choice was made on 30 and 31 December 2026 from web search alone, and a second pass tried to refute each pick. No outlet’s site was opened for it. Before the first reading, each site’s `robots.txt` and feed are checked (`pipeline/check_outlets.py`); an outlet that says no is replaced by the next in reserve and moves to “Not taken”. Leanings are ratings by AllSides, Media Bias/Fact Check or similar services, not our own.

## National

### Chosen

| Outlet | Type | Leaning, as rated by others | Terms, as far as search results show | Why |
|---|---|---|---|---|
| Fox News | cable TV news channel and website | right (AllSides: Right) | bar scraping of articles; feed offered for personal, non-commercial use | By far the largest outlet left. Only the feed is read: the terms bar taking article pages, while the feed is offered for personal, non-commercial use. |
| PBS News | public television news | centre-left (AllSides: Lean Left; Media Bias/Fact Check: Left-Center) | current terms not found | The only national public broadcaster left, since NPR shuts out AI readers. The site may turn automated readers away; then it drops out. |
| The Christian Science Monitor | national newspaper, now digital and weekly | centre (AllSides: Center, -0.30) | no ban found | National newspaper from the political centre whose feed rules fit a non-commercial page that links back. Only the feed is read, because article pages may be limited to a few a month. |
| The Washington Times | daily newspaper | centre-right (AllSides: Lean Right, September 2022) | no ban found | Daily newspaper with strong coverage of Congress and the courts. Only the feed is read, because article pages may be limited to a few a month. |
| The Center Square | non-profit newswire, state and national politics | centre-right (AllSides: Lean Right) | open licence | Offers its stories free for reuse and reports much on bills, budgets and court dates. |
| Stateline | non-profit news network, state policy | left (Media Bias/Fact Check: Left, high factual reporting) | open licence | Open licence, and steady reporting on state laws, elections and court cases. May publish less than wished. |
| The Conversation US | non-profit online outlet, articles by academics | centre (Media Bias/Fact Check: Least Biased; Ad Fontes: Middle) | open licence; no AI training | Open licence, science and politics, about 7 articles a day. The authors are academics, not reporters. |
| ProPublica | non-profit investigative online newsroom | centre-left (AllSides: Lean Left) | open licence | Open licence and a site known to be open to all readers. Publishes little, about two pieces a day. |
| Talking Points Memo | online political news | centre-left (AllSides: Lean Left) | no ban found | Strong on elections and courts; nearly all reporting is free to read. Moved up from the reserve. |
| Democracy Now! | non-profit daily radio and TV news programme | left (AllSides: Left) | open licence | The only national radio programme that qualifies. Open licence; much is said by guests and then counts as a quotation. |
| Common Dreams | non-profit online news outlet | left (AllSides: Left) | open licence | Open licence, national politics seen from the left. Much is commentary. |
| Reason | monthly magazine and daily website | centre (AllSides: Center, August 2024); describes itself as libertarian | no ban found | Magazine with about 115 pieces a week, strong on courts and regulation. Much is opinion. |
| Just the News | online news outlet | centre-right (AllSides: Lean Right) | allow automated reading that respects robots.txt | Many short political news items with dates and votes. The terms allow automated reading that keeps to robots.txt. |
| The Daily Signal | non-profit online news and commentary | right (AllSides: Right) | open licence | Conservative outlet that allows complete copies for journalistic purposes. Founded by the Heritage Foundation, now independent. |
| The Federalist | online magazine, politics and commentary | right (AllSides: Right) | no terms found | Conservative magazine, taken for political balance. No terms of use were found; mostly opinion. |
| CBN News | Christian television news | unknown | invite use of the feed | Television newsroom that invites use of its feeds. Moved up from the reserve so that the right does not lose a seat. |
| Benzinga | online financial news | centre (Media Bias/Fact Check: Least Biased; Ad Fontes: Middle) | no ban on readers found; sells AI access | The only business outlet left. Many items repeat analysts’ price targets, which count as quotations. It also sells AI access to its content, so its rules need a second look. |
| Fox Sports | sports TV channel and website | unknown | bar scraping of articles; feed offered to individuals and non-profits | The only large sports outlet that offers its feed to individuals and non-profits. Only the feed is read, for the same reason as at Fox News. |
| Inside Climate News | non-profit online newsroom, climate and energy | centre-left (Media Bias/Fact Check: Left-Center; Ad Fontes: Skews Left) | open licence | Open licence, and many dated expectations about rules, permits and lawsuits. About 4 pieces a day. |
| Science News | science magazine | unknown | no ban found | US science magazine, in place of Universe Today, which is run from Canada. Publishes little. |

### In reserve

| Outlet | Type | Why not first choice |
|---|---|---|
| Mongabay | non-profit online outlet, environment and science | First in line for science: open licence, about ten pieces a day, but mostly about other countries. |
| Grist | non-profit online outlet, climate | Good rules and US climate policy, but only about 2 items a day and a topic already covered by Inside Climate News. First swap for Mongabay. |
| The Intercept | non-profit online newsroom | No known ban, but it is sensitive about AI, publishes little, and the left is already well covered. |
| MLB Trade Rumors | online sports news, baseball | Trades and contracts give very clear statements to check. The project shows headlines, so ask before use. Second choice for sport. |
| Front Office Sports | online news, business of sport | Joins sport and business, with many statements on deals and media rights. Feed and access must be checked. |
| RealClearPolitics / RealClearWire | online politics, polls and aggregation | Useful for elections, but most links lead to other outlets, so the forecasts are often not its own. |

### Not taken

| Outlet | Reason |
|---|---|
| Universe Today | Run from Canada, not a US outlet. |
| Fox Business | Third outlet of the same owner; terms bar scraping of articles. |
| Quartz | Reported to be written mainly with AI, so it says little about journalists. |
| United Press International (UPI) | Terms forbid links without written permission, and this page links every article. |
| Newsmax | Turned automated readers away in a study of November 2026. |
| Phys.org | Checks visitors for bots. |
| KFF Health News | Open licence, but the foundation’s terms bar automated readers without written permission. One e-mail could settle it. |
| The 19th | Asks not to be scraped. |
| Stars and Stripes | User agreement bars entering content into a database. |
| GeekWire | Terms bar bots and crawlers without written permission. |
| The New York Times | Paywall and an explicit ban. |
| The Wall Street Journal | Paywall and refusal by default. |
| The Washington Post | Out because of the paywall and failing feeds, not because of a proven ban on this kind of reading. |
| Reuters | No RSS and refusal by default. |
| Associated Press | Blocked, bot check, no working feed. |
| CNN | All Claude tokens blocked. |
| Bloomberg | Paywall and a reported ban on automated tools. |
| NPR | The most regrettable gap, since it leaves almost no national radio. Worth a request for permission. |
| USA Today | Blocks all AI readers. Its regional papers probably follow the same rule. |
| Los Angeles Times | Turns away Anthropic's reader and has a paywall. |
| NBC News | Largely blocked for every AI reader. |
| ABC News | Open in robots.txt, but barred by the terms. |
| ESPN | Barred by the terms. |
| CBS News and CBS Sports | Barred by the terms despite open robots.txt. With permission both would be strong picks. |
| CNBC and MS NOW | Barred by the terms and blocked technically. |
| Politico | The strictest outlet in the study. |
| The Hill and NewsNation | Barred by the terms. This also affects Nexstar's local stations. |
| Axios | Barred by the terms and blocked technically. |
| Semafor | Blocks AI readers acting for a user. |
| TIME | The signals conflict. robots.txt explicitly allows Claude, the terms do not. Worth a request. |
| Newsweek | Barred by the terms. |
| The Atlantic | Paywall and blocked for Claude. |
| Vox | Blocked for Claude. |
| Slate | Barred by the terms. |
| National Review | Barred by the terms. |
| Washington Examiner | Barred by the only terms found. Worth another look if they have changed. |
| New York Post | Blocked for Claude. |
| Forbes | Barred by the terms. |
| Fortune | Barred by the terms. |
| Business Insider | Turns away Anthropic's reader. |
| HuffPost | Barred by the terms. |
| The Guardian US | Blocked for Claude, and a British publisher. |
| Mother Jones, The New Republic, The Nation | Barred by the terms. |
| Breitbart, The Daily Caller, Washington Free Beacon, Townhall | Barred by the terms. |
| Scripps News | Barred by the terms; this also affects its local stations, such as those in Missouri. Good candidate for a request. |
| Straight Arrow News | Barred by the terms. |
| U.S. News & World Report | Barred by the terms. |
| Marketplace | Barred by the terms. Together with NPR this removes national public radio. |
| STAT | Barred by the terms; part of the content is paid. |
| TechCrunch | Article pages may not be read automatically. A feed-only solution would be possible under the RSS terms. |
| Courthouse News Service | Very suitable content, but article pages are off limits. Good candidate for a request. |
| Federal News Network | The project builds a database of forecasts. With permission it would fill the radio gap. |
| The Epoch Times | Rules unclear; the paywall is from general knowledge and was not checked. |
| Salon | Ceased publication on 5 November 2026. |

## Boston region

### Chosen

| Outlet | Type | Leaning, as rated by others | Terms, as far as search results show | Why |
|---|---|---|---|---|
| WBUR | public radio (NPR) news site | centre-left (Media Bias/Fact Check: left-center, high factual) | object to AI training | Largest free newsroom in Boston. It shuts out AI training; if it also shuts out readers acting for a person, it drops out. |
| CommonWealth Beacon | nonprofit state politics and policy news site | centre-left (Media Bias/Fact Check: left-center, high factual) | open licence | Open licence; State House, ballot questions, transport and energy. Two to three pieces a day. |
| Universal Hub | independent community news site | unknown (no rating found) | no ban found | Daily coverage of zoning, licences, the council and the courts, where decisions have a date. |
| The Dorchester Reporter | weekly neighbourhood newspaper with daily website | unknown (no rating found) | no ban found | Boston politics, building projects and schools. Articles may not be reused without permission; the project links and reuses no text. |
| Cambridge Day | nonprofit city news site with weekly print edition | unknown (no rating found) | no ban found | About 30 stories a week on Cambridge and Somerville, with clear council and housing decisions. |
| The Harvard Crimson | student daily newspaper | centre-left (Media Bias/Fact Check: left-center, mostly factual) | no ban found | Court cases, federal funding and city politics on five days a week. Goes quiet in university breaks. |
| Brookline.News | nonprofit town news site | unknown (no rating found) | no ban found | Free to read; town votes and building projects with firm dates. |
| Newton Beacon | nonprofit city news site | unknown | no ban found | In place of The Bay State Banner. Free, one city, output not confirmed. |
| The New Bedford Light | nonprofit local news site | unknown (no rating found) | no ban found | Offshore wind, fishing, port and rail, often with concrete deadlines. |
| Fall River Reporter | independent local news site | centre-right (Media Bias/Fact Check: right-center, mostly factual) | no ban found | Several stories a day from the south coast and the only Boston-area pick rated right of centre. Much is crime coverage; cases of private persons are not used. |

### In reserve

| Outlet | Type | Why not first choice |
|---|---|---|
| The Bay State Banner | Black-owned weekly newspaper with website | A weekly with little news of its own on the site; several stories are reprints. Would add the only Black-owned paper of the region, so first to look at again. |
| The Daily Free Press | independent student newspaper (Boston University) | Feed confirmed, no ban seen. About 2 items a day per feeder.co and long pauses in university breaks. |
| MASSterList | daily state politics newsletter with web archive | Content fits very well, since it constantly says what Beacon Hill will do next. Held back by one or two items a day and no confirmed feed. |
| Boston 25 News (WFXT) | local TV station (Fox affiliate) | High volume and a neutral rating would make it valuable, and it is the only large TV station whose terms are not clearly a ban. Usable only if a full reading of the Visitor Agreement shows no prohibition. |
| Streetsblog MASS | nonprofit transport and planning news site | Highly checkable topics (openings, budgets, construction), but just over 250 stories in 2026, about one per working day. |
| NewBostonPost | conservative news and commentary site | Would broaden the political range. Mixed factual rating, some paid articles, and feed and terms still open. |
| The Worcester Guardian | nonprofit city news site | Free, active and strong on council and development decisions. No feed confirmed, and Worcester lies at the edge of the region. |
| Plymouth Independent | nonprofit town news site | Free and without a known ban, but one town, unknown volume and no confirmed article feed. |
| Marblehead Current | nonprofit town newspaper | Feed confirmed and signs of openness to AI readers. Very small town scope. |
| The Martha's Vineyard Times | weekly newspaper with daily website | Active island newsroom. Sources conflict on whether a paywall is in force, and the storage clause needs a careful reading. |
| The Eagle-Tribune | regional daily newspaper | Would be the only regular daily newspaper with enough volume and a neutral rating. Terms, feed and paywall all remain open. |
| NESN | regional sports network | Sports statements are easy to check, but this would shift the project from news to game forecasts. |
| The Harvard Gazette | university news site | Liberal reuse rule and a listed feed. It is an institution's own publication with few forecasts on public events. |
| Worcester Business Journal | regional business newspaper | Good forward-looking business stories, but six free articles per 30 days (twelve with registration) is far too few for daily reading. |

### Not taken

| Outlet | Reason |
|---|---|
| The Boston Globe | Explicit terms ban on automated collection. The paywall status is general knowledge, not from a search result. |
| Boston.com | Open and high-volume, but covered by the Globe's ban and a narrow RSS licence. Best candidate for a permission request. |
| Boston Magazine | Now a Globe property, most likely under the same ban, and mainly lifestyle content. |
| Boston Herald | Site shuts out Anthropic's reader and its owner is in litigation over AI use. A loss for political balance. |
| The Lowell Sun | Same owner and same block as the Boston Herald. |
| GBH News | Clear ban on all automated collection, although content and feed would fit. Good candidate for a permission request. |
| CAI (Cape and Islands NPR) | Covered by the WGBH ban. |
| WCVB Channel 5 | Explicit ban that also names retrieval by AI. |
| NBC Boston | Explicit ban on crawling and scraping. |
| CBS News Boston (WBZ-TV) | Terms ban on automated gathering. |
| 7News WHDH | Ban on automated monitoring and copying. Independent owner, so a permission request may be realistic. |
| MassLive | One of the broadest bans found. |
| Axios Boston | Feed is public, but the terms ban automated collection. |
| Patch (Boston area editions) | Explicit ban on automated tools. |
| WBSM | Parent company's terms rule out automated use. |
| The Patriot Ledger | Site shuts out Anthropic's reader. The same probably holds for other papers of this owner in the region. |
| Telegram & Gazette (Worcester) | Same owner and same block as The Patriot Ledger. |
| Boston Business Journal | Libraries license it for access and no free allowance could be found, so daily open reading is not assured. The automation rule remains open. |
| State House News Service | Ideal content, but behind a paywall. Its free sister newsletter MASSterList is in the reserve. The domain is from general knowledge. |

## Missouri

### Chosen

| Outlet | Type | Leaning, as rated by others | Terms, as far as search results show | Why |
|---|---|---|---|---|
| St. Louis Public Radio | public radio (NPR member) | centre-left (Pressure of Truth); Biasly: Somewhat Left | no ban found, terms not seen | Largest free newsroom in St. Louis. National NPR stories on its site are not used. |
| The St. Louis American | weekly Black newspaper with a daily updated site | unknown | no ban found, terms not seen | Second voice from St. Louis, a Black newspaper with a daily site. |
| KCUR | public radio (NPR member) | centre-left (Media Bias/Fact Check: Left-Center, High factual) | no ban found | Largest free newsroom in Kansas City. National NPR stories on its site are not used. |
| The Beacon | nonprofit online newsroom | centre (AllSides, low confidence) | open licence | Open licence; city budget, stadium, schools and both state capitals. |
| Missouri Independent | nonprofit online newsroom, state politics | left (Media Bias/Fact Check: Left, High factual); AllSides: Lean Left, low confidence | open licence | Open licence, about six pieces a day on bills, court cases and ballot measures. Belongs to the same network as Stateline, so shared stories are marked. |
| KOMU 8 | local TV station (NBC) | unknown | no ban found | TV station owned by the University of Missouri, so not bound by the bans of the large station groups. Only local and state stories are used. |
| KBIA | public radio (NPR member) | centre-left (Media Bias/Fact Check: Left-Center, High factual) | no ban found | Public radio on council, schools and state ballot issues. Drops out if there is no feed. |
| KSMU Ozarks Public Radio | public radio (NPR member) | centre-left (Media Bias/Fact Check: Left-Center, High factual); AllSides: Lean Left, low confidence | no ban found | The only sizeable free newsroom found in Springfield. Drops out if there is no general feed. |
| Ozark Radio News | radio group news site | unknown | no ban found | Covers the rural south. Mostly community news, so few forecasts are likely. |
| KTTN News | radio news site | unknown | no ban found | Covers the rural north, with council votes and dated meetings. |

### In reserve

| Outlet | Type | Why not first choice |
|---|---|---|
| Columbia Missourian | local newspaper | First reserve. Strong local coverage and an official feed page, but it sells digital access at $10 for 30 days and the number of free articles is unknown. Would be a third Columbia outlet. |
| ABC 17 News (KMIZ) | local TV station (ABC) | Feed is known and the station looks neutral, but the bot clause is ambiguous; the full terms should be read before use. |
| Missourinet | statewide radio news network | Good on state politics with a known feed, but Feedly shows only about 9 articles a week (undated), below the volume needed. |
| KWOS News Radio | news/talk radio | Capital-city news with a known feed; terms, volume and freshness not confirmed. |
| Flatland (Kansas City PBS) | public TV newsroom, online | Its weekly look-ahead names dated events, which suits the method. Volume is unknown and Kansas City already has two picks. |
| NewsTalk KZRG | news/talk radio | Best open option seen for Joplin: city budget and council news in Dec 2026. Moves up if an article feed is confirmed. |
| The Joplin Globe | local daily newspaper | Main paper of the southwest, sells subscriptions; the free share and the feed address are not settled. |
| KRCG 13 | local TV station (CBS) | Would balance the left-of-centre public newsrooms, but terms and feed are both unknown. |
| KRCU Public Radio | public radio (NPR member) | Only open southeast option found; output looks small and no feed address surfaced. |
| St. Joseph Post | radio group news site | Open alternative to the News-Press for the northwest; needs a feed address. |
| St. Joseph News-Press (News-Press NOW) | local newspaper with TV newsroom | Largest northwest newsroom, but subscription-based, no feed address, and the same ambiguous bot clause as KMIZ. |
| Jefferson City News Tribune | local newspaper | Some items are marked subscriber-only, others open. No feed found. The new owner is himself a figure in state politics, which matters for a neutrality note. |
| KOAM News Now | local TV station (CBS) | Last choice for Joplin: the deep-link clause conflicts with storing article links. |
| St. Louis Post-Dispatch | metropolitan daily newspaper | Most important paper in the state and has feeds, but access and terms are unconfirmed. Ask for permission rather than assume. |

### Not taken

| Outlet | Reason |
|---|---|
| The Kansas City Star | Group terms forbid automated access of any kind; McClatchy also restricts archive bots. |
| KSDK 5 On Your Side | Both the old and the new owner's terms forbid it. |
| First Alert 4 (KMOV) | Clearest ban of all groups; it names AI reading, not only training. |
| FOX 2 (KTVI) | Good feed and volume, but the owner's terms forbid it. |
| KMBC 9 | Hearst Television terms forbid automated access. |
| KSHB 41 | Ban stated on the station's own terms page. |
| KCTV5 | Gray's terms name AI reading and crawlers. |
| FOX4 (WDAF) | Same as FOX 2. |
| Columbia Daily Tribune | The owner refuses crawling as a group policy. |
| Springfield News-Leader | The owner refuses crawling as a group policy. |
| KY3 (KYTV) | Gray's terms name AI reading and crawlers. |
| Ozarks First (KOLR 10) | Would fit on feed and volume; excluded by the owner's terms. First to ask for permission in Springfield. |
| KFVS12 Heartland News | Would have covered the southeast, but Gray's terms forbid it. |
| Springfield Daily Citizen | Only selected public-service stories are outside the paywall. A request to the newsroom could change this. |
| Southeast Missourian | Subscription site with a metered paywall (2011 report) and no feed found. |
| Spectrum News St. Louis | Offers feeds, but its terms bar automated access. |
| Springfield Business Journal | Full access is for paid subscribers. |
