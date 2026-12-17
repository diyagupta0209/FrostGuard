import { clock } from "@/lib/time";
import { celsius } from "@/lib/format";
import type { Score } from "@/lib/types";

export function HourChart({
  score,
  title,
}: {
  score: Score;
  title: string;
}) {
  const hours = score.hours;
  if (hours.length === 0) {
    return <p className="text-sm text-muted-foreground">No hours to chart for this night.</p>;
  }

  const canopies = hours.map((hour) => hour.canopyC);
  const minY = Math.min(-4, score.criticalC, ...canopies) - 1;
  const maxY = Math.max(8, ...canopies) + 1;
  const width = 640;
  const height = 220;
  const padL = 36;
  const padR = 12;
  const padT = 16;
  const padB = 32;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const x = (index: number) => padL + (hours.length === 1 ? innerW / 2 : (index / (hours.length - 1)) * innerW);
  const y = (temp: number) => padT + ((maxY - temp) / (maxY - minY)) * innerH;
  const points = hours.map((hour, index) => `${x(index)},${y(hour.canopyC)}`).join(" ");
  const ticks = [-2, 0, 4, 8].filter((tick) => tick > minY && tick < maxY);

  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">Canopy °C against the critical temperature</span>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full text-foreground" role="img" aria-label={title}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={padL} x2={width - padR} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity="0.12" />
            <text x={padL - 8} y={y(tick) + 4} textAnchor="end" className="fill-current text-[10px]" opacity="0.6">
              {tick}
            </text>
          </g>
        ))}
        <line
          x1={padL}
          x2={width - padR}
          y1={y(score.criticalC)}
          y2={y(score.criticalC)}
          stroke="oklch(0.48 0.14 40)"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
        <text x={width - padR} y={y(score.criticalC) - 6} textAnchor="end" fill="oklch(0.48 0.14 40)" className="text-[10px]">
          Critical {celsius(score.criticalC)}
        </text>
        <polyline fill="none" stroke="currentColor" strokeWidth="2" points={points} />
        {hours.map((hour, index) => (
          <circle
            key={hour.time}
            cx={x(index)}
            cy={y(hour.canopyC)}
            r={hour.below ? 4 : 2.5}
            fill={hour.below ? "oklch(0.48 0.14 40)" : "currentColor"}
          >
            <title>{`${clock(hour.time)} canopy ${celsius(hour.canopyC)}, air ${celsius(hour.tempC)}`}</title>
          </circle>
        ))}
        {hours.map((hour, index) =>
          index % 2 === 0 ? (
            <text key={`${hour.time}-label`} x={x(index)} y={height - 10} textAnchor="middle" className="fill-current text-[10px]" opacity="0.65">
              {clock(hour.time).replace(":00 ", " ")}
            </text>
          ) : null,
        )}
      </svg>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Hour by hour</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Time</th>
                <th className="py-1 pr-3 font-medium">Air</th>
                <th className="py-1 pr-3 font-medium">Canopy</th>
                <th className="py-1 pr-3 font-medium">Wind</th>
                <th className="py-1 font-medium">Below critical</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((hour) => (
                <tr key={hour.time} className="border-t border-border">
                  <td className="py-1 pr-3">{clock(hour.time)}</td>
                  <td className="py-1 pr-3">{celsius(hour.tempC)}</td>
                  <td className="py-1 pr-3">{celsius(hour.canopyC)}</td>
                  <td className="py-1 pr-3">{hour.windMs.toFixed(1)} m/s</td>
                  <td className="py-1">{hour.below ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
