import { LeaderboardEntry } from "../types";

type Props = {
    title: string;
    entries: LeaderboardEntry[] | undefined;
    emptyMessage?: string;
    highlightActive?: boolean;
};

export function Leaderboard({ title, entries, emptyMessage, highlightActive }: Props) {
    return (
        <section className="panel">
            <header className="panel__header">
                <h2>{title}</h2>
            </header>
            <div className="panel__body">
                {entries && entries.length > 0 ? (
                    <ul className="leaderboard">
                        {entries.map((entry, index) => (
                            <li
                                key={entry.nickname + index}
                                className={`leaderboard__item ${highlightActive && entry.active ? "leaderboard__item--active" : ""
                                    }`}
                            >
                                <div className="leaderboard__rank">{index + 1}</div>
                                <div className="leaderboard__info">
                                    <span className="leaderboard__nickname">{entry.nickname}</span>
                                    {entry.active === false && (
                                        <span className="leaderboard__status">Eliminated</span>
                                    )}
                                </div>
                                <div className="leaderboard__score">
                                    {entry.eliminations}
                                    <span>kills</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="panel__empty">{emptyMessage ?? "No data yet."}</p>
                )}
            </div>
        </section>
    );
}
