import React, { useEffect, useRef } from 'react';

interface VoiceVisualizerProps {
  isActive: boolean;
  type: 'listening' | 'speaking';
  className?: string;
}

export const VoiceVisualizer: React.FC<VoiceVisualizerProps> = ({ 
  isActive, 
  type, 
  className = '' 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    if (!isActive || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width = 200;
    const height = canvas.height = 60;
    
    let time = 0;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      
      if (type === 'listening') {
        // Listening visualization - responsive bars
        const bars = 20;
        const barWidth = width / bars;
        
        for (let i = 0; i < bars; i++) {
          const barHeight = Math.sin(time * 0.01 + i * 0.5) * 20 + 25;
          const opacity = Math.sin(time * 0.02 + i * 0.3) * 0.5 + 0.5;
          
          ctx.fillStyle = `rgba(76, 175, 80, ${opacity})`;
          ctx.fillRect(i * barWidth, height - barHeight, barWidth - 2, barHeight);
        }
      } else {
        // Speaking visualization - wave pattern
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        
        for (let x = 0; x < width; x++) {
          const y = height / 2 + Math.sin((x + time) * 0.02) * 15 * Math.sin(time * 0.005);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        
        ctx.stroke();
        
        // Add particles
        for (let i = 0; i < 5; i++) {
          const x = (time * 2 + i * 40) % width;
          const y = height / 2 + Math.sin((x + time) * 0.02) * 15;
          const size = Math.sin(time * 0.01 + i) * 3 + 2;
          
          ctx.fillStyle = `rgba(96, 165, 250, ${Math.sin(time * 0.01 + i) * 0.5 + 0.5})`;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      
      time += 1;
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive, type]);

  if (!isActive) return null;

  return (
    <canvas
      ref={canvasRef}
      className={`rounded-lg ${className}`}
      style={{ width: '200px', height: '60px' }}
    />
  );
};