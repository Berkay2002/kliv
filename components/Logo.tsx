// The four letters of the club's mark, copied from public/logo/transparant-text-svart.svg.
const LETTERS = [
  "M487.9,902.5l-17.7-14.7,17.7-14.7c47.1-39.3,74.6-97,74.6-158.5V150.1h-163.7v634.8c0,23.1-19.6,42.7-42.7,42.7h-42.6V148.9h-163.8v1341.1l163.8,94.5v-673.3h42.6c23.1,0,42.7,19.6,42.7,42.7v679.9l163.7,94.5v-667.3c0-61.5-27.5-119.2-74.6-158.5Z",
  "M812.3 1763.9 812.3 1763.8 800.1 1756.8 800.1 149 637 149 637 1771.2 842.6 1889.8 936.6 1835.6Z",
  "M1031.2 1781 1048.1 1771.2 1048.1 149 885.1 149 885.1 1696.6Z",
  "M1286.8 1475.6 1329.3 1500.1 1371.7 1475.6 1371.7 148.9 1534.8 148.9 1534.8 1490 1329.3 1608.7 1123.7 1490 1123.7 148.9 1286.8 148.9Z",
]

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="149 148 1387 1743" className={className} fill="currentColor" aria-hidden="true">
      {LETTERS.map((d, i) => (
        <path key={i} d={d} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </svg>
  )
}
