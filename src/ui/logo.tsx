/** A test cylinder that broke at a quarter of its height: 7 of 28 days. */
export function Mark({ size = 30 }: { size?: number }) {
  return <svg className="mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><path className="top" d="M7 4.5C7 2.6 11 1 16 1s9 1.600 9 3.500V9L7 14z" /><path className="body" d="M7 18.200L25 13.200V27.500C25 29.400 21 31 16 31s-9-1.600-9-3.500z" /></svg>;
}
export const Logo = () => <span className="logo"><Mark /><b>Earlybreak</b></span>;
