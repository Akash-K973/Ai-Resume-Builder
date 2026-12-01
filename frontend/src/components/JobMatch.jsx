import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Sparkles,
  Check,
  AlertCircle,
  RefreshCw,
  Trash2,
  Briefcase,
  FolderGit2,
  Code,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';

// Lightweight inline SVG icons to avoid OneDrive un-synced icon file errors
const TargetIcon = ({ size = 18, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

const ShieldAlertIcon = ({ size = 18, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <path d="M12 8v4" />
    <path d="M12 16h.01" />
  </svg>
);

const GraduationIcon = ({ size = 18, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
    <path d="M22 10v6" />
    <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
  </svg>
);

const ClockIcon = ({ size = 16, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const CopyIcon = ({ size = 14, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

const InfoIcon = ({ size = 16, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
);

const CATEGORY_META = [
  { key: 'technicalSkills', label: 'Technical Skills', weight: '40%' },
  { key: 'experience', label: 'Experience', weight: '20%' },
  { key: 'projects', label: 'Projects', weight: '20%' },
  { key: 'education', label: 'Education', weight: '10%' },
  { key: 'otherRequirements', label: 'Other Requirements', weight: '10%' }
];

const LOADING_STEPS = [
  'Extracting text from uploaded PDF resume...',
  'Mapping skills, projects, and experience against job requirements...',
  'Verifying evidence & calculating weighted match score...'
];

async function parseErrorResponse(response, fallbackMsg) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await response.json().catch(() => null);
    if (data?.error) return data.error;
    if (data?.message) return data.message;
  }
  const text = await response.text().catch(() => '');
  if (response.status === 401 || /please login|jwt/i.test(text)) {
    return 'Your session has expired. Please log out and log back in to continue.';
  }
  return text || fallbackMsg;
}

export default function JobMatch({ onAuthExpired }) {
  const fileInputRef = useRef(null);

  const [pdfFile, setPdfFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [matchResult, setMatchResult] = useState(null);
  const [showFormulaDetails, setShowFormulaDetails] = useState(true);

  // History state
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Improve My Resume state
  const [improving, setImproving] = useState(false);
  const [improvements, setImprovements] = useState(null);
  const [selectedSuggestionIds, setSelectedSuggestionIds] = useState([]);
  const [applyingSuggestions, setApplyingSuggestions] = useState(false);
  const [appliedSummaryText, setAppliedSummaryText] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (!analyzing) {
      setLoadingStepIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [analyzing]);

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/job-match/history', {
        credentials: 'include'
      });
      if (res.status === 401) {
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.history)) {
        setHistory(data.history);
      }
    } catch (err) {
      console.error('History fetch error:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Invalid file format. Please upload a valid PDF file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10 MB limit.');
      return;
    }
    setPdfFile(file);
    setError('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    handleFileSelect(file);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!pdfFile) {
      setError('Please upload your resume PDF before analyzing.');
      return;
    }
    const trimmedJd = jobDescription.trim();
    if (!trimmedJd) {
      setError('Please paste a Job Description to compare against your resume.');
      return;
    }
    if (trimmedJd.length < 30) {
      setError('Job Description is too short. Please paste the full job requirements (at least 30 characters).');
      return;
    }

    setAnalyzing(true);
    setImprovements(null);
    setSelectedSuggestionIds([]);
    setAppliedSummaryText('');

    const formData = new FormData();
    formData.append('pdf', pdfFile);
    formData.append('jobDescription', trimmedJd);
    if (jobTitle.trim()) formData.append('jobTitle', jobTitle.trim());
    if (companyName.trim()) formData.append('companyName', companyName.trim());

    try {
      const response = await fetch('/api/job-match/analyze', {
        method: 'POST',
        credentials: 'include',
        body: formData
      });

      if (!response.ok) {
        const errMsg = await parseErrorResponse(response, 'Failed to analyze job match.');
        if (response.status === 401 && onAuthExpired) {
          onAuthExpired(errMsg);
        }
        throw new Error(errMsg);
      }

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || 'Analysis failed.');
      }

      setMatchResult(data);
      setSuccess('Job match analysis complete!');
      fetchHistory();
    } catch (err) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred during analysis.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleClearJd = () => {
    setJobDescription('');
    setJobTitle('');
    setCompanyName('');
    setError('');
  };

  const handleResetAll = () => {
    setPdfFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setJobTitle('');
    setCompanyName('');
    setJobDescription('');
    setMatchResult(null);
    setImprovements(null);
    setSelectedSuggestionIds([]);
    setAppliedSummaryText('');
    setError('');
    setSuccess('');
  };

  const handleLoadHistoryItem = (item) => {
    setMatchResult(item);
    setJobTitle(item.jobTitle || '');
    setCompanyName(item.companyName || '');
    setJobDescription(item.jobDescription || '');
    setImprovements(item.resumeImprovements || null);
    setSelectedSuggestionIds(item.resumeImprovements?.appliedIds || []);
    setAppliedSummaryText('');
    setShowHistory(false);
    setError('');
    setSuccess(`Loaded saved comparison for "${item.jobTitle || 'Target Role'}".`);
  };

  const handleDeleteHistoryItem = async (e, matchId) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/job-match/${matchId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) {
        const msg = await parseErrorResponse(res, 'Failed to delete history item.');
        throw new Error(msg);
      }
      setHistory((prev) => prev.filter((item) => item.matchId !== matchId));
      if (matchResult?.matchId === matchId) {
        setMatchResult(null);
        setImprovements(null);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleImproveResume = async (regenerate = false) => {
    if (!matchResult?.matchId) return;
    setImproving(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/job-match/${matchResult.matchId}/improve`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regenerate })
      });

      if (!res.ok) {
        const msg = await parseErrorResponse(res, 'Failed to generate resume improvements.');
        throw new Error(msg);
      }

      const data = await res.json();
      if (data.success && data.improvements) {
        setImprovements(data.improvements);
        const existingApplied = data.improvements.appliedIds || [];
        if (existingApplied.length > 0) {
          setSelectedSuggestionIds(existingApplied);
        } else {
          // Pre-select generated suggestions for review (user can uncheck any before applying)
          const defaultIds = [
            ...(data.improvements.summarySuggestion?.improved ? ['summary'] : []),
            ...(data.improvements.bulletImprovements || []).map((b) => b.id),
            ...(data.improvements.keywordRecommendations || []).map((k) => k.id)
          ];
          setSelectedSuggestionIds(defaultIds);
        }
        setSuccess('Tailored resume suggestions generated! Review and select changes below before applying.');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setImproving(false);
    }
  };

  const toggleSuggestionSelection = (id) => {
    setSelectedSuggestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplySelectedSuggestions = async () => {
    if (!matchResult?.matchId || !improvements) return;
    setApplyingSuggestions(true);
    setError('');

    try {
      const res = await fetch(`/api/job-match/${matchResult.matchId}/apply-suggestions`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appliedIds: selectedSuggestionIds })
      });

      if (!res.ok) {
        const msg = await parseErrorResponse(res, 'Failed to save applied suggestions.');
        throw new Error(msg);
      }

      const data = await res.json();
      setImprovements(data.improvements);

      // Build clean ready-to-paste summary of accepted suggestions
      const lines = [];
      if (selectedSuggestionIds.includes('summary') && improvements.summarySuggestion?.improved) {
        lines.push('=== TAILORED SUMMARY ===');
        lines.push(improvements.summarySuggestion.improved);
        lines.push('');
      }

      const selectedBullets = (improvements.bulletImprovements || []).filter((b) =>
        selectedSuggestionIds.includes(b.id)
      );
      if (selectedBullets.length > 0) {
        lines.push('=== IMPROVED BULLET POINTS ===');
        selectedBullets.forEach((b) => {
          lines.push(`[${b.section}] • ${b.improved}`);
        });
        lines.push('');
      }

      const selectedKeywords = (improvements.keywordRecommendations || []).filter((k) =>
        selectedSuggestionIds.includes(k.id)
      );
      if (selectedKeywords.length > 0) {
        lines.push('=== RECOMMENDED KEYWORDS TO INCLUDE ===');
        selectedKeywords.forEach((k) => {
          lines.push(`• ${k.keyword} (Add to: ${k.whereToAdd})`);
        });
      }

      setAppliedSummaryText(lines.join('\n'));
      setSuccess(`Applied ${selectedSuggestionIds.length} reviewed suggestion(s) and saved to your match history!`);
      fetchHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setApplyingSuggestions(false);
    }
  };

  const handleCopyText = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Circular Gauge Math
  const overallScore = matchResult?.overallMatchScore ?? 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallScore / 100) * circumference;

  const getScoreTier = (val) => {
    if (val >= 80) return { label: 'Strong Match', color: '#15803d', bg: '#dcfce7' };
    if (val >= 60) return { label: 'Good Match', color: '#ea580c', bg: '#ffedd5' };
    if (val >= 40) return { label: 'Moderate Match', color: '#d97706', bg: '#fef3c7' };
    return { label: 'Low Match', color: '#dc2626', bg: '#fee2e2' };
  };

  const scoreTier = getScoreTier(overallScore);

  return (
    <div className="job-match-wrapper">
      {/* Top Bar with History Toggle & Reset */}
      <div className="job-match-topbar">
        <div>
          <h2 style={{ fontSize: '1.65rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <TargetIcon size={24} style={{ color: 'var(--color-primary)' }} />
            AI Job Match Comparison
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Upload your resume PDF and paste a job description for an evidence-based compatibility report.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowHistory((prev) => !prev)}
            style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
          >
            <ClockIcon size={15} />
            Match History ({history.length})
            {showHistory ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {(pdfFile || jobDescription || matchResult) && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetAll}
              style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
            >
              <RefreshCw size={15} /> Reset All
            </button>
          )}
        </div>
      </div>

      {/* Saved History Drawer */}
      {showHistory && (
        <div className="glass-card job-match-history-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Saved Job Match History</h3>
            <button type="button" className="preview-close-btn" onClick={() => setShowHistory(false)}>
              <X size={18} />
            </button>
          </div>
          {loadingHistory ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading history...</p>
          ) : history.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No saved job matches yet. Run your first comparison below!
            </p>
          ) : (
            <div className="job-match-history-list">
              {history.map((item) => {
                const tier = getScoreTier(item.overallMatchScore);
                const isActive = matchResult?.matchId === item.matchId;
                return (
                  <div
                    key={item.matchId}
                    className={`job-match-history-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleLoadHistoryItem(item)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                      <span
                        className="history-score-pill"
                        style={{ color: tier.color, background: tier.bg }}
                      >
                        {item.overallMatchScore}%
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.jobTitle || 'Target Role'}
                          {item.companyName ? ` · ${item.companyName}` : ''}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {item.resumeFileName} • {new Date(item.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="project-action-btn delete-btn"
                      onClick={(e) => handleDeleteHistoryItem(e, item.matchId)}
                      title="Delete saved comparison"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div className="jm-alert jm-alert-error">
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="jm-alert jm-alert-success">
          <Check size={20} style={{ flexShrink: 0 }} />
          <span>{success}</span>
        </div>
      )}

      {/* Input Form Section */}
      <form onSubmit={handleAnalyze} className="glass-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div className="job-match-input-grid">
          {/* Left: PDF Upload */}
          <div>
            <label className="form-label">1. Upload Resume (PDF) *</label>
            <div
              className={`upload-zone jm-upload-zone ${dragOver ? 'dragover' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => !analyzing && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                style={{ display: 'none' }}
                disabled={analyzing}
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
              {pdfFile ? (
                <div className="jm-file-selected" onClick={(e) => e.stopPropagation()}>
                  <div className="jm-file-icon-box">
                    <FileText size={26} style={{ color: 'var(--color-primary)' }} />
                  </div>
                  <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                      {pdfFile.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {(pdfFile.size / 1024).toFixed(1)} KB • Ready for analysis
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={analyzing}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}
                      onClick={() => {
                        setPdfFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      disabled={analyzing}
                      title="Remove PDF"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="upload-icon" style={{ margin: '0 auto 0.75rem' }} />
                  <h4 style={{ fontSize: '1.05rem', marginBottom: '0.35rem' }}>
                    Drag & drop PDF or click to browse
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Text-based PDF files up to 10 MB
                  </p>
                </>
              )}
            </div>

            <div className="form-row" style={{ marginTop: '1.25rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Target Job Title (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Full Stack Developer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  disabled={analyzing}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Company Name (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Stripe"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  disabled={analyzing}
                />
              </div>
            </div>
          </div>

          {/* Right: Job Description Textarea */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>
                2. Paste Job Description (JD) *
              </label>
              {jobDescription && (
                <button
                  type="button"
                  onClick={handleClearJd}
                  disabled={analyzing}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Clear JD
                </button>
              )}
            </div>
            <textarea
              className="form-input jm-jd-textarea"
              placeholder="Paste the complete job description including required technical skills, experience, responsibilities, and qualifications..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              disabled={analyzing}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span>Evidence-strict AI comparison • No fabricated skills</span>
              <span>{jobDescription.trim().length} characters</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="jm-form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResetAll}
            disabled={analyzing}
          >
            <RefreshCw size={16} /> Reset
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={analyzing}
            style={{ minWidth: '220px' }}
          >
            {analyzing ? (
              <>
                <div className="spinner" /> Analyzing Job Match...
              </>
            ) : (
              <>
                <Sparkles size={18} /> Analyze Job Match
              </>
            )}
          </button>
        </div>

        {/* Loading Progress Banner */}
        {analyzing && (
          <div className="jm-loading-banner">
            <div className="jm-loading-pulse" />
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                {LOADING_STEPS[loadingStepIndex]}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Comparing resume evidence with JD requirements using Gemini AI & weighted scoring rubric...
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Comparison Dashboard Results */}
      {matchResult && !analyzing && (
        <div className="jm-results-container">
          {/* 1. Score Dashboard */}
          <div className="glass-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
            <div className="jm-dashboard-header">
              <div>
                <span className="entry-meta-pill" style={{ marginBottom: '0.5rem' }}>
                  Evidence-Based Match Report
                </span>
                <h3 style={{ fontSize: '1.5rem', margin: '0.25rem 0' }}>
                  {matchResult.jobTitle || 'Target Role'}
                  {matchResult.companyName ? ` — ${matchResult.companyName}` : ''}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Resume: <strong>{matchResult.resumeFileName}</strong>
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleImproveResume(false)}
                disabled={improving}
              >
                {improving ? (
                  <>
                    <div className="spinner" /> Generating Tailoring Plan...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} /> Improve My Resume for This Job
                  </>
                )}
              </button>
            </div>

            <div className="jm-score-dashboard-grid">
              {/* Circular Score Gauge */}
              <div className="jm-overall-score-box">
                <div className="score-circle-container" style={{ margin: '0.5rem 0 1rem' }}>
                  <svg className="score-svg" viewBox="0 0 160 160">
                    <defs>
                      <linearGradient id="jobMatchScoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--color-primary)" />
                        <stop offset="100%" stopColor="var(--color-secondary)" />
                      </linearGradient>
                    </defs>
                    <circle className="score-bg-circle" cx="80" cy="80" r="70" />
                    <circle
                      className="score-fill-circle"
                      cx="80"
                      cy="80"
                      r="70"
                      style={{ stroke: 'url(#jobMatchScoreGradient)' }}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </svg>
                  <div className="score-text-absolute">
                    <span className="score-value">{overallScore}</span>
                    <span className="score-label">Out of 100</span>
                  </div>
                </div>
                <span
                  className="jm-tier-badge"
                  style={{ color: scoreTier.color, background: scoreTier.bg }}
                >
                  {scoreTier.label}
                </span>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.65rem', textAlign: 'center' }}>
                  Calculated from verified evidence across 5 weighted categories
                </p>
              </div>

              {/* Category-wise Weighted Progress Bars */}
              <div className="jm-categories-list">
                {CATEGORY_META.map(({ key, label, weight }) => {
                  const cat = matchResult.categoryScores?.[key] || {
                    score: 0,
                    weightedScore: 0,
                    weight: parseInt(weight, 10),
                    explanation: ''
                  };
                  return (
                    <div key={key} className="jm-category-row">
                      <div className="jm-category-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                            {label}
                          </span>
                          <span className="jm-weight-pill">Weight {weight}</span>
                        </div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                          {cat.score}%{' '}
                          <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                            ({cat.weightedScore} / {cat.weight} pts)
                          </span>
                        </div>
                      </div>
                      <div className="jm-progress-track">
                        <div
                          className="jm-progress-fill"
                          style={{ width: `${Math.min(100, Math.max(0, cat.score))}%` }}
                        />
                      </div>
                      {cat.explanation && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
                          {cat.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Score Calculation Explanation */}
            {matchResult.scoreCalculation && (
              <div className="jm-formula-box">
                <div
                  className="jm-formula-header"
                  onClick={() => setShowFormulaDetails((prev) => !prev)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: 'var(--color-primary-hover)' }}>
                    <InfoIcon size={16} />
                    <span>How This Score Is Calculated ({matchResult.scoreCalculation.methodology})</span>
                  </div>
                  {showFormulaDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
                {showFormulaDetails && (
                  <div className="jm-formula-body">
                    <p style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                      {matchResult.scoreCalculation.formula}
                    </p>
                    <ul className="jm-formula-list">
                      {(matchResult.scoreCalculation.breakdown || []).map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Skills Comparison (A. Matching, B. Missing, C. Needs Verification) */}
          <div className="jm-skills-grid">
            {/* A. Matching Skills */}
            <div className="glass-card jm-panel" style={{ padding: '1.5rem' }}>
              <div className="jm-panel-header">
                <div className="jm-status-dot jm-dot-green" />
                <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#15803d' }}>
                  A. Matching Skills ({matchResult.matchingSkills?.length || 0})
                </h4>
              </div>
              <p className="jm-panel-sub">Skills verified with direct evidence in your resume</p>
              <div className="jm-skill-items">
                {(matchResult.matchingSkills || []).length === 0 ? (
                  <p className="jm-empty-note">No direct technical skill matches detected.</p>
                ) : (
                  matchResult.matchingSkills.map((item, idx) => (
                    <div key={idx} className="jm-skill-card jm-skill-match">
                      <div className="jm-skill-card-top">
                        <span className="jm-skill-badge-green">
                          <Check size={13} /> {item.skill}
                        </span>
                        <span className="jm-meta-tag">{item.importance || 'required'}</span>
                      </div>
                      {item.evidence && (
                        <p className="jm-evidence-text">
                          <strong>Resume evidence:</strong> {item.evidence}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* B. Missing Skills */}
            <div className="glass-card jm-panel" style={{ padding: '1.5rem' }}>
              <div className="jm-panel-header">
                <div className="jm-status-dot jm-dot-red" />
                <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#dc2626' }}>
                  B. Missing Skills ({matchResult.missingSkills?.length || 0})
                </h4>
              </div>
              <p className="jm-panel-sub">Required or preferred by the JD, not found in your resume</p>
              <div className="jm-skill-items">
                {(matchResult.missingSkills || []).length === 0 ? (
                  <p className="jm-empty-note">No missing skills found!</p>
                ) : (
                  matchResult.missingSkills.map((item, idx) => (
                    <div key={idx} className="jm-skill-card jm-skill-missing">
                      <div className="jm-skill-card-top">
                        <span className="jm-skill-badge-red">
                          <X size={13} /> {item.skill}
                        </span>
                        <span className="jm-meta-tag">{item.importance || 'required'}</span>
                      </div>
                      {item.jdContext && (
                        <p className="jm-evidence-text">
                          <strong>JD context:</strong> {item.jdContext}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* C. Needs Verification */}
            <div className="glass-card jm-panel" style={{ padding: '1.5rem' }}>
              <div className="jm-panel-header">
                <div className="jm-status-dot jm-dot-amber" />
                <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#b45309' }}>
                  C. Needs Verification ({matchResult.needsVerification?.length || 0})
                </h4>
              </div>
              <p className="jm-panel-sub">Partial or ambiguous mentions needing stronger evidence</p>
              <div className="jm-skill-items">
                {(matchResult.needsVerification || []).length === 0 ? (
                  <p className="jm-empty-note">No ambiguous requirements flagged.</p>
                ) : (
                  matchResult.needsVerification.map((item, idx) => (
                    <div key={idx} className="jm-skill-card jm-skill-verify">
                      <div className="jm-skill-card-top">
                        <span className="jm-skill-badge-amber">
                          <ShieldAlertIcon size={13} /> {item.requirement}
                        </span>
                      </div>
                      {item.reason && (
                        <p className="jm-evidence-text">{item.reason}</p>
                      )}
                      {item.resumeEvidence && (
                        <p className="jm-evidence-text" style={{ color: 'var(--text-muted)' }}>
                          <strong>Found:</strong> {item.resumeEvidence}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 3. D. Experience Analysis & E. Project Relevance */}
          <div className="jm-two-col-grid">
            {/* D. Experience Analysis */}
            <div className="glass-card" style={{ padding: '1.75rem' }}>
              <h4 className="jm-section-heading">
                <Briefcase size={19} style={{ color: 'var(--color-primary)' }} />
                D. Experience Analysis
              </h4>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1rem' }}>
                {matchResult.experienceAnalysis?.summary}
              </p>

              <div className="jm-stat-pills">
                <span className="entry-meta-pill">
                  Evidenced: {matchResult.experienceAnalysis?.yearsEvidenced ?? 0} yr(s)
                </span>
                <span className="entry-meta-pill">
                  JD Required: {matchResult.experienceAnalysis?.yearsRequired ?? 0} yr(s)
                </span>
                {matchResult.experienceAnalysis?.roleAlignment && (
                  <span className="entry-meta-pill">
                    Alignment: {matchResult.experienceAnalysis.roleAlignment}
                  </span>
                )}
              </div>

              {(matchResult.experienceAnalysis?.relevantRoles || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                  {matchResult.experienceAnalysis.relevantRoles.map((role, idx) => (
                    <div key={idx} className="jm-subcard">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <strong style={{ fontSize: '0.92rem' }}>
                          {role.role} {role.company ? `@ ${role.company}` : ''}
                        </strong>
                        <span className="tech-badge">{role.relevance} relevance</span>
                      </div>
                      {role.duration && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {role.duration}
                        </div>
                      )}
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                        {role.alignmentReason}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {(matchResult.experienceAnalysis?.gaps || []).length > 0 && (
                <div className="feedback-section" style={{ marginTop: '1rem' }}>
                  <h5 className="feedback-title improvement-title" style={{ fontSize: '0.9rem' }}>
                    <AlertCircle size={15} /> Experience Gaps
                  </h5>
                  <ul className="feedback-list">
                    {matchResult.experienceAnalysis.gaps.map((gap, i) => (
                      <li key={i} className="feedback-item improvement-item">{gap}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* E. Project Relevance */}
            <div className="glass-card" style={{ padding: '1.75rem' }}>
              <h4 className="jm-section-heading">
                <FolderGit2 size={19} style={{ color: 'var(--color-primary)' }} />
                E. Project Relevance
              </h4>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1rem' }}>
                {matchResult.projectRelevance?.summary}
              </p>

              {(matchResult.projectRelevance?.relevantProjects || []).length === 0 ? (
                <div className="projects-empty-state" style={{ padding: '1.5rem' }}>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    No projects in your resume directly support the target job requirements.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {matchResult.projectRelevance.relevantProjects.map((proj, idx) => (
                    <div key={idx} className="jm-subcard">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                        <strong style={{ fontSize: '0.95rem' }}>{proj.title}</strong>
                        <span className="tech-badge">{proj.relevanceLevel} relevance</span>
                      </div>
                      {(proj.matchedTechnologies || []).length > 0 && (
                        <div className="project-tech-badges" style={{ marginBottom: '0.5rem' }}>
                          {proj.matchedTechnologies.map((t, tIdx) => (
                            <span key={tIdx} className="tech-badge">{t}</span>
                          ))}
                        </div>
                      )}
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {proj.explanation}
                      </p>
                      {proj.supportingEvidence && (
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                          <strong>Evidence:</strong> {proj.supportingEvidence}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {(matchResult.projectRelevance?.gaps || []).length > 0 && (
                <div className="feedback-section" style={{ marginTop: '1rem' }}>
                  <h5 className="feedback-title improvement-title" style={{ fontSize: '0.9rem' }}>
                    <AlertCircle size={15} /> Project Coverage Gaps
                  </h5>
                  <ul className="feedback-list">
                    {matchResult.projectRelevance.gaps.map((gap, i) => (
                      <li key={i} className="feedback-item improvement-item">{gap}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 4. Education, Keywords & F. AI Recommendations */}
          <div className="jm-two-col-grid">
            {/* Education & Keyword Match */}
            <div className="glass-card" style={{ padding: '1.75rem' }}>
              <h4 className="jm-section-heading">
                <GraduationIcon size={19} style={{ color: 'var(--color-primary)' }} />
                Education & Keyword Analysis
              </h4>

              <div className="jm-subcard" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <strong style={{ fontSize: '0.92rem' }}>Educational Qualification</strong>
                  <span className="tech-badge" style={{ textTransform: 'capitalize' }}>
                    {(matchResult.educationAnalysis?.matchStatus || '').replace(/_/g, ' ')}
                  </span>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                  <strong>JD Requires:</strong> {matchResult.educationAnalysis?.requiredQualification}
                </p>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                  <strong>Candidate Has:</strong> {matchResult.educationAnalysis?.candidateQualification}
                </p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {matchResult.educationAnalysis?.explanation || matchResult.educationAnalysis?.summary}
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <strong style={{ fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Code size={16} style={{ color: 'var(--color-primary)' }} />
                    Keyword Alignment
                  </strong>
                  <span className="entry-meta-pill">
                    {matchResult.keywordAnalysis?.matchRate ?? 0}% Keyword Match
                  </span>
                </div>

                <div style={{ marginTop: '0.75rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#15803d', textTransform: 'uppercase' }}>
                    Matched Keywords
                  </span>
                  <div className="badge-list" style={{ marginBottom: '0.85rem' }}>
                    {(matchResult.keywordAnalysis?.matchedKeywords || []).length > 0 ? (
                      matchResult.keywordAnalysis.matchedKeywords.map((kw, i) => (
                        <span key={i} className="jm-skill-badge-green">{kw}</span>
                      ))
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>None detected</span>
                    )}
                  </div>

                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#dc2626', textTransform: 'uppercase' }}>
                    Missing Keywords
                  </span>
                  <div className="badge-list">
                    {(matchResult.keywordAnalysis?.missingKeywords || []).length > 0 ? (
                      matchResult.keywordAnalysis.missingKeywords.map((kw, i) => (
                        <span key={i} className="jm-skill-badge-red">{kw}</span>
                      ))
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No missing keywords</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* F. AI Recommendations */}
            <div className="glass-card" style={{ padding: '1.75rem' }}>
              <h4 className="jm-section-heading">
                <TrendingUp size={19} style={{ color: 'var(--color-primary)' }} />
                F. AI Recommendations
              </h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Actionable steps to make your resume stronger for this specific role:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {(matchResult.improvementSuggestions || []).length === 0 ? (
                  <p className="jm-empty-note">No additional recommendations generated.</p>
                ) : (
                  matchResult.improvementSuggestions.map((rec, idx) => (
                    <div key={idx} className="jm-subcard">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                        <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                          {rec.title}
                        </strong>
                        <span className={`jm-priority-badge jm-priority-${rec.priority || 'medium'}`}>
                          {rec.priority || 'medium'} • {rec.area || 'Resume'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                        {rec.description}
                      </p>
                      {rec.actionableStep && (
                        <div className="project-impact-box" style={{ padding: '0.5rem 0.75rem', fontSize: '0.82rem' }}>
                          <Sparkles size={14} className="project-impact-icon" />
                          <span>{rec.actionableStep}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 5. Improve My Resume For This Job Section */}
          <div className="glass-card" style={{ padding: '2rem', marginTop: '2rem' }}>
            <div className="jm-dashboard-header" style={{ marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.4rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sparkles size={21} style={{ color: 'var(--color-primary)' }} />
                  Improve My Resume for This Job
                </h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  Review AI-suggested bullet point rewrites, keywords, and honest skill-gap strategies before applying. Nothing is ever fabricated.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {improvements && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleImproveResume(true)}
                    disabled={improving}
                    style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                  >
                    <RefreshCw size={15} /> Regenerate
                  </button>
                )}
                {!improvements && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleImproveResume(false)}
                    disabled={improving}
                  >
                    {improving ? (
                      <>
                        <div className="spinner" /> Analyzing Weak Points...
                      </>
                    ) : (
                      <>
                        <Sparkles size={17} /> Generate Resume Improvements
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {improving && (
              <div className="jm-loading-banner">
                <div className="jm-loading-pulse" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    Identifying weak bullets and tailoring descriptions...
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Ensuring all suggestions remain truthful to your existing projects and experience.
                  </div>
                </div>
              </div>
            )}

            {improvements && !improving && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Tailored Summary Suggestion */}
                {improvements.summarySuggestion?.improved && (
                  <div className="jm-review-card">
                    <div className="jm-review-header">
                      <label className="jm-checkbox-label">
                        <input
                          type="checkbox"
                          checked={selectedSuggestionIds.includes('summary')}
                          onChange={() => toggleSuggestionSelection('summary')}
                        />
                        <span>Tailored Professional Summary</span>
                      </label>
                      <button
                        type="button"
                        className="project-action-btn"
                        onClick={() => handleCopyText(improvements.summarySuggestion.improved, 'summary')}
                      >
                        <CopyIcon size={13} />
                        {copiedId === 'summary' ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="jm-compare-grid">
                      <div className="jm-compare-old">
                        <span className="jm-compare-tag">Current</span>
                        <p>{improvements.summarySuggestion.original}</p>
                      </div>
                      <div className="jm-compare-new">
                        <span className="jm-compare-tag jm-tag-new">Suggested Improvement</span>
                        <p>{improvements.summarySuggestion.improved}</p>
                      </div>
                    </div>
                    {improvements.summarySuggestion.rationale && (
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        <strong>Why:</strong> {improvements.summarySuggestion.rationale}
                      </p>
                    )}
                  </div>
                )}

                {/* Bullet Point Improvements */}
                {(improvements.bulletImprovements || []).length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>
                      Weak Bullet Points & Suggested Rewrites ({improvements.bulletImprovements.length})
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {improvements.bulletImprovements.map((bullet) => {
                        const isSelected = selectedSuggestionIds.includes(bullet.id);
                        return (
                          <div key={bullet.id} className={`jm-review-card ${isSelected ? 'selected' : ''}`}>
                            <div className="jm-review-header">
                              <label className="jm-checkbox-label">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSuggestionSelection(bullet.id)}
                                />
                                <span>{bullet.section || 'Experience / Projects'}</span>
                              </label>
                              <button
                                type="button"
                                className="project-action-btn"
                                onClick={() => handleCopyText(bullet.improved, bullet.id)}
                              >
                                <CopyIcon size={13} />
                                {copiedId === bullet.id ? 'Copied!' : 'Copy Improved'}
                              </button>
                            </div>
                            <div className="jm-compare-grid">
                              <div className="jm-compare-old">
                                <span className="jm-compare-tag">Original Bullet</span>
                                <p>{bullet.original}</p>
                                {bullet.issue && (
                                  <p style={{ fontSize: '0.78rem', color: '#dc2626', marginTop: '0.4rem' }}>
                                    <strong>Issue:</strong> {bullet.issue}
                                  </p>
                                )}
                              </div>
                              <div className="jm-compare-new">
                                <span className="jm-compare-tag jm-tag-new">Improved Description</span>
                                <p>{bullet.improved}</p>
                                {(bullet.keywordsAdded || []).length > 0 && (
                                  <div className="badge-list" style={{ marginTop: '0.5rem' }}>
                                    {bullet.keywordsAdded.map((kw, kIdx) => (
                                      <span key={kIdx} className="tech-badge">+ {kw}</span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Recommended Keywords */}
                {(improvements.keywordRecommendations || []).length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>
                      Recommended Keywords to Surface Truthfully ({improvements.keywordRecommendations.length})
                    </h4>
                    <div className="jm-keywords-review-grid">
                      {improvements.keywordRecommendations.map((kw) => {
                        const isSelected = selectedSuggestionIds.includes(kw.id);
                        return (
                          <div key={kw.id} className={`jm-review-card ${isSelected ? 'selected' : ''}`} style={{ padding: '1rem' }}>
                            <label className="jm-checkbox-label" style={{ marginBottom: '0.4rem' }}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSuggestionSelection(kw.id)}
                              />
                              <span className="tech-badge">{kw.keyword}</span>
                            </label>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                              Where to add: {kw.whereToAdd}
                            </div>
                            {kw.reason && (
                              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                {kw.reason}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Honest Ways to Demonstrate Missing Skills */}
                {(improvements.missingSkillStrategies || []).length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>
                      Honest Ways to Address Missing Skills (No Fabrication)
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {improvements.missingSkillStrategies.map((gap) => (
                        <div key={gap.id} className="jm-subcard">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <span className="jm-skill-badge-red">{gap.missingSkill}</span>
                            <span className="entry-meta-pill">Context: {gap.existingContext}</span>
                          </div>
                          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                            {gap.honestSuggestion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Review & Apply Action Footer */}
                <div className="jm-apply-bar">
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    <strong>{selectedSuggestionIds.length}</strong> suggestion(s) selected for your tailored resume
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleApplySelectedSuggestions}
                    disabled={applyingSuggestions || selectedSuggestionIds.length === 0}
                  >
                    {applyingSuggestions ? (
                      <>
                        <div className="spinner" /> Saving Selection...
                      </>
                    ) : (
                      <>
                        <Check size={17} /> Apply Selected Suggestions
                      </>
                    )}
                  </button>
                </div>

                {/* Ready-to-Use Applied Tailoring Output */}
                {appliedSummaryText && (
                  <div className="jm-applied-output">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <strong style={{ color: '#15803d', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Check size={16} /> Ready-to-Paste Applied Improvements
                      </strong>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                        onClick={() => handleCopyText(appliedSummaryText, 'all-applied')}
                      >
                        <CopyIcon size={14} />
                        {copiedId === 'all-applied' ? 'Copied All!' : 'Copy All'}
                      </button>
                    </div>
                    <pre className="jm-applied-pre">{appliedSummaryText}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
