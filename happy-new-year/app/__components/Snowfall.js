const snowflakes = Array.from({ length: 64 }, (_, index) => ({
  key: index,
  style: {
    left: `${(index * 37) % 100}%`,
    animationDelay: `-${((index * 17) % 240) / 10}s`,
    animationDuration: `${12 + ((index * 19) % 120) / 10}s`,
    fontSize: `${8 + ((index * 13) % 11)}px`,
    "--snow-drift": `${((index * 29) % 81) - 40}px`,
    "--snow-top": `${(index * 53) % 100}%`,
  },
}));

export default function Snowfall() {
  return (
    <div className="snowfall" aria-hidden="true">
      {snowflakes.map(({ key, style }) => (
        <span className="snowflake" key={key} style={style}>
          ❄
        </span>
      ))}
    </div>
  );
}
