import React, { useState } from 'react';
import { 
  Upload, FileText, User, Mail, Phone, Code, BookOpen, Briefcase, FolderGit2, 
  Sparkles, Check, ChevronDown, ChevronUp, Save, BrainCircuit, RefreshCw, AlertCircle,
  Plus, Trash2, Edit3, ExternalLink, TrendingUp, Download, Eye, X
} from 'lucide-react';

export default function Dashboard({ user, onLogout }) {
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

  // Education list handlers
  const [newDegree, setNewDegree] = useState('');
  const addEducation = () => {
    if (!newDegree.trim()) return;
    setResume(prev => ({ ...prev, education: [...prev.education, { degree: newDegree.trim() }] }));
    setNewDegree('');
  };
  const removeEducation = (index) => {
    setResume(prev => ({ ...prev, education: prev.education.filter((_, i) => i !== index) }));
  };

  // Experience list handlers
  const [newRole, setNewRole] = useState('');
  const addExperience = () => {
    if (!newRole.trim()) return;
    setResume(prev => ({ ...prev, experience: [...prev.experience, { role: newRole.trim() }] }));
    setNewRole('');
  };
  const removeExperience = (index) => {
    setResume(prev => ({ ...prev, experience: prev.experience.filter((_, i) => i !== index) }));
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Welcome, <strong>{user?.firstName}</strong>
          </span>
          <button className="btn btn-secondary" onClick={onLogout} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
            Logout
          </button>
        </div>
      </header>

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
                  <BookOpen size={18} style={{ color: 'var(--color-success)' }} />
                  <span>Education</span>
                </div>
                {expandedSections.education ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.education && (
                <div className="section-content">
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Add degree / education (e.g. Bachelor Degree)" 
                      value={newDegree} 
                      onChange={(e) => setNewDegree(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addEducation()}
                    />
                    <button className="btn btn-secondary" onClick={addEducation}>Add</button>
                  </div>
                  <div className="badge-list">
                    {resume.education?.map((edu, index) => (
                      <span key={index} className="badge badge-item" style={{ borderColor: 'rgba(249, 115, 22, 0.25)', backgroundColor: 'rgba(255, 237, 213, 0.6)', color: '#c2410c' }}>
                        {edu.degree}
                        <button className="badge-remove" onClick={() => removeEducation(index)}>&times;</button>
                      </span>
                    ))}
                    {(!resume.education || resume.education.length === 0) && (
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No education records.</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Experience */}
            <div className="section-card">
              <div className="section-header" onClick={() => toggleSection('experience')}>
                <div className="section-title-group">
                  <Briefcase size={18} style={{ color: 'var(--color-warning)' }} />
                  <span>Experience</span>
                </div>
                {expandedSections.experience ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.experience && (
                <div className="section-content">
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Add job role (e.g. Software Engineer Intern)" 
                      value={newRole} 
                      onChange={(e) => setNewRole(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addExperience()}
                    />
                    <button className="btn btn-secondary" onClick={addExperience}>Add</button>
                  </div>
                  <div className="badge-list">
                    {resume.experience?.map((exp, index) => (
                      <span key={index} className="badge badge-item" style={{ borderColor: 'rgba(234, 88, 12, 0.25)', backgroundColor: 'rgba(254, 215, 170, 0.5)', color: '#9a3412' }}>
                        {exp.role}
                        <button className="badge-remove" onClick={() => removeExperience(index)}>&times;</button>
                      </span>
                    ))}
                    {(!resume.experience || resume.experience.length === 0) && (
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No experience records.</span>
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
    </div>
  );
}
