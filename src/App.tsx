import { useEffect } from 'react';
import { Hud } from './components/Hud';
import { useStrings } from './i18n';
import { Playground } from './scene/Playground';
import { useGameAudio } from './services/useGameAudio';

export function App() {
  useGameAudio();
  const { locale, appTitle } = useStrings();
  useEffect(() => {
    document.documentElement.lang = locale.slice(0, 2);
    document.title = appTitle;
  }, [locale, appTitle]);
  return (
    <main className="app-shell" onContextMenu={(event) => event.preventDefault()}>
      <Playground />
      <Hud />
    </main>
  );
}
