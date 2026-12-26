import { useEffect, useRef, useState } from "react";
import { deal, openingOdds, isExact, ranks, suits, handName } from "./cards";
import ui from "./Demo.module.css";
import styles from "./PokerDemo.module.css";

const opening = [12, 11, -1, -1, -1, -1, -1];

function Counter({
  label,
  value,
  min,
  max,
  step,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  change: (value: number) => void;
}) {
  function commit(n: number) {
    change(Math.min(max, Math.max(min, Math.round(n))));
  }
  return (
    <div className={styles.counter}>
      <span>{label}</span>
      <div>
        <button
          disabled={value === min}
          aria-label={"Decrease " + label}
          onClick={() => commit(value - step)}
        >
          −
        </button>
        <input
          aria-label={label}
          key={value}
          type="number"
          min={min}
          max={max}
          defaultValue={value}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            const field = e.currentTarget;
            if (Number.isFinite(field.valueAsNumber))
              commit(field.valueAsNumber);
            field.value = String(value);
          }}
        />
        <button
          disabled={value === max}
          aria-label={"Increase " + label}
          onClick={() => commit(value + step)}
        >
          +
        </button>
      </div>
    </div>
  );
}

const labels = [
  "Hand 1",
  "Hand 2",
  "Flop 1",
  "Flop 2",
  "Flop 3",
  "Turn card",
  "River card",
];
const suitNames = ["spades", "hearts", "diamonds", "clubs"];
const percent = (value: number | undefined) =>
  value === undefined ? "–" : (value * 100).toFixed(2) + "%";
const suitOf = (card: number) => Math.floor(card / 13);
const nameOf = (card: number) =>
  ranks[card % 13] + " of " + suitNames[suitOf(card)];

