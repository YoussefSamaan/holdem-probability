import { odds } from "./poker";

self.onmessage = ({ data: { known, players, runs } }) => {
  const start = performance.now();
  const values = odds(known, players, runs);
  self.postMessage({ values, ms: performance.now() - start });
};
