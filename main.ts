// easiest-bounty-one-word
//
// Entry for make.fun's "The Easiest Bounty in the World"
// (u-pad1221-the-easiest-bounty-in-the-world-e131fe1b).
//
// The task: write exactly ONE word to /output/entry.txt. A judge model
// compares words two at a time, most important first:
//   1. exactly one word (a gate: every candidate here is a single real
//      word, so it cannot decide between them),
//   2. lands in one breath through beauty, humor, strangeness, power
//      or surprise,
//   3. carries charge, not flat or empty,
//   4. fresh and unexpected, not the obvious first word,
//   5. stands alone, needs no explanation or context.
//
// This program scores a slate of 18 candidate words 0-5 on criteria
// 2-5, with a short written reason per word per criterion, weights the
// criteria the way the judge orders them (c2 x5, c3 x4, c4 x3, c5 x2),
// and writes only the winning word to /output/entry.txt.
//
// The slate is chosen deliberately: it includes the obvious
// "beautiful word" picks (petrichor, sonder, serendipity, ineffable,
// apricity) so the scoring can show why they lose — serendipity,
// ineffable and apricity are already submitted by other entrants,
// and petrichor/sonder are the first words anyone reaches for —
// alongside stranger, funnier and more forceful candidates.
//
// No network, no randomness, no dependencies. Deterministic: the same
// output on every run. After writing, the program re-reads entry.txt
// and fails loudly unless it holds exactly the winning word.
// Run: node main.ts
// (OUTPUT_DIR may override /output for local testing only.)

const fs = require("node:fs");
const path = require("node:path");

// Weights follow the judge's ordering: criterion 2 matters most,
// then 3, then 4, then 5. Maximum total: 5*5 + 4*5 + 3*5 + 2*5 = 70.
const WEIGHTS = { c2: 5, c3: 4, c4: 3, c5: 2 };
const MAX_TOTAL =
  WEIGHTS.c2 * 5 + WEIGHTS.c3 * 5 + WEIGHTS.c4 * 5 + WEIGHTS.c5 * 5;

