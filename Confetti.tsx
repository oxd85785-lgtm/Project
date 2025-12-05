import React, { useEffect, useState } from 'react';

const Confetti: React.FC = () => {
  const [pieces, setPieces] = useState<number[]>([]);

  useEffect(() => {
    // Create 50 pieces of confetti
    const newPieces = Array.from({ length: 50 }, (_, i) => i);
    setPieces(newPieces);

    const timer = setTimeout(() => {
      setPieces([]);
    }, 3000); // Remove after 3 seconds

    return () => clearTimeout(timer);
  }, []);

  if (pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((i) => {
        const left = Math.random() * 100;
        const animationDelay = Math.random() * 2;
        const bgColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
        const color = bgColors[Math.floor(Math.random() * bgColors.length)];

        return (
          <div
            key={i}
            className="confetti-piece"
            style={{
              left: `${left}%`,
              backgroundColor: color,
              animation: `fall 2.5s linear ${animationDelay}s forwards`,
            }}
          />
        );
      })}
    </div>
  );
};

export default Confetti;
