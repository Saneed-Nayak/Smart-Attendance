import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Settings, Link, Key, FileSpreadsheet, ExternalLink,
  Copy, Check, RefreshCw, Shield, Database,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const appsScriptCode = `function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    if (data.action === 'sync') {
      syncData(sheet, data.students, data.attendance);
      return ContentService.createTextOutput(
        JSON.stringify({ success: true })
      ).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: err.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function syncData(sheet, students, attendance) {
  sheet.clear();
  const dates = [...new Set(attendance.map(a => a.date))].sort();
  const headers = ['Name', 'USN', ...dates.map(d => formatDate(d))];
  sheet.getRange(1,1,1,headers.length).setValues([headers]);
  const hr = sheet.getRange(1,1,1,headers.length);
  hr.setFontWeight('bold').setBackground('#4F46E5').setFontColor('#FFFFFF');
  const rows = students.map(s => {
    const row = [s.name, s.usn];
    dates.forEach(d => {
      const r = attendance.find(a => a.studentId===s.id && a.date===d);
      row.push(r?.status || '');
    });
    return row;
  });
  if (rows.length) sheet.getRange(2,1,rows.length,headers.length).setValues(rows);
  for (let i=0;i<students.length;i++) for (let j=0;j<dates.length;j++) {
    const cell = sheet.getRange(i+2,j+3);
    const v = cell.getValue();
    if (v==='P') cell.setBackground('#10B981').setFontColor('#FFF');
    else if (v==='A') cell.setBackground('#EF4444').setFontColor('#FFF');
  }
  sheet.autoResizeColumns(1,headers.length);
}

function formatDate(d) {
  const dt = new Date(d);
  return String(dt.getDate()).padStart(2,'0') + '-' +
    ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getMonth()];
}`;

export function SettingsPage() {
  const { config, updateConfig, syncWithGoogleSheets, isSyncing, showToast } = useApp();

  const [sheetId, setSheetId]           = useState(config.sheetId);
  const [apiKey, setApiKey]             = useState(config.apiKey);
  const [appsScriptUrl, setAppsScriptUrl] = useState(config.appsScriptUrl);
  const [copied, setCopied]             = useState<string | null>(null);

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
    showToast('Copied!', 'success');
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4">

      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Settings</h1>
        <p className="text-xs text-gray-500 mt-0.5">Google Sheets integration</p>
      </div>

      {/* Config card */}
      <Section icon={<FileSpreadsheet className="w-4 h-4 text-emerald-400" />} iconBg="bg-emerald-500/15" title="Google Sheets">
        <div className="space-y-4">
          <InputField
            label="Sheet ID"
            icon={<Key className="w-4 h-4 text-gray-500" />}
            value={sheetId}
            onChange={setSheetId}
            placeholder="Your Google Sheet ID"
            mono
            action={<CopyBtn onClick={() => copy(sheetId, 'sheetId')} done={copied === 'sheetId'} />}
          />
          <p className="text-xs text-gray-600 -mt-2">
            From the URL: …/spreadsheets/d/<span className="text-indigo-400 font-mono">[SHEET_ID]</span>/edit
          </p>

          <InputField
            label="API Key (optional)"
            icon={<Key className="w-4 h-4 text-gray-500" />}
            value={apiKey}
            onChange={setApiKey}
            placeholder="Google API Key"
            type="password"
          />

          <InputField
            label="Apps Script URL"
            icon={<Link className="w-4 h-4 text-gray-500" />}
            value={appsScriptUrl}
            onChange={setAppsScriptUrl}
            placeholder="https://script.google.com/macros/s/…/exec"
            mono
            action={<CopyBtn onClick={() => copy(appsScriptUrl, 'url')} done={copied === 'url'} />}
          />

          <div className="flex gap-2 pt-1">
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={() => updateConfig({ sheetId, apiKey, appsScriptUrl })}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-indigo-500/20 transition-all">
              <Settings className="w-4 h-4" /> Save
            </motion.button>
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={syncWithGoogleSheets}
              disabled={isSyncing || !appsScriptUrl}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-semibold rounded-xl shadow-md shadow-emerald-500/20 disabled:opacity-50 transition-all">
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync Now
            </motion.button>
          </div>
        </div>
      </Section>

      {/* Apps Script setup */}
      <Section icon={<Database className="w-4 h-4 text-purple-400" />} iconBg="bg-purple-500/15" title="Apps Script Setup">
        <div className="space-y-3">
          {[
            { n: '1', title: 'Create a Google Sheet', body: (<>Go to <a href="https://sheets.google.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400 inline-flex items-center gap-0.5">sheets.google.com <ExternalLink className="w-3 h-3" /></a> and create a new spreadsheet.</>) },
            { n: '2', title: 'Open Apps Script', body: 'In your sheet: Extensions → Apps Script' },
            { n: '3', title: 'Paste the Code', body: null },
            { n: '4', title: 'Deploy as Web App', body: 'Deploy → New Deployment → Web App → Execute as Me → Anyone → Deploy → Copy URL' },
          ].map(({ n, title, body }) => (
            <div key={n} className="flex gap-3 p-3.5 bg-white/[0.03] rounded-xl">
              <div className="w-6 h-6 rounded-lg bg-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {n}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{title}</p>
                {body && <p className="text-xs text-gray-500 mt-0.5">{body}</p>}
                {n === '3' && (
                  <div className="relative mt-2">
                    <pre className="bg-[#080c14] p-3 rounded-xl text-[10px] text-gray-400 overflow-x-auto border border-white/[0.06] max-h-40 no-scrollbar">
                      <code>{appsScriptCode}</code>
                    </pre>
                    <button onClick={() => copy(appsScriptCode, 'code')}
                      className="absolute top-2 right-2 p-1.5 bg-white/[0.06] rounded-lg hover:bg-white/[0.1] transition-colors">
                      {copied === 'code'
                        ? <Check className="w-3.5 h-3.5 text-emerald-400" />
                        : <Copy className="w-3.5 h-3.5 text-gray-400" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Security */}
      <Section icon={<Shield className="w-4 h-4 text-amber-400" />} iconBg="bg-amber-500/15" title="Security">
        <ul className="space-y-2 text-xs text-gray-500">
          {[
            'All data stored in your browser\'s localStorage',
            'Google Sheets sync requires Apps Script deployment',
            <>Default credentials: <span className="text-white font-mono">admin / admin123</span></>,
            'Change default password before sharing access',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-indigo-500 mt-0.5">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function Section({ icon, iconBg, title, children }: {
  icon: React.ReactNode; iconBg: string; title: string; children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-light rounded-2xl ring-1 ring-white/[0.06] overflow-hidden"
    >
      <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06]">
        <div className={`w-7 h-7 rounded-lg ${iconBg} flex items-center justify-center`}>{icon}</div>
        <h2 className="text-sm font-bold text-white">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

function InputField({ label, icon, value, onChange, placeholder, mono, type = 'text', action }: {
  label: string; icon: React.ReactNode; value: string; onChange: (v: string) => void;
  placeholder: string; mono?: boolean; type?: string; action?: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">{label}</label>
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full pl-10 ${action ? 'pr-10' : 'pr-4'} py-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-white text-sm placeholder-gray-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all ${mono ? 'font-mono' : ''}`}
        />
        {action && <span className="absolute right-3 top-1/2 -translate-y-1/2">{action}</span>}
      </div>
    </div>
  );
}

function CopyBtn({ onClick, done }: { onClick: () => void; done: boolean }) {
  return (
    <button onClick={onClick} className="text-gray-500 hover:text-gray-300 transition-colors">
      {done ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}
