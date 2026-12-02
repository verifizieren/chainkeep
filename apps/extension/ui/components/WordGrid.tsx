import './WordGrid.css';

/** The recovery phrase as a card: two columns, read top to bottom. */
export function WordGrid({ words }: { words: string[] }) {
  return (
    <ol class="words">
      {words.map((word, i) => (
        <li key={i} class="words__item">
          <span class="words__n">{i + 1}</span>
          <span class="words__word exact">{word}</span>
        </li>
      ))}
    </ol>
  );
}
