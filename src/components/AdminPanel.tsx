import { useEffect, useState, useCallback, useRef } from 'react';
import { doc, onSnapshot, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { GreetingData, BackgroundMusicTrack, MidnightSound } from '../types';
import { uploadFile, UploadProgress } from '../utils/storage';
import { useServerTimeSync } from '../hooks/useServerTimeSync';
import { AudioPlayer } from './AudioPlayer';
import { MidnightSoundController } from './MidnightSoundController';
import { DateTime } from 'luxon';

/**
 * AdminPanel component for live editing of greeting content
 * Includes file uploads, audio configuration, and midnight sound scheduling
 */
export function AdminPanel() {
  const [data, setData] = useState<GreetingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, UploadProgress>>({});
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
          await updateDoc(doc(db, 'greeting', 'main'), {
            ...updates,
            updatedAt: Timestamp.now(),
          });
        } catch (error) {
          console.error('Error updating data:', error);
          alert('Failed to save changes. Please try again.');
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
    type: 'image' | 'video' | 'backgroundMusic' | 'midnightSound'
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
        images: data.images.filter((img, idx) => idx.toString() !== id),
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
                <label className="block text-sm font-medium mb-1">Target Timestamp (Unix MS)</label>
                <input
                  type="number"
                  value={data.targetTimestamp}
                  onChange={(e) => updateData({ targetTimestamp: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border rounded-lg"
                />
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
              </div>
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
                    Autoplay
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
                  <AudioPlayer tracks={data.backgroundMusic} defaults={data.backgroundDefaults} />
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
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date (Unix MS)</label>
                  <input
                    type="number"
                    value={data.midnightStartDate}
                    onChange={(e) => updateData({ midnightStartDate: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date (Unix MS)</label>
                  <input
                    type="number"
                    value={data.midnightEndDate}
                    onChange={(e) => updateData({ midnightEndDate: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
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
            <h2 className="text-2xl font-semibold mb-4">Images</h2>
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
              {data.images.map((img, idx) => (
                <div key={idx} className="relative">
                  <img src={img.url} alt={img.name} className="w-full h-32 object-cover rounded" />
                  <button
                    onClick={() => handleDelete('image', idx.toString())}
                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Video */}
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Video</h2>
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
                <button
                  onClick={() => updateData({ video: null })}
                  className="mt-2 px-4 py-2 bg-red-500 text-white rounded-lg"
                >
                  Remove Video
                </button>
              </div>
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
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

