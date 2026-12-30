import React, { useState, useEffect } from 'react';
import { ReportedCorrection } from '../article/CorrectionModal';
import { CheckCircle2, Clock, AlertCircle, Trash2, Mail, ExternalLink } from 'lucide-react';

export const ReportedCorrectionsManager: React.FC = () => {
  const [reports, setReports] = useState<ReportedCorrection[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('vartenora_reported_corrections');
      if (raw) {
        setReports(JSON.parse(raw));
      } else {
        // Initial sample if none recorded yet
        const sample: ReportedCorrection[] = [
          {
            id: 'corr-sample-1',
            articleId: 'art-1',
            articleTitle: 'संसद में डिजिटल मीडिया व डेटा सुरक्षा पर ऐतिहासिक नीतिगत चर्चा',
            issueType: 'attribution',
            description: 'संसदीय समिति की रिपोर्ट का पृष्ठ क्रमांक 42 उद्धृत किया जाए ताकि पाठक सीधे संदर्भ देख सकें।',
            sourceReference: 'https://sansad.in/report/cyber-security-2026',
            submitterEmail: 'reader.bhopal@gmail.com',
            submittedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
            status: 'pending'
          }
        ];
        setReports(sample);
        localStorage.setItem('vartenora_reported_corrections', JSON.stringify(sample));
      }
    } catch {
      // ignore
    }
  }, []);

  const updateStatus = (id: string, status: 'reviewed' | 'resolved') => {
    const updated = reports.map((r) => (r.id === id ? { ...r, status } : r));
    setReports(updated);
    localStorage.setItem('vartenora_reported_corrections', JSON.stringify(updated));
  };

  const removeReport = (id: string) => {
    const updated = reports.filter((r) => r.id !== id);
    setReports(updated);
    localStorage.setItem('vartenora_reported_corrections', JSON.stringify(updated));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-editorial text-base font-bold text-slate-900">
            पाठक प्रतिक्रिया एवं त्रुटि सुधार डेस्क (Correction & Fact Reports)
          </h3>
          <p className="text-xs text-slate-500">
            डिजिटल मीडिया आचार संहिता 2021 के तहत पाठकों एवं स्रोतों द्वारा भेजे गए सुझाव
          </p>
        </div>
        <span className="rounded bg-red-100 text-red-800 px-2.5 py-0.5 text-xs font-bold">
          {reports.length} Reports
        </span>
      </div>

      {reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          कोई लंबित त्रुटि सुधार रिपोर्ट नहीं है।
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div
              key={report.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      report.status === 'resolved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : report.status === 'reviewed'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {report.status}
                  </span>
                  <span className="font-bold text-slate-900">
                    Category: {report.issueType.toUpperCase()}
                  </span>
                  <span className="text-slate-400 font-mono text-[10px]">
                    {new Date(report.submittedAt).toLocaleString('hi-IN')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {report.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(report.id, 'resolved')}
                      className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      मार्क सुलझाया गया
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeReport(report.id)}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <strong className="text-slate-900 block font-editorial text-sm">
                  {report.articleTitle} (ID: #{report.articleId})
                </strong>
                <p className="mt-1 text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {report.description}
                </p>
              </div>

              {report.sourceReference && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                  <span className="font-semibold">प्रमाणित संदर्भ / URL:</span>
                  <a
                    href={report.sourceReference}
                    target="_blank"
                    rel="noreferrer"
                    className="text-red-600 underline truncate max-w-md"
                  >
                    {report.sourceReference}
                  </a>
                </div>
              )}

              {report.submitterEmail && (
                <div className="text-[11px] text-slate-500">
                  प्रेषक ईमेल: <span className="font-mono text-slate-700">{report.submitterEmail}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
