import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck, Mail, MapPin, Phone, Scale } from 'lucide-react';

interface LegalPolicyPageProps {
  initialTab?: 'about' | 'editorial' | 'privacy' | 'terms' | 'contact';
  onBack: () => void;
}

export const LegalPolicyPage: React.FC<LegalPolicyPageProps> = ({
  initialTab = 'about',
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य पृष्ठ पर वापस</span>
        </button>

        <div className="flex items-center gap-2">
          <Scale className="h-6 w-6 text-red-600" />
          <h1 className="font-editorial text-2xl font-bold text-slate-900">
            वारतेनोरा संस्थागत नीतियां एवं वैधानिक जानकारी
          </h1>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          डिजिटल मीडिया आचार संहिता 2021 एवं अंतरराष्ट्रीय पत्रकारिता मानकों के अनुरूप पारदर्शी विवरण
        </p>

        {/* Tab Selector */}
        <div className="mt-5 flex items-center gap-2 border-b border-slate-100 pb-2 overflow-x-auto no-scrollbar text-xs">
          {[
            { id: 'about', label: 'हमारे बारे में (About Us)' },
            { id: 'editorial', label: 'संपादकीय एवं सुधार नीति' },
            { id: 'privacy', label: 'गोपनीयता नीति (Privacy Policy)' },
            { id: 'terms', label: 'उपयोग की शर्तें (Terms of Use)' },
            { id: 'contact', label: 'शिकायत अधिकारी व संपर्क (Grievance)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`rounded-lg px-3 py-1.5 font-bold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-xs sm:text-sm text-slate-700 leading-relaxed shadow-2xs space-y-4">
        {activeTab === 'about' && (
          <div className="space-y-4">
            <h2 className="font-editorial text-lg font-bold text-slate-900 border-b pb-2">
              वारतेनोरा डिजिटल न्यूज नेटवर्क के बारे में
            </h2>
            <p>
              वारतेनोरा (Vartenora News) भारत का एक स्वतंत्र, निष्पक्ष और आधुनिक डिजिटल समाचार संस्थान है। हमारा उद्देश्य पाठकों तक सत्य, सत्यापित और विश्लेषण-युक्त समाचार बिना किसी राजनीतिक या व्यापारिक दबाव के पहुंचाना है।
            </p>
            <p>
              राष्ट्रीय राजधानी दिल्ली से लेकर मध्य प्रदेश, उत्तर प्रदेश, बिहार, राजस्थान और अन्य राज्यों के दूर-दराज के जिलों तक, हमारे संवाददाता जनहित के मुद्दों को प्राथमिकता देते हैं।
            </p>
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
              <h4 className="font-bold text-slate-900">हमारे बुनियादी मूल्य:</h4>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>तथ्य प्रथम:</strong> किसी भी सनसनीखेज दावे से पहले बहु-स्तरीय सत्यापन।</li>
                <li><strong>निष्पक्ष दृष्टिकोण:</strong> सभी पक्षों को अपनी बात रखने का समान अवसर।</li>
                <li><strong>पारदर्शिता:</strong> यदि अनजाने में कोई त्रुटि हो, तो उसे स्पष्ट और सार्वजनिक रूप से सुधारना।</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'editorial' && (
          <div className="space-y-4">
            <h2 className="font-editorial text-lg font-bold text-slate-900 border-b pb-2">
              संपादकीय संहिता एवं त्रुटि सुधार नीति (Editorial & Corrections Policy)
            </h2>
            <p>
              वारतेनोरा भारतीय प्रेस परिषद (Press Council of India) के नैतिक मानकों एवं भारत सरकार के सूचना प्रौद्योगिकी (मध्यवर्ती दिशानिर्देश और डिजिटल मीडिया आचार संहिता) नियम, 2021 का पूर्ण अनुपालन करता है।
            </p>
            <h3 className="font-bold text-slate-900">त्रुटि सुधार (Corrections Mechanism):</h3>
            <p>
              यदि किसी समाचार में वर्तनी, तारीख, उद्धरण या तथ्य की भूल पाई जाती है, तो हमारे पाठक प्रत्येक लेख के नीचे दिए गए <strong>"त्रुटि सुधार सुझाव दें"</strong> बटन पर क्लिक करके सीधे सम्पादकीय टीम को प्रमाण सहित लिख सकते हैं। 24 घंटे के भीतर उस पर सुधारात्मक नोट प्रकाशित किया जाता है।
            </p>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-4">
            <h2 className="font-editorial text-lg font-bold text-slate-900 border-b pb-2">
              गोपनीयता नीति (Privacy Policy)
            </h2>
            <p>
              यह गोपनीयता नीति बताती है कि वारतेनोरा (vartenora.news) आपके व्यक्तिगत डेटा को कैसे एकत्र, उपयोग और सुरक्षित रखता है। हम भारत के डिजिटल व्यक्तिगत डेटा संरक्षण कानून (DPDP Act) का सम्मान करते हैं।
            </p>
            <h3 className="font-bold text-slate-900">Google AdSense और थर्ड पार्टी कुकीज:</h3>
            <p>
              हमारी वेबसाइट पर विज्ञापन प्रदर्शित करने के लिए Google AdSense जैसी प्रमाणित विज्ञापन सेवाओं का उपयोग किया जाता है। Google आपके ब्राउज़र पर प्रासंगिक विज्ञापन दिखाने के लिए कुकीज़ (Cookies) का उपयोग कर सकता है। उपयोगकर्ता अपनी ब्राउज़र सेटिंग्स में कुकीज़ को अक्षम कर सकते हैं।
            </p>
          </div>
        )}

        {activeTab === 'terms' && (
          <div className="space-y-4">
            <h2 className="font-editorial text-lg font-bold text-slate-900 border-b pb-2">
              उपयोग की शर्तें (Terms of Service)
            </h2>
            <p>
              वारतेनोरा पोर्टल पर प्रकाशित सभी समाचार, लेख, तस्वीरें और वीडियो कॉपीराइट कानून द्वारा संरक्षित हैं। बिना लिखित अनुमति के सामग्री का व्यावसायिक पुनर्प्रकाशन प्रतिबंधित है।
            </p>
            <p>
              टिप्पणी अनुभाग में किसी भी जाति, धर्म, लिंग या समुदाय के प्रति घृणास्पद भाषा, अभद्र शब्दों या भ्रामक दावों का प्रयोग सख्त वर्जित है।
            </p>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="space-y-4">
            <h2 className="font-editorial text-lg font-bold text-slate-900 border-b pb-2">
              शिकायत निवारण अधिकारी व संपर्क सूत्र (Grievance Redressal Officer)
            </h2>
            <p>
              डिजिटल मीडिया आचार संहिता 2021 के नियम 11 के तहत वारतेनोरा द्वारा नियुक्त शिकायत अधिकारी का विवरण निम्नानुसार है:
            </p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-red-600" />
                <span className="font-bold text-slate-900 text-sm">शिकायत निवारण अधिकारी (Grievance Officer):</span>
              </div>
              <p className="font-medium text-slate-800">श्री आलोक कुमार त्रिपाठी, प्रधान संपादक</p>
              <p className="text-slate-600">वारतेनोरा डिजिटल न्यूज नेटवर्क प्रा. लि.</p>
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>ईमेल: grievance@vartenora.news / editor@vartenora.news</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>कार्यालय: प्रेस कॉम्प्लेक्स, महाराणा प्रताप नगर, भोपाल, मध्य प्रदेश - 462011</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
