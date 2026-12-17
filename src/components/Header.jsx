import React from 'react';
import {
  Activity,
  Boxes,
  FileText,
  Moon,
  Network,
  RotateCcw,
  Sun
} from 'lucide-react';
import { PROJECT_META } from '../data/mockData.js';

const TABS = [
  { id: 'simulation', label: 'Mô phỏng', icon: Activity },
  { id: 'architecture', label: 'Kiến trúc & API', icon: Network },
  { id: 'report', label: 'Tóm tắt đề tài', icon: FileText }
];

export default function Header({ activeTab, onTabChange, theme, onToggleTheme, onResetAll }) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand-group">
          <div className="brand-icon" aria-hidden="true">
            <Boxes size={20} />
          </div>
          <div>
            <h1 className="brand-title">
              Đề tài {PROJECT_META.topicNumber} — {PROJECT_META.topicTitle}
            </h1>
            <p className="brand-sub">
              {PROJECT_META.studentName} ({PROJECT_META.studentId})
            </p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Điều hướng">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <button type="button" className="btn btn-sm" onClick={onResetAll}>
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={onToggleTheme}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === 'dark' ? 'Sáng' : 'Tối'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
