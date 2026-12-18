import Link from "next/link";
import { ChartShapes } from "@/components/candle-chart";
import { Closing } from "@/components/closing";
import { CourseShelf } from "@/components/course-shelf";
import { CourseStages } from "@/components/course-stages";
import { FaqList } from "@/components/faq-list";
import { MarketDesk } from "@/components/market-desk";
import { MarketHours } from "@/components/market-hours";
import { PracticeChart } from "@/components/practice-chart";
import { PracticeTrade } from "@/components/practice-trade";
import { TeacherPhoto } from "@/components/teacher-photo";
import { Testimonials } from "@/components/testimonials";
import { getCourseDetails, getFaqs, getMarketCompanies, getOpeningBars, getProfile } from "@/lib/api/client";
import { drawnFrom } from "@/components/market-chart";
import { byMarket } from "@/lib/companies";
import { list, paragraphs, plural } from "@/lib/format";
import { renderTime } from "@/lib/now";
import { hasRecord } from "@/lib/record";
import { HOME_HEADLINE } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [profile, courses, faqs] = await Promise.all([getProfile(), getCourseDetails(), getFaqs()]);
  const own = profile.market_chart_source === "own";
  // Our own chart lists the kind it serves in each market now; TradingView can open only real companies.
  const companies = byMarket(await getMarketCompanies(own ? undefined : "real"));
  const [india, us] = await Promise.all((["india", "us"] as const).map(async (market) => {
    const first = companies[market][0];
    const bars = own && first ? await getOpeningBars(market, first.symbol) : null;
    return bars && drawnFrom(bars);
  }));
  const facts = [
    ["Trading for", profile.years_trading ? plural(profile.years_trading, "year") : null],
    ["Markets", list(profile.markets.map((market) => market.title))],
    ["First rule", profile.approach[0]?.title],
  ].filter(([, value]) => value);

  return (
    <>
      <ChartShapes />
      <section className="hero by-market" aria-labelledby="home-title">
        <div className="sky" data-head="">
          <div className="page">
            <h1 id="home-title"><span className="headline-india">{HOME_HEADLINE.india}</span> <span className="headline-us">{HOME_HEADLINE.us}</span></h1>
            <div className="pitch">
              <p>{profile.short_bio}</p>
              <div>
                <a href={courses.length ? "#courses" : "/courses"} className="button">See the courses</a>
                <a href="#rajesh" className="standalone">Read about Rajesh</a>
              </div>
            </div>
          </div>
        </div>
        <MarketDesk source={profile.market_chart_source} companies={companies} opening={{ india, us }} practice={<PracticeChart />} />
      </section>

      <section id="rajesh" className="teacher page band" aria-labelledby="teacher-title">
        <div className="teacher-photo"><TeacherPhoto {...profile} sizes="(min-width: 1024px) 320px, 272px" /></div>
        <div>
          <h2 id="teacher-title" className="sr-only">Who is teaching</h2>
          <p className="teacher-quote">{paragraphs(profile.story)[0]}</p>
          <p className="mt-5 font-semibold">{profile.name}, trader and teacher</p>
          <dl className="teacher-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="mt-7 flex flex-wrap gap-x-8">
            <Link href="/about" className="standalone">Read Rajesh&apos;s story</Link>
            {hasRecord(profile) ? <Link href="/about#record" className="standalone">Experience and certificates</Link> : null}
          </p>
        </div>
      </section>

      <section className="on-ink band" aria-labelledby="trade-title">
        <div className="page">
          <div className="band-head">
            <h2 id="trade-title" className="type-display">{profile.headline}</h2>
            <p className="text-ink-soft">
              This is the first thing Rajesh teaches. A stop-loss is the price at which you sell if the share falls. Each candle on the
              chart is one day. Choose a stop-loss, see how many shares it allows, then uncover what happened.
            </p>
          </div>
          <PracticeTrade />
        </div>
      </section>

      <CourseStages steps={profile.class_steps} />

      {courses.length ? (
        <CourseShelf courses={courses} />
      ) : (
        <section id="courses" className="courses on-turmeric band page" aria-labelledby="courses-title">
          <h2 id="courses-title" className="type-display">No courses are open right now.</h2>
          <p className="type-lead mt-5 mb-7">Ask Rajesh what he plans to teach next.</p>
          <Link href="/contact" className="button">Ask a question</Link>
        </section>
      )}

      <Testimonials items={profile.testimonials} />

      {faqs.length ? (
        <section className="page band grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-24" aria-labelledby="faq-title">
          <h2 id="faq-title" className="type-display">Common questions</h2>
          <FaqList faqs={faqs} />
        </section>
      ) : null}

      <MarketHours renderedAt={renderTime()} />
      <Closing courses={courses} />
    </>
  );
}
