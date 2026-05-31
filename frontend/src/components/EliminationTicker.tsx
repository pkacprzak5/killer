import { EliminationEvent } from "../types";
import { formatRelativeTime, useRelativeTimeNow } from "../hooks/useRelativeTime";

type Props = {
    events: EliminationEvent[] | undefined;
};

export function EliminationTicker({ events }: Props) {
    const now = useRelativeTimeNow();

    return (
        <section className="panel">
            <header className="panel__header">
                <h2>Elimination Feed</h2>
            </header>
            <div className="panel__body ticker">
                {events && events.length > 0 ? (
                    <ul className="ticker__list">
                        {events.map((event) => (
                            <li key={event.occurredAt} className="ticker__item">
                                <span className="ticker__attacker">{event.attacker}</span>
                                <span className="ticker__icon">×</span>
                                <span className="ticker__victim">{event.victim}</span>
                                <span className="ticker__time">
                                    {formatRelativeTime(event.occurredAt, now)}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="panel__empty">No eliminations recorded yet.</p>
                )}
            </div>
        </section>
    );
}
