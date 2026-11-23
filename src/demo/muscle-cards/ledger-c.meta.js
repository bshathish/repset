const shared = [
  'Page load → register rows settle in, 35 ms apart',
  'Log a set → the new row settles in; its ▲/▼ delta and PR mark fade in a beat later',
  'Counts change → the number rolls up (sets today, exercise tally, volume)',
  "Today's square changes shade → it pops into place",
  'Add an exercise or load last session → the new ledger settles in; the suggestion list drops open',
  'Reduce motion on → all of these become instant',
]

export const meta = {
  inline: {
    name: 'Inline ledger',
    summary:
      "Tap a muscle and its session ledger opens right there, as a band inside the register under that row; tap it again (or Close) to fold it away. Load last session or add an exercise, then log each set in a SET · PREV · LOAD · REPS row pre-filled from last time, with ± steppers, BW, ▲/▼ deltas and a PR mark. Works the same on phone and desktop, and nothing ever covers the page.",
    motion: ['Open / close a muscle → the band unfolds / folds beneath its row; the chevron turns', ...shared],
  },
  docked: {
    name: 'Docked ledger',
    summary:
      "On desktop the register sits on the left and the selected muscle's session ledger is docked on the right, always open — click a row to switch muscles. The register drops its \"last top set\" column to make room. On phones there isn't space for two columns, so it opens in place like the inline version.",
    motion: ['Switch muscle → the docked ledger cross-fades to the new muscle', ...shared],
  },
}
