import { useEffect, useState, useRef } from 'react';
import { GreetingMessage } from '../types';

/**
 * Hook to rotate messages randomly every N milliseconds
 * Returns the current message to display
 */
export function useMessagesRotation(
  messages: GreetingMessage[],
  pinnedMessage: string | null,
  intervalMs: number
): string {
  const [currentMessage, setCurrentMessage] = useState<string>('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastIndexRef = useRef<number>(-1);

  useEffect(() => {
    if (messages.length === 0) {
      setCurrentMessage(pinnedMessage || '');
      return;
    }

    // If there's a pinned message, show it first
    if (pinnedMessage) {
      setCurrentMessage(pinnedMessage);
      // After showing pinned message, start rotation
      const timeout = setTimeout(() => {
        startRotation();
      }, intervalMs);
      return () => clearTimeout(timeout);
    } else {
      startRotation();
    }

    function startRotation() {
      // Select a random message different from the last one
      const selectRandomMessage = () => {
        if (messages.length === 0) return;
        
        let randomIndex;
        do {
          randomIndex = Math.floor(Math.random() * messages.length);
        } while (messages.length > 1 && randomIndex === lastIndexRef.current);
        
        lastIndexRef.current = randomIndex;
        setCurrentMessage(messages[randomIndex].text);
      };

      // Initial message
      selectRandomMessage();

      // Set up rotation interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      intervalRef.current = setInterval(selectRandomMessage, intervalMs);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [messages, pinnedMessage, intervalMs]);

  return currentMessage;
}

