import { useEffect, useRef } from 'react';
import './FlowingBackground.css';

const FlowingBackground = () => {
  const containerRef = useRef(null);

  return (
    <div ref={containerRef} className="flowing-background-container">
      <div className="flowing-gradient-layer-1"></div>
      <div className="flowing-gradient-layer-2"></div>
      <div className="flowing-gradient-layer-3"></div>
    </div>
  );
};

export default FlowingBackground;
