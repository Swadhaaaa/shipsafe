// Water behind and in front of the ships, so each hull looks partly submerged.
export default function Sea({ shipWidth, className = '', children }) {
  return (
    <div className={`sea ${className}`} style={{ '--ship-w': shipWidth }}>
      <div className="sea-back" />
      <div className="sea-content">{children}</div>
      <div className="sea-front" />
    </div>
  );
}
