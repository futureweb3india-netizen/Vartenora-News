import React from 'react';
import { PlayCircle, Image as ImageIcon, ArrowRight } from 'lucide-react';
import { MOCK_VIDEOS, MOCK_PHOTO_STORIES } from '../../data/mockNewsData';
import { VideoNewsCard } from '../cards/VideoNewsCard';
import { PhotoGalleryCard } from '../cards/PhotoGalleryCard';
import { VideoBulletin, PhotoStory } from '../../types/news';

interface MultimediaSectionsProps {
  onNavigateVideos: () => void;
  onNavigatePhotos: () => void;
  onSelectVideo?: (video: VideoBulletin) => void;
  onSelectPhotoStory?: (story: PhotoStory) => void;
}

export const MultimediaSections: React.FC<MultimediaSectionsProps> = ({
  onNavigateVideos,
  onNavigatePhotos,
  onSelectVideo,
  onSelectPhotoStory,
}) => {
  return (
    <section className="my-10 space-y-10">
      {/* Video Bulletins */}
      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5 sm:p-7 text-white shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
              <PlayCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-editorial text-xl font-bold text-white">
                वारतेनोरा वीडियो बुलेटिन (Video Desk)
              </h2>
              <p className="text-xs text-slate-400">
                विशेष ग्राउंड रिपोर्ट, साक्षात्कार एवं प्राइम टाइम विश्लेषण
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateVideos}
            className="inline-flex items-center gap-1 text-xs font-bold text-red-400 hover:text-red-300 cursor-pointer"
          >
            <span>सभी वीडियो देखें</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {MOCK_VIDEOS.map((vid) => (
            <VideoNewsCard key={vid.id} video={vid} onSelect={onSelectVideo} />
          ))}
        </div>
      </div>

      {/* Photo Stories */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
              <ImageIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-editorial text-xl font-bold text-slate-900">
                फोटो गैलरी एवं दृश्य कथाएं (Photo Stories)
              </h2>
              <p className="text-xs text-slate-500">
                तस्वीरों की ज़ुबानी देश और दुनिया की जीवंत कहानियां
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigatePhotos}
            className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
          >
            <span>सभी फोटो स्टोरी</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {MOCK_PHOTO_STORIES.map((story) => (
            <PhotoGalleryCard key={story.id} story={story} onSelect={onSelectPhotoStory} />
          ))}
        </div>
      </div>
    </section>
  );
};
