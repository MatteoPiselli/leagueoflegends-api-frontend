/** A Riot ID as a list writes it: the name, then its tag in grey. */
export function RiotName({ gameName, tagLine }: { gameName: string; tagLine: string }) {
  return (
    <>
      {gameName} <span className="font-normal text-ink-muted">#{tagLine}</span>
    </>
  );
}
