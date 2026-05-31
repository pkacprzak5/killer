import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { formatRelativeTime, useRelativeTimeNow } from "../hooks/useRelativeTime";
export function EliminationTicker({ events }) {
    const now = useRelativeTimeNow();
    return (_jsxs("section", { className: "panel", children: [_jsx("header", { className: "panel__header", children: _jsx("h2", { children: "Elimination Feed" }) }), _jsx("div", { className: "panel__body ticker", children: events && events.length > 0 ? (_jsx("ul", { className: "ticker__list", children: events.map((event) => (_jsxs("li", { className: "ticker__item", children: [_jsx("span", { className: "ticker__attacker", children: event.attacker }), _jsx("span", { className: "ticker__icon", children: "\u00D7" }), _jsx("span", { className: "ticker__victim", children: event.victim }), _jsx("span", { className: "ticker__time", children: formatRelativeTime(event.occurredAt, now) })] }, event.occurredAt))) })) : (_jsx("p", { className: "panel__empty", children: "No eliminations recorded yet." })) })] }));
}
