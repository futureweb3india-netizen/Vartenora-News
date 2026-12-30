import React, { useState } from 'react';
import { MessageSquare, ThumbsUp, ShieldCheck, Send } from 'lucide-react';

interface CommentItem {
  id: string;
  author: string;
  location: string;
  text: string;
  timeAgo: string;
  likes: number;
}

interface CommentsDiscussionModuleProps {
  articleId: string;
}

export const CommentsDiscussionModule: React.FC<CommentsDiscussionModuleProps> = ({ articleId }) => {
  const [comments, setComments] = useState<CommentItem[]>([
    {
      id: 'c-1',
      author: 'डॉ. मनीष सक्सेना',
      location: 'भोपाल, म.प्र.',
      text: 'यह कदम देश के तकनीकी भविष्य के लिए ऐतिहासिक है। सेमीकंडक्टर निर्माण से भारत इलेक्ट्रॉनिक्स आयात पर अपनी निर्भरता बहुत हद तक समाप्त कर सकेगा।',
      timeAgo: '2 घंटे पहले',
      likes: 18,
    },
    {
      id: 'c-2',
      author: 'अजय कुमार वर्मा',
      location: 'इंदौर',
      text: 'इंजीनियरिंग छात्रों और युवाओं के लिए यह नए रोजगार के विशाल अवसर पैदा करेगा। कुशल तकनीकी श्रम तैयार करना भी जरूरी होगा।',
      timeAgo: '4 घंटे पहले',
      likes: 9,
    },
  ]);

  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorCity, setAuthorCity] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !authorName.trim()) return;

    const item: CommentItem = {
      id: `c-${Date.now()}`,
      author: authorName.trim(),
      location: authorCity.trim() || 'भारत',
      text: newComment.trim(),
      timeAgo: 'अभी-अभी',
      likes: 0,
    };

    setComments([item, ...comments]);
    setNewComment('');
  };

  const handleLike = (id: string) => {
    setComments(comments.map((c) => (c.id === id ? { ...c, likes: c.likes + 1 } : c)));
  };

  return (
    <div className="my-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-red-600" />
          <h3 className="font-editorial text-base font-bold text-slate-900">
            पाठक विमर्श एवं टिप्पणियां ({comments.length})
          </h3>
        </div>
        <span className="text-[11px] text-slate-500 flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          संवाद आचार संहिता द्वारा सुरक्षित
        </span>
      </div>

      {/* Post comment form */}
      <form onSubmit={handleSubmit} className="mb-6 rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="आपका पूरा नाम *"
            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
          />
          <input
            type="text"
            value={authorCity}
            onChange={(e) => setAuthorCity(e.target.value)}
            placeholder="शहर / कस्बा (उदा. इंदौर, भोपाल)"
            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
          />
        </div>

        <textarea
          required
          rows={3}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="अपनी मर्यादित राय या समीक्षा साझा करें..."
          className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-slate-800 focus:border-red-600 focus:outline-hidden"
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] text-slate-500">
            * भ्रामक, असंसदीय या घृणास्पद टिप्पणियां स्वतः निरस्त की जाती हैं।
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-1.5 font-bold text-white shadow-xs hover:bg-red-700 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            टिप्पणी पोस्ट करें
          </button>
        </div>
      </form>

      {/* Comments List */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-700 uppercase">
                  {comment.author[0]}
                </span>
                <div>
                  <strong className="text-slate-900 block">{comment.author}</strong>
                  <span className="text-[10px] text-slate-500">{comment.location} • {comment.timeAgo}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleLike(comment.id)}
                className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <ThumbsUp className="h-3 w-3" />
                <span>{comment.likes}</span>
              </button>
            </div>

            <p className="text-slate-700 leading-relaxed pl-9">
              {comment.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
