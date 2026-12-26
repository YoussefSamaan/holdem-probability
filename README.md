# Texas Hold’em Probability Engine

How quickly can you estimate the chance of winning as each card lands? Change the cards in the [interactive demo](https://youssefsamaan.netlify.app/projects#poker) or run the same TypeScript calculation locally.

![Win, tie and loss probabilities for ace king suited across four streets](probabilities.svg)

The example starts with A♠ K♠ against one random opponent. The board comes Q♠ 7♥ 2♦, J♣, then 9♠. The river leaves us with ace high. Of 990 possible opposing hands, **356 lose to us, 9 tie and 625 beat us**.

## Time a hand

With Node.js 22.18 or newer, run `node demo.mjs`. No packages or API keys are required. Each line shows win, tie and loss percentages and elapsed milliseconds on your machine. Timings include calculation only and vary with runtime warmup and hardware.

- Before the river, or against multiple opponents, a seeded Monte Carlo simulation deals unseen cards without replacement.
- On the river against one opponent, 45 cards remain unseen. The engine compares all 45 × 44 / 2 possible pairs.
- A tie means sharing first place. Opponents draw uniformly from the unseen cards. Betting and folding are outside the model.

[Source](poker.ts) · [Timed example](demo.mjs)