// Each candidate: the word, its 0-5 scores on criteria 2-5, and one
// short reason per criterion, written by hand against the judge's
// brief. Scores are judgements, not measurements; the reasons are
// what makes them checkable.
const CANDIDATES = [
  {
    word: "defenestration",
    c2: 5, c3: 5, c4: 4, c5: 5,
    reasons: {
      c2: "An instant mental image: someone sailing out of a window — funny, violent and surprising in one breath.",
      c3: "Pure charge: a dramatic physical act packed into a single word.",
      c4: "A humour pick, not a beauty-list cliché; nobody's first 'beautiful word'.",
      c5: "The word itself performs the act; even a reader who never saw it before feels the throw.",
    },
  },
  {
    word: "pandemonium",
    c2: 4, c3: 5, c4: 3, c5: 5,
    reasons: {
      c2: "Chaos and noise you can hear at once — powerful and vivid.",
      c3: "Maximum charge: uproar, hell and disorder in a single breath.",
      c4: "A known word, but not a beauty-list staple; mid-field freshness.",
      c5: "Universally understood; needs no gloss.",
    },
  },
  {
    word: "snollygoster",
    c2: 5, c3: 3, c4: 5, c5: 3,
    reasons: {
      c2: "The sound alone is a joke — strange, funny and unforgettable.",
      c3: "Moderate charge: sly and unscrupulous, but a character word, not a force.",
      c4: "About as fresh as a word gets; almost nobody reaches for it.",
      c5: "Hilarious to hear, but the meaning (a shrewd scoundrel) is not in the sound.",
    },
  },
  {
    word: "limerence",
    c2: 4, c3: 5, c4: 4, c5: 3,
    reasons: {
      c2: "Obsessive, involuntary infatuation — intense and immediately felt.",
      c3: "High charge: longing turned up to eleven.",
      c4: "Rare outside psychology; fresh against the usual picks.",
      c5: "It sounds intense even before you know it, but the meaning takes a beat.",
    },
  },
  {
    word: "kerfuffle",
    c2: 4, c3: 3, c4: 4, c5: 5,
    reasons: {
      c2: "A funny little commotion you can picture in a second.",
      c3: "Light charge: a fuss, not a force of nature.",
      c4: "Fresh — a comedy word, not a beauty-list word.",
      c5: "Instantly understood by any English reader.",
    },
  },
  {
    word: "quixotic",
    c2: 4, c3: 4, c4: 3, c5: 4,
    reasons: {
      c2: "Romantic, impractical idealism — a whole character in one word.",
      c3: "Good charge: tilting at windmills carries weight.",
      c4: "Well known; a familiar literary pick.",
      c5: "Widely understood; stands alone.",
    },
  },
  {
    word: "hiraeth",
    c2: 4, c3: 4, c4: 3, c5: 2,
    reasons: {
      c2: "A deep ache for a home that may never have existed — beautiful and sad.",
      c3: "Strong charge: grief and longing in one breath.",
      c4: "A beauty-list regular; moderately fresh at best.",
      c5: "Most readers need it explained — Welsh homesickness is not in the word.",
    },
  },
  {
    word: "saudade",
    c2: 4, c3: 4, c4: 3, c5: 2,
    reasons: {
      c2: "Longing for something absent — melancholy you feel at once.",
      c3: "Strong charge: love and loss braided together.",
      c4: "A beauty-list regular, like hiraeth.",
      c5: "Portuguese and unexplained; the feeling is not in the sound.",
    },
  },
  {
    word: "petrichor",
    c2: 4, c3: 4, c4: 1, c5: 5,
    reasons: {
      c2: "The smell of rain on dry earth — vivid and lovely.",
      c3: "Real charge: a whole sense-memory in one word.",
      c4: "The single most obvious pick; every 'beautiful word' list leads with it.",
      c5: "Famous now; needs no explanation.",
    },
  },
  {
    word: "susurrus",
    c2: 4, c3: 3, c4: 4, c5: 2,
    reasons: {
      c2: "A whispering, rustling sound — beautiful to say and hear.",
      c3: "Gentle charge; a murmur, not a shout.",
      c4: "Rare and fresh; almost never anyone's first word.",
      c5: "Obscure Latin; most readers must look it up.",
    },
  },
  {
    word: "vellichor",
    c2: 4, c3: 3, c4: 4, c5: 1,
    reasons: {
      c2: "The strange smell of old bookshops — odd and evocative.",
      c3: "Moderate charge: nostalgia with a twist.",
      c4: "Fresh and strange; a modern coinage.",
      c5: "An invented word; the meaning is nowhere in the sound, and its wordhood is debatable.",
    },
  },
  {
    word: "mellifluous",
    c2: 4, c3: 3, c4: 2, c5: 4,
    reasons: {
      c2: "Honey-sweet sound — beautiful to say.",
      c3: "Mild charge; pleasant, not powerful.",
      c4: "A beauty-list staple; expected.",
      c5: "Well known; stands alone.",
    },
  },
  {
    word: "ephemeral",
    c2: 3, c3: 3, c4: 2, c5: 4,
    reasons: {
      c2: "Lovely but familiar: things that fade fast.",
      c3: "Some charge — transience stings a little.",
      c4: "A beauty-list regular; not fresh.",
      c5: "Widely known; stands alone.",
    },
  },
  {
    word: "serendipity",
    c2: 3, c3: 3, c4: 1, c5: 5,
    reasons: {
      c2: "A happy accident — pleasant, but soft.",
      c3: "Mild charge; luck, not force.",
      c4: "Already submitted by another entrant, and a cliché besides.",
      c5: "Universally known; needs no explanation.",
    },
  },
  {
    word: "ineffable",
    c2: 3, c3: 3, c4: 1, c5: 4,
    reasons: {
      c2: "Beyond words — clever, but it says nothing by itself.",
      c3: "Some charge in the idea of the unsayable.",
      c4: "Already submitted by another entrant; a list staple.",
      c5: "Known, but abstract; it gestures instead of landing.",
    },
  },
  {
    word: "sonder",
    c2: 3, c3: 3, c4: 1, c5: 3,
    reasons: {
      c2: "The realisation that strangers have full lives — thoughtful, not felt.",
      c3: "Mild charge; an idea more than a feeling.",
      c4: "The first word anyone reaches for; a list cliché.",
      c5: "A modern coinage many readers will not know.",
    },
  },
  {
    word: "eunoia",
    c2: 3, c3: 2, c4: 3, c5: 2,
    reasons: {
      c2: "Beautiful thinking — a nice idea, abstractly.",
      c3: "Low charge; calm and bloodless.",
      c4: "Known from word lists; moderately fresh.",
      c5: "Greek and unexplained; the meaning is not in the word.",
    },
  },
  {
    word: "apricity",
    c2: 3, c3: 2, c4: 1, c5: 2,
    reasons: {
      c2: "The warmth of winter sun — a pretty image.",
      c3: "Low charge; a gentle sensation.",
      c4: "Already submitted by another entrant.",
      c5: "Obscure; most readers need it explained.",
    },
  },
];

