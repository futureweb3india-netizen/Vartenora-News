import React from 'react';
import { Play, Clock, Eye } from 'lucide-react';
import { VideoBulletin } from '../../types/news';

interface VideoNewsCardProps {
  video: VideoBulletin;
  onSelect?: (video: VideoBulletin) => void;
}

export const VideoNewsCard: React.FC<VideoNewsCardProps> = ({ video, onSelect }) => {
  return (
    <div
      onClick={() => onSelect?.(video)}
      className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs hover:shadow-md transition-all"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
        />
        {/* Play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/30 group-hover:bg-slate-950/10 transition-colors">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-transform group-hover:scale-110">
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </div>
        </div>

        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold font-mono text-white">
          {video.duration}
        </span>

        <span className="absolute top-2 left-2 rounded bg-red-600 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
          {video.category}
        </span>
      </div>

      <div className="p-3.5">
        <h4 className="font-editorial text-xs sm:text-sm font-bold text-slate-900 group-hover:text-red-700 transition-colors line-clamp-2">
          {video.title}
        </h4>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2">
          <span className="font-medium text-slate-700">एंकर: {video.anchorName}</span>
          <span className="flex items-center gap-1 text-[10px]">
            <Eye className="h-3 w-3" />
            {video.views.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </div>
  );
};
