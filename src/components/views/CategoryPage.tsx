import React from 'react';
import { ArrowLeft, Filter } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { NewsCard } from '../cards/NewsCard';
import { InContentAd, SidebarAd } from '../adsense/AdSlot';

interface CategoryPageProps {
  category: string;
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onBack: () => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  category,
  articles,
  onSelectArticle,
  onBack,
}) => {
  const categoryLabels: Record<string, { hi: string; en: string; desc: string }> = {
    national: { hi: 'राष्ट्रीय समाचार', en: 'National News', desc: 'संसद, केंद्र सरकार, नीतिगत फैसले और देशव्यापी हलचल' },
    state: { hi: 'प्रादेशिक / राज्य', en: 'State News', desc: 'राज्यों और नगरों की ताज़ा राजनीतिक एवं सामाजिक रिपोर्ट' },
    district: { hi: 'शहर एवं जिला', en: 'District Desk', desc: 'कस्बों, तहसीलों और जिलों से स्थानीय ज़मीनी पत्रकारिता' },
    business: { hi: 'कारोबार एवं उद्योग', en: 'Business & Economy', desc: 'अर्थव्यवस्था, बैंकिंग, स्टार्टअप, बजट और कॉरपोरेट जगत' },
    markets: { hi: 'शेयर बाजार एवं निवेश', en: 'Financial Markets', desc: 'सेंसेक्स, निफ्टी, सोना-चांदी, विदेशी मुद्रा और निवेश सलाह' },
    'fact-check': { hi: 'फैक्ट चेक ब्यूरो', en: 'Fact Check', desc: 'वायरल दावों, भ्रामक संदेशों और सोशल मीडिया की तथ्यपरक जांच' },
    world: { hi: 'अंतरराष्ट्रीय / दुनिया', en: 'World News', desc: 'वैश्विक राजनीति, कूटनीति, रक्षा और भू-राजनीतिक समीकरण' },
    sports: { hi: 'खेल जगत', en: 'Sports', desc: 'क्रिकेट, ओलंपिक, फुटबॉल, हॉकी और भारतीय खिलाड़ियों की उपलब्धियां' },
    editorial: { hi: 'संपादकीय एवं विचार', en: 'Editorials & Opinion', desc: 'गंभीर वैचारिक विश्लेषण, सम्पादकीय लेख और नीतिगत समीक्षा' },
    technology: { hi: 'विज्ञान एवं तकनीक', en: 'Technology & Science', desc: 'इसरो, एआई, गैजेट्स, अंतरिक्ष अन्वेषण और तकनीकी नवाचार' },
  };

  const info = categoryLabels[category] || {
    hi: 'विशेष समाचार',
    en: category.toUpperCase(),
    desc: 'वारतेनोरा का विशेष कवरेज',
  };

  const categoryArticles = articles.filter((a) => {
    if (category === 'district') {
      return a.category === 'district' || Boolean(a.location?.district);
    }
    if (category === 'fact-check') {
      return a.category === 'fact-check' || Boolean(a.factCheck) || Boolean(a.isFactCheckReport);
    }
    return a.category === category;
  });

  const trendingArticles = [...articles].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      {/* Category Header */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य पृष्ठ पर वापस</span>
        </button>

        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
          {info.hi}
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
          {info.desc} • <span className="font-mono text-red-600 font-bold">{categoryArticles.length} लेख उपलब्ध</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Feed (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {categoryArticles.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {categoryArticles.map((art) => (
                <NewsCard key={art.id} article={art} onSelect={onSelectArticle} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
              <p className="text-sm font-semibold text-slate-700">
                इस श्रेणी में नए समाचार जल्द ही जोड़े जा रहे हैं।
              </p>
              <p className="text-xs mt-1 text-slate-400">
                वारतेनोरा संवाददाता ग्राउंड से ताज़ा रिपोर्ट भेज रहे हैं।
              </p>
            </div>
          )}

          <InContentAd />
        </div>

        {/* Sidebar (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Trending in category */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <h3 className="font-editorial text-base font-bold text-slate-900 border-b border-slate-100 pb-2 mb-3">
              सर्वाधिक पढ़े गए समाचार
            </h3>
            <div className="space-y-3 divide-y divide-slate-100">
              {trendingArticles.map((art) => (
                <div
                  key={art.id}
                  onClick={() => onSelectArticle(art)}
                  className="pt-2 cursor-pointer group"
                >
                  <span className="text-[10px] font-bold text-red-600 uppercase block mb-0.5">
                    {art.categoryLabelHi}
                  </span>
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-red-600 transition-colors line-clamp-2">
                    {art.title}
                  </h4>
                </div>
              ))}
            </div>
          </div>

          <SidebarAd />
        </aside>
      </div>
    </div>
  );
};