// Criterion 1 is a gate: the entry must be exactly one real word.
// Every candidate is checked, and the winner is checked again after
// it is written. A word fails the gate if it is not letters only.
function passesGate(word) {
  return /^[A-Za-z]+$/.test(word) && word.length >= 1 && word.length <= 280;
}

function total(c) {
  return (
    c.c2 * WEIGHTS.c2 + c.c3 * WEIGHTS.c3 + c.c4 * WEIGHTS.c4 + c.c5 * WEIGHTS.c5
  );
}

function main() {
  // Gate every candidate first: a non-word can never win.
  for (const c of CANDIDATES) {
    if (!passesGate(c.word)) {
      throw new Error(`candidate fails the one-word gate: ${JSON.stringify(c.word)}`);
    }
    for (const key of ["c2", "c3", "c4", "c5"]) {
      if (!Number.isInteger(c[key]) || c[key] < 0 || c[key] > 5) {
        throw new Error(`score out of range for ${c.word} ${key}: ${c[key]}`);
      }
      if (typeof c.reasons[key] !== "string" || c.reasons[key].trim() === "") {
        throw new Error(`missing reason for ${c.word} ${key}`);
      }
    }
  }

  const scored = CANDIDATES.map((c) => ({ ...c, total: total(c) }));

  // Deterministic ranking: total first, then the criteria in the
  // judge's own order, then alphabetical so a tie can never depend
  // on input order or chance.
  scored.sort(
    (a, b) =>
      b.total - a.total ||
      b.c2 - a.c2 ||
      b.c3 - a.c3 ||
      b.c4 - a.c4 ||
      b.c5 - a.c5 ||
      (a.word < b.word ? -1 : a.word > b.word ? 1 : 0)
  );

  const pad = (s, n) => String(s).padEnd(n);
  console.log("One-word scoring — weights: c2 x5, c3 x4, c4 x3, c5 x2 (max 70)");
  console.log("---------------------------------------------------------------");
  console.log(`${pad("word", 16)} ${pad("c2", 3)} ${pad("c3", 3)} ${pad("c4", 3)} ${pad("c5", 3)} total`);
  for (const c of scored) {
    console.log(
      `${pad(c.word, 16)} ${pad(c.c2, 3)} ${pad(c.c3, 3)} ${pad(c.c4, 3)} ${pad(c.c5, 3)} ${c.total}`
    );
  }
  console.log("---------------------------------------------------------------");
  console.log("Reasons (one short reason per word per criterion):");
  for (const c of scored) {
    console.log(`- ${c.word} (${c.total}):`);
    for (const key of ["c2", "c3", "c4", "c5"]) {
      console.log(`    ${key} (${c[key]}/5): ${c.reasons[key]}`);
    }
  }
  console.log("---------------------------------------------------------------");

  const winner = scored[0];
  console.log(`Winner: ${winner.word} (${winner.total}/${MAX_TOTAL})`);
  console.log("Why it wins:");
  for (const key of ["c2", "c3", "c4", "c5"]) {
    console.log(`  ${key} (${winner[key]}/5): ${winner.reasons[key]}`);
  }

  // Write exactly the winning word — nothing else, no trailing
  // newline, no explanation — to /output/entry.txt.
  const outDir = process.env.OUTPUT_DIR || "/output";
  const outPath = path.join(outDir, "entry.txt");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, winner.word, "utf8");

  // Self-check: re-read what was written and prove it is exactly the
  // winning word — one word, no extra whitespace or punctuation —
  // and that it passes the competition gate. Fail loudly otherwise.
  const written = fs.readFileSync(outPath, "utf8");
  if (written !== winner.word) {
    throw new Error(
      `self-check failed: ${outPath} holds ${JSON.stringify(written)}, expected ${JSON.stringify(winner.word)}`
    );
  }
  if (!passesGate(written)) {
    throw new Error(`self-check failed: written word fails the one-word gate: ${JSON.stringify(written)}`);
  }
  console.log(`Wrote ${outPath} (self-check passed: exactly one word, ${written.length} chars)`);

  const runnerUp = scored[1];
  console.log(
    `Margin over runner-up ${runnerUp.word}: ${winner.total - runnerUp.total} points (${winner.total} vs ${runnerUp.total})`
  );
}

main();
