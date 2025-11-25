import { useState } from 'react';
import { motion } from 'framer-motion';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

interface WishFormProps {
  enabled: boolean;
}

/**
 * Component for visitors to leave wishes
 * Only shows if enabled by admin
 */
export function WishForm({ enabled }: WishFormProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!enabled) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'greeting/wishes/messages'), {
        name: name.trim(),
        message: message.trim(),
        timestamp: serverTimestamp(),
        approved: true, // Auto-approve for now, admin can delete if needed
      });

      setSubmitted(true);
      setName('');
      setMessage('');
      
      setTimeout(() => {
        setShowForm(false);
        setSubmitted(false);
      }, 3000);
    } catch (error) {
      console.error('Error submitting wish:', error);
      alert('Failed to submit wish. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="fixed bottom-4 right-2 sm:right-4 bg-green-500 text-white px-4 sm:px-6 py-3 rounded-lg shadow-lg z-50 max-w-[calc(100%-1rem)] sm:max-w-sm">
        <p className="text-xs sm:text-sm">Thank you for your wish! 🎉</p>
      </div>
    );
  }

  if (!showForm) {
    return (
      <motion.button
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowForm(true)}
        className="fixed bottom-4 right-2 sm:right-4 bg-gradient-to-r from-pink-600 to-pink-700 hover:from-pink-700 hover:to-pink-800 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg shadow-xl z-50 text-xs sm:text-sm transition-colors flex items-center gap-2 touch-manipulation
          min-w-[120px] sm:min-w-auto border border-pink-400/30"
        aria-label="Leave a wish"
      >
        <motion.span
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
        >
          💝
        </motion.span>
        <span className="hidden sm:inline">Leave a Wish</span><span className="sm:hidden">Wish</span>
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="fixed bottom-4 right-2 sm:right-4 bg-gradient-to-br from-white to-pink-50 dark:from-gray-800 dark:to-gray-900 text-gray-900 dark:text-white p-3 sm:p-4 rounded-xl shadow-2xl z-50 max-w-[calc(100%-1rem)] sm:max-w-sm border border-pink-200/50 dark:border-gray-700 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium">Leave a Wish for Yashika! 💝</p>
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setName('');
              setMessage('');
            }}
            className="text-gray-500 hover:text-gray-700"
          >
            ×
          </button>
        </div>
        
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name *"
          required
          maxLength={50}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700"
        />
        
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Your wish for Yashika... *"
          required
          maxLength={500}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 resize-none"
        />
        
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {message.length}/500 characters
        </p>
        
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={submitting || !name.trim() || !message.trim()}
            className="flex-1 bg-pink-600 hover:bg-pink-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            {submitting ? 'Submitting...' : 'Submit Wish'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setName('');
              setMessage('');
            }}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
        </div>
        </form>
      </motion.div>
    );
  }

