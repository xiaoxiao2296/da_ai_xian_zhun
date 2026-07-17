import { useGame } from '../store/gameStore';

export default function EventScene() {
  const { currentEvent, resolveEvent, log } = useGame();
  if (!currentEvent) return null;
  return (
    <div className="scene event-scene">
      <h2 className="scene-title">{currentEvent.title}</h2>
      <p className="event-text">{currentEvent.text}</p>
      {log && <p className="event-result">{log}</p>}
      <div className="event-options">
        {currentEvent.options.map((opt, i) => (
          <button key={i} className="event-option" onClick={() => resolveEvent(i)}>
            <strong>{opt.label}</strong>
            <span>{opt.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
