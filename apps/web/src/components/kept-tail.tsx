/** Keep the last few Chinese characters together so a line does not end with one leftover character. */
export function KeptTail({ text }: { text: string }) {
  const chars = [...text];
  if (chars.length < 6) return <>{text}</>;
  const tail = chars.slice(-4).join("");
  return (
    <>
      {chars.slice(0, -4).join("")}
      <span className="keep-tail">{tail}</span>
    </>
  );
}
