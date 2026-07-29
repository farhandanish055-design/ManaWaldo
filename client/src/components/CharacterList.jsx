export default function CharacterList({ characters, foundIds }) {
  return (
    <ul className="character-list">
      {characters.map((c) => {
        const isFound = foundIds.includes(c.id);
        return (
          <li key={c.id} className={isFound ? "found" : ""}>
            {isFound ? "✅" : "🔎"} {c.name}
          </li>
        );
      })}
    </ul>
  );
}
