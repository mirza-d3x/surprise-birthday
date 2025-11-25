import { useState } from 'react';
import { logVisitor } from '../utils/visitorTracking';

/**
 * Optional visitor greeting component
 * Allows visitors to optionally leave their name
 * This is completely voluntary and privacy-friendly
 */
export function VisitorGreeting() {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      await logVisitor(name.trim());
      setSubmitted(true);
      setTimeout(() => {
        setShowForm(false);
        setSubmitted(false);
        setName('');
      }, 3000);
    }
  };

  if (submitted) {
    return (
      <div className="fixed bottom-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 max-w-sm">
        <p className="text-sm">Thanks for visiting, {name}! 🎉</p>
      </div>
    );
  }

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-4 right-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm transition-colors"
        aria-label="Leave a greeting"
      >
        👋 Leave a greeting
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white p-4 rounded-lg shadow-lg z-50 max-w-sm border border-gray-200 dark:border-gray-700">
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-sm font-medium">Hi! Want to leave your name?</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          (Optional - just so we know who visited!)
        </p>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name (optional)"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700"
          maxLength={50}
        />
        <div className="flex gap-2">₹
          <button
            type="submit"
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Submit
          </button>
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setName('');
            }}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

