import React, { useState } from 'react';
import { TrendingUp, AlertTriangle, Activity, Database, Clock, TrendingDown, Zap, Gauge, Flag, Wifi } from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    Area, AreaChart
} from 'recharts';
import { useApiQuota } from '../../hooks/useAdmin';
import { AdminOverviewPanel } from './AdminOverviewPanel';
import { FeatureFlagsPanel } from './FeatureFlagsPanel';
import { FixtureSyncForm } from './FixtureSyncForm';
import { SyncQueuePanel } from './SyncQueuePanel';
import { MarketplaceErrorMonitor } from './MarketplaceErrorMonitor';
import { useSyncQueue } from '../../hooks/useSyncQueue';

const CHART_COLORS = {
    primary: '#10b981',
    secondary: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6',
    purple: '#8b5cf6',
};

export const AdminDashboard: React.FC = () => {
    const { dailyStats, currentQuota, loading: quotaLoading } = useApiQuota();
    const { jobs, apiHealth, retryJob, clearCompleted, processQueue } = useSyncQueue();
    const [activeTab, setActiveTab] = useState<'overview' | 'feature-flags' | 'sync-queue' | 'marketplace-errors'>('overview');

    // Prepare chart data
    const usageChartData = dailyStats.map(stat => ({
        date: new Date(stat.date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
        total: stat.total_calls,
        succès: stat.successful_calls,
        échecs: stat.failed_calls,
    }));

    const avgResponseTime = dailyStats.map(stat => ({
        date: new Date(stat.date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
        temps: stat.total_calls > 0 ? Math.round(stat.total_response_time / stat.total_calls) : 0,
    }));

    const successRateData = dailyStats.slice(-7).map(stat => ({
        date: new Date(stat.date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
        taux: stat.total_calls > 0 ? Math.round((stat.successful_calls / stat.total_calls) * 100) : 0,
    }));

    const quotaDistribution = [
        { name: 'Utilisé', value: currentQuota.used, color: CHART_COLORS.primary },
        { name: 'Restant', value: currentQuota.remaining, color: CHART_COLORS.info },
    ];

    const avgDailyCalls = dailyStats.length > 0
        ? Math.round(dailyStats.reduce((sum, s) => sum + s.total_calls, 0) / dailyStats.length)
        : 0;

    const projectedMonthlyCalls = avgDailyCalls * 30;
    // Offre prépayée : au-delà du plafond, l'API refuse les appels, sans surcoût
    const isNearLimit = avgDailyCalls > currentQuota.limit * 0.9;

    const quotaStatus = currentQuota.usagePercent >= 90 ? 'critical' : 
                       currentQuota.usagePercent >= 70 ? 'warning' : 'good';

    return (
        <div className="space-y-6 animate-slide-up">
            {/* Tab Navigation */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                        activeTab === 'overview'
                            ? 'bg-emerald-500 text-black'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                    <Activity size={18} />
                    Vue d'ensemble
                </button>
                <button
                    onClick={() => setActiveTab('sync-queue')}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 relative ${
                        activeTab === 'sync-queue'
                            ? 'bg-emerald-500 text-black'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                    <Wifi size={18} />
                    File de sync
                    {jobs.filter(j => j.status === 'FAILED').length > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                            {jobs.filter(j => j.status === 'FAILED').length}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('feature-flags')}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                        activeTab === 'feature-flags'
                            ? 'bg-emerald-500 text-black'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                    <Flag size={18} />
                    Interrupteurs
                </button>
                <button
                    onClick={() => setActiveTab('marketplace-errors')}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                        activeTab === 'marketplace-errors'
                            ? 'bg-emerald-500 text-black'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                >
                    <AlertTriangle size={18} />
                    Erreurs Marketplace
                </button>
            </div>

            {activeTab === 'sync-queue' ? (
                <SyncQueuePanel
                    jobs={jobs}
                    apiHealth={apiHealth}
                    onRetryJob={retryJob}
                    onClearCompleted={clearCompleted}
                    onProcessQueue={processQueue}
                />
            ) : activeTab === 'feature-flags' ? (
                <FeatureFlagsPanel />
            ) : activeTab === 'marketplace-errors' ? (
                <MarketplaceErrorMonitor />
            ) : (
                <>
                    <AdminOverviewPanel failedCalls={dailyStats.at(-1)?.failed_calls ?? 0} />

            {/* API Quota Monitoring Section */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center">
                            <Database size={24} className="text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-xl text-white">API-Football Monitoring</h2>
                            <p className="text-sm text-slate-400">Suivi quota & performances en temps réel</p>
                        </div>
                    </div>
                    {!quotaLoading && (
                        <div className={`px-4 py-2 rounded-full font-bold text-sm ${
                            quotaStatus === 'critical' ? 'bg-red-500/20 text-red-400' :
                            quotaStatus === 'warning' ? 'bg-amber-500/20 text-amber-400' :
                            'bg-emerald-500/20 text-emerald-400'
                        }`}>
                            {quotaStatus === 'critical' ? '⚠️ Critique' :
                             quotaStatus === 'warning' ? '⚡ Attention' :
                             '✓ Normal'}
                        </div>
                    )}
                </div>

                <FixtureSyncForm />

                {quotaLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Activity className="animate-spin text-blue-500" size={32} />
                        <span className="ml-3 text-slate-400">Chargement des données...</span>
                    </div>
                ) : (
                    <>
                        {/* Current Quota Status */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Activity size={16} className="text-emerald-400" />
                                    <span className="text-xs font-semibold text-slate-400 uppercase">Quota Utilisé</span>
                                </div>
                                <p className="text-2xl font-black text-white">{currentQuota.used}</p>
                                <p className="text-xs text-slate-500 mt-1">sur {currentQuota.limit} req/jour</p>
                            </div>

                            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Zap size={16} className="text-blue-400" />
                                    <span className="text-xs font-semibold text-slate-400 uppercase">Restant</span>
                                </div>
                                <p className="text-2xl font-black text-white">{currentQuota.remaining}</p>
                                <p className="text-xs text-slate-500 mt-1">{currentQuota.usagePercent.toFixed(1)}% utilisé</p>
                            </div>

                            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingUp size={16} className="text-amber-400" />
                                    <span className="text-xs font-semibold text-slate-400 uppercase">Moy. Quotidienne</span>
                                </div>
                                <p className="text-2xl font-black text-white">{avgDailyCalls}</p>
                                <p className="text-xs text-slate-500 mt-1">requêtes/jour</p>
                            </div>

                            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Gauge size={16} className="text-purple-400" />
                                    <span className="text-xs font-semibold text-slate-400 uppercase">Plafond du jour</span>
                                </div>
                                <p className="text-2xl font-black text-white">
                                    {currentQuota.limit.toLocaleString('fr-FR')}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">d’après l’abonnement, {projectedMonthlyCalls.toLocaleString('fr-FR')} req/mois prévues</p>
                            </div>
                        </div>

                        {/* Quota Progress Bar */}
                        <div className="mb-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-slate-300">Utilisation Journalière</span>
                                <span className="text-sm font-bold text-white">{currentQuota.usagePercent.toFixed(1)}%</span>
                            </div>
                            <div className="h-4 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                    className={`h-full transition-all duration-500 ${
                                        currentQuota.usagePercent >= 90 ? 'bg-gradient-to-r from-red-600 to-red-500' :
                                        currentQuota.usagePercent >= 70 ? 'bg-gradient-to-r from-amber-600 to-amber-500' :
                                        'bg-gradient-to-r from-emerald-600 to-emerald-500'
                                    }`}
                                    style={{ width: `${Math.min(currentQuota.usagePercent, 100)}%` }}
                                />
                            </div>
                        </div>

                        {/* Charts Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Usage Trend Chart */}
                            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-5">
                                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <TrendingUp size={18} className="text-emerald-400" />
                                    Historique des Requêtes (30j)
                                </h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <AreaChart data={usageChartData}>
                                        <defs>
                                            <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.3}/>
                                                <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0}/>
                                            </linearGradient>
                                            <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={CHART_COLORS.info} stopOpacity={0.3}/>
                                                <stop offset="95%" stopColor={CHART_COLORS.info} stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                        <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                        <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e293b', 
                                                border: '1px solid #475569',
                                                borderRadius: '8px',
                                                color: '#fff'
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                                        <Area 
                                            type="monotone" 
                                            dataKey="total" 
                                            stroke={CHART_COLORS.primary} 
                                            strokeWidth={2}
                                            fill="url(#colorTotal)" 
                                            name="Total"
                                        />
                                        <Area 
                                            type="monotone" 
                                            dataKey="succès" 
                                            stroke={CHART_COLORS.info} 
                                            strokeWidth={2}
                                            fill="url(#colorSuccess)" 
                                            name="Succès"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Success vs Failure Chart */}
                            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-5">
                                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <Activity size={18} className="text-blue-400" />
                                    Succès vs Échecs (30j)
                                </h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={usageChartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                        <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                        <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e293b', 
                                                border: '1px solid #475569',
                                                borderRadius: '8px',
                                                color: '#fff'
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                                        <Bar dataKey="succès" fill={CHART_COLORS.primary} name="Succès" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="échecs" fill={CHART_COLORS.danger} name="Échecs" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Response Time Chart */}
                            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-5">
                                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <Clock size={18} className="text-amber-400" />
                                    Temps de Réponse Moyen
                                </h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <LineChart data={avgResponseTime}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                        <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                        <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e293b', 
                                                border: '1px solid #475569',
                                                borderRadius: '8px',
                                                color: '#fff'
                                            }}
                                            formatter={(value) => [`${value} ms`, 'Temps']}
                                        />
                                        <Line 
                                            type="monotone" 
                                            dataKey="temps" 
                                            stroke={CHART_COLORS.secondary} 
                                            strokeWidth={3}
                                            dot={{ fill: CHART_COLORS.secondary, r: 4 }}
                                            name="Temps (ms)"
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Success Rate Pie Chart */}
                            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-5">
                                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <TrendingDown size={18} className="text-purple-400" />
                                    Distribution Quota Actuel
                                </h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        <Pie
                                            data={quotaDistribution}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, value }) => `${name}: ${value}`}
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            {quotaDistribution.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e293b', 
                                                border: '1px solid #475569',
                                                borderRadius: '8px',
                                                color: '#fff'
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Success Rate 7 Days */}
                        <div className="mt-6 bg-slate-800/30 border border-slate-700 rounded-xl p-5">
                            <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                                <Activity size={18} className="text-emerald-400" />
                                Taux de Succès (7 derniers jours)
                            </h3>
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={successRateData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                    <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                    <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} domain={[0, 100]} />
                                    <Tooltip 
                                        contentStyle={{ 
                                            backgroundColor: '#1e293b', 
                                            border: '1px solid #475569',
                                            borderRadius: '8px',
                                            color: '#fff'
                                        }}
                                        formatter={(value) => [`${value}%`, 'Taux de succès']}
                                    />
                                    <Bar 
                                        dataKey="taux" 
                                        fill={CHART_COLORS.primary} 
                                        name="Taux de succès (%)"
                                        radius={[8, 8, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Plafond bientôt atteint */}
                        {isNearLimit && (
                            <div className="mt-6 bg-amber-500/10 border border-amber-500/50 rounded-xl p-4">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle className="text-amber-500 flex-shrink-0 mt-0.5" size={20} />
                                    <div className="flex-1">
                                        <h4 className="font-bold text-amber-400 mb-1">Plafond d’appels presque atteint</h4>
                                        <p className="text-sm text-slate-300">
                                            Avec une moyenne de <strong>{avgDailyCalls} requêtes/jour</strong>, le plafond de l’abonnement
                                            ({currentQuota.limit.toLocaleString('fr-FR')} par jour) est presque atteint. Au-delà, l’API refuse les appels jusqu’au lendemain.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
            )}
        </div>
    );
};