export default function PokerDemo() {
  const [cards, setCards] = useState(opening);
  const [players, setPlayers] = useState(2);
  const [runs, setRuns] = useState(20000);
  const [editing, setEditing] = useState<number | null>(null);

  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const known = cards.filter((card) => card >= 0);
  const [measurement, setMeasurement] = useState<{
    cards: number[];
    players: number;
    runs: number;
    ms: string;
    values: ReturnType<typeof openingOdds>;
  }>();
  const engine = useRef<Worker | null>(null);
  useEffect(
    () => () => {
      engine.current?.terminate();
      engine.current = null;
    },
    [],
  );
  useEffect(() => {
    const hand = cards.filter((card) => card >= 0);
    function done({
      values,
      ms,
    }: {
      values: ReturnType<typeof openingOdds>;
      ms: number;
    }) {
      setMeasurement({
        cards,
        players,
        runs,
        values,
        ms: ms === 0 ? "below timer resolution" : ms.toFixed(2) + " ms",
      });
    }
    // Table lookups need no worker startup. Cancel stale enumeration on edits.
    if (hand.length === 2 && players === 2) {
      const frame = requestAnimationFrame(() => {
        // A single lookup often falls below the browser clock resolution.
        // Average a short batch and consume every result.
        const values = openingOdds(hand);
        let count = 0,
          checksum = 0;
        const start = performance.now();
        let elapsed = 0;
        do {
          for (let i = 0; i < 10000; i++) checksum += openingOdds(hand).wins;
          count += 10000;
          elapsed = performance.now() - start;
        } while (elapsed < 1 && count < 200000);
        if (checksum !== values.wins * count)
          throw Error("Inconsistent lookup");
        const ms = elapsed
          ? ((elapsed * 1000) / count).toFixed(3) + " µs avg"
          : "below timer resolution";
        setMeasurement({ cards, players, runs, ms, values });
      });
      return () => cancelAnimationFrame(frame);
    }
    const worker = (engine.current ??= new Worker(
      new URL("./odds.worker.ts", import.meta.url),
      {
        type: "module",
      },
    ));
    let stopped = false,
      completed = false;
    worker.onmessage = (event) => {
      completed = true;
      done(event.data);
    };
    worker.onerror = async (event) => {
      event.preventDefault();
      const { odds } = await import("./poker");
      if (stopped) return;
      worker.terminate();
      engine.current = null;
      const start = performance.now();
      const values = odds(hand, players, runs);
      done({ values, ms: performance.now() - start });
    };
    worker.postMessage({ known: hand, players, runs });
    return () => {
      stopped = true;
      if (!completed) {
        worker.terminate();
        engine.current = null;
      }
    };
  }, [cards, players, runs]);
  const result =
    measurement?.cards === cards &&
    measurement.players === players &&
    measurement.runs === runs
      ? measurement.values
      : undefined;

  function reveal() {
    const next = cards.slice();
    const remaining = deal().filter((c) => !cards.includes(c));
    const end = cards.slice(2, 5).includes(-1) ? 5 : cards[5] < 0 ? 6 : 7;
    for (let i = 2; i < end; i++) if (next[i] < 0) next[i] = remaining.pop()!;
    setCards(next);
  }

  function closePicker() {
    if (editing === null) return;
    setEditing(null);
    requestAnimationFrame(() =>
      triggers.current[editing]?.focus({ preventScroll: true }),
    );
  }

  function choose(card: number) {
    if (editing === null) return;
    const next = cards.slice();
    next[editing] = card;
    setCards(next);
    closePicker();
  }

  function cardButton(card: number, index: number) {
    if (card < 0)
      return (
        <button
          key={index}
          className={styles.back}
          ref={(node) => {
            triggers.current[index] = node;
          }}
          aria-label={"Choose " + labels[index]}
          onClick={() => setEditing(index)}
        >
          +
        </button>
      );
    const symbol = suits[suitOf(card)];
    return (
      <button
        key={index + "-" + card}
        className={styles.card}
        data-suit={suitOf(card)}
        aria-label={labels[index] + ", " + nameOf(card) + ". Change card"}
        ref={(node) => {
          triggers.current[index] = node;
        }}
        onClick={() => {
          setEditing(index);
        }}
      >
        <span>{ranks[card % 13]}</span>
        <b>{symbol}</b>
        <span aria-hidden="true">{ranks[card % 13]}</span>
      </button>
    );
  }

  return (
    <div className={ui.stage + " " + styles.table}>
      <div className={styles.game} hidden={editing !== null}>
        <div className={styles.stats} aria-live="polite" aria-atomic="true">
          <div>
            <strong>{percent(result?.win)}</strong> win
          </div>
          <div className={styles.breakdown}>
            <span>
              Tie <b>{percent(result?.tie)}</b>
            </span>
            <span>
              Loss <b>{percent(result?.loss)}</b>
            </span>
          </div>
        </div>
        <div className={styles.cards}>
          <div className={styles.group}>
            <span className={ui.label}>Your hand</span>
            {cards.slice(0, 2).map(cardButton)}
          </div>
          <div className={styles.group}>
            <span className={ui.label}>Community cards</span>
            {cards.slice(2).map((card, i) => cardButton(card, i + 2))}
          </div>
        </div>
        <p className={styles.hint}>
          {known.length >= 5 ? handName(known) : "Select a card"}
          {" · "}
          {result ? (
            <>
              {result.method === "lookup"
                ? "Exact lookup"
                : result.exact
                  ? "Exact count"
                  : "Estimate"}{" "}
              · {measurement?.ms}
            </>
          ) : (
            "Calculating…"
          )}
          <span className={styles.counts}>
            {result ? (
              <>
                <span>{result.wins.toLocaleString("en-US")} wins</span>
                <span>{result.ties.toLocaleString("en-US")} ties</span>
                <span>{result.losses.toLocaleString("en-US")} losses</span>
              </>
            ) : (
              "Counting outcomes…"
            )}
          </span>
        </p>
        <div className={ui.bar + " " + styles.options}>
          <Counter
            label="Players"
            value={players}
            min={2}
            max={10}
            step={1}
            change={setPlayers}
          />
          {!isExact(known.length, players) && (
            <Counter
              label="Trials"
              value={runs}
              min={100}
              max={50000}
              step={1000}
              change={setRuns}
            />
          )}
        </div>
        <div className={ui.bar}>
          <button
            className={ui.button}
            onClick={() => {
              setCards([...deal().slice(0, 2), ...opening.slice(2)]);
            }}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.7 0 3.2-1.8 4.4-3.7M14 9.5C15.4 7.3 16.5 6 18 6h3m-3-3 3 3-3 3" />
            </svg>
            Deal again
          </button>
          <button
            className={
              known.length === 7
                ? ui.primary
                : `${ui.primary} ${styles.dealNext}`
            }
            onClick={() =>
              known.length === 7
                ? setCards([...cards.slice(0, 2), ...opening.slice(2)])
                : reveal()
            }
          >
            {known.length === 7 ? "Clear board" : "Deal next"}
          </button>
        </div>
      </div>
      {editing !== null && (
        <div
          className={styles.picker}
          role="group"
          aria-label="Choose a card"
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Escape") closePicker();
          }}
        >
          <h2>{labels[editing]}</h2>
          <div className={styles.deck}>
            {suits.map((suit, i) =>
              ranks.map((_, j) => {
                const card = 13 * i + 12 - j;
                return (
                  <button
                    key={card}
                    data-suit={i}
                    aria-label={nameOf(card)}
                    disabled={cards.includes(card)}
                    onClick={() => choose(card)}
                  >
                    {ranks[card % 13]}
                    <span>{suit}</span>
                  </button>
                );
              }),
            )}
          </div>
          <div className={ui.bar}>
            {editing >= 2 && cards[editing] >= 0 && (
              <button className={ui.button} onClick={() => choose(-1)}>
                Remove card
              </button>
            )}
            <button autoFocus className={ui.button} onClick={closePicker}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
