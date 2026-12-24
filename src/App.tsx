import { Hud } from './components/Hud';
import { Playground } from './scene/Playground';

export function App() {
  return (
    <main className="app-shell" onContextMenu={(event) => event.preventDefault()}>
      <Playground />
      <Hud />
    </main>
  );
}
