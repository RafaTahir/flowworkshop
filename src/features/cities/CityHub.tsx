import { useEffect } from 'react';
import CityFlyover from './CityFlyover';
import { cityHubGuide, cityHubMainId, cityHubSections } from './cityHubPresentation';
import { CityHubView } from './CityHubView';
import './cityHub.css';

const cityHubAnchors = new Set<string>([cityHubMainId, ...cityHubSections.map(section => section.id)]);

export default function CityHub({ cityId }: { cityId: string }) {
  useEffect(() => {
    let frame = 0;
    function focusSection() {
      window.cancelAnimationFrame(frame);
      const anchor = window.location.hash.slice(1);
      if (!cityHubAnchors.has(anchor)) return;
      frame = window.requestAnimationFrame(() => {
        const target = document.getElementById(anchor);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: 'start' });
      });
    }
    focusSection();
    window.addEventListener('hashchange', focusSection);
    window.addEventListener('popstate', focusSection);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', focusSection);
      window.removeEventListener('popstate', focusSection);
    };
  }, [cityId]);
  const page = cityHubGuide(cityId);
  if (!page) return null;
  return <CityHubView page={page} liveMedia={<CityFlyover key={cityId} media={page.media}/>}/>;
}
