import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, AlertCircle, XCircle, Filter, Search, Check, 
  Trash2, Plus, Info, X, Settings2, LayoutDashboard, List as ListIcon,
  TrendingDown, TrendingUp, Users, Clock, Briefcase, Target, Calendar
} from 'lucide-react';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip as ChartTooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from 'recharts';
import './index.css';
import { supabase } from './supabase';

const StatusDot = ({ status, onClick }) => {
  const getStatusClass = (s) => {
    switch (s) {
      case 'green': return 'green';
      case 'orange': return 'orange';
      case 'red': return 'red';
      default: return 'green';
    }
  };

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      className={`status-dot ${getStatusClass(status)}`}
      onClick={onClick}
    />
  );
};

const EditableCell = ({ value, onSave, className, suffix = "" }) => {
  const [isEditing, setIsEditing] = useState(false);
  const getClean = (val) => suffix ? String(val).replace(suffix, '').trim() : val;
  const [inputValue, setInputValue] = useState(getClean(value));

  React.useEffect(() => {
    setInputValue(getClean(value));
  }, [value, suffix]);

  const handleBlur = () => {
    setIsEditing(false);
    onSave(inputValue);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleBlur();
  };

  if (isEditing) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
        <input
          autoFocus
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="cell-input"
          style={{ width: suffix ? '55px' : '70px', paddingRight: '4px' }}
        />
        {suffix && <span style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '1rem' }}>{suffix}</span>}
      </div>
    );
  }

  return (
    <span className={`value-text ${className}`} onClick={() => setIsEditing(true)}>
      {getClean(value)}{suffix}
    </span>
  );
};

const BulletTextarea = ({ value, onChange, placeholder, className }) => {
  const textareaRef = React.useRef(null);

  React.useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const cursorPosition = e.target.selectionStart;
      const textBefore = value.slice(0, cursorPosition);
      const textAfter = value.slice(cursorPosition);
      
      const newValue = textBefore + '\n• ' + textAfter;
      onChange({ target: { value: newValue } });
      
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.setSelectionRange(cursorPosition + 3, cursorPosition + 3);
        }
      }, 0);
    }
  };

  const handleChange = (e) => {
    let val = e.target.value;
    if (val.length > 0 && !val.startsWith('•')) {
      val = '• ' + val.replace(/^[\s•]+/, '');
    }
    if (val === '•' || val === '• ') {
      val = '';
    }
    onChange({ target: { value: val } });
  };

  return (
    <textarea
      ref={textareaRef}
      className={className}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      style={{ overflow: 'hidden', minHeight: '80px' }}
    />
  );
};

