import { useEffect, useState, useCallback, useRef } from 'react';
import { doc, onSnapshot, updateDoc, Timestamp } from 'firebase/firestore';
import { DateTime } from 'luxon';
import { db } from '../config/firebase';
import { GreetingData, BackgroundMusicTrack, MidnightSound } from '../types';
import { uploadFile, UploadProgress } from '../utils/storage';
import { useServerTimeSync } from '../hooks/useServerTimeSync';
import { AudioPlayer } from './AudioPlayer';
import { MidnightSoundController } from './MidnightSoundController';
import { VisitorLogs } from './VisitorLogs';
import { WishesManager } from './WishesManager';
import { UnlockAttempts } from './UnlockAttempts';

// Helper functions to convert between Unix timestamp (ms) and datetime-local format
// Note: datetime-local input works in the browser's local timezone, but we want to
// interpret the selected time as being in the target timezone
function timestampToDatetimeLocal(timestamp: number, timezone: string): string {
  if (!timestamp) return '';
  try {
    // Get the time in the target timezone
    const dt = DateTime.fromMillis(timestamp, { zone: timezone });
    // Convert to local timezone for display in the input
    // The input will show this time in the user's local timezone
    const localDt = dt.toLocal();
    return localDt.toFormat("yyyy-MM-dd'T'HH:mm");
  } catch (error) {
    console.error('Error converting timestamp to datetime-local:', error);
    return '';
  }
}

function datetimeLocalToTimestamp(datetimeLocal: string, timezone: string): number | undefined {
  if (!datetimeLocal) return undefined;
  try {
    // The datetime-local input gives us a value in the user's local timezone
    // We need to interpret this as the same wall-clock time in the target timezone
    // Example: User selects "2025-11-20T20:00" in their browser (EST)
    // We want this to mean "2025-11-20 20:00" in the target timezone (e.g., IST)
    const localDt = DateTime.fromISO(datetimeLocal, { zone: 'local' });
    if (!localDt.isValid) {
      console.error('Invalid datetime-local value:', datetimeLocal);
      return undefined;
    }
    // Create a DateTime in the target timezone with the same year, month, day, hour, minute
    const targetDt = DateTime.fromObject(
      {
        year: localDt.year,
        month: localDt.month,
        day: localDt.day,
        hour: localDt.hour,
        minute: localDt.minute,
        second: 0,
        millisecond: 0,
      },
      { zone: timezone }
    );
    if (!targetDt.isValid) {
      console.error('Invalid timezone or date:', timezone, datetimeLocal);
      return undefined;
    }
    const timestamp = targetDt.toMillis();
    console.log('Converted datetime-local to timestamp:', {
      input: datetimeLocal,
      timezone,
      timestamp,
      targetDt: targetDt.toISO(),
    });
    return timestamp;
  } catch (error) {
    console.error('Error converting datetime-local to timestamp:', error);
    return undefined;
  }
}

/**
 * AdminPanel component for live editing of greeting content
 * Includes file uploads, audio configuration, and midnight sound scheduling
 */
