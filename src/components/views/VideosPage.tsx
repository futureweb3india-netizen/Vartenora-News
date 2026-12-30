import React, { useState } from 'react';
import { ArrowLeft, PlayCircle, X } from 'lucide-react';
import { MOCK_VIDEOS } from '../../data/mockNewsData';
import { VideoNewsCard } from '../cards/VideoNewsCard';
import { VideoBulletin } from '../../types/news';
import { InContentAd } from '../adsense/AdSlot';

interface VideosPageProps {
  onBack: () => void;
}

export const VideosPage: React.FC<VideosPageProps> = ({ onBack }) => {
  const [activeVideo, setActiveVideo] = useState<VideoBulletin | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 rounded-2xl border border-slate-900 bg-slate-950 p-6 text-white shadow-md">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य पृष्ठ पर वापस</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
            <PlayCircle className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
              वारतेनोरा वीडियो डेस्क (Video Bulletins)
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              दैनिक प्राइम बुलेटिन, विशेष साक्षात्कार एवं खोजपरक ग्राउंड रिपोर्ट
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {MOCK_VIDEOS.map((vid) => (
          <VideoNewsCard key={vid.id} video={vid} onSelect={(v) => setActiveVideo(v)} />
        ))}
      </div>

      <InContentAd />

      {/* Video Modal Player */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative aspect-video w-full bg-black">
              <img
                src={activeVideo.thumbnailUrl}
                alt={activeVideo.title}
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-white bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                <PlayCircle className="h-16 w-16 text-red-600 mb-2 animate-bounce" />
                <h3 className="font-editorial text-lg sm:text-xl font-bold max-w-xl">
                  {activeVideo.title}
                </h3>
                <p className="text-xs text-slate-300 mt-2">
                  एंकर: {activeVideo.anchorName} • अवधि: {activeVideo.duration} • वारतेनोरा एक्सक्लूसिव
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
