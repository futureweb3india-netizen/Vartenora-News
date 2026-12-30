import React, { useState } from 'react';
import { ThumbsUp, Heart, Lightbulb, AlertOctagon, Flame } from 'lucide-react';

interface InteractiveReactionModuleProps {
  articleId: string;
  initialLikes?: number;
}

export const InteractiveReactionModule: React.FC<InteractiveReactionModuleProps> = ({
  articleId,
  initialLikes = 45,
}) => {
  const [reactions, setReactions] = useState<{ [key: string]: number }>({
    important: 34,
    insightful: 28,
    surprising: 14,
    concerning: 19,
  });
  const [userSelected, setUserSelected] = useState<string | null>(null);

  const handleReact = (type: string) => {
    if (userSelected === type) {
      // Toggle off
      setReactions((prev) => ({ ...prev, [type]: prev[type] - 1 }));
      setUserSelected(null);
    } else {
      setReactions((prev) => {
        const next = { ...prev };
        if (userSelected) {
          next[userSelected] = Math.max(0, next[userSelected] - 1);
        }
        next[type] = (next[type] || 0) + 1;
        return next;
      });
      setUserSelected(type);
    }
  };

  const reactionButtons = [
    { id: 'important', label: 'महत्वपूर्ण', icon: Flame, color: 'text-red-500' },
    { id: 'insightful', label: 'ज्ञानवर्धक', icon: Lightbulb, color: 'text-amber-500' },
    { id: 'surprising', label: 'आश्चर्यजनक', icon: ThumbsUp, color: 'text-blue-500' },
    { id: 'concerning', label: 'चिंताजनक', icon: AlertOctagon, color: 'text-purple-500' },
  ];

  return (
    <div className="my-8 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-2xs">
      <h3 className="font-editorial text-sm font-bold text-slate-900 mb-1">
        इस खबर पर आपकी क्या प्रतिक्रिया है?
      </h3>
      <p className="text-xs text-slate-500 mb-4">अपनी राय दें और पाठकों का रुख समझें</p>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {reactionButtons.map((btn) => {
          const Icon = btn.icon;
          const isSelected = userSelected === btn.id;
          const count = reactions[btn.id] || 0;

          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => handleReact(btn.id)}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? 'border-red-600 bg-red-50 text-red-700 shadow-xs scale-105'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <Icon className={`h-4 w-4 ${btn.color}`} />
              <span>{btn.label}</span>
              <span className="font-mono text-[11px] font-bold text-slate-500 ml-0.5">
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
