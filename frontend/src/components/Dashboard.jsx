import React, { useState } from 'react';
import { 
  Upload, FileText, User, Mail, Phone, Code, BookOpen, Briefcase, FolderGit2, 
  Sparkles, Check, ChevronDown, ChevronUp, Save, BrainCircuit, RefreshCw, AlertCircle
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

  // Projects list handlers
  const [newProject, setNewProject] = useState('');
  const addProject = () => {
    if (!newProject.trim()) return;
    setResume(prev => ({ ...prev, projects: [...prev.projects, { title: newProject.trim() }] }));
    setNewProject('');
  };
  const removeProject = (index) => {
    setResume(prev => ({ ...prev, projects: prev.projects.filter((_, i) => i !== index) }));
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
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          color: '#f87171',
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
          backgroundColor: 'rgba(16, 185, 129, 0.12)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          color: '#34d399',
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
            <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Parsed Resume Details</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Review and edit the parsed information below</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginLeft: 'auto' }}>
                <button className="btn btn-secondary" onClick={() => setResume(null)} style={{ padding: '0.6rem 1rem', fontSize: '0.9rem' }}>
                  <RefreshCw size={16} /> Re-upload
                </button>
                <button className="btn btn-primary" onClick={saveResume} disabled={saving} style={{ padding: '0.6rem 1.2rem', fontSize: '0.9rem' }}>
                  {saving ? <div className="spinner" style={{ width: '16px', height: '16px' }} /> : <><Save size={16} /> Save</>}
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
                      <span key={index} className="badge badge-item" style={{ borderColor: 'rgba(16, 185, 129, 0.2)', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#a7f3d0' }}>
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
                      <span key={index} className="badge badge-item" style={{ borderColor: 'rgba(245, 158, 11, 0.2)', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#fde68a' }}>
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
                </div>
                {expandedSections.projects ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
              {expandedSections.projects && (
                <div className="section-content">
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Add project keyword (e.g. Chat App)" 
                      value={newProject} 
                      onChange={(e) => setNewProject(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addProject()}
                    />
                    <button className="btn btn-secondary" onClick={addProject}>Add</button>
                  </div>
                  <div className="badge-list">
                    {resume.projects?.map((proj, index) => (
                      <span key={index} className="badge badge-item" style={{ borderColor: 'rgba(99, 102, 241, 0.2)', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: '#c7d2fe' }}>
                        {proj.title}
                        <button className="badge-remove" onClick={() => removeProject(index)}>&times;</button>
                      </span>
                    ))}
                    {(!resume.projects || resume.projects.length === 0) && (
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No projects listed.</span>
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
                <BrainCircuit size={48} style={{ color: 'rgba(255,255,255,0.05)', marginBottom: '1.5rem' }} />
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
    </div>
  );
}
