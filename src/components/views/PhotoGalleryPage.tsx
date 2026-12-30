import React, { useState } from 'react';
import { ArrowLeft, Images, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { MOCK_PHOTO_STORIES } from '../../data/mockNewsData';
import { PhotoGalleryCard } from '../cards/PhotoGalleryCard';
import { PhotoStory } from '../../types/news';

interface PhotoGalleryPageProps {
  onBack: () => void;
}

export const PhotoGalleryPage: React.FC<PhotoGalleryPageProps> = ({ onBack }) => {
  const [activeStory, setActiveStory] = useState<PhotoStory | null>(null);
  const [imageIdx, setImageIdx] = useState(0);

  const openStory = (story: PhotoStory) => {
    setActiveStory(story);
    setImageIdx(0);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य पृष्ठ पर वापस</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-bold">
            <Images className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
              वारतेनोरा फोटो गैलरी एवं दृश्य कथाएं
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              हाई-डेफिनिशन फोटो जर्नलिज्म: राष्ट्रीय एवं सांस्कृतिक धरोहर की अनूठी छवियां
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {MOCK_PHOTO_STORIES.map((story) => (
          <PhotoGalleryCard key={story.id} story={story} onSelect={openStory} />
        ))}
      </div>

      {/* Story Lightbox Viewer */}
      {activeStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-slate-950 text-white shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveStory(null)}
              className="absolute right-4 top-4 z-20 rounded-full bg-black/70 p-2 text-white hover:bg-black cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative h-[65vh] w-full bg-black flex items-center justify-center">
              <img
                src={activeStory.images[imageIdx]?.url}
                alt={activeStory.title}
                className="max-h-full max-w-full object-contain"
              />

              {/* Prev/Next Buttons */}
              {activeStory.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setImageIdx((prev) => (prev - 1 + activeStory.images.length) % activeStory.images.length)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 hover:bg-black cursor-pointer"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageIdx((prev) => (prev + 1) % activeStory.images.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 hover:bg-black cursor-pointer"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <h3 className="font-bold text-sm text-white">{activeStory.title}</h3>
                <p className="text-slate-300 text-xs mt-0.5">
                  {activeStory.images[imageIdx]?.caption}
                </p>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  फोटोग्राफर: {activeStory.photographer}
                </span>
              </div>

              <span className="font-mono text-xs font-bold text-amber-400 shrink-0">
                {imageIdx + 1} / {activeStory.images.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