const KPIDashboard = ({ projects }) => {
  const stats = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter(p => p.isFinished).length;
    const active = total - completed;
    
    const statusCounts = {
      green: projects.filter(p => p.globalStatus === 'green').length,
      orange: projects.filter(p => p.globalStatus === 'orange').length,
      red: projects.filter(p => p.globalStatus === 'red').length,
    };

    const resourceCounts = {
      green: projects.filter(p => p.resources === 'green').length,
      orange: projects.filter(p => p.resources === 'orange').length,
      red: projects.filter(p => p.resources === 'red').length,
    };

    const statusData = [
      { name: 'En curso', value: statusCounts.green, color: '#10b981' },
      { name: 'Alerta', value: statusCounts.orange, color: '#f59e0b' },
      { name: 'Crítico', value: statusCounts.red, color: '#ba1a1a' },
    ];

    const resourceData = [
      { name: 'Disponibles', value: resourceCounts.green, color: '#10b981' },
      { name: 'Ajustados', value: resourceCounts.orange, color: '#f59e0b' },
      { name: 'Saturados', value: resourceCounts.red, color: '#ba1a1a' },
    ];

    const totalBudget = projects.reduce((acc, p) => acc + (parseFloat(p.budgetHours) || 0), 0);
    const totalUsed = projects.reduce((acc, p) => acc + ((parseFloat(p.budgetHours) || 0) * (parseFloat(p.hourRatio) || 0) / 100), 0);
    const avgProgress = total > 0 ? projects.reduce((acc, p) => acc + (parseFloat(p.percentDone) || 0), 0) / total : 0;

    const projectHoursDistribution = projects
      .sort((a, b) => (parseFloat(b.budgetHours) || 0) - (parseFloat(a.budgetHours) || 0))
      .map(p => ({
        name: p.name,
        Presupuestadas: parseFloat(p.budgetHours) || 0,
        Dedicadas: parseFloat(((parseFloat(p.budgetHours) || 0) * (parseFloat(p.hourRatio) || 0) / 100).toFixed(1))
      }));

    return { 
      total, completed, active, statusData, resourceData, 
      totalBudget, totalUsed, avgProgress, projectHoursDistribution,
      projectsInRed: statusCounts.red
    };
  }, [projects]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} 
      className="dashboard-view"
    >
      <div className="stats-summary-grid">
        <div className="stat-card">
          <div className="stat-icon-bg primary"><Briefcase size={22} /></div>
          <div className="stat-info">
            <span className="stat-label">Total Proyectos</span>
            <span className="stat-value">{stats.total}</span>
            <span className="stat-sub">{stats.active} activos / {stats.completed} acabados</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-bg success"><Target size={22} /></div>
          <div className="stat-info">
            <span className="stat-label">Progreso Medio</span>
            <span className="stat-value">{stats.avgProgress.toFixed(1)}%</span>
            <div className="mini-progress-bar"><div style={{ width: `${stats.avgProgress}%` }} /></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-bg warning"><Clock size={22} /></div>
          <div className="stat-info">
            <span className="stat-label">Horas Dedicadas</span>
            <span className="stat-value">{stats.totalUsed.toFixed(0)}h</span>
            <span className="stat-sub">de {stats.totalBudget.toFixed(0)}h totales</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-bg danger"><AlertCircle size={22} /></div>
          <div className="stat-info">
            <span className="stat-label">Alerta Critica</span>
            <span className="stat-value">{stats.projectsInRed}</span>
            <span className="stat-sub">Proyectos en rojo</span>
          </div>
        </div>
      </div>

      <div className="charts-main-grid">
        <div className="chart-container-box">
          <h4 className="chart-title">Salud del Portfolio</h4>
          <div style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={stats.statusData} cx="50%" cy="50%" 
                  innerRadius={60} outerRadius={80} 
                  paddingAngle={5} dataKey="value"
                >
                  {stats.statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend">
            {stats.statusData.map(d => (
              <div key={d.name} className="legend-item">
                <span className="legend-dot" style={{ background: d.color }} />
                <span>{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container-box">
          <h4 className="chart-title">Recursos por Estado</h4>
          <div style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={stats.resourceData} cx="50%" cy="50%" 
                  innerRadius={60} outerRadius={80} 
                  paddingAngle={5} dataKey="value"
                >
                  {stats.resourceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend">
            {stats.resourceData.map(d => (
              <div key={d.name} className="legend-item">
                <span className="legend-dot" style={{ background: d.color }} />
                <span>{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container-box full-width">
          <div className="hours-dist-header">
            <div className="hours-dist-titles">
              <h4 className="chart-title" style={{ marginBottom: '0.25rem' }}>Distribución de Horas</h4>
              <span className="chart-subtitle">Dedicadas vs Presupuestadas</span>
            </div>
            <div className="hours-dist-legend">
              <div className="legend-item">
                <div className="dot primary" /> <span>DEDICADAS</span>
              </div>
              <div className="legend-item">
                <div className="dot secondary" /> <span>PRESUPUESTADAS</span>
              </div>
            </div>
          </div>
          <div className="hours-project-list">
            {projects.map(p => {
              const budget = parseFloat(p.budgetHours) || 0;
              const ratio = parseFloat(p.hourRatio) || 0;
              const dedicadas = Math.round(budget * ratio / 100);
              const done = parseFloat(p.percentDone) || 0;
              
              // Color logic matches the main list hourRatio indicators
              let barColor = 'var(--md-primary)';
              if (ratio <= done) barColor = 'var(--status-green)';
              else if (ratio > done + 10) barColor = 'var(--status-red)';
              else if (ratio > done) barColor = 'var(--status-orange)';

              return (
                <div key={p.id} className="hours-project-row">
                  <div className="row-top">
                    <div className="project-info-group">
                      <span className="project-name">{p.name}</span>
                    </div>
                    <span className="project-hours">{dedicadas}h / {budget}h</span>
                  </div>
                  <div className="custom-progress-container">
                    <motion.div 
                      className="custom-progress-bar"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(ratio, 25))}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      style={{ 
                        background: barColor,
                        justifyContent: ratio < 45 ? 'flex-start' : 'flex-end',
                        paddingLeft: ratio < 45 ? '1.25rem' : '0',
                        paddingRight: ratio < 45 ? '0' : '1.25rem'
                      }}
                    >
                      <span className="progress-label" style={{ whiteSpace: 'nowrap' }}>
                        {Math.round(done)}% compl. vs {Math.round(ratio)}% ded.
                      </span>
                    </motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ProjectDashboard = () => {
  const initialData = [
    { 
      id: 1, 
      name: 'Proyecto 1', 
      projectManager: 'Nicolas',
      globalStatus: 'orange', 
      targetDate: '',
      deliveryDeviation: '0', 
      percentDone: '50', 
      hourRatio: '55', 
      confidence: 'green',
      budgetHours: '120', 
      resources: 'orange', 
      unbilledChangesHours: '20', 
      reworkHours: '0', 
      satisfaction: 'green', 
      correctiveActions: '• ', 
      keyRisks: '', 
      isFinished: false 
    }
  ];

  // Helper: calculate days deviation from a target date
  const calcDeviation = (targetDate) => {
    if (!targetDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetDate);
    const diffMs = target - today;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return -diffDays; // positive = overdue
  };

  const [projects, setProjects] = useState([]);
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data, error } = await supabase.from('projects').select('*');
      if (error) {
        console.error('Error al leer proyectos:', error);
        setDbError(`Error de base de datos: ${error.message}`);
        return;
      }
      const projectsData = (data || []).map(({ created_at, ...rest }) => rest);
      // Ordenar por ID para mantener consistencia
      projectsData.sort((a, b) => Number(a.id) - Number(b.id));
      setProjects(projectsData);
      setDbError(null);
    };

    fetchProjects();

    const channel = supabase
      .channel('projects-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, fetchProjects)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);
  const [activeInfo, setActiveInfo] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    globalStatus: 'all',
    isFinished: 'all',
    startDate: '',
    endDate: ''
  });
  
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [activeView, setActiveView] = useState('list'); // 'list' or 'dashboard'
  const [thresholds, setThresholds] = useState({
    devWarn: 7,      // Desv. Entrega: días para naranja
    devCritical: 14, // Desv. Entrega: días para rojo
    hrWarn: 5,       // Dedic. vs Ppto / % Completado: % para naranja
    hrCritical: 10,  // Dedic. vs Ppto / % Completado: % para rojo
    unbilledWarn: 5,    // Cambios no fact.: % de horas ppto para naranja
    unbilledCritical: 10, // Cambios no fact.: % de horas ppto para rojo
    reworkWarn: 5,      // Retrabajos: % de horas ppto para naranja
    reworkCritical: 10, // Retrabajos: % de horas ppto para rojo
  });
  const [draftThresholds, setDraftThresholds] = useState(null);

  const [visibleColumns, setVisibleColumns] = useState({
    projectManager: true,
    globalStatus: true,
    confidence: true,
    resources: true,
    satisfaction: true,
    targetDate: true,
    percentDone: true,
    hourRatio: true,
    budgetHours: true,
    unbilledChangesHours: true,
    reworkHours: true,
    correctiveActions: true,
    keyRisks: true
  });
  const [draftVisibleColumns, setDraftVisibleColumns] = useState(null);

  const columnsList = [
    { id: 'projectManager', label: 'Project Manager' },
    { id: 'globalStatus', label: 'Estado General' },
    { id: 'confidence', label: 'Nivel de Confianza' },
    { id: 'resources', label: 'Recursos' },
    { id: 'satisfaction', label: 'Satisfacción del cliente' },
    { id: 'targetDate', label: 'Fecha Prevista' },
    { id: 'percentDone', label: '% Completado' },
    { id: 'hourRatio', label: 'Dedic. vs Ppto.' },
    { id: 'budgetHours', label: 'Horas Ppto.' },
    { id: 'unbilledChangesHours', label: 'Cambios no Fact.' },
    { id: 'reworkHours', label: 'Horas en Retrabajos' },
    { id: 'correctiveActions', label: 'Acciones Correctivas' },
    { id: 'keyRisks', label: 'Riesgos e Incidencias' }
  ];

  const confirmDelete = async () => {
    if (projectToDelete !== null) {
      const { error } = await supabase.from('projects').delete().eq('id', String(projectToDelete));
      if (error) {
        console.error('Error al eliminar proyecto:', error);
        setDbError(`No se pudo eliminar el proyecto: ${error.message}`);
      }
      setProjectToDelete(null);
    }
  };

  const showInfo = (title) => {
    setActiveInfo(title);
  };

  const getInfoDescription = (title) => {
    switch(title) {
      case 'Estado Global del proyecto':
      case 'Nivel de confianza de cumplimiento':
      case 'Disponibilidad de recursos':
      case 'Nivel de satisfacción del cliente':
        return 'Límites de color: Seleccionado manualmente (Verde, Naranja o Rojo).';
      case 'Desviación estimada de fecha entrega':
        return `Límites de color: Verde (< ${thresholds.devWarn} días), Naranja (${thresholds.devWarn} a ${thresholds.devCritical} días), Rojo (> ${thresholds.devCritical} días).`;
      case 'Porcentaje de proyecto completado':
        return `Color según Dedic. vs Ppto.: Verde (< ${thresholds.hrWarn}%), Naranja (${thresholds.hrWarn}% a ${thresholds.hrCritical}%), Rojo (> ${thresholds.hrCritical}%).`;
      case 'Horas dedicadas vs presupuestadas':
        return `Límites de color: Verde (< ${thresholds.hrWarn}%), Naranja (${thresholds.hrWarn}% a ${thresholds.hrCritical}%), Rojo (> ${thresholds.hrCritical}%).`;
      case 'Total horas presupuestadas':
        return 'Total de horas vendidas o presupuestadas.';
      case 'Horas invertidas en cambios extra y no facturados':
        return `Límites de color: Verde (< ${thresholds.unbilledWarn}% ppto.), Naranja (${thresholds.unbilledWarn}% a ${thresholds.unbilledCritical}%), Rojo (> ${thresholds.unbilledCritical}%).`;
      case 'Horas de retrabajo o no facturables':
        return `Límites de color: Verde (< ${thresholds.reworkWarn}% ppto.), Naranja (${thresholds.reworkWarn}% a ${thresholds.reworkCritical}%), Rojo (> ${thresholds.reworkCritical}%).`;
      case 'Fecha prevista de entrega':
        return 'Fecha objetivo de entrega del proyecto. La desviación se calcula automáticamente respecto a hoy.';
      case 'Acciones correctivas':
        return 'Detalle de las acciones necesarias para encarrilar el proyecto.';
      case 'Riesgos e Incidencias':
        return 'Registro de los riesgos y problemas encontrados.';
      default:
        return 'Esta métrica ayuda a monitorear el progreso y la salud del proyecto en tiempo real. Los valores son editables para mantener el reporte actualizado.';
    }
  };

  const updateProject = async (id, changes) => {
    setProjects(prev => prev.map(p => (p.id === id ? { ...p, ...changes } : p)));
    const { error } = await supabase.from('projects').update(changes).eq('id', String(id));
    if (error) {
      console.error('Error al actualizar proyecto:', error);
      setDbError(`No se pudo actualizar el proyecto: ${error.message}`);
    }
  };

  const cycleStatus = async (id, field) => {
    const p = projects.find(proj => proj.id === id);
    if (!p) return;
    const statuses = ['green', 'orange', 'red'];
    const nextIndex = (statuses.indexOf(p[field]) + 1) % statuses.length;
    await updateProject(id, { [field]: statuses[nextIndex] });
  };

  const updateField = async (id, field, value) => {
    await updateProject(id, { [field]: value });
  };

  const toggleFinished = async (id) => {
    const p = projects.find(proj => proj.id === id);
    if (!p) return;
    await updateProject(id, { isFinished: !p.isFinished });
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const searchLower = filters.search.toLowerCase();
      const matchSearch = p.name.toLowerCase().includes(searchLower) || 
                          (p.projectManager || '').toLowerCase().includes(searchLower);
      const matchStatus = filters.globalStatus === 'all' || p.globalStatus === filters.globalStatus;
      const matchFinished = filters.isFinished === 'all' || 
                            (filters.isFinished === 'active' ? !p.isFinished : p.isFinished);
      
      const dateStartMatch = !filters.startDate || (p.targetDate && p.targetDate >= filters.startDate);
      const dateEndMatch = !filters.endDate || (p.targetDate && p.targetDate <= filters.endDate);

      return matchSearch && matchStatus && matchFinished && dateStartMatch && dateEndMatch;
    });
  }, [projects, filters]);

  return (
    <div className="app-container">
      {dbError && (
        <div className="db-error-banner" role="alert">
          {dbError}
        </div>
      )}
      <div className="actions-bar">
        <h1 className="main-title">Estado de Proyectos</h1>
        <div className="view-switcher">
          <button 
            className={`view-btn ${activeView === 'list' ? 'active' : ''}`}
            onClick={() => setActiveView('list')}
          >
            <ListIcon size={18} /> Proyectos
          </button>
          <button 
            className={`view-btn ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveView('dashboard')}
          >
            <LayoutDashboard size={18} /> KPIs Portfolio
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="settings-btn" onClick={() => { 
            setDraftThresholds({...thresholds}); 
            setDraftVisibleColumns({...visibleColumns});
            setShowSettings(true); 
          }} title="Ajustar límites de color y visibilidad">
            <Settings2 size={18} /> Ajustar Panel
          </button>
          <button className="add-btn" onClick={async () => {
            const newId = String(Date.now());
            const { error } = await supabase.from('projects').insert({
              id: newId,
              name: 'Nuevo Proyecto',
              projectManager: '',
              globalStatus: 'green',
              targetDate: '',
              deliveryDeviation: '0',
              percentDone: '0',
              hourRatio: '0',
              confidence: 'green',
              budgetHours: '0',
              resources: 'green',
              unbilledChangesHours: '0',
              reworkHours: '0',
              satisfaction: 'green',
              correctiveActions: '',
              keyRisks: '',
              isFinished: false
            });
            if (error) {
              console.error('Error al crear proyecto:', error);
              setDbError(`No se pudo crear el proyecto: ${error.message}`);
            } else {
              setDbError(null);
            }
          }}>
            <Plus size={18} /> Nuevo Proyecto
          </button>
        </div>
      </div>

      <motion.div
        className="card"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
            <div className="filter-header">
              <div className="filter-group">
                <Search size={16} className="filter-icon" />
                <input
                  placeholder="Filtrar por proyecto o responsable..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="search-input"
                />
              </div>
              <div className="filter-group">
                <Filter size={16} className="filter-icon" />
                <select
                  value={filters.globalStatus}
                  onChange={(e) => setFilters({...filters, globalStatus: e.target.value})}
                  className="filter-select"
                >
                  <option value="all">Todos los Estados</option>
                  <option value="green">Verde</option>
                  <option value="orange">Naranja</option>
                  <option value="red">Rojo</option>
                </select>
              </div>
              <div className="filter-group">
                <CheckCircle2 size={16} className="filter-icon" />
                <select
                  value={filters.isFinished}
                  onChange={(e) => setFilters({...filters, isFinished: e.target.value})}
                  className="filter-select"
                >
                  <option value="all">Filtro Finalización (Todos)</option>
                  <option value="active">Solo Activos</option>
                  <option value="finished">Solo Acabados</option>
                </select>
              </div>
              <div className="filter-group date-range-group">
                <Calendar size={16} className="filter-icon" />
                <input 
                  type="date" 
                  value={filters.startDate} 
                  onChange={(e) => setFilters({...filters, startDate: e.target.value})}
                  className="filter-date-input"
                  title="Desde fecha prevista"
                />
                <span className="date-separator">-</span>
                <input 
                  type="date" 
                  value={filters.endDate} 
                  onChange={(e) => setFilters({...filters, endDate: e.target.value})}
                  className="filter-date-input"
                  title="Hasta fecha prevista"
                />
              </div>
            </div>

            {activeView === 'list' ? (
              <div className="project-grid">
                <AnimatePresence>
                  {filteredProjects.map((p) => (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`project-card ${p.isFinished ? 'row-finished' : ''}`}
                      data-status={p.globalStatus}
                    >
                      {/* Existing project card content remains the same */}
                    <div className="card-header">
                      <div className="project-name-group">
                        <div className="project-name">
                          <EditableCell
                            value={p.name}
                            onSave={(v) => updateField(p.id, 'name', v)}
                            className={p.isFinished ? 'text-strikethrough' : ''}
                          />
                          {p.isFinished && <span className="finished-badge" style={{marginLeft: '8px'}}>Acabado</span>}
                        </div>
                        {visibleColumns.projectManager && (
                          <div className="project-manager">
                            <span className="pm-label">PM:</span>
                            <EditableCell
                              value={p.projectManager || 'Sin asignar'}
                              onSave={(v) => updateField(p.id, 'projectManager', v)}
                              className="pm-value"
                            />
                          </div>
                        )}
                      </div>

                      <div className="card-actions-right">
                        <div className="card-status-badges">
                          {visibleColumns.globalStatus && (
                            <div className="status-item">
                              <span className="status-label">Estado General <Info size={13} className="info-icon" onClick={() => showInfo('Estado Global del proyecto')} /></span>
                              <StatusDot status={p.globalStatus} onClick={() => cycleStatus(p.id, 'globalStatus')} />
                            </div>
                          )}
                          {visibleColumns.confidence && (
                            <div className="status-item">
                              <span className="status-label">Nivel de Confianza <Info size={13} className="info-icon" onClick={() => showInfo('Nivel de confianza de cumplimiento')} /></span>
                              <StatusDot status={p.confidence} onClick={() => cycleStatus(p.id, 'confidence')} />
                            </div>
                          )}
                          {visibleColumns.resources && (
                            <div className="status-item">
                              <span className="status-label">Recursos <Info size={13} className="info-icon" onClick={() => showInfo('Disponibilidad de recursos')} /></span>
                              <StatusDot status={p.resources} onClick={() => cycleStatus(p.id, 'resources')} />
                            </div>
                          )}
                          {visibleColumns.satisfaction && (
                            <div className="status-item">
                              <span className="status-label">Satisfacción del cliente <Info size={13} className="info-icon" onClick={() => showInfo('Nivel de satisfacción del cliente')} /></span>
                              <StatusDot status={p.satisfaction} onClick={() => cycleStatus(p.id, 'satisfaction')} />
                            </div>
                          )}

                        </div>

                        <div className="card-controls">
                          <div className="toggle-container" title="Marcar como Activo/Inactivo">
                            <span className="toggle-label">{!p.isFinished ? 'Activo' : 'Inactivo'}</span>
                            <label className="switch">
                              <input 
                                type="checkbox" 
                                checked={!p.isFinished} 
                                onChange={() => toggleFinished(p.id)} 
                              />
                              <span className="slider"></span>
                            </label>
                          </div>
                          <button
                            className="delete-btn"
                            onClick={() => setProjectToDelete(p.id)}
                            title="Eliminar proyecto"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="card-metrics-grid">
                      {visibleColumns.targetDate && (
                        <div className="metric-box metric-box--date">
                          <span className="metric-label">Fecha Prevista <Info size={13} className="info-icon" onClick={() => showInfo('Fecha prevista de entrega')} /></span>
                          <input
                            type="date"
                            className="date-input"
                            value={p.targetDate || ''}
                            onChange={(e) => updateField(p.id, 'targetDate', e.target.value)}
                          />
                          {p.targetDate && (() => {
                            const dev = calcDeviation(p.targetDate);
                            const label = dev === 0 ? 'Hoy' : dev > 0 ? `${dev} d tarde` : `${Math.abs(dev)} d restantes`;
                            const cls = dev < thresholds.devWarn ? 'date-badge green' : dev <= thresholds.devCritical ? 'date-badge orange' : 'date-badge red';
                            return <span className={cls}>{label}</span>;
                          })()}
                        </div>
                      )}
                      {visibleColumns.percentDone && (
                        <div className="metric-box">
                          <span className="metric-label">% Completado <Info size={13} className="info-icon" onClick={() => showInfo('Porcentaje de proyecto completado')} /></span>
                          <EditableCell
                            value={p.percentDone}
                            className={(() => {
                              const ratio = parseFloat(p.hourRatio);
                              return ratio < thresholds.hrWarn ? "text-green" : ratio <= thresholds.hrCritical ? "text-orange" : "text-red";
                            })()}
                            suffix="%"
                            onSave={(v) => updateField(p.id, 'percentDone', v)}
                          />
                        </div>
                      )}
                      {visibleColumns.hourRatio && (
                        <div className="metric-box">
                          <span className="metric-label">Horas dedicadas <Info size={13} className="info-icon" onClick={() => showInfo('Horas dedicadas vs presupuestadas')} /></span>
                          <EditableCell
                            value={Math.round((parseFloat(p.budgetHours) || 0) * (parseFloat(p.hourRatio) || 0) / 100)}
                            className={(() => {
                              const ratio = parseFloat(p.hourRatio) || 0;
                              const done = parseFloat(p.percentDone) || 0;
                              if (ratio <= done) return "text-green";
                              if (ratio <= done + 10) return "text-orange";
                              return "text-red";
                            })()}
                            suffix={` h (${Math.round(parseFloat(p.hourRatio) || 0)}%)`}
                            onSave={(v) => {
                              const budget = parseFloat(p.budgetHours) || 1;
                              const ratio = (parseFloat(v) / budget) * 100;
                              updateField(p.id, 'hourRatio', String(ratio.toFixed(1)));
                            }}
                          />
                        </div>
                      )}
                      {visibleColumns.budgetHours && (
                        <div className="metric-box">
                          <span className="metric-label">Horas Ppto. <Info size={13} className="info-icon" onClick={() => showInfo('Total horas presupuestadas')} /></span>
                          <EditableCell
                            value={p.budgetHours}
                            className="text-black"
                            suffix=" h"
                            onSave={(v) => updateField(p.id, 'budgetHours', v)}
                          />
                        </div>
                      )}
                      {visibleColumns.unbilledChangesHours && (
                        <div className="metric-box">
                          <span className="metric-label">Cambios no fact. <Info size={13} className="info-icon" onClick={() => showInfo('Horas invertidas en cambios extra y no facturados')} /></span>
                          <EditableCell
                            value={p.unbilledChangesHours}
                            className={(() => {
                              const pct = parseFloat(p.budgetHours) > 0
                                ? (parseFloat(p.unbilledChangesHours) / parseFloat(p.budgetHours)) * 100
                                : 0;
                              return pct < thresholds.unbilledWarn ? "text-green" : pct <= thresholds.unbilledCritical ? "text-orange" : "text-red";
                            })()}
                            suffix=" h"
                            onSave={(v) => updateField(p.id, 'unbilledChangesHours', v)}
                          />
                        </div>
                      )}
                      {visibleColumns.reworkHours && (
                        <div className="metric-box">
                          <span className="metric-label">Horas en Retrabajos <Info size={13} className="info-icon" onClick={() => showInfo('Horas de retrabajo o no facturables')} /></span>
                          <EditableCell
                            value={p.reworkHours}
                            className={(() => {
                              const pct = parseFloat(p.budgetHours) > 0
                                ? (parseFloat(p.reworkHours) / parseFloat(p.budgetHours)) * 100
                                : 0;
                              return pct < thresholds.reworkWarn ? "text-green" : pct <= thresholds.reworkCritical ? "text-orange" : "text-red";
                            })()}
                            suffix=" h"
                            onSave={(v) => updateField(p.id, 'reworkHours', v)}
                          />
                        </div>
                      )}
                    </div>

                    <div className="card-text-areas">
                      {visibleColumns.correctiveActions && (
                        <div className="text-area-box">
                          <span className="text-label">Acciones correctivas (On track) <Info size={13} className="info-icon" onClick={() => showInfo('Acciones correctivas')} /></span>
                          <BulletTextarea
                            className="notes-textarea"
                            value={p.correctiveActions}
                            onChange={(e) => updateField(p.id, 'correctiveActions', e.target.value)}
                            placeholder="Escribe aquí las acciones correctivas..."
                          />
                        </div>
                      )}
                      {visibleColumns.keyRisks && (
                        <div className="text-area-box">
                          <span className="text-label">Riesgos e Incidencias Clave <Info size={13} className="info-icon" onClick={() => showInfo('Riesgos e Incidencias')} /></span>
                          <BulletTextarea
                            className="notes-textarea"
                            value={p.keyRisks}
                            onChange={(e) => updateField(p.id, 'keyRisks', e.target.value)}
                            placeholder="Escribe aquí riesgos o incidencias..."
                          />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
        ) : (
          <KPIDashboard projects={filteredProjects} />
        )}
      </motion.div>

      <AnimatePresence>
        {activeInfo && (
          <motion.div 
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveInfo(null)}
          >
            <motion.div 
              className="modal-content"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Información de Columna</h3>
                <X className="close-icon" onClick={() => setActiveInfo(null)} />
              </div>
              <div className="modal-body">
                <p><strong>{activeInfo}</strong></p>
                <p>{getInfoDescription(activeInfo)}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {projectToDelete !== null && (
          <motion.div 
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProjectToDelete(null)}
          >
            <motion.div 
              className="modal-content"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Eliminar Proyecto</h3>
                <X className="close-icon" onClick={() => setProjectToDelete(null)} />
              </div>
              <div className="modal-body">
                <p>¿Estás seguro de que deseas eliminar este proyecto? Esta acción no se puede deshacer.</p>
              </div>
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setProjectToDelete(null)}>Cancelar</button>
                <button className="confirm-delete-btn" onClick={confirmDelete}>Sí, eliminar</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && draftThresholds && draftVisibleColumns && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowSettings(false)}
          >
            <motion.div
              className="modal-content settings-modal"
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Configuración del Panel</h3>
                <X className="close-icon" onClick={() => setShowSettings(false)} />
              </div>
              <div className="settings-body">

                <div className="settings-section">
                  <h4 className="settings-section-title">✨ Visibilidad de Indicadores</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>Selecciona qué métricas quieres ver en la tarjeta principal:</p>
                  <div className="visibility-grid">
                    {columnsList.map(col => (
                      <label key={col.id} className="visibility-item">
                        <input 
                          type="checkbox" 
                          checked={draftVisibleColumns[col.id]} 
                          onChange={(e) => setDraftVisibleColumns({...draftVisibleColumns, [col.id]: e.target.checked})}
                        />
                        <span>{col.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="settings-section" style={{ marginTop: '1.5rem' }}>
                  <h4 className="settings-section-title">🚦 Límites de Color</h4>
                  
                  <div className="settings-sub-section">
                    <h5 className="settings-sub-title">🗓️ Desv. Entrega (días)</h5>
                    <div className="settings-row">
                      <label>🟠 Naranja si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.devWarn}
                        onChange={e => setDraftThresholds({...draftThresholds, devWarn: +e.target.value})} />
                      <span>días</span>
                    </div>
                    <div className="settings-row">
                      <label>🔴 Rojo si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.devCritical}
                        onChange={e => setDraftThresholds({...draftThresholds, devCritical: +e.target.value})} />
                      <span>días</span>
                    </div>
                  </div>

                  <div className="settings-sub-section">
                    <h5 className="settings-sub-title">⏱️ Dedic. vs Ppto. / % Completado</h5>
                    <div className="settings-row">
                      <label>🟠 Naranja si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.hrWarn}
                        onChange={e => setDraftThresholds({...draftThresholds, hrWarn: +e.target.value})} />
                      <span>%</span>
                    </div>
                    <div className="settings-row">
                      <label>🔴 Rojo si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.hrCritical}
                        onChange={e => setDraftThresholds({...draftThresholds, hrCritical: +e.target.value})} />
                      <span>%</span>
                    </div>
                  </div>

                  <div className="settings-sub-section">
                    <h5 className="settings-sub-title">💸 Cambios no Facturados</h5>
                    <div className="settings-row">
                      <label>🟠 Naranja si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.unbilledWarn}
                        onChange={e => setDraftThresholds({...draftThresholds, unbilledWarn: +e.target.value})} />
                      <span>% ppto</span>
                    </div>
                    <div className="settings-row">
                      <label>🔴 Rojo si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.unbilledCritical}
                        onChange={e => setDraftThresholds({...draftThresholds, unbilledCritical: +e.target.value})} />
                      <span>% ppto</span>
                    </div>
                  </div>

                  <div className="settings-sub-section">
                    <h5 className="settings-sub-title">🔄 Horas en Retrabajos</h5>
                    <div className="settings-row">
                      <label>🟠 Naranja si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.reworkWarn}
                        onChange={e => setDraftThresholds({...draftThresholds, reworkWarn: +e.target.value})} />
                      <span>% ppto</span>
                    </div>
                    <div className="settings-row">
                      <label>🔴 Rojo si ≥</label>
                      <input type="number" className="settings-input" value={draftThresholds.reworkCritical}
                        onChange={e => setDraftThresholds({...draftThresholds, reworkCritical: +e.target.value})} />
                      <span>% ppto</span>
                    </div>
                  </div>

                </div>

              </div>
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setShowSettings(false)}>Cancelar</button>
                <button className="add-btn" onClick={() => { 
                  setThresholds(draftThresholds); 
                  setVisibleColumns(draftVisibleColumns);
                  setShowSettings(false); 
                }}>Guardar cambios</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default ProjectDashboard;
