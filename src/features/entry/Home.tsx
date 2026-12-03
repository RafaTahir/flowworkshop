import { BookOpen, Building2, LibraryBig, MapPinned, PanelsTopLeft, CalendarDays, MapPin } from 'lucide-react';

export default function Home() {
  return <div className="fe-wrap fe-home">
    <section className="fe-hero" aria-labelledby="fe-home-title">
      <img className="fe-hero-image" src="/cities/nyc-east-river.webp" alt="" fetchPriority="high"/>
      <div className="fe-hero-copy">
        <p className="fe-overline"><span className="fe-rule"/> Featured market</p>
        <h1 id="fe-home-title">Enter New York<br/><em>with a plan.</em></h1>
        <p>Find your first customers, see who already serves them, and decide what to do in your first 90 days.</p>
        <a className="fe-button fe-primary" href="#/entry/new-york"><BookOpen size={18}/>Open the New York market-entry plan</a>
        <a className="fe-hero-secondary" href="#/markets">Explore another market</a>
      </div>
      <a className="fe-photo-credit" aria-label="Lower Manhattan photo credit and source" href="https://commons.wikimedia.org/wiki/File:Lower_Manhattan-East_River.jpg" target="_blank" rel="noreferrer"><MapPin size={13}/> Lower Manhattan</a>
    </section>
    <ul className="fe-facts"><li><MapPinned/><strong>5</strong> boroughs</li><li><PanelsTopLeft/><strong>20</strong> industry sectors</li><li><CalendarDays/><strong>90</strong> days of next steps</li></ul>
    <div className="fe-section-head"><h2>Explore the research</h2></div>
    <div className="fe-paths">
      <a className="fe-path fe-path-feature" href="#/nyc/muslim-markets"><MapPinned/><div><h3>Muslim markets in New York</h3><p>Explore borough evidence, community programs, and demand for halal investing.</p></div></a>
      <a className="fe-path" href="#/nyc/industries"><Building2/><div><h3>NYC industries</h3><p>Compare demand, competitors, and rules across the city’s economy.</p></div></a>
      <a className="fe-path" href="#/nyc/sources"><LibraryBig/><div><h3>Research sources</h3><p>Find the original datasets and see which questions each one can answer.</p></div></a>
    </div>
    <aside className="fe-home-insight"><div><p className="fe-overline">New York City · Household finances</p><h2>Could customers fund an investing account?</h2><p>The city estimated that 7.0% of households lived without a bank account in 2023. The share varied across the five boroughs.</p></div><a className="fe-button" href="#/nyc/sources?topic=households">Compare the borough estimates</a></aside>
  </div>;
}
