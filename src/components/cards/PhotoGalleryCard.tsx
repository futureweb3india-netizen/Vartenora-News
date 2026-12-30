import React from 'react';
import { Camera, Images } from 'lucide-react';
import { PhotoStory } from '../../types/news';

interface PhotoGalleryCardProps {
  story: PhotoStory;
  onSelect?: (story: PhotoStory) => void;
}

export const PhotoGalleryCard: React.FC<PhotoGalleryCardProps> = ({ story, onSelect }) => {
  const coverImage = story.images[0]?.url || '';

  return (
    <div
      onClick={() => onSelect?.(story)}
      className="group relative cursor-pointer overflow-hidden rounded-2xl bg-slate-900 shadow-md transition-all hover:shadow-xl"
    >
      <div className="relative h-64 w-full overflow-hidden">
        <img
          src={coverImage}
          alt={story.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />

        <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
          <Images className="h-3.5 w-3.5 text-amber-400" />
          <span>{story.images.length} तस्वीरें</span>
        </div>

        <div className="absolute top-3 left-3">
          <span className="rounded bg-red-600 px-2.5 py-0.5 text-[10px] font-black uppercase text-white tracking-wide">
            {story.category}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 text-white">
          <h4 className="font-editorial text-sm sm:text-base font-bold leading-snug line-clamp-2 group-hover:text-amber-300 transition-colors">
            {story.title}
          </h4>
          <p className="mt-1 text-[11px] text-slate-300 line-clamp-1">
            फोटो: {story.photographer}
          </p>
        </div>
      </div>
    </div>
  );
};
