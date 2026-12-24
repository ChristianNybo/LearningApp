import { Hud } from './components/Hud';
import { Playground } from './scene/Playground';
import { useGameAudio } from './services/useGameAudio';

export function App() {
  useGameAudio();
  return (
    <main className="app-shell" onContextMenu={(event) => event.preventDefault()}>
      <Playground />
      <Hud />
    </main>
  );
}
