import React, { useState } from 'react';
import { 
  Upload, FileText, User, Mail, Phone, Code, BookOpen, Briefcase, FolderGit2, 
  Sparkles, Check, ChevronDown, ChevronUp, Save, BrainCircuit, RefreshCw, AlertCircle,
  Plus, Trash2, Edit3, ExternalLink, TrendingUp, Download, Eye, X
} from 'lucide-react';
import JobMatch from './JobMatch';

// Lightweight inline icons to prevent OneDrive cloud file provider synchronization issues
const GraduationCap = ({ size = 18, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/>
    <path d="M22 10v6"/>
    <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>
  </svg>
);

const Building = ({ size = 14, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/>
    <path d="M9 22v-4h6v4"/>
    <path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/>
    <path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>
  </svg>
);

const Calendar = ({ size = 12, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>
  </svg>
);

const MapPin = ({ size = 13, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/>
    <circle cx="12" cy="10" r="3"/>
  </svg>
);

const Award = ({ size = 12, className = '', style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    <circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>
  </svg>
);

export default function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('analyzer');
  const [resume, setResume] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  
  // Section collapse states
  const [expandedSections, setExpandedSections] = useState({
    personal: true,
    skills: true,
    education: false,
    experience: false,
    projects: false
  });

  // AI Analysis Results
  const [analysis, setAnalysis] = useState(null);

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');
    setAnalysis(null);

    const formData = new FormData();
    formData.append('pdf', file);

    try {
      const response = await fetch('/api/resume/parse', {
        method: 'POST',
        credentials: "include",
        body: formData
      });

      if (!response.ok) {
  throw new Error(`Backend returned ${response.status}`);
}

      const resData = await response.json();
      if (resData.success) {
        setResume(resData.data);
        setSuccess('Resume successfully uploaded and parsed!');
      } else {
        throw new Error(resData.error || 'Parsing failed');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePersonalChange = (field, value) => {
    setResume(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: value
      }
    }));
  };

  // List additions and removals
  const [newSkill, setNewSkill] = useState('');
  const addSkill = () => {
    if (!newSkill.trim()) return;
    if (!resume.skills.includes(newSkill.trim())) {
      setResume(prev => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
    }
    setNewSkill('');
  };
  const removeSkill = (index) => {
    setResume(prev => ({ ...prev, skills: prev.skills.filter((_, i) => i !== index) }));
  };

  // Complete Education state & handlers
  const [newEducation, setNewEducation] = useState({
    institution: '',
    degree: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: '',
    grade: '',
    location: '',
    description: ''
  });
  const [showAddEducationForm, setShowAddEducationForm] = useState(false);
  const [editingEducationIndex, setEditingEducationIndex] = useState(null);

  const handleAddEducation = () => {
    if (!newEducation.degree.trim() && !newEducation.institution.trim()) return;
    setResume(prev => ({
      ...prev,
      education: [
        ...(prev.education || []),
        {
          institution: newEducation.institution.trim(),
          degree: newEducation.degree.trim(),
          fieldOfStudy: newEducation.fieldOfStudy.trim(),
          startDate: newEducation.startDate.trim(),
          endDate: newEducation.endDate.trim(),
          grade: newEducation.grade.trim(),
          location: newEducation.location.trim(),
          description: newEducation.description.trim()
        }
      ]
    }));
    setNewEducation({
      institution: '',
      degree: '',
      fieldOfStudy: '',
      startDate: '',
      endDate: '',
      grade: '',
      location: '',
      description: ''
    });
    setShowAddEducationForm(false);
  };

  const handleUpdateEducation = (index, field, value) => {
    setResume(prev => {
      const updated = [...(prev.education || [])];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, education: updated };
    });
  };

  const removeEducation = (index) => {
    setResume(prev => ({
      ...prev,
      education: (prev.education || []).filter((_, i) => i !== index)
    }));
    if (editingEducationIndex === index) {
      setEditingEducationIndex(null);
    }
  };

  // Professional Experience state & handlers
  const [newExperience, setNewExperience] = useState({
    role: '',
    company: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
    technologies: '',
    impact: ''
  });
  const [showAddExperienceForm, setShowAddExperienceForm] = useState(false);
  const [editingExperienceIndex, setEditingExperienceIndex] = useState(null);
  const [enhancingExperienceIndex, setEnhancingExperienceIndex] = useState(null);

  const handleAddExperience = () => {
    if (!newExperience.role.trim() && !newExperience.company.trim()) return;
    const techArray = typeof newExperience.technologies === 'string'
      ? newExperience.technologies.split(',').map(t => t.trim()).filter(Boolean)
      : (newExperience.technologies || []);

    setResume(prev => ({
      ...prev,
      experience: [
        ...(prev.experience || []),
        {
          role: newExperience.role.trim(),
          company: newExperience.company.trim(),
          location: newExperience.location.trim(),
          startDate: newExperience.startDate.trim(),
          endDate: newExperience.current ? 'Present' : newExperience.endDate.trim(),
          current: newExperience.current,
          description: newExperience.description.trim(),
          technologies: techArray,
          impact: newExperience.impact.trim()
        }
      ]
    }));
    setNewExperience({
      role: '',
      company: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
      technologies: '',
      impact: ''
    });
    setShowAddExperienceForm(false);
  };

  const handleUpdateExperience = (index, field, value) => {
    setResume(prev => {
      const updated = [...(prev.experience || [])];
      if (field === 'technologies' && typeof value === 'string') {
        const parsed = value.split(',').map(t => t.trim()).filter(Boolean);
        updated[index] = { ...updated[index], technologies: parsed };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return { ...prev, experience: updated };
    });
  };

  const removeExperience = (index) => {
    setResume(prev => ({
      ...prev,
      experience: (prev.experience || []).filter((_, i) => i !== index)
    }));
    if (editingExperienceIndex === index) {
      setEditingExperienceIndex(null);
    }
  };

  const handleEnhanceExperienceDraft = async () => {
    if (!newExperience.role && !newExperience.company && !newExperience.description) {
      setError('Please provide at least a Job Role, Company, or Description to auto-draft.');
      return;
    }
    setEnhancingExperienceIndex('new');
    try {
      const res = await fetch('/api/ai/enhance-experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExperience)
      });
      const data = await res.json();
      if (data.success && data.experience) {
        setNewExperience(prev => ({
          ...prev,
          role: data.experience.role || prev.role,
          company: data.experience.company || prev.company,
          location: data.experience.location || prev.location,
          description: data.experience.description || prev.description,
          technologies: Array.isArray(data.experience.technologies) ? data.experience.technologies.join(', ') : (data.experience.technologies || prev.technologies),
          impact: data.experience.impact || prev.impact
        }));
        setSuccess('AI successfully enriched work experience draft!');
      } else {
        throw new Error(data.error || 'Failed to auto-draft experience');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEnhancingExperienceIndex(null);
    }
  };

  const handleEnhanceExperienceItem = async (index) => {
    const item = resume.experience[index];
    if (!item) return;
    setEnhancingExperienceIndex(index);
    try {
      const res = await fetch('/api/ai/enhance-experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
      const data = await res.json();
      if (data.success && data.experience) {
        setResume(prev => {
          const updated = [...(prev.experience || [])];
          updated[index] = {
            ...updated[index],
            role: data.experience.role || updated[index].role,
            company: data.experience.company || updated[index].company,
            location: data.experience.location || updated[index].location,
            description: data.experience.description || updated[index].description,
            technologies: Array.isArray(data.experience.technologies) ? data.experience.technologies : updated[index].technologies,
            impact: data.experience.impact || updated[index].impact
          };
          return { ...prev, experience: updated };
        });
        setSuccess(`Enriched "${item.role || 'Experience'}" with AI!`);
      } else {
        throw new Error(data.error || 'Failed to enhance experience');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEnhancingExperienceIndex(null);
    }
  };

  // Projects state & handlers
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    technologies: '',
    impact: '',
    link: ''
  });
  const [showAddProjectForm, setShowAddProjectForm] = useState(false);
  const [editingProjectIndex, setEditingProjectIndex] = useState(null);
  const [enhancingProjectIndex, setEnhancingProjectIndex] = useState(null);
  const [enhancingAllProjects, setEnhancingAllProjects] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [previewHtml, setPreviewHtml] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const handleAddProject = () => {
    if (!newProject.title.trim()) return;
    const techArray = typeof newProject.technologies === 'string'
      ? newProject.technologies.split(',').map(t => t.trim()).filter(Boolean)
      : (newProject.technologies || []);

    const projectToAdd = {
      title: newProject.title.trim(),
      description: newProject.description.trim(),
      technologies: techArray,
      impact: newProject.impact.trim(),
      link: newProject.link.trim()
    };

    setResume(prev => ({
      ...prev,
      projects: [...(prev.projects || []), projectToAdd]
    }));

    setNewProject({
      title: '',
      description: '',
      technologies: '',
      impact: '',
      link: ''
    });
    setShowAddProjectForm(false);
    setSuccess('Project added successfully! Remember to save changes.');
  };

  const handleUpdateProject = (index, field, value) => {
    setResume(prev => {
      const updated = [...(prev.projects || [])];
      if (field === 'technologies' && typeof value === 'string') {
        updated[index] = {
          ...updated[index],
          technologies: value.split(',').map(t => t.trim()).filter(Boolean)
        };
      } else {
        updated[index] = {
          ...updated[index],
          [field]: value
        };
      }
      return { ...prev, projects: updated };
    });
  };

  const removeProject = (index) => {
    setResume(prev => ({
      ...prev,
      projects: (prev.projects || []).filter((_, i) => i !== index)
    }));
    if (editingProjectIndex === index) setEditingProjectIndex(null);
  };

  // AI Polish individual project
  const handleEnhanceProject = async (index) => {
    const proj = resume.projects[index];
    if (!proj) return;
    setEnhancingProjectIndex(index);
    setError('');
    try {
      const res = await fetch('/api/ai/enhance-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: proj.title,
          description: proj.description,
          technologies: proj.technologies,
          impact: proj.impact
        })
      });
      const data = await res.json();
      if (data.success && data.project) {
        setResume(prev => {
          const updated = [...prev.projects];
          updated[index] = {
            ...updated[index],
            title: data.project.title || updated[index].title,
            description: data.project.description || updated[index].description,
            technologies: Array.isArray(data.project.technologies) ? data.project.technologies : updated[index].technologies,
            impact: data.project.impact || updated[index].impact
          };
          return { ...prev, projects: updated };
        });
        setSuccess(`Project "${proj.title || 'Project'}" enhanced with AI!`);
      } else {
        throw new Error(data.error || 'AI enhancement failed');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setEnhancingProjectIndex(null);
    }
  };

  // AI Auto-Draft for new project
  const handleEnhanceNewProjectDraft = async () => {
    if (!newProject.title.trim() && !newProject.description.trim()) {
      setError('Please provide at least a project title or keywords to auto-draft.');
      return;
    }
    setEnhancingProjectIndex('new');
    setError('');
    try {
      const res = await fetch('/api/ai/enhance-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newProject.title,
          description: newProject.description,
          technologies: newProject.technologies,
          impact: newProject.impact
        })
      });
      const data = await res.json();
      if (data.success && data.project) {
        setNewProject({
          title: data.project.title || newProject.title,
          description: data.project.description || newProject.description,
          technologies: Array.isArray(data.project.technologies) ? data.project.technologies.join(', ') : (data.project.technologies || newProject.technologies),
          impact: data.project.impact || newProject.impact,
          link: newProject.link
        });
        setSuccess('Draft enhanced with AI suggestions!');
      } else {
        throw new Error(data.error || 'AI enhancement failed');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setEnhancingProjectIndex(null);
    }
  };

  // Enhance all projects with Gemini
  const handleEnhanceAllProjects = async () => {
    if (!resume?._id) return;
    setEnhancingAllProjects(true);
    setError('');
    try {
      const res = await fetch(`/api/ai/improve/${resume._id}`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.analysis?.projects && data.analysis.projects.length > 0) {
        setResume(prev => ({
          ...prev,
          projects: data.analysis.projects
        }));
        setSuccess('All projects enhanced with action-oriented descriptions, technologies, and metrics!');
      } else {
        throw new Error(data.error || 'Failed to enhance projects');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setEnhancingAllProjects(false);
    }
  };

  // Download PDF
  const handleDownloadPdf = async () => {
    if (!resume?._id) return;
    setDownloadingPdf(true);
    setError('');
    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ _id: resume._id })
      });
      if (!response.ok) throw new Error('Failed to generate PDF');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${resume.personalInfo?.name || 'Resume'}_Resume.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setSuccess('Resume PDF downloaded successfully!');
    } catch (err) {
      console.error(err);
      setError('Could not download PDF: ' + err.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Preview Resume HTML
  const handlePreviewResume = async () => {
    if (!resume?._id) return;
    setLoadingPreview(true);
    setError('');
    try {
      const response = await fetch(`/api/resume/${resume._id}/preview`);
      if (!response.ok) throw new Error('Failed to fetch preview');
      const html = await response.text();
      setPreviewHtml(html);
    } catch (err) {
      console.error(err);
      setError('Could not load resume preview: ' + err.message);
    } finally {
      setLoadingPreview(false);
    }
  };

  // Save changes
  const saveResume = async () => {
    if (!resume) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/resume/update', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          resumeId: resume._id,
          personalInfo: resume.personalInfo,
          skills: resume.skills,
          education: resume.education,
          experience: resume.experience,
          projects: resume.projects,
          template: resume.template || 'modern',
          title: resume.title || 'Resume'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update resume.');
      }

      const updated = await response.json();
      setResume(updated);
      setSuccess('Resume changes saved successfully!');
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Analyze Resume
  const analyzeResume = async () => {
    if (!resume) return;
    setAnalyzing(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/analyze/${resume._id}`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error('Failed to run AI analysis.');
      }

      const data = await response.json();
      if (data.analysis) {
        setAnalysis(data.analysis);
        setSuccess('AI analysis completed successfully!');
      } else {
        throw new Error('No analysis data received.');
      }
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Gauge calculations
  const score = analysis?.['ATS Score'] || analysis?.atsScore || 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div>
      <header className="app-header">
        <div className="logo-container">
          <BrainCircuit size={28} style={{ color: 'var(--color-secondary)' }} />
          <span className="logo-text">GeminiResumeAI</span>
        </div>

        <nav className="app-nav-tabs" aria-label="Workspace Sections">
          <button
            type="button"
            className={`app-nav-tab ${activeTab === 'analyzer' ? 'active' : ''}`}
            onClick={() => setActiveTab('analyzer')}
          >
            <FileText size={16} />
            Resume Analyzer
          </button>
          <button
            type="button"
            className={`app-nav-tab ${activeTab === 'job-match' ? 'active' : ''}`}
            onClick={() => setActiveTab('job-match')}
          >
            <Sparkles size={16} />
            Job Match
          </button>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Welcome, <strong>{user?.firstName}</strong>
          </span>
          <button className="btn btn-secondary" onClick={onLogout} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
            Logout
          </button>
        </div>
      </header>

      {activeTab === 'job-match' ? (
        <JobMatch />
      ) : (
        <>

      {error && (
        <div style={{ 
          padding: '1rem 1.5rem', 
          borderRadius: 'var(--radius-md)', 
          backgroundColor: 'rgba(220, 38, 38, 0.08)',
          border: '1px solid rgba(220, 38, 38, 0.2)',
          color: '#dc2626',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div style={{ 
          padding: '1rem 1.5rem', 
          borderRadius: 'var(--radius-md)', 
          backgroundColor: 'rgba(22, 163, 74, 0.08)',
          border: '1px solid rgba(22, 163, 74, 0.2)',
          color: '#15803d',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <Check size={20} />
          <span>{success}</span>
        </div>
      )}

      {!resume ? (
        <div className="glass-card" style={{ maxWidth: '640px', margin: '4rem auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Upload your Resume</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.95rem' }}>
            Upload your PDF resume. Our system will parse your details and Gemini AI will evaluate it.
          </p>

          <label className="upload-zone" style={{ display: 'block' }}>
            <input 
              type="file" 
              accept=".pdf" 
              onChange={handleFileUpload} 
              style={{ display: 'none' }}
              disabled={uploading}
            />
            {uploading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '3px' }}></div>
                <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Parsing resume contents...</span>
              </div>
            ) : (
              <>
                <Upload className="upload-icon" style={{ margin: '0 auto 1rem' }} />
                <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Drag & drop or click to upload</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Only PDF files supported</p>
              </>
            )}
          </label>
        </div>
      ) : (
        <div className="dashboard-grid">
          {/* Resume Editor Column */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid rgba(249, 115, 22, 0.15)', paddingBottom: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Parsed Resume Details</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Review and edit the parsed information below</p>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', marginLeft: 'auto', flexWrap: 'wrap' }}>
                <button className="btn btn-secondary" onClick={handlePreviewResume} disabled={loadingPreview} style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {loadingPreview ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <><Eye size={15} /> Preview</>}
                </button>
                <button className="btn btn-secondary" onClick={handleDownloadPdf} disabled={downloadingPdf} style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {downloadingPdf ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <><Download size={15} /> PDF</>}
                </button>
                <button className="btn btn-secondary" onClick={() => setResume(null)} style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <RefreshCw size={15} /> Re-upload
                </button>
                <button className="btn btn-primary" onClick={saveResume} disabled={saving} style={{ padding: '0.6rem 1.1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {saving ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <><Save size={15} /> Save</>}
                </button>
              </div>
            </div>

            {/* Accordion Sections */}

            {/* 1. Personal Info */}
            <div className="section-card">
              <div className="section-header" onClick={() => toggleSection('personal')}>
                <div className="section-title-group">
                  <User size={18} style={{ color: 'var(--color-primary)' }} />
                  <span>Personal Details</span>
                </div>
                {expandedSections.personal ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.personal && (
                <div className="section-content">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={resume.personalInfo?.name || ''} 
                      onChange={(e) => handlePersonalChange('name', e.target.value)}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input 
                        type="email" 
                        className="form-input" 
                        value={resume.personalInfo?.email || ''} 
                        onChange={(e) => handlePersonalChange('email', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={resume.personalInfo?.phone || ''} 
                        onChange={(e) => handlePersonalChange('phone', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Skills */}
            <div className="section-card">
              <div className="section-header" onClick={() => toggleSection('skills')}>
                <div className="section-title-group">
                  <Code size={18} style={{ color: 'var(--color-secondary)' }} />
                  <span>Skills</span>
                </div>
                {expandedSections.skills ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.skills && (
                <div className="section-content">
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Add a skill (e.g. Next.js)" 
                      value={newSkill} 
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                    />
                    <button className="btn btn-secondary" onClick={addSkill}>Add</button>
                  </div>
                  <div className="badge-list">
                    {resume.skills?.map((skill, index) => (
                      <span key={index} className="badge badge-item">
                        {skill}
                        <button className="badge-remove" onClick={() => removeSkill(index)}>&times;</button>
                      </span>
                    ))}
                    {(!resume.skills || resume.skills.length === 0) && (
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No skills listed.</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Education */}
            <div className="section-card">
              <div className="section-header" onClick={() => toggleSection('education')}>
                <div className="section-title-group">
                  <GraduationCap size={18} style={{ color: 'var(--color-primary)' }} />
                  <span>Education</span>
                  {resume.education?.length > 0 && (
                    <span className="section-badge-count">{resume.education.length}</span>
                  )}
                </div>
                {expandedSections.education ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.education && (
                <div className="section-content">
                  {/* Action Bar */}
                  <div className="project-actions-bar">
                    <button 
                      className="btn btn-primary"
                      type="button"
                      onClick={() => setShowAddEducationForm(prev => !prev)}
                      style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <Plus size={16} /> {showAddEducationForm ? 'Close Form' : 'Add Education'}
                    </button>
                  </div>

                  {/* Add Education Form */}
                  {showAddEducationForm && (
                    <div className="project-form-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>New Education Record</h4>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Degree / Qualification *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. B.Tech / Bachelor of Science"
                            value={newEducation.degree}
                            onChange={(e) => setNewEducation(prev => ({ ...prev, degree: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Field of Study / Major</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. Computer Science & Engineering"
                            value={newEducation.fieldOfStudy}
                            onChange={(e) => setNewEducation(prev => ({ ...prev, fieldOfStudy: e.target.value }))}
                          />
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Institution / University *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. Stanford University / MIT"
                            value={newEducation.institution}
                            onChange={(e) => setNewEducation(prev => ({ ...prev, institution: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Location (Optional)</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. Cambridge, MA"
                            value={newEducation.location}
                            onChange={(e) => setNewEducation(prev => ({ ...prev, location: e.target.value }))}
                          />
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Start & End Year / Dates</label>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="e.g. 2020"
                              value={newEducation.startDate}
                              onChange={(e) => setNewEducation(prev => ({ ...prev, startDate: e.target.value }))}
                            />
                            <input
                              type="text"
                              className="form-input"
                              placeholder="e.g. 2024"
                              value={newEducation.endDate}
                              onChange={(e) => setNewEducation(prev => ({ ...prev, endDate: e.target.value }))}
                            />
                          </div>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Grade / GPA / Percentage</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. 3.8 / 4.0 GPA or 8.8 CGPA"
                            value={newEducation.grade}
                            onChange={(e) => setNewEducation(prev => ({ ...prev, grade: e.target.value }))}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Description / Coursework / Honors</label>
                        <textarea
                          className="form-input"
                          rows={2}
                          placeholder="e.g. Relevant Coursework: Data Structures, Machine Learning, Database Systems. Dean's List."
                          value={newEducation.description}
                          onChange={(e) => setNewEducation(prev => ({ ...prev, description: e.target.value }))}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={() => setShowAddEducationForm(false)}
                          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                        >
                          Cancel
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-primary" 
                          onClick={handleAddEducation}
                          disabled={!newEducation.degree.trim() && !newEducation.institution.trim()}
                          style={{ padding: '0.45rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          <Plus size={15} /> Add to Education
                        </button>
                      </div>
                    </div>
                  )}

                  {/* List of Education Records */}
                  <div className="projects-list">
                    {resume.education?.map((edu, index) => {
                      const isEditing = editingEducationIndex === index;
                      const degreeDisplay = edu.degree || 'Degree';
                      const fieldDisplay = edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : '';

                      return (
                        <div key={index} className="project-item-card">
                          {isEditing ? (
                            <div className="project-edit-form">
                              <div className="form-row">
                                <div className="form-group">
                                  <label className="form-label">Degree</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={edu.degree || ''}
                                    onChange={(e) => handleUpdateEducation(index, 'degree', e.target.value)}
                                  />
                                </div>
                                <div className="form-group">
                                  <label className="form-label">Field of Study</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={edu.fieldOfStudy || ''}
                                    onChange={(e) => handleUpdateEducation(index, 'fieldOfStudy', e.target.value)}
                                  />
                                </div>
                              </div>

                              <div className="form-row">
                                <div className="form-group">
                                  <label className="form-label">Institution</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={edu.institution || ''}
                                    onChange={(e) => handleUpdateEducation(index, 'institution', e.target.value)}
                                  />
                                </div>
                                <div className="form-group">
                                  <label className="form-label">Location</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={edu.location || ''}
                                    onChange={(e) => handleUpdateEducation(index, 'location', e.target.value)}
                                  />
                                </div>
                              </div>

                              <div className="form-row">
                                <div className="form-group">
                                  <label className="form-label">Start & End Dates</label>
                                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                      type="text"
                                      className="form-input"
                                      placeholder="Start Date"
                                      value={edu.startDate || ''}
                                      onChange={(e) => handleUpdateEducation(index, 'startDate', e.target.value)}
                                    />
                                    <input
                                      type="text"
                                      className="form-input"
                                      placeholder="End Date"
                                      value={edu.endDate || ''}
                                      onChange={(e) => handleUpdateEducation(index, 'endDate', e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="form-group">
                                  <label className="form-label">Grade / GPA</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={edu.grade || ''}
                                    onChange={(e) => handleUpdateEducation(index, 'grade', e.target.value)}
                                  />
                                </div>
                              </div>

                              <div className="form-group">
                                <label className="form-label">Description / Coursework</label>
                                <textarea
                                  className="form-input"
                                  rows={2}
                                  value={edu.description || ''}
                                  onChange={(e) => handleUpdateEducation(index, 'description', e.target.value)}
                                />
                              </div>

                              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => setEditingEducationIndex(null)}
                                  style={{ padding: '0.35rem 0.9rem', fontSize: '0.8rem' }}
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="project-card-header">
                                <div className="project-card-title-group">
                                  <h4 className="project-title">
                                    {degreeDisplay}{fieldDisplay}
                                  </h4>
                                </div>
                                <div className="project-card-actions">
                                  <button
                                    type="button"
                                    className="project-action-btn"
                                    onClick={() => setEditingEducationIndex(index)}
                                    title="Edit Education"
                                  >
                                    <Edit3 size={12} /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="project-action-btn delete-btn"
                                    onClick={() => removeEducation(index)}
                                    title="Delete Education"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>

                              <div className="entry-meta-row">
                                {edu.institution && (
                                  <span className="entry-meta-item">
                                    <Building size={14} />
                                    <strong>{edu.institution}</strong>
                                  </span>
                                )}
                                {(edu.startDate || edu.endDate) && (
                                  <span className="entry-meta-pill">
                                    <Calendar size={12} />
                                    {edu.startDate ? `${edu.startDate} - ` : ''}{edu.endDate || 'Present'}
                                  </span>
                                )}
                                {edu.grade && (
                                  <span className="entry-meta-pill">
                                    <Award size={12} />
                                    {edu.grade}
                                  </span>
                                )}
                                {edu.location && (
                                  <span className="entry-meta-item">
                                    <MapPin size={13} />
                                    {edu.location}
                                  </span>
                                )}
                              </div>

                              {edu.description && (
                                <p className="project-description" style={{ marginBottom: 0 }}>
                                  {edu.description}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {(!resume.education || resume.education.length === 0) && !showAddEducationForm && (
                      <div className="projects-empty-state">
                        <GraduationCap size={32} style={{ color: 'var(--color-primary)', opacity: 0.6, marginBottom: '0.75rem' }} />
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                          No education records added yet.
                        </p>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setShowAddEducationForm(true)}
                          style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem' }}
                        >
                          <Plus size={14} /> Add First Degree
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Professional Experience */}
            <div className="section-card">
              <div className="section-header" onClick={() => toggleSection('experience')}>
                <div className="section-title-group">
                  <Briefcase size={18} style={{ color: 'var(--color-primary)' }} />
                  <span>Professional Experience</span>
                  {resume.experience?.length > 0 && (
                    <span className="section-badge-count">{resume.experience.length}</span>
                  )}
                </div>
                {expandedSections.experience ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.experience && (
                <div className="section-content">
                  {/* Action Bar */}
                  <div className="project-actions-bar">
                    <button 
                      className="btn btn-primary"
                      type="button"
                      onClick={() => setShowAddExperienceForm(prev => !prev)}
                      style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <Plus size={16} /> {showAddExperienceForm ? 'Close Form' : 'Add Experience'}
                    </button>
                  </div>

                  {/* Add Experience Form */}
                  {showAddExperienceForm && (
                    <div className="project-form-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>New Professional Experience</h4>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleEnhanceExperienceDraft}
                          disabled={enhancingExperienceIndex === 'new'}
                          style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          {enhancingExperienceIndex === 'new' ? <div className="spinner" style={{ width: '12px', height: '12px' }} /> : <Sparkles size={13} style={{ color: 'var(--color-secondary)' }} />}
                          AI Auto-Draft
                        </button>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Job Title / Role *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. Senior Frontend Engineer"
                            value={newExperience.role}
                            onChange={(e) => setNewExperience(prev => ({ ...prev, role: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Company / Organization *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. Google / Tech Startup Inc."
                            value={newExperience.company}
                            onChange={(e) => setNewExperience(prev => ({ ...prev, company: e.target.value }))}
                          />
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Location (Optional)</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. San Francisco, CA or Remote"
                            value={newExperience.location}
                            onChange={(e) => setNewExperience(prev => ({ ...prev, location: e.target.value }))}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Duration / Dates</label>
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="e.g. May 2022"
                              value={newExperience.startDate}
                              onChange={(e) => setNewExperience(prev => ({ ...prev, startDate: e.target.value }))}
                            />
                            <input
                              type="text"
                              className="form-input"
                              placeholder="e.g. Present"
                              disabled={newExperience.current}
                              value={newExperience.current ? 'Present' : newExperience.endDate}
                              onChange={(e) => setNewExperience(prev => ({ ...prev, endDate: e.target.value }))}
                            />
                          </div>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={newExperience.current}
                              onChange={(e) => setNewExperience(prev => ({ ...prev, current: e.target.checked }))}
                            />
                            Currently working here
                          </label>
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Technologies Used (Comma-separated)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. React, TypeScript, Node.js, Redux Toolkit, AWS"
                          value={newExperience.technologies}
                          onChange={(e) => setNewExperience(prev => ({ ...prev, technologies: e.target.value }))}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Quantifiable Impact & Key Achievements</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Scaled platform to 250k+ active users and reduced API response time by 40%"
                          value={newExperience.impact}
                          onChange={(e) => setNewExperience(prev => ({ ...prev, impact: e.target.value }))}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Responsibilities & Description</label>
                        <textarea
                          className="form-input"
                          rows={3}
                          placeholder="Engineered high-performance web components, automated CI/CD deployment pipelines, and mentored junior engineers on test-driven development..."
                          value={newExperience.description}
                          onChange={(e) => setNewExperience(prev => ({ ...prev, description: e.target.value }))}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={() => setShowAddExperienceForm(false)}
                          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                        >
                          Cancel
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-primary" 
                          onClick={handleAddExperience}
                          disabled={!newExperience.role.trim() && !newExperience.company.trim()}
                          style={{ padding: '0.45rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          <Plus size={15} /> Add to Experience
                        </button>
                      </div>
                    </div>
                  )}

                  {/* List of Experience Records */}
                  <div className="projects-list">
                    {resume.experience?.map((exp, index) => {
                      const isEditing = editingExperienceIndex === index;
                      const isEnhancing = enhancingExperienceIndex === index;
                      const techList = Array.isArray(exp.technologies) 
                        ? exp.technologies 
                        : (typeof exp.technologies === 'string' ? exp.technologies.split(',').map(t => t.trim()).filter(Boolean) : []);

                      return (
                        <div key={index} className="project-item-card">
                          {isEditing ? (
                            <div className="project-edit-form">
                              <div className="form-row">
                                <div className="form-group">
                                  <label className="form-label">Role</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={exp.role || ''}
                                    onChange={(e) => handleUpdateExperience(index, 'role', e.target.value)}
                                  />
                                </div>
                                <div className="form-group">
                                  <label className="form-label">Company</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={exp.company || ''}
                                    onChange={(e) => handleUpdateExperience(index, 'company', e.target.value)}
                                  />
                                </div>
                              </div>

                              <div className="form-row">
                                <div className="form-group">
                                  <label className="form-label">Location</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={exp.location || ''}
                                    onChange={(e) => handleUpdateExperience(index, 'location', e.target.value)}
                                  />
                                </div>
                                <div className="form-group">
                                  <label className="form-label">Dates / Duration</label>
                                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                      type="text"
                                      className="form-input"
                                      placeholder="Start Date"
                                      value={exp.startDate || ''}
                                      onChange={(e) => handleUpdateExperience(index, 'startDate', e.target.value)}
                                    />
                                    <input
                                      type="text"
                                      className="form-input"
                                      placeholder="End Date"
                                      value={exp.endDate || ''}
                                      onChange={(e) => handleUpdateExperience(index, 'endDate', e.target.value)}
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="form-group">
                                <label className="form-label">Technologies (Comma-separated)</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  value={Array.isArray(exp.technologies) ? exp.technologies.join(', ') : (exp.technologies || '')}
                                  onChange={(e) => handleUpdateExperience(index, 'technologies', e.target.value)}
                                />
                              </div>

                              <div className="form-group">
                                <label className="form-label">Quantifiable Impact & Metrics</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  value={exp.impact || ''}
                                  onChange={(e) => handleUpdateExperience(index, 'impact', e.target.value)}
                                />
                              </div>

                              <div className="form-group">
                                <label className="form-label">Description & Responsibilities</label>
                                <textarea
                                  className="form-input"
                                  rows={3}
                                  value={exp.description || ''}
                                  onChange={(e) => handleUpdateExperience(index, 'description', e.target.value)}
                                />
                              </div>

                              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => setEditingExperienceIndex(null)}
                                  style={{ padding: '0.35rem 0.9rem', fontSize: '0.8rem' }}
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="project-card-header">
                                <div className="project-card-title-group">
                                  <h4 className="project-title">
                                    {exp.role || 'Role'}
                                  </h4>
                                </div>
                                <div className="project-card-actions">
                                  <button
                                    type="button"
                                    className="project-action-btn ai-btn"
                                    onClick={() => handleEnhanceExperienceItem(index)}
                                    disabled={isEnhancing}
                                    title="Enhance with AI"
                                  >
                                    {isEnhancing ? <div className="spinner" style={{ width: '11px', height: '11px' }} /> : <Sparkles size={12} />}
                                    AI Enhance
                                  </button>
                                  <button
                                    type="button"
                                    className="project-action-btn"
                                    onClick={() => setEditingExperienceIndex(index)}
                                    title="Edit Experience"
                                  >
                                    <Edit3 size={12} /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="project-action-btn delete-btn"
                                    onClick={() => removeExperience(index)}
                                    title="Delete Experience"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>

                              <div className="entry-meta-row">
                                {exp.company && (
                                  <span className="entry-meta-item">
                                    <Building size={14} />
                                    <strong>{exp.company}</strong>
                                  </span>
                                )}
                                {(exp.startDate || exp.endDate) && (
                                  <span className="entry-meta-pill">
                                    <Calendar size={12} />
                                    {exp.startDate ? `${exp.startDate} - ` : ''}{exp.endDate || 'Present'}
                                  </span>
                                )}
                                {exp.location && (
                                  <span className="entry-meta-item">
                                    <MapPin size={13} />
                                    {exp.location}
                                  </span>
                                )}
                              </div>

                              {techList.length > 0 && (
                                <div className="project-tech-badges">
                                  {techList.map((tech, tIdx) => (
                                    <span key={tIdx} className="tech-badge">{tech}</span>
                                  ))}
                                </div>
                              )}

                              {exp.description ? (
                                <p className="project-description">{exp.description}</p>
                              ) : (
                                <p className="project-description-placeholder">No description provided yet.</p>
                              )}

                              {exp.impact && (
                                <div className="project-impact-box">
                                  <TrendingUp size={16} className="project-impact-icon" />
                                  <div className="project-impact-content">
                                    <span className="project-impact-label">Key Impact: </span>
                                    {exp.impact}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {(!resume.experience || resume.experience.length === 0) && !showAddExperienceForm && (
                      <div className="projects-empty-state">
                        <Briefcase size={32} style={{ color: 'var(--color-primary)', opacity: 0.6, marginBottom: '0.75rem' }} />
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                          No professional experience records added yet.
                        </p>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setShowAddExperienceForm(true)}
                          style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem' }}
                        >
                          <Plus size={14} /> Add First Experience
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 5. Projects */}
            <div className="section-card">
              <div className="section-header" onClick={() => toggleSection('projects')}>
                <div className="section-title-group">
                  <FolderGit2 size={18} style={{ color: 'var(--color-primary)' }} />
                  <span>Projects</span>
                  {resume.projects?.length > 0 && (
                    <span className="section-badge-count">{resume.projects.length}</span>
                  )}
                </div>
                {expandedSections.projects ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.projects && (
                <div className="section-content">
                  {/* Action Bar */}
                  <div className="project-actions-bar">
                    <button 
                      className="btn btn-primary"
                      type="button"
                      onClick={() => setShowAddProjectForm(prev => !prev)}
                      style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <Plus size={16} /> {showAddProjectForm ? 'Close Form' : 'Add Project'}
                    </button>
                    <button 
                      className="btn btn-secondary"
                      type="button"
                      onClick={handleEnhanceAllProjects}
                      disabled={enhancingAllProjects || !resume.projects?.length}
                      style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                      title="Use Gemini AI to enrich all project descriptions, tech stack, and impact metrics"
                    >
                      {enhancingAllProjects ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <Sparkles size={15} style={{ color: 'var(--color-secondary)' }} />}
                      AI Enhance All Projects
                    </button>
                  </div>

                  {/* Add Project Form (Collapsible) */}
                  {showAddProjectForm && (
                    <div className="project-form-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>New Project Entry</h4>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleEnhanceNewProjectDraft}
                          disabled={enhancingProjectIndex === 'new'}
                          style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          {enhancingProjectIndex === 'new' ? <div className="spinner" style={{ width: '12px', height: '12px' }} /> : <Sparkles size={13} style={{ color: 'var(--color-secondary)' }} />}
                          AI Auto-Draft
                        </button>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Project Title *</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. AI Resume Analyzer & Builder"
                          value={newProject.title}
                          onChange={(e) => setNewProject(prev => ({ ...prev, title: e.target.value }))}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Technologies Used (Comma-separated)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. React, Node.js, Express, MongoDB, Gemini 2.5 Flash, Puppeteer"
                          value={newProject.technologies}
                          onChange={(e) => setNewProject(prev => ({ ...prev, technologies: e.target.value }))}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Quantifiable Impact & Key Metrics</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Boosted user interview call rates by 45% and reduced ATS parse latency by 60%"
                          value={newProject.impact}
                          onChange={(e) => setNewProject(prev => ({ ...prev, impact: e.target.value }))}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Detailed Description</label>
                        <textarea
                          className="form-input"
                          rows={3}
                          placeholder="Engineered a responsive full-stack platform that leverages Gemini 2.5 Flash to analyze resumes against industry benchmarks, automating parsing and dynamic PDF generation..."
                          value={newProject.description}
                          onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Project / Demo Link (Optional)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. https://github.com/username/project"
                          value={newProject.link}
                          onChange={(e) => setNewProject(prev => ({ ...prev, link: e.target.value }))}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={() => setShowAddProjectForm(false)}
                          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                        >
                          Cancel
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-primary" 
                          onClick={handleAddProject}
                          disabled={!newProject.title.trim()}
                          style={{ padding: '0.45rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          <Plus size={15} /> Add to Resume
                        </button>
                      </div>
                    </div>
                  )}

                  {/* List of Projects */}
                  <div className="projects-list">
                    {resume.projects?.map((proj, index) => {
                      const isEditing = editingProjectIndex === index;
                      const isEnhancing = enhancingProjectIndex === index;
                      const techList = Array.isArray(proj.technologies) 
                        ? proj.technologies 
                        : (typeof proj.technologies === 'string' ? proj.technologies.split(',').map(t => t.trim()).filter(Boolean) : []);

                      return (
                        <div key={index} className="project-item-card">
                          {isEditing ? (
                            /* Edit Mode */
                            <div className="project-edit-form">
                              <div className="form-group">
                                <label className="form-label">Project Title</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  value={proj.title || ''}
                                  onChange={(e) => handleUpdateProject(index, 'title', e.target.value)}
                                />
                              </div>

                              <div className="form-group">
                                <label className="form-label">Technologies (Comma-separated)</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  value={Array.isArray(proj.technologies) ? proj.technologies.join(', ') : (proj.technologies || '')}
                                  onChange={(e) => handleUpdateProject(index, 'technologies', e.target.value)}
                                />
                              </div>

                              <div className="form-group">
                                <label className="form-label">Quantifiable Impact & Metrics</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  value={proj.impact || ''}
                                  onChange={(e) => handleUpdateProject(index, 'impact', e.target.value)}
                                />
                              </div>

                              <div className="form-group">
                                <label className="form-label">Detailed Description</label>
                                <textarea
                                  className="form-input"
                                  rows={3}
                                  value={proj.description || ''}
                                  onChange={(e) => handleUpdateProject(index, 'description', e.target.value)}
                                />
                              </div>

                              <div className="form-group">
                                <label className="form-label">Project Link</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  value={proj.link || ''}
                                  onChange={(e) => handleUpdateProject(index, 'link', e.target.value)}
                                />
                              </div>

                              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => setEditingProjectIndex(null)}
                                  style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                                >
                                  <Check size={14} /> Done
                                </button>
                              </div>
                            </div>
                          ) : (
                            /* Display Mode */
                            <>
                              <div className="project-card-header">
                                <div className="project-card-title-group">
                                  <h4 className="project-title">{proj.title || 'Untitled Project'}</h4>
                                  {proj.link && (
                                    <a 
                                      href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="project-link"
                                      title={proj.link}
                                    >
                                      <ExternalLink size={14} />
                                    </a>
                                  )}
                                </div>
                                <div className="project-card-actions">
                                  <button
                                    type="button"
                                    className="project-action-btn ai-btn"
                                    onClick={() => handleEnhanceProject(index)}
                                    disabled={isEnhancing}
                                    title="AI Polish description, tech stack, and impact"
                                  >
                                    {isEnhancing ? <div className="spinner" style={{ width: '12px', height: '12px' }} /> : <Sparkles size={14} />}
                                    <span>AI Polish</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="project-action-btn"
                                    onClick={() => setEditingProjectIndex(index)}
                                    title="Edit project details"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="project-action-btn delete-btn"
                                    onClick={() => removeProject(index)}
                                    title="Remove project"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>

                              {/* Tech Stack Badges */}
                              {techList.length > 0 && (
                                <div className="project-tech-badges">
                                  {techList.map((tech, tIdx) => (
                                    <span key={tIdx} className="tech-badge">
                                      {tech}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* Detailed Description */}
                              {proj.description ? (
                                <p className="project-description">{proj.description}</p>
                              ) : (
                                <p className="project-description-placeholder">
                                  No detailed description added yet. Click 'AI Polish' or edit to generate one!
                                </p>
                              )}

                              {/* Quantifiable Impact Callout */}
                              {proj.impact && (
                                <div className="project-impact-box">
                                  <TrendingUp size={15} className="project-impact-icon" />
                                  <div className="project-impact-content">
                                    <strong className="project-impact-label">Measurable Impact:</strong>{' '}
                                    <span>{proj.impact}</span>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}

                    {(!resume.projects || resume.projects.length === 0) && !showAddProjectForm && (
                      <div className="projects-empty-state">
                        <FolderGit2 size={32} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                          No projects added yet.
                        </p>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setShowAddProjectForm(true)}
                          style={{ marginTop: '0.75rem', fontSize: '0.82rem', padding: '0.4rem 0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          <Plus size={14} /> Add your first project
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* AI Analysis Column */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', padding: '2rem' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={22} style={{ color: 'var(--color-secondary)' }} />
              Gemini ATS Review
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Evaluate your resume structure against industry benchmarks
            </p>

            {!analysis ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', textAlign: 'center' }}>
                <BrainCircuit size={48} style={{ color: 'rgba(249, 115, 22, 0.25)', marginBottom: '1.5rem' }} />
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem', maxWidth: '300px' }}>
                  Analyze details to extract your ATS Score, key strengths, and improvements.
                </p>
                <button className="btn btn-primary" onClick={analyzeResume} disabled={analyzing} style={{ width: '100%', maxWidth: '240px' }}>
                  {analyzing ? <div className="spinner" /> : <><Sparkles size={18} /> Run AI Analysis</>}
                </button>
              </div>
            ) : (
              <div className="analysis-card">
                <div className="score-circle-container">
                  <svg className="score-svg" viewBox="0 0 160 160">
                    <defs>
                      <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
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
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </svg>
                  <div className="score-text-absolute">
                    <span className="score-value">{score}</span>
                    <span className="score-label">ATS Score</span>
                  </div>
                </div>

                <div className="feedback-section">
                  <h4 className="feedback-title strength-title">
                    <Check size={16} /> Key Strengths
                  </h4>
                  <ul className="feedback-list">
                    {(analysis.strengths || analysis.Strengths || []).map((strength, i) => (
                      <li key={i} className="feedback-item strength-item">{strength}</li>
                    ))}
                  </ul>
                </div>

                <div className="feedback-section">
                  <h4 className="feedback-title improvement-title">
                    <AlertCircle size={16} /> Required Improvements
                  </h4>
                  <ul className="feedback-list">
                    {(analysis.improvements || analysis.Improvements || []).map((improvement, i) => (
                      <li key={i} className="feedback-item improvement-item">{improvement}</li>
                    ))}
                  </ul>
                </div>

                <button className="btn btn-secondary" onClick={analyzeResume} disabled={analyzing} style={{ marginTop: '1rem' }}>
                  {analyzing ? <div className="spinner" /> : <><RefreshCw size={16} /> Re-Analyze Resume</>}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Resume Preview Modal */}
      {previewHtml && (
        <div className="preview-modal-overlay" onClick={() => setPreviewHtml(null)}>
          <div className="preview-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="preview-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Eye size={18} style={{ color: 'var(--color-primary)' }} />
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>ATS Resume Live Preview</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button 
                  className="btn btn-primary" 
                  onClick={handleDownloadPdf} 
                  disabled={downloadingPdf}
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Download size={14} /> Download PDF
                </button>
                <button 
                  className="preview-close-btn" 
                  onClick={() => setPreviewHtml(null)}
                  title="Close preview"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="preview-iframe-container">
              <iframe 
                srcDoc={previewHtml} 
                title="Resume Preview"
                className="preview-iframe"
              />
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
