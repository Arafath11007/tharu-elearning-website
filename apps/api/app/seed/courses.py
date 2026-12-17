"""Demo courses. Placeholder text, editable in the admin after the first start.

A lesson is (kind, minutes, title, summary) with an optional caution at the end.
"""

from typing import Any

RULES_CHANGE = "Rates and limits change. Confirm the current rule before you act on it."
ASK_A_PROFESSIONAL = (
    "This is general education, not tax advice. "
    "Check the current rule with a chartered accountant before you act on it."
)
EXCHANGE_RULES = "Exchange rules change. Confirm the current ones on the exchange's own site."
BROKER_CHARGES = "Charges differ between brokers and change. Check the current rate card."

COURSES: list[dict[str, Any]] = [
    {
        "slug": "market-foundations",
        "title": "Market foundations",
        "summary": "What a share is, how an order reaches the exchange, and what a trade can cost you. "
        "Start here if you have never placed an order.",
        "description": "This course explains how the Indian stock market works before it asks you to "
        "decide anything. You learn what you own when you buy a share, who stands between you and the "
        "exchange, and how to read a simple price chart.\n\n"
        "The last week is about protection. You write down what you can afford to lose, learn to spot "
        "common frauds and complete a full trade on paper. No real money is needed at any point.",
        "market": "india",
        "level": "beginner",
        "delivery": "recorded",
        "duration_weeks": 4,
        "format": "Recorded lessons with paper exercises",
        "prerequisites": "None. You need a phone or computer and a notebook.",
        "who_for": [
            "You have never bought a share, or bought one without knowing how it worked.",
            "You want to understand the words before you choose a broker.",
            "You prefer to practise on paper first.",
        ],
        "who_not_for": [
            "You want someone to tell you which shares to buy.",
            "You already read charts and place stop-loss orders with ease.",
            "You need this money back soon. A course cannot make trading safe for it.",
        ],
        "outcomes": [
            "Explain what a share is and why its price moves.",
            "Follow an order from your broker to your demat account, where your shares are held.",
            "Choose between a market, limit and stop-loss order.",
            "Read a daily candlestick chart with volume.",
            "Work out the full cost of a trade before placing it.",
            "Recognise the common signs of an investment fraud.",
        ],
        "format_details": [
            "Short recorded lessons you can pause and repeat.",
            "At least one paper exercise each week, with Rajesh's notes to compare.",
            "Study at the suggested pace or your own.",
            "No live sessions.",
            "Send questions by email.",
        ],
        "price_amount": 4999,
        "weeks": [
            (
                "What you own when you buy a share",
                "Companies, shares and exchanges in plain words.",
                [
                    (
                        "video",
                        9,
                        "How this course works",
                        "What the four weeks cover, what they leave out, and how to use the exercises.",
                    ),
                    (
                        "video",
                        14,
                        "What a share is",
                        "Ownership, voting rights and dividends, using a small shop with ten owners.",
                    ),
                    (
                        "video",
                        12,
                        "Why companies list",
                        "How a company raises money from the public and what changes after listing.",
                    ),
                    (
                        "video",
                        16,
                        "Why prices move",
                        "Buyers, sellers and expectations. Why good news can come with a falling price.",
                    ),
                    (
                        "exercise",
                        20,
                        "Read one company's page",
                        "Find the sector, size and latest annual report of a company you already know.",
                    ),
                ],
            ),
            (
                "From your phone to the exchange",
                "Who handles your order and what each of them charges.",
                [
                    (
                        "video",
                        15,
                        "Brokers, depositories and the exchange",
                        "What each one does, and where your shares are actually held.",
                    ),
                    (
                        "video",
                        13,
                        "Market, limit and stop-loss orders",
                        "What each order promises and what it does not.",
                    ),
                    (
                        "video",
                        11,
                        "The trading day and settlement",
                        "The regular session, the opening minutes, and when shares and money change hands.",
                        EXCHANGE_RULES,
                    ),
                    (
                        "reading",
                        10,
                        "What a trade costs",
                        "Brokerage, taxes and fees, line by line on a sample contract note.",
                        BROKER_CHARGES,
                    ),
                    (
                        "exercise",
                        20,
                        "Add up the cost of one trade",
                        "Use a sample contract note to work out the price at which a trade breaks even.",
                    ),
                ],
            ),
            (
                "Your first chart",
                "Candles, time and volume, without any indicators.",
                [
                    (
                        "video",
                        13,
                        "Reading one candle",
                        "Open, high, low and close, and what a single candle cannot tell you.",
                    ),
                    (
                        "video",
                        17,
                        "A month of candles",
                        "Follow a historical chart day by day and describe it in plain words.",
                    ),
                    (
                        "video",
                        11,
                        "Volume",
                        "What volume counts, and when a price move with little volume deserves doubt.",
                    ),
                    (
                        "exercise",
                        25,
                        "Describe three charts",
                        "Write two sentences about each historical chart, then compare with Rajesh's notes.",
                    ),
                ],
            ),
            (
                "Before you risk any money",
                "Losses, fraud and one complete plan on paper.",
                [
                    (
                        "video",
                        16,
                        "How much can you lose?",
                        "Separate the money you live on from money you could lose, and set a limit for one trade.",
                    ),
                    (
                        "video",
                        14,
                        "Where a stop-loss helps and where it fails",
                        "Gaps, thin trading and why your exit can be worse than planned.",
                    ),
                    (
                        "video",
                        12,
                        "Spotting a fraud",
                        "Guaranteed income, tip groups, copied logos and requests for your password.",
                    ),
                    (
                        "exercise",
                        35,
                        "One trade on paper",
                        "Plan an entry, a stop-loss and a number of shares on a historical chart, then uncover the result.",
                    ),
                    (
                        "reading",
                        8,
                        "Where to go next",
                        "A short checklist to see whether you are ready for the price action course.",
                    ),
                ],
            ),
        ],
        "faqs": [
            (
                "Do I need a demat account for this course?",
                "No. All the exercises use sample documents and historical charts. You can open an account later, once you know what to compare.",
            ),
            (
                "Does it cover mutual funds, futures or options?",
                "No. It covers buying and selling shares. Futures and options carry risks that need their own preparation.",
            ),
            (
                "What if I take longer than four weeks?",
                "That is fine. Four weeks is a suggested pace. The lessons are recorded, so you set the speed.",
            ),
        ],
    },
    {
        "slug": "reading-price-action",
        "title": "Reading price action",
        "summary": "Price action means how a share's price moves. Learn to read it on a chart, along with "
        "volume, the number of shares traded, and turn what you see into a written plan.",
        "description": "Price action means reading the chart itself instead of relying on indicators. In "
        "this course you mark up historical charts from Indian and US markets, one day at a time, with "
        "the later days hidden.\n\n"
        "You will meet setups that failed as well as ones that worked. The aim is a plan you can explain: "
        "what you see, where you would be wrong, and what you will do then. A live session every second "
        "week gives you the chance to ask about your own markings.",
        "market": "both",
        "level": "intermediate",
        "delivery": "recorded_with_live",
        "duration_weeks": 6,
        "format": "Recorded lessons, with a live session every second week",
        "prerequisites": "Reading a candlestick chart and the basic order types. "
        "Market foundations covers both.",
        "who_for": [
            "You know the basics but every chart looks different to you.",
            "You use several indicators and cannot say what each one adds.",
            "You want a repeatable way to write a plan before you act.",
        ],
        "who_not_for": [
            "You have never read a candlestick chart. Start with Market foundations.",
            "You want alerts or ready-made signals.",
            "You want a pattern that always works. There is none.",
        ],
        "outcomes": [
            "Mark trend, range and turning points on a daily chart.",
            "Draw support and resistance as zones and say why they matter.",
            "Tell a breakout from a false one, and accept when you cannot.",
            "Compare two timeframes without mixing up their messages.",
            "Write a plan with an entry, a stop-loss and an exit.",
            "Review a losing plan without changing the rules afterwards.",
        ],
        "format_details": [
            "Recorded lessons on historical charts, studied in your own time.",
            "Marking exercises with the later days hidden.",
            "Three live sessions with Rajesh, in weeks 2, 4 and 6.",
            "Weeks with a live session take longer.",
            "Live sessions discuss historical charts only.",
        ],
        "price_amount": 9999,
        "weeks": [
            (
                "Trend and range",
                "Describe what the price has been doing before guessing what it does next.",
                [
                    (
                        "video",
                        10,
                        "Price before indicators",
                        "What an indicator is made from, and why we start without one.",
                    ),
                    (
                        "video",
                        18,
                        "Highs, lows and trend",
                        "Mark swing points and decide whether a chart is rising, falling or neither.",
                    ),
                    (
                        "video",
                        15,
                        "Living with a range",
                        "How ranges form, and why many plans fail in the middle of one.",
                    ),
                    (
                        "exercise",
                        30,
                        "Label twelve charts",
                        "Trend, range or unclear? Unclear is a correct answer.",
                    ),
                ],
            ),
            (
                "Support and resistance",
                "Find the areas where traders changed their minds before.",
                [
                    (
                        "video",
                        17,
                        "Zones, not lines",
                        "Why a level is an area, and how wide to draw it.",
                    ),
                    (
                        "video",
                        14,
                        "When a level has worn out",
                        "Repeated tests, role changes and levels that are too old to matter.",
                    ),
                    (
                        "video",
                        12,
                        "Round numbers and gaps",
                        "How they attract attention, and what happens to orders around them.",
                    ),
                    (
                        "exercise",
                        25,
                        "Mark levels with the future hidden",
                        "Draw your zones, uncover twenty days, then count which ones held.",
                    ),
                    (
                        "live",
                        60,
                        "Live session: your levels",
                        "Rajesh goes through students' markings on historical charts and answers questions.",
                    ),
                ],
            ),
            (
                "Candles in context",
                "The same candle means different things in different places.",
                [
                    (
                        "video",
                        13,
                        "Rejection and follow-through",
                        "What a long shadow shows, and why the next candle matters.",
                    ),
                    (
                        "video",
                        16,
                        "Candle patterns without the names",
                        "Read who gained ground that day instead of memorising thirty labels.",
                    ),
                    (
                        "video",
                        11,
                        "Volume as a second opinion",
                        "Use volume to question a move, not to confirm what you hoped for.",
                    ),
                    (
                        "exercise",
                        25,
                        "Same candle, three places",
                        "Compare one candle shape in a trend, at a level and in a range.",
                    ),
                ],
            ),
            (
                "Breakouts and false breakouts",
                "Plan for both, since you cannot know which one you have.",
                [
                    (
                        "video",
                        19,
                        "Anatomy of a breakout",
                        "The range before, the close outside it, and the retest that may never come.",
                    ),
                    (
                        "video",
                        15,
                        "How a breakout fails",
                        "Three historical failures, and where each plan was proved wrong.",
                    ),
                    ("video", 10, "Doing nothing", "Conditions in which waiting is the plan."),
                    (
                        "exercise",
                        30,
                        "Plan six breakouts",
                        "Write entry, stop-loss and exit for each before uncovering the result.",
                    ),
                    (
                        "live",
                        60,
                        "Live session: failed plans",
                        "A close look at plans that lost, and whether the plan or the luck was poor.",
                    ),
                ],
            ),
            (
                "Two timeframes and two markets",
                "Add context without adding confusion.",
                [
                    (
                        "video",
                        16,
                        "Weekly first, then daily",
                        "Use the larger chart for direction and the smaller one for detail.",
                    ),
                    (
                        "video",
                        14,
                        "Indian and US charts side by side",
                        "Trading hours, overnight gaps and results days change how a chart behaves.",
                        EXCHANGE_RULES,
                    ),
                    (
                        "video",
                        12,
                        "Results days and other known events",
                        "How to check the calendar before you trust a level.",
                    ),
                    (
                        "exercise",
                        25,
                        "When timeframes disagree",
                        "Find three charts where weekly and daily disagree, and write what you would do.",
                    ),
                ],
            ),
            (
                "Your written plan",
                "Put it together and review it honestly.",
                [
                    (
                        "video",
                        18,
                        "A plan on one page",
                        "What you see, where you are wrong, how much you risk and when you leave.",
                    ),
                    (
                        "video",
                        13,
                        "Keeping a journal",
                        "Record the reason before the result, so that you can learn from both.",
                    ),
                    (
                        "video",
                        15,
                        "Reviewing ten plans",
                        "Look for habits across many plans instead of judging one.",
                    ),
                    (
                        "exercise",
                        45,
                        "Final chart",
                        "Plan one full trade on an unseen historical chart and write your own review.",
                    ),
                    (
                        "live",
                        75,
                        "Live session: final reviews",
                        "Students present a plan, and Rajesh comments on the reasoning.",
                    ),
                ],
            ),
        ],
        "faqs": [
            (
                "When are the live sessions?",
                "Rajesh gives the dates by email before you join. Times are always in Indian time.",
            ),
            (
                "What if I cannot attend a live session?",
                "You can send your question beforehand. Ask Rajesh how he shares the discussion with students who miss a session.",
            ),
            (
                "Which software do I need?",
                "Any charting site that shows daily and weekly candles. The exercises come as images and a worksheet, so nothing has to be bought.",
            ),
        ],
    },
    {
        "slug": "risk-and-position-sizing",
        "title": "Risk and position sizing",
        "summary": "Decide how much you could lose on a trade, then work out how many shares that allows. "
        "This is called position sizing. It works the same way in both markets.",
        "description": "Most trading courses treat risk as the last chapter. This one is only about risk. "
        "You set a limit for a single trade, for a bad week and for everything you hold at once, and you "
        "learn the arithmetic that connects them.\n\n"
        "The examples use round numbers and historical charts. You leave with a worksheet of your own and "
        "a short set of rules to follow when you are not thinking clearly.",
        "market": "both",
        "level": "all_levels",
        "delivery": "recorded_with_live",
        "duration_weeks": 3,
        "format": "Recorded lessons, with one live question session",
        "prerequisites": "Basic arithmetic, and knowing that a stop-loss is the price at which you sell "
        "if a share falls. New to shares? Take Market foundations first.",
        "who_for": [
            "You choose the number of shares by feel.",
            "One bad trade has undone weeks of careful ones.",
            "You know how to buy a share and want to learn limits before you trade.",
        ],
        "who_not_for": [
            "You want to trade with borrowed money to recover a loss.",
            "You are looking for entry signals. This course has none.",
            "You already follow written limits and review them regularly.",
        ],
        "outcomes": [
            "Set the most you will lose on one trade, in rupees.",
            "Work out the number of shares from your entry and stop-loss.",
            "Allow for gaps, costs and slippage in that number.",
            "See when several trades are really one large risk.",
            "Decide in advance when to stop for the day or the week.",
            "Keep a risk worksheet and use it before each order.",
        ],
        "format_details": [
            "Recorded lessons with a worksheet you build as you go.",
            "Sizing exercises for Indian and US shares.",
            "One live question session with Rajesh in week 3.",
            "Study at the suggested pace or your own.",
            "Weeks with a live session take longer.",
        ],
        "price_amount": 5999,
        "weeks": [
            (
                "The size of one trade",
                "One calculation, used every time.",
                [
                    (
                        "video",
                        12,
                        "Start from the loss",
                        "Why the number of shares is the last thing you decide.",
                    ),
                    (
                        "video",
                        18,
                        "The sizing calculation",
                        "Amount at risk divided by the distance to your stop-loss, worked through slowly.",
                    ),
                    (
                        "video",
                        14,
                        "Choosing your limit",
                        "What different limits feel like after five losses in a row.",
                    ),
                    (
                        "exercise",
                        30,
                        "Size ten trades",
                        "Work out the shares for ten examples, including two you should refuse.",
                    ),
                ],
            ),
            (
                "When the plan meets the market",
                "Why the real loss can be larger than the planned one.",
                [
                    (
                        "video",
                        16,
                        "Gaps and slippage",
                        "Historical charts where the stop-loss was filled far from its price.",
                    ),
                    (
                        "video",
                        11,
                        "Costs on small trades",
                        "How fixed fees change the arithmetic when the position is small.",
                        BROKER_CHARGES,
                    ),
                    (
                        "video",
                        17,
                        "Borrowed money",
                        "How leverage multiplies a mistake, and how a forced exit happens.",
                    ),
                    (
                        "video",
                        13,
                        "Five trades, one risk",
                        "Shares in the same sector often fall together. Add up what you hold.",
                    ),
                    (
                        "exercise",
                        30,
                        "Stress-test a portfolio",
                        "Apply one bad morning to five open trades and see what is left.",
                    ),
                ],
            ),
            (
                "Limits for bad days",
                "Rules written while calm, for use when you are not.",
                [
                    (
                        "video",
                        15,
                        "The arithmetic of recovery",
                        "Why a deep loss needs a much larger gain just to get back to the start.",
                    ),
                    (
                        "video",
                        12,
                        "Daily and weekly stops",
                        "Decide when to close the screen, and how to come back.",
                    ),
                    (
                        "video",
                        10,
                        "Revenge trades and other habits",
                        "Notice the moment you start trading to feel better.",
                    ),
                    (
                        "exercise",
                        40,
                        "Write your own rules",
                        "One page with your limits, your worksheet and the date you will review them.",
                    ),
                    (
                        "live",
                        60,
                        "Live questions",
                        "Bring your worksheet. Rajesh answers questions about limits and sizing.",
                    ),
                ],
            ),
        ],
        "faqs": [
            (
                "Is three weeks enough to learn this?",
                "It is enough to learn the calculations and write your limits. Keeping to them takes longer, which is why the last lesson sets a review date.",
            ),
            (
                "I only invest for the long term. Is it still useful?",
                "Partly. Sizing and the lesson on holding similar shares still apply. The parts on daily limits matter less to you.",
            ),
            (
                "Will you review my own trades?",
                "Not as advice on what to buy or sell. You can ask how a calculation works, using a made-up or historical example.",
            ),
        ],
    },
    {
        "slug": "us-stocks-from-india",
        "title": "US stocks from India",
        "summary": "How a person living in India can buy US shares, and the questions to settle first "
        "about sending money abroad, tax and currency.",
        "description": "Buying a US share from India involves two countries, two currencies and two sets of "
        "rules. This course explains the route at a high level, so you know which questions to ask your "
        "bank, broker and chartered accountant.\n\n"
        "It also covers what is different on the chart: evening hours in India, results season and the "
        "effect of the rupee on every position. Rules on remittance and tax change. Lessons that depend on "
        "them carry a caution and should be checked against official sources.",
        "market": "us",
        "level": "intermediate",
        "delivery": "recorded",
        "duration_weeks": 5,
        "format": "Recorded lessons with checklists and worksheets",
        "prerequisites": "The basic order types, and working out how many shares to buy. Market foundations "
        "and Risk and position sizing cover these.",
        "who_for": [
            "You understand the Indian market and want to see what changes with the US.",
            "You want to know the paperwork before you open an account abroad.",
            "You want to see how the dollar affects your result in rupees.",
        ],
        "who_not_for": [
            "You have not yet placed an order or planned one on paper.",
            "You need personal tax or legal advice. Ask a qualified professional.",
            "You are not a resident of India. The remittance and tax lessons may not fit you.",
        ],
        "outcomes": [
            "Describe the usual routes from an Indian bank account to a US share.",
            "List the remittance questions to settle with your bank first.",
            "Know which taxes may apply, and what to ask your accountant.",
            "Separate the movement of a share from the movement of the dollar.",
            "Plan around US trading hours and results season in Indian time.",
            "Compare US brokers on protection, fees and paperwork.",
        ],
        "format_details": [
            "Checklists for your bank, broker and accountant.",
            "A caution on each lesson that covers rules that change.",
            "Study at the suggested pace or your own.",
            "No live sessions.",
        ],
        "price_amount": 11999,
        "weeks": [
            (
                "How the US market differs",
                "Exchanges, hours and habits, seen from India.",
                [
                    (
                        "video",
                        12,
                        "NYSE, Nasdaq and the indices",
                        "Where US shares trade and what the well-known indices measure.",
                    ),
                    (
                        "video",
                        14,
                        "US hours in Indian time",
                        "Why the session moves by an hour twice a year, and what trading at night asks of you.",
                        EXCHANGE_RULES,
                    ),
                    (
                        "video",
                        15,
                        "Results season",
                        "How quarterly results cause gaps, shown on historical charts.",
                    ),
                    (
                        "exercise",
                        20,
                        "Plan a week around your sleep",
                        "Mark the US session on your own week and decide which hours you would not trade.",
                    ),
                ],
            ),
            (
                "Getting money there",
                "The route for sending money abroad, and its limits.",
                [
                    (
                        "video",
                        18,
                        "The Liberalised Remittance Scheme",
                        "What the scheme is for, who can use it, and why there is a yearly limit.",
                        RULES_CHANGE,
                    ),
                    (
                        "video",
                        13,
                        "Tax collected when you remit",
                        "Why a bank may collect tax at source, and how it may be claimed later.",
                        ASK_A_PROFESSIONAL,
                    ),
                    (
                        "video",
                        11,
                        "What a transfer costs",
                        "Exchange-rate margin, bank charges and the cost of bringing money back.",
                        "Charges differ between banks and change. Ask for the current figures in writing.",
                    ),
                    (
                        "reading",
                        10,
                        "What the scheme does not allow",
                        "Uses that are restricted, such as trading on margin abroad, and where to read the official list.",
                        RULES_CHANGE,
                    ),
                    (
                        "exercise",
                        20,
                        "Questions for your bank",
                        "Fill in a checklist and work out the full cost of one sample transfer.",
                    ),
                ],
            ),
            (
                "Accounts and protection",
                "Choose a route and know what happens if a firm fails.",
                [
                    (
                        "video",
                        16,
                        "Routes to a US share",
                        "Foreign brokers, Indian platforms with a foreign partner, and funds listed in India.",
                        "Available routes and their rules change. Confirm that a provider is allowed to serve you.",
                    ),
                    (
                        "video",
                        12,
                        "Who holds your shares",
                        "Custody, investor protection schemes and what they do not cover.",
                        "Coverage and limits change. Read the scheme's own page.",
                    ),
                    (
                        "video",
                        9,
                        "Fractional shares",
                        "What you own when you buy part of a share, and what you may give up.",
                    ),
                    (
                        "exercise",
                        25,
                        "Compare two providers",
                        "Use a worksheet to compare fees, protection, paperwork and how to leave.",
                    ),
                ],
            ),
            (
                "Tax and records",
                "Enough to ask good questions and keep the right papers.",
                [
                    (
                        "video",
                        17,
                        "Dividends and tax in two countries",
                        "Why tax may be withheld in the US, and how the treaty with India can matter.",
                        ASK_A_PROFESSIONAL,
                    ),
                    (
                        "video",
                        15,
                        "Selling a US share",
                        "How holding period and exchange rate can enter an Indian tax calculation.",
                        ASK_A_PROFESSIONAL,
                    ),
                    (
                        "video",
                        14,
                        "Reporting foreign assets",
                        "Why an Indian tax return may ask about shares held abroad, even without a sale.",
                        ASK_A_PROFESSIONAL,
                    ),
                    (
                        "reading",
                        12,
                        "US estate tax",
                        "Why US shares can matter to your family after a death, and whom to ask.",
                        ASK_A_PROFESSIONAL,
                    ),
                    (
                        "exercise",
                        25,
                        "Build a record sheet",
                        "Set up one sheet for dates, amounts, exchange rates and documents.",
                    ),
                ],
            ),
            (
                "Currency and a complete plan",
                "Two things move at once: the share and the dollar.",
                [
                    (
                        "video",
                        16,
                        "Your result in rupees",
                        "Split one historical trade into the share's part and the currency's part.",
                    ),
                    (
                        "video",
                        13,
                        "When the rupee moves against you",
                        "Currency risk when you send money out and when you bring it back.",
                    ),
                    (
                        "video",
                        12,
                        "Position size in two currencies",
                        "Set your limit in rupees, then size the trade in dollars.",
                    ),
                    (
                        "exercise",
                        40,
                        "Plan one trade from start to finish",
                        "Transfer cost, size, stop-loss, currency and records, using a historical chart.",
                    ),
                ],
            ),
        ],
        "faqs": [
            (
                "Is this tax or legal advice?",
                "No. It is general education. Rules change and your case may differ, so confirm everything with your bank and a chartered accountant.",
            ),
            (
                "Do you recommend a broker or platform?",
                "No. The course gives you questions to compare providers with. The choice is yours.",
            ),
            (
                "Do I have to stay up at night?",
                "No. The lessons are recorded. If you later trade US shares, the regular session runs through the Indian evening and night, so week 1 helps you decide whether that suits you.",
            ),
            (
                "How much money do I need to send abroad?",
                "None for the course. The exercises use sample amounts.",
            ),
        ],
    },
]
