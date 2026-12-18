// The text of docs/legal-copy.md, with the market chart and storage parts from docs/redesign/copy-v2.md, sections 7 and 8. [ ] marks a blank that only the owner or a lawyer can fill.

export type LegalText = { title: string; sections: { heading: string; id?: string; blocks: (string | string[])[] }[] };

export const LEGAL = {
  disclaimer: {
    title: "Disclaimer",
    sections: [
      {
        heading: "Education only",
        blocks: [
          "EduFex teaches how stock markets, charts and risk work. Nothing on this site or in the courses is investment, tax or legal advice, or a recommendation to buy, sell or hold any security.",
        ],
      },
      {
        heading: "Trading can lose money",
        blocks: [
          "You can lose some or all of the money you put into trading. A stop-loss can fill at a worse price than planned. Past prices do not tell you what will happen next.",
        ],
      },
      {
        heading: "No promised results",
        blocks: [
          "EduFex does not promise returns, income or success. What you decide to do with your money is your own responsibility. Speak to a qualified adviser about your own situation.",
        ],
      },
      {
        heading: "Examples",
        blocks: [
          "The practice charts use invented names and invented prices. Courses may use historical prices. Both are for learning only.",
        ],
      },
      {
        heading: "The market chart",
        blocks: [
          "The Home page can show a price chart of a real company, or of an invented company labelled as invented. It opens on the first company in the list, and you can choose another. The list is not a recommendation. The chart shows either delayed prices from TradingView, real prices at least 35 days old from our own chart, or invented prices that are labelled as invented. Real prices may be wrong. Do not use any of them to make a trading decision. [Needs legal review.]",
        ],
      },
      {
        heading: "US markets",
        blocks: [
          "Investing abroad adds currency risk, tax duties and limits on sending money out of India. These rules change. Check the current rule with your bank or a qualified adviser before you act.",
        ],
      },
      {
        heading: "Registration",
        blocks: [
          "[Owner and lawyer to state Rajesh's regulatory status in India, including whether he holds any SEBI registration.]",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy",
    sections: [
      {
        heading: "Who is responsible",
        blocks: [
          "EduFex is run by [legal name and address]. For questions about your data, write to [privacy contact email].",
        ],
      },
      {
        heading: "What we collect",
        blocks: [
          "When you send a message through the form (an enquiry), we store:",
          ["your name and email address", "your phone number, if you give it", "the course you choose, if any", "your question, if you write one", "when you agreed to this and when you sent the form", "whether we have replied, and whether the email telling Rajesh about it was sent"],
          "The form also has a hidden field that people cannot see. If it is filled in, we treat the message as spam and store nothing.",
        ],
      },
      {
        heading: "Why we use it",
        blocks: [
          "We use these details only to answer your enquiry, with your consent. We do not sell them or send you advertising.",
        ],
      },
      {
        heading: "Your network address",
        blocks: [
          "To stop the form being flooded, the server keeps your IP address in memory for a short time and counts your attempts. It is not saved with your enquiry. [Hosting provider's own logs: to be confirmed.]",
        ],
      },
      {
        heading: "The market chart on the Home page",
        id: "market-chart",
        blocks: [
          "The Home page can show a price chart, in one of two ways. Our own chart: the prices come from our server and nothing is sent to anyone else. The TradingView chart: your browser gets the chart directly from TradingView, a separate company. This starts when you open the Home page, before you choose a company. [Needs legal review.]",
          "When the TradingView chart is on, TradingView receives:",
          ["your IP address", "the address of the page you are on", "the company shown on the chart, including any you choose", "details that browsers send with every request, such as your browser type"],
          "TradingView decides how it uses these details. Its [privacy policy](https://www.tradingview.com/privacy-policy/) explains this. Your details may be handled outside India. [Countries, and TradingView's role under Indian law: lawyer to confirm.]",
          "With our own chart, your browser asks our server for the prices of the company you choose. We do not keep a record of which company that was. [Needs legal review.] We do not send TradingView anything you write in the enquiry form.",
          "When the chart is off, or your browser blocks it, the page shows a practice chart with invented prices. Our own chart can also show invented prices; it says so under the chart. [Needs legal review.]",
          "When we fetch prices from a data provider, our server asks for them; no visitor details are sent. [Needs legal review.]",
        ],
      },
      {
        heading: "Cookies and storage in your browser",
        blocks: [
          "This site sets no advertising or tracking cookies. It may remember in your browser that you closed the announcement or have seen the opening animation. That note stays on your device.",
          "The TradingView chart may set its own cookies or store data in your browser. [List what it stores, after testing the live site. Lawyer to say whether consent is needed first.]",
        ],
      },
      {
        heading: "Who can see it",
        blocks: [
          "Rajesh, and people who run the site for him. Each enquiry is also sent to Rajesh by email, through [email provider], so he can reply to you. The data is stored with [hosting provider and country].",
        ],
      },
      {
        heading: "How long we keep it",
        blocks: [
          "[Retention period: owner to decide.]",
        ],
      },
      {
        heading: "Your choices",
        blocks: [
          "You can ask to see, correct or delete your details, or withdraw your consent, by writing to [privacy contact email]. Withdrawing consent means we can no longer answer your enquiry. If our answer does not settle a complaint, [complaint route to be confirmed by the lawyer].",
        ],
      },
      {
        heading: "If you are under 18",
        blocks: [
          "Please do not send this form yourself. [Process for a parent or guardian: to be confirmed.]",
        ],
      },
    ],
  },
  terms: {
    title: "Terms",
    sections: [
      {
        heading: "About these terms",
        blocks: [
          "These terms cover your use of this website. It is run by [legal name and address].",
        ],
      },
      {
        heading: "What this site does",
        blocks: [
          "The site describes Rajesh's courses and lets you send an enquiry. You cannot buy a course, pay or open an account here. Sending an enquiry is not an order and creates no contract for a course.",
        ],
      },
      {
        heading: "Course details",
        blocks: [
          "Prices, lessons and suggested pace can change. Rajesh confirms the current details by email before you join. Any course you take will have its own terms: [course terms to be supplied].",
        ],
      },
      {
        heading: "Using the content",
        blocks: [
          "You may read and share links to this site. Do not copy, sell or republish its text, charts or course material without written permission.",
        ],
      },
      {
        heading: "Fair use",
        blocks: [
          "Do not send false details, try to break the site, or send automated enquiries.",
        ],
      },
      {
        heading: "Responsibility",
        blocks: [
          "The site is for education and comes with the [Disclaimer](/disclaimer). [Limits of liability: lawyer to draft.]",
        ],
      },
      {
        heading: "Law",
        blocks: [
          "[Governing law and courts: to be confirmed.]",
        ],
      },
    ],
  },
  refunds: {
    title: "Refunds",
    sections: [
      {
        heading: "No payments on this site",
        blocks: [
          "This site does not take payments, so there is nothing here to refund. Sending an enquiry is free.",
        ],
      },
      {
        heading: "If you join a course",
        blocks: [
          "Rajesh explains how to pay by email. Ask for the refund terms in writing before you pay.",
        ],
      },
      {
        heading: "Refund terms for courses",
        blocks: [
          "[Owner to decide: whether refunds are offered, for how long, what happens once lessons have been opened, and how to ask.]",
        ],
      },
    ],
  },
} satisfies Record<string, LegalText>;