export function AdminPanel() {
  const [data, setData] = useState<GreetingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [_uploadProgress, setUploadProgress] = useState<Record<string, UploadProgress>>({});
  const nowFn = useServerTimeSync();

  // Debounce timer for writes
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Subscribe to Firestore document
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'greeting', 'main'),
      (snapshot) => {
        if (snapshot.exists()) {
          setData(snapshot.data() as GreetingData);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error loading greeting data:', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // Debounced update function
  const updateData = useCallback(
    (updates: Partial<GreetingData>) => {
      if (!data) return;

      // Clear existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Update local state immediately
      setData({ ...data, ...updates });

      // Debounce Firestore write
      debounceTimerRef.current = setTimeout(async () => {
        try {
          setSaving(true);
          console.log('Saving to Firestore:', updates);
          const updatePayload = {
            ...updates,
            updatedAt: Timestamp.now(),
          };
          // Remove undefined values to avoid Firestore errors
          Object.keys(updatePayload).forEach(key => {
            if (updatePayload[key as keyof typeof updatePayload] === undefined) {
              delete updatePayload[key as keyof typeof updatePayload];
            }
          });
          await updateDoc(doc(db, 'greeting', 'main'), updatePayload);
          console.log('Successfully saved to Firestore:', updatePayload);
          setLastSaved(new Date());
        } catch (error) {
          console.error('Error updating data:', error);
          alert(`Failed to save changes: ${error instanceof Error ? error.message : 'Unknown error'}. Please check the console for details.`);
        } finally {
          setSaving(false);
        }
      }, 1000); // 1 second debounce
    },
    [data]
  );

  // Handle file upload
  const handleFileUpload = async (
    file: File,
    type: 'image' | 'video' | 'backgroundMusic' | 'midnightSound' | 'unlockImage'
  ) => {
    if (!data) return;

    const fileId = `${type}-${Date.now()}`;
    const path = `greeting-media/${type}/${fileId}-${file.name}`;

    try {
      setUploadProgress((prev) => ({
        ...prev,
        [fileId]: { progress: 0, state: 'running' },
      }));

      const result = await uploadFile(file, path, (progress) => {
        setUploadProgress((prev) => ({
          ...prev,
          [fileId]: progress,
        }));
      });

      if (type === 'image') {
        const newImage = {
          ...result,
          uploadedAt: Timestamp.now(),
        };
        updateData({
          images: [...data.images, newImage],
        });
      } else if (type === 'video') {
        const newVideo = {
          ...result,
          uploadedAt: Timestamp.now(),
        };
        updateData({ video: newVideo });
      } else if (type === 'backgroundMusic') {
        const newTrack: BackgroundMusicTrack = {
          id: fileId,
          ...result,
          uploadedAt: Timestamp.now(),
        };
        updateData({
          backgroundMusic: [...data.backgroundMusic, newTrack],
        });
      } else if (type === 'midnightSound') {
        const newSound: MidnightSound = {
          id: fileId,
          ...result,
          uploadedAt: Timestamp.now(),
        };
        updateData({
          midnightSound: newSound,
        });
      } else if (type === 'unlockImage') {
        const newImage = {
          ...result,
          uploadedAt: Timestamp.now(),
        };
        updateData({
          unlockImages: [...(data.unlockImages || []), newImage],
        });
      }

      // Clear upload progress after a delay
      setTimeout(() => {
        setUploadProgress((prev) => {
          const next = { ...prev };
          delete next[fileId];
          return next;
        });
      }, 2000);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Please try again.');
      setUploadProgress((prev) => {
        const next = { ...prev };
        delete next[fileId];
        return next;
      });
    }
  };

  // Handle delete
  const handleDelete = (type: 'image' | 'backgroundMusic', id: string) => {
    if (!data) return;

    if (type === 'image') {
      updateData({
        images: data.images.filter((_img, idx) => idx.toString() !== id),
      });
    } else if (type === 'backgroundMusic') {
      updateData({
        backgroundMusic: data.backgroundMusic.filter((track) => track.id !== id),
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-red-500">No data found. Please create the greeting/main document in Firestore.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h1 className="text-3xl font-bold mb-6">Admin Panel</h1>
          {saving && (
            <div className="mb-4 p-2 bg-yellow-100 text-yellow-800 rounded">
              Saving changes...
            </div>
          )}
          {!saving && lastSaved && (
            <div className="mb-4 p-2 bg-green-100 text-green-800 rounded text-sm">
              ✓ All changes saved at {lastSaved.toLocaleTimeString()}. The visitor page will update automatically within 1-2 seconds.
            </div>
          )}

          {/* Basic Info */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={data.title}
                  onChange={(e) => updateData({ title: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subtitle</label>
                <input
                  type="text"
                  value={data.subtitle || ''}
                  onChange={(e) => updateData({ subtitle: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
            </div>
          </section>

          {/* Messages */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Messages</h2>
            <div className="space-y-2">
              {data.messages.map((msg, idx) => (
                <div key={msg.id} className="flex gap-2">
                  <input
                    type="text"
                    value={msg.text}
                    onChange={(e) => {
                      const newMessages = [...data.messages];
                      newMessages[idx] = { ...msg, text: e.target.value };
                      updateData({ messages: newMessages });
                    }}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                  <button
                    onClick={() => {
                      updateData({
                        messages: data.messages.filter((_, i) => i !== idx),
                      });
                    }}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg"
                  >
                    Delete
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  updateData({
                    messages: [
                      ...data.messages,
                      { id: `msg-${Date.now()}`, text: '' },
                    ],
                  });
                }}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg"
              >
                Add Message
              </button>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1">Pinned Message (optional)</label>
              <input
                type="text"
                value={data.pinnedMessage || ''}
                onChange={(e) => updateData({ pinnedMessage: e.target.value || null })}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
          </section>

          {/* Target Date */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Target Date</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Target Date & Time</label>
                <input
                  type="datetime-local"
                  value={timestampToDatetimeLocal(data.targetTimestamp, data.targetTimezone)}
                  onChange={(e) => {
                    const timestamp = datetimeLocalToTimestamp(e.target.value, data.targetTimezone);
                    if (timestamp !== undefined && !isNaN(timestamp)) {
                      console.log('Updating targetTimestamp:', timestamp);
                      updateData({ targetTimestamp: timestamp });
                    } else {
                      console.warn('Invalid timestamp conversion, not updating');
                    }
                  }}
                  className="w-full px-4 py-2 border rounded-lg text-base"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Current: {DateTime.fromMillis(data.targetTimestamp, { zone: data.targetTimezone }).toLocaleString(DateTime.DATETIME_MED)} ({data.targetTimezone})
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  💡 Select the date/time as if it were in the target timezone. The system will convert it correctly.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Timezone (IANA)</label>
                <input
                  type="text"
                  value={data.targetTimezone}
                  onChange={(e) => updateData({ targetTimezone: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder="Asia/Kolkata"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Common timezones: Asia/Kolkata, America/New_York, Europe/London, Asia/Tokyo
                </p>
              </div>
            </div>
          </section>

          {/* Unlock Gift Time */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Unlock Gift Time</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Unlock Date & Time</label>
                <input
                  type="datetime-local"
                  value={data.unlockTimestamp && data.unlockTimezone ? timestampToDatetimeLocal(data.unlockTimestamp, data.unlockTimezone) : ''}
                  onChange={(e) => {
                    if (!data.unlockTimezone) {
                      alert('Please set the timezone first');
                      return;
                    }
                    const timestamp = datetimeLocalToTimestamp(e.target.value, data.unlockTimezone);
                    if (timestamp !== undefined && !isNaN(timestamp)) {
                      console.log('Updating unlockTimestamp:', timestamp);
                      updateData({ unlockTimestamp: timestamp });
                    } else if (e.target.value === '') {
                      // Allow clearing the value
                      updateData({ unlockTimestamp: undefined });
                    } else {
                      console.warn('Invalid timestamp conversion, not updating');
                    }
                  }}
                  className="w-full px-4 py-2 border rounded-lg text-base"
                  disabled={!data.unlockTimezone}
                />
                {data.unlockTimestamp && data.unlockTimezone && (
                  <p className="text-xs text-gray-500 mt-1">
                    Current: {DateTime.fromMillis(data.unlockTimestamp, { zone: data.unlockTimezone }).toLocaleString(DateTime.DATETIME_MED)} ({data.unlockTimezone})
                  </p>
                )}
                {data.unlockTimezone && (
                  <p className="text-xs text-blue-600 mt-1">
                    💡 Select the date/time as if it were in {data.unlockTimezone}. The system will convert it correctly.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Unlock Timezone (IANA)</label>
                <input
                  type="text"
                  value={data.unlockTimezone || ''}
                  onChange={(e) => updateData({ unlockTimezone: e.target.value || undefined })}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder="Asia/Kolkata"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Common timezones: Asia/Kolkata, America/New_York, Europe/London, Asia/Tokyo
                </p>
              </div>
            </div>
          </section>

          {/* Correct PIN Setup */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Correct PIN Setup</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Correct PIN (6 digits)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={data.correctPIN || ''}
                  onChange={(e) => {
                    // Only allow numeric input, max 6 digits
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    updateData({ correctPIN: value || undefined });
                  }}
                  placeholder="000000"
                  className="w-full px-4 py-2 border rounded-lg font-mono text-center text-xl tracking-widest"
                  maxLength={6}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Set the correct 6-digit PIN. Leave empty if not set yet. All PIN attempts will be logged and compared against this.
                </p>
                {data.correctPIN && data.correctPIN.length === 6 && (
                  <p className="text-xs text-green-600 mt-1">
                    ✓ Correct PIN is set: {data.correctPIN}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Unlock Gift Images */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Unlock Gift Images</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Upload Unlock Gift Images</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    files.forEach((file) => {
                      handleFileUpload(file, 'unlockImage');
                    });
                  }}
                  className="w-full px-4 py-2 border rounded-lg"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Upload multiple images to display when the gift is unlocked. Images will be shown in a slidable carousel.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                {(data.unlockImages || []).map((image, idx) => (
                  <div key={idx} className="relative">
                    <img src={image.url} alt={image.name} className="w-full h-32 object-cover rounded" />
                    <button
                      onClick={() => {
                        const newImages = (data.unlockImages || []).filter((_, i) => i !== idx);
                        updateData({ unlockImages: newImages.length > 0 ? newImages : undefined });
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              {(!data.unlockImages || data.unlockImages.length === 0) && (
                <p className="text-sm text-gray-500 mt-2">No unlock gift images uploaded yet</p>
              )}
            </div>
          </section>

          {/* Background Music */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Background Music</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Upload Background Music</label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, 'backgroundMusic');
                  }}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Default Track ID</label>
                  <select
                    value={data.backgroundDefaults.defaultTrackId || ''}
                    onChange={(e) =>
                      updateData({
                        backgroundDefaults: {
                          ...data.backgroundDefaults,
                          defaultTrackId: e.target.value || undefined,
                        },
                      })
                    }
                    className="w-full px-4 py-2 border rounded-lg"
                  >
                    <option value="">Select track</option>
                    {data.backgroundMusic.map((track) => (
                      <option key={track.id} value={track.id}>
                        {track.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Default Volume (0-1)</label>
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.1"
                    value={data.backgroundDefaults.defaultVolume ?? 0.5}
                    onChange={(e) =>
                      updateData({
                        backgroundDefaults: {
                          ...data.backgroundDefaults,
                          defaultVolume: parseFloat(e.target.value),
                        },
                      })
                    }
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={data.backgroundDefaults.loop ?? true}
                      onChange={(e) =>
                        updateData({
                          backgroundDefaults: {
                            ...data.backgroundDefaults,
                            loop: e.target.checked,
                          },
                        })
                      }
                    />
                    Loop
                  </label>
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={data.backgroundDefaults.autoplay ?? false}
                      onChange={(e) =>
                        updateData({
                          backgroundDefaults: {
                            ...data.backgroundDefaults,
                            autoplay: e.target.checked,
                          },
                        })
                      }
                    />
                    <span className="font-semibold">Autoplay on Visitor Page</span>
                    <span className="text-xs text-gray-500">
                      (Music will play automatically when visitors open the page)
                    </span>
                  </label>
                </div>
              </div>
              <div className="space-y-2">
                {data.backgroundMusic.map((track) => (
                  <div key={track.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span>{track.name}</span>
                    <button
                      onClick={() => handleDelete('backgroundMusic', track.id)}
                      className="px-3 py-1 bg-red-500 text-white rounded text-sm"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              {data.backgroundMusic.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">
                    Preview (controls affect visitor page, not admin panel):
                  </p>
                  <AudioPlayer 
                    tracks={data.backgroundMusic} 
                    defaults={{ ...data.backgroundDefaults, autoplay: false }} 
                  />
                </div>
              )}
            </div>
          </section>

          {/* Midnight Sound */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Midnight Sound</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Upload Midnight Sound</label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, 'midnightSound');
                  }}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={data.midnightEnabled}
                    onChange={(e) => updateData({ midnightEnabled: e.target.checked })}
                  />
                  Enable Midnight Sound
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Timezone (IANA)</label>
                  <input
                    type="text"
                    value={data.midnightTimezone}
                    onChange={(e) => updateData({ midnightTimezone: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    placeholder="Asia/Kolkata"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Common timezones: Asia/Kolkata, America/New_York, Europe/London, Asia/Tokyo
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    value={timestampToDatetimeLocal(data.midnightStartDate, data.midnightTimezone)}
                    onChange={(e) => {
                      const timestamp = datetimeLocalToTimestamp(e.target.value, data.midnightTimezone);
                      if (timestamp !== undefined && !isNaN(timestamp)) {
                        console.log('Updating midnightStartDate:', timestamp);
                        updateData({ midnightStartDate: timestamp });
                      } else {
                        console.warn('Invalid timestamp conversion, not updating');
                      }
                    }}
                    className="w-full px-4 py-2 border rounded-lg text-base"
                  />
                  {data.midnightStartDate && (
                    <p className="text-xs text-gray-500 mt-1">
                      {DateTime.fromMillis(data.midnightStartDate, { zone: data.midnightTimezone }).toLocaleString(DateTime.DATETIME_MED)} ({data.midnightTimezone})
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date & Time</label>
                  <input
                    type="datetime-local"
                    value={timestampToDatetimeLocal(data.midnightEndDate, data.midnightTimezone)}
                    onChange={(e) => {
                      const timestamp = datetimeLocalToTimestamp(e.target.value, data.midnightTimezone);
                      if (timestamp !== undefined && !isNaN(timestamp)) {
                        console.log('Updating midnightEndDate:', timestamp);
                        updateData({ midnightEndDate: timestamp });
                      } else {
                        console.warn('Invalid timestamp conversion, not updating');
                      }
                    }}
                    className="w-full px-4 py-2 border rounded-lg text-base"
                  />
                  {data.midnightEndDate && (
                    <p className="text-xs text-gray-500 mt-1">
                      {DateTime.fromMillis(data.midnightEndDate, { zone: data.midnightTimezone }).toLocaleString(DateTime.DATETIME_MED)} ({data.midnightTimezone})
                    </p>
                  )}
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={data.allowMissedPlayback}
                      onChange={(e) => updateData({ allowMissedPlayback: e.target.checked })}
                    />
                    Allow Missed Playback
                  </label>
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={data.allowAutoPlayOnLargeScreens ?? false}
                      onChange={(e) => updateData({ allowAutoPlayOnLargeScreens: e.target.checked })}
                    />
                    Allow Autoplay on Large Screens
                  </label>
                </div>
              </div>
              {data.midnightSound && (
                <div className="mt-4">
                  <MidnightSoundController
                    config={{
                      sound: data.midnightSound,
                      enabled: data.midnightEnabled,
                      timezone: data.midnightTimezone,
                      startDate: data.midnightStartDate,
                      endDate: data.midnightEndDate,
                      allowMissedPlayback: data.allowMissedPlayback,
                      allowAutoPlayOnLargeScreens: data.allowAutoPlayOnLargeScreens,
                    }}
                    nowFn={nowFn}
                    isAdmin={true}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Images */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-semibold">Images</h2>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={data.imagesEnabled ?? true}
                  onChange={(e) => updateData({ imagesEnabled: e.target.checked })}
                  className="w-5 h-5"
                />
                <span className="text-sm font-medium">Show Images on Visitor Page</span>
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Upload Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, 'image');
                }}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              {data.images.map((image, idx) => (
                <div key={idx} className="relative">
                  <img src={image.url} alt={image.name} className="w-full h-32 object-cover rounded" />
                  <button
                    onClick={() => handleDelete('image', idx.toString())}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            {data.images.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">No images uploaded yet</p>
            )}
          </section>

          {/* Video */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-semibold">Video</h2>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={data.videoEnabled ?? true}
                  onChange={(e) => updateData({ videoEnabled: e.target.checked })}
                  className="w-5 h-5"
                  disabled={!data.video}
                />
                <span className="text-sm font-medium">Show Video on Visitor Page</span>
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Upload Video</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, 'video');
                }}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            {data.video && (
              <div className="mt-4">
                <video src={data.video.url} controls className="w-full max-w-2xl rounded" />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => updateData({ video: null, videoEnabled: false })}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg"
                  >
                    Remove Video
                  </button>
                </div>
              </div>
            )}
            {!data.video && (
              <p className="text-sm text-gray-500 mt-2">No video uploaded yet</p>
            )}
          </section>

          {/* Theme */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Theme</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Background (CSS)</label>
                <input
                  type="text"
                  value={data.theme.background}
                  onChange={(e) => updateData({ theme: { ...data.theme, background: e.target.value } })}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Text Color</label>
                <input
                  type="text"
                  value={data.theme.textColor}
                  onChange={(e) => updateData({ theme: { ...data.theme, textColor: e.target.value } })}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder="#ffffff"
                />
              </div>
            </div>
          </section>

          {/* Settings */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Settings</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Rotation Interval (ms)</label>
                <input
                  type="number"
                  value={data.rotationIntervalMs}
                  onChange={(e) => updateData({ rotationIntervalMs: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={data.reveal}
                    onChange={(e) => updateData({ reveal: e.target.checked })}
                  />
                  Reveal (show confetti)
                </label>
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={data.wishesEnabled ?? false}
                    onChange={(e) => updateData({ wishesEnabled: e.target.checked })}
                  />
                  Enable Wishes (allow visitors to leave wishes)
                </label>
              </div>
            </div>
          </section>

          {/* Wishes Management */}
          {data.wishesEnabled && (
            <section className="mb-8">
              <WishesManager />
            </section>
          )}

          {/* Visitor Logs */}
          <section className="mb-8">
            <VisitorLogs />
          </section>

          {/* Unlock Passcode Attempts */}
          <section className="mb-8">
            <UnlockAttempts />
          </section>
        </div>
      </div>
    </div>
  );
}

