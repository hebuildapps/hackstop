import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { useToast } from './Toast';

interface ManualHuntProps {
  onHuntStart?: () => void;
  onHuntComplete?: () => void;
}

export default function ManualHunt({ onHuntStart, onHuntComplete }: ManualHuntProps) {
  const [isHunting, setIsHunting] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    // Listen for hunt button clicks
    const huntButton = document.getElementById('hunt-btn');
    if (huntButton) {
      huntButton.addEventListener('click', handleHunt);
      return () => {
        huntButton.removeEventListener('click', handleHunt);
      };
    }
  }, [isHunting, addToast]);

  const handleHunt = async () => {
    try {
      setIsHunting(true);
      onHuntStart?.();

      // Show loading toast
      addToast({
        type: 'loading',
        title: 'Agent is hunting...',
        message: 'Scanning LinkedIn, X, and Google for new hackathons...',
        duration: 0, // Don't auto-dismiss
      });

      // Call the hunt API
      const response = await fetch('/api/hunt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Hunt failed');
      }

      const data = await response.json();

      // Show success toast
      addToast({
        type: 'success',
        title: '🎯 Hunt Complete!',
        message: `Found ${data.results.totalFound} opportunities, added ${data.results.totalAdded} new challenges`,
        duration: 5000,
      });

      onHuntComplete?.();
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Hunt Failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        duration: 5000,
      });
    } finally {
      setIsHunting(false);
    }
  };

  return null; // Rendered via button element
}
