import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthProvider';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  Shield, 
  Users, 
  Flag, 
  ClipboardList, 
  MessageSquare, 
  Loader2,
  Building2,
  Gift,
  Wallet,
  Layers,
  TrendingUp,
  UserCog,
  Database,
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Activity,
  Plus,
  Radio,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';
import { api } from '../lib/api';

interface Voter {
  id: string;
  voterId: string;
  name: string;
  relationName?: string;
  constituencyId: string;
  boothId: string;
  stateId?: string;
  districtId?: string;
  village?: string;
  mobile?: string;
  gender?: string;
  age?: number;
  caste?: string;
  isKaryakarta?: boolean;
  voted?: boolean;
  education?: string;
}

interface Sentiment {
  id: string;
  voterDocId?: string;
  voterName: string;
  favoredPartyId?: string;
  favoredPartyName: string;
  sentimentScore?: number;
  sentiment?: 'Support' | 'Neutral' | 'Oppose' | 'Other Party';
  sentimentStatus?: 'Support' | 'Neutral' | 'Oppose' | 'Other Party';
  electionYear: number;
  createdAt?: any;
  surveyId?: string;
  surveyTitle?: string;
  recordedBy?: string;
  recordedByName?: string;
  keyConcerns?: string[];
}

interface CampaignSurvey {
  id: string;
  title: string;
  description: string;
  electionId: string;
  electionYear: number;
  assignedTo: string[];
  status: 'Draft' | 'Active' | 'Completed';
  templateId?: string;
}

interface BenefitItem {
  id: string | number;
  voterName: string;
  voterId?: string;
  benefitName: string;
  benefitType: string;
  amount: number;
  date: string;
  adminId?: string;
}

interface VolunteerItem {
  id: string;
  name: string;
  mobile?: string;
  role?: string;
  assignedBoothId?: string;
  status?: string;
}

interface BoothItem {
  id: string;
  name: string;
  boothNumber: string;
  constituencyId?: string;
  districtId?: string;
  stateId?: string;
  constituencyName?: string;
  districtName?: string;
  stateName?: string;
}

interface MandalItem {
  id: string;
  name: string;
  code?: string;
  districtId?: string;
}

interface WhatsAppBroadcast {
  id: string;
  campaignName: string;
  status: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
}

interface BudgetRecord {
  id: string;
  totalBudget: number;
  electionYear: string | number;
  allocations?: Record<string, number>;
  adminId?: string;
}

export default function Dashboard() {
  const { user, isAdmin, isSuperAdmin, profile, loading: authLoading } = useAuth();
  const userEmail = (user?.email || profile?.email || '').toLowerCase().trim();
  const isSuper = isSuperAdmin || userEmail === 'vijaychauhanofficial01@gmail.com';

  const normalizeId = (id: any): string => {
    if (id === null || id === undefined) return '';
    return String(id).trim().replace(/\.0$/, '');
  };

  // Demographic Scoping for Non-Super-Admins
  const electSettings = profile?.election_settings || profile?.electionSettings || {};
  const rawState = profile?.stateId || profile?.state_id || electSettings.state_id || electSettings.stateId || '';
  const rawDistrict = profile?.districtId || profile?.district_id || electSettings.district_id || electSettings.districtId || '';
  const rawConstituency = profile?.constituencyId || profile?.constituency_id || electSettings.constituency_id || electSettings.constituencyId || '';
  const rawBooth = profile?.boothId || profile?.booth_id || electSettings.booth_id || electSettings.boothId || '';
  const rawAssignedBooths = profile?.assigned_booths || electSettings.assigned_booths || [];

  const allowedStateIds = !isSuper && rawState
    ? String(rawState).split(',').map(normalizeId).filter(s => s && s !== 'null' && s !== 'undefined' && s !== '[]') 
    : [];
  const allowedDistrictIds = !isSuper && rawDistrict
    ? String(rawDistrict).split(',').map(normalizeId).filter(s => s && s !== 'null' && s !== 'undefined' && s !== '[]') 
    : [];
  const allowedConstituencyIds = !isSuper && rawConstituency
    ? String(rawConstituency).split(',').map(normalizeId).filter(s => s && s !== 'null' && s !== 'undefined' && s !== '[]') 
    : [];
  const allowedBoothIds = !isSuper && (rawBooth || (Array.isArray(rawAssignedBooths) && rawAssignedBooths.length > 0))
    ? (rawBooth 
        ? String(rawBooth).split(',').map(normalizeId).filter(s => s && s !== 'null' && s !== 'undefined' && s !== '[]') 
        : (rawAssignedBooths || []).map(normalizeId).filter(s => s && s !== 'null' && s !== 'undefined' && s !== '[]')) 
    : [];

  const hasAssignedScope = isSuper || (
    allowedBoothIds.length > 0 ||
    allowedConstituencyIds.length > 0 ||
    allowedDistrictIds.length > 0 ||
    allowedStateIds.length > 0
  );

  // Permission check helper
  const canAccess = (moduleId: string): boolean => {
    if (isSuper) return true;
    if (!profile || profile.role === 'guest' || profile.disabled) return false;
    const perms = profile.permissions?.[moduleId] || profile.rights?.[moduleId] || '';
    if (typeof perms === 'string') {
      return perms.includes('v') || perms.includes('c') || perms.includes('u') || perms.includes('d');
    }
    return false;
  };
  
  // Dynamic Module States
  const [reportVoters, setReportVoters] = useState<Voter[]>([]);
  const [allSentiments, setAllSentiments] = useState<Sentiment[]>([]);
  const [assignedSurveys, setAssignedSurveys] = useState<CampaignSurvey[]>([]);
  const [allSurveysCount, setAllSurveysCount] = useState<number>(0);
  const [volunteersList, setVolunteersList] = useState<VolunteerItem[]>([]);
  const [boothsList, setBoothsList] = useState<BoothItem[]>([]);
  const [mandalsList, setMandalsList] = useState<MandalItem[]>([]);
  const [benefitsList, setBenefitsList] = useState<BenefitItem[]>([]);
  const [budgetsList, setBudgetsList] = useState<BudgetRecord[]>([]);
  const [whatsappBroadcasts, setWhatsappBroadcasts] = useState<WhatsAppBroadcast[]>([]);
  const [electionsList, setElectionsList] = useState<any[]>([]);
  const [partiesList, setPartiesList] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const userIdentifiers = [
    user?.uid,
    profile?.uid,
    profile?.id,
    profile?.username,
    (profile as any)?.name,
    user?.email?.toLowerCase(),
    profile?.email?.toLowerCase()
  ].filter(Boolean).map(id => String(id).toLowerCase().trim());

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true);
      try {
        const promises: Promise<any>[] = [];

        // 1. Voters
        if (canAccess('voters') || canAccess('demographics')) {
          promises.push(
            api.get<{ data: Voter[] }>('/api/voters?limit=1000')
              .then(res => {
                let list = (res?.data || []).map((v: any) => ({
                  ...v,
                  voterId: v.voter_id || v.voterId,
                  relationName: v.relation_name || v.relationName,
                  constituencyId: normalizeId(v.constituency_id || v.constituencyId),
                  boothId: normalizeId(v.booth_id || v.boothId),
                  stateId: normalizeId(v.state_id || v.stateId),
                  districtId: normalizeId(v.district_id || v.districtId),
                  isKaryakarta: Boolean(v.is_karyakarta),
                  voted: v.voting_status === 'voted' || Boolean(v.voted)
                }));

                if (!isSuper) {
                  if (!hasAssignedScope) {
                    list = [];
                  } else {
                    list = list.filter(v => {
                      if (allowedBoothIds.length > 0) {
                        return allowedBoothIds.includes(v.boothId);
                      }
                      if (allowedConstituencyIds.length > 0) {
                        return allowedConstituencyIds.includes(v.constituencyId);
                      }
                      if (allowedDistrictIds.length > 0) {
                        return allowedDistrictIds.includes(v.districtId);
                      }
                      if (allowedStateIds.length > 0) {
                        return allowedStateIds.includes(v.stateId);
                      }
                      return true;
                    });
                  }
                }

                setReportVoters(list);
              })
              .catch(() => setReportVoters([]))
          );
        }

        // 2. Surveys & Sentiments
        if (canAccess('surveys') || canAccess('survey_campaigns')) {
          promises.push(
            api.get<CampaignSurvey[]>('/api/surveys')
              .then(surveyList => {
                const list = surveyList || [];
                setAllSurveysCount(list.length);
                const activeUserSurveys = list.filter(s => 
                  isSuper || (Array.isArray(s.assignedTo) && s.assignedTo.some(a => userIdentifiers.includes(String(a).toLowerCase().trim())))
                );
                setAssignedSurveys(activeUserSurveys);
              })
              .catch(() => {
                setAssignedSurveys([]);
                setAllSurveysCount(0);
              })
          );
          promises.push(
            api.get<Sentiment[]>('/api/voter-sentiments')
              .then(list => setAllSentiments(list || []))
              .catch(() => setAllSentiments([]))
          );
        }

        // 3. Volunteers / Karyakartas
        if (canAccess('volunteers') || canAccess('booths')) {
          promises.push(
            api.get<VolunteerItem[]>('/api/volunteers')
              .then(list => setVolunteersList(list || []))
              .catch(() => setVolunteersList([]))
          );
        }

        // 4. Booths (Scoped to assigned user permissions)
        if (canAccess('booths') || canAccess('demographics')) {
          promises.push(
            api.get<any[]>('/api/booths')
              .then(rawList => {
                let list: BoothItem[] = (rawList || []).map((b: any) => ({
                  id: normalizeId(b.id),
                  name: b.name || '',
                  boothNumber: String(b.boothNumber || b.booth_number || ''),
                  constituencyId: normalizeId(b.constituencyId || b.constituency_id || ''),
                  districtId: normalizeId(b.districtId || b.district_id || ''),
                  stateId: normalizeId(b.stateId || b.state_id || ''),
                  constituencyName: b.constituencyName || b.constituency_name || '',
                  districtName: b.districtName || b.district_name || '',
                  stateName: b.stateName || b.state_name || ''
                }));

                if (!isSuper) {
                  if (!hasAssignedScope) {
                    list = [];
                  } else {
                    list = list.filter(b => {
                      const bId = normalizeId(b.id);
                      const bConstId = normalizeId(b.constituencyId);
                      const bDistId = normalizeId(b.districtId);
                      const bStateId = normalizeId(b.stateId);

                      // 1. If specific booth(s) are assigned, only show those booths
                      if (allowedBoothIds.length > 0) {
                        return allowedBoothIds.includes(bId) || 
                               allowedBoothIds.includes(b.boothNumber) || 
                               allowedBoothIds.includes(b.name);
                      }

                      // 2. If specific constituency(s) are assigned, only show booths in those constituencies
                      if (allowedConstituencyIds.length > 0) {
                        return allowedConstituencyIds.includes(bConstId) || 
                               (b.constituencyName && allowedConstituencyIds.includes(b.constituencyName));
                      }

                      // 3. If specific district(s) are assigned, only show booths in those districts
                      if (allowedDistrictIds.length > 0) {
                        return allowedDistrictIds.includes(bDistId) || 
                               (b.districtName && allowedDistrictIds.includes(b.districtName));
                      }

                      // 4. If specific state(s) are assigned, only show booths in those states
                      if (allowedStateIds.length > 0) {
                        return allowedStateIds.includes(bStateId) || 
                               (b.stateName && allowedStateIds.includes(b.stateName));
                      }

                      return true;
                    });
                  }
                }
                setBoothsList(list);
              })
              .catch(() => setBoothsList([]))
          );
        }

        // 5. Mandals
        if (canAccess('mandals')) {
          promises.push(
            api.get<MandalItem[]>('/api/mandals')
              .then(list => setMandalsList(list || []))
              .catch(() => setMandalsList([]))
          );
        }

        // 6. Benefits (Scoped to user / admin)
        if (canAccess('benefits')) {
          promises.push(
            api.get<any[]>('/api/benefits')
              .then(rawList => {
                let list: BenefitItem[] = (rawList || []).map((b: any) => ({
                  id: b.id,
                  voterName: b.voterName || b.voter_name || '',
                  voterId: b.voterId || b.voter_id || '',
                  benefitName: b.benefitName || b.benefit_name || '',
                  benefitType: b.benefitType || b.benefit_type || 'Government',
                  amount: typeof b.amount === 'number' ? b.amount : parseFloat(b.amount || '0'),
                  date: b.date || b.distribution_date || '',
                  adminId: normalizeId(b.adminId || b.admin_id || '')
                }));

                if (!isSuper) {
                  const myIds = [user?.uid, profile?.uid, profile?.id, profile?.parentAdminId, profile?.parent_admin_id, profile?.adminId].filter(Boolean).map(normalizeId);
                  list = list.filter(b => myIds.includes(b.adminId || '') || b.adminId === normalizeId(user?.uid));
                }
                setBenefitsList(list);
              })
              .catch(() => setBenefitsList([]))
          );
        }

        // 7. Finance (Scoped to user / admin)
        if (canAccess('finance')) {
          promises.push(
            api.get<any[]>('/api/finance/budgets')
              .then(rawList => {
                let list: BudgetRecord[] = (rawList || []).map((b: any) => ({
                  id: String(b.id),
                  totalBudget: typeof b.totalBudget === 'number' ? b.totalBudget : parseFloat(b.total_budget || b.totalBudget || '0'),
                  electionYear: b.electionYear || b.election_year || '2026',
                  allocations: b.allocations,
                  adminId: normalizeId(b.adminId || b.admin_id || '')
                }));

                if (!isSuper) {
                  const myIds = [user?.uid, profile?.uid, profile?.id, profile?.parentAdminId, profile?.parent_admin_id, profile?.adminId].filter(Boolean).map(normalizeId);
                  list = list.filter(b => myIds.includes(b.adminId || '') || b.adminId === normalizeId(user?.uid));
                }
                setBudgetsList(list);
              })
              .catch(() => setBudgetsList([]))
          );
        }

        // 8. WhatsApp
        if (canAccess('whatsapp')) {
          promises.push(
            api.get<WhatsAppBroadcast[]>('/api/whatsapp/broadcasts')
              .then(list => setWhatsappBroadcasts(list || []))
              .catch(() => setWhatsappBroadcasts([]))
          );
        }

        // 9. Elections & Parties
        if (canAccess('elections') || canAccess('demographics')) {
          promises.push(
            api.get<any[]>('/api/elections')
              .then(list => setElectionsList(list || []))
              .catch(() => setElectionsList([]))
          );
          promises.push(
            api.get<any[]>('/api/parties')
              .then(list => setPartiesList(list || []))
              .catch(() => setPartiesList([]))
          );
        }

        // 10. Users
        if (canAccess('users')) {
          promises.push(
            api.get<any[]>('/api/users')
              .then(list => setUsersList(list || []))
              .catch(() => setUsersList([]))
          );
        }

        await Promise.allSettled(promises);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoadingData(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user?.uid, user?.email, profile?.uid, profile?.id, profile?.permissions, profile?.rights, isSuper]);

  // Derived Calculations
  const totalVoters = reportVoters.length;
  const maleVoters = reportVoters.filter(v => v.gender === 'Male').length;
  const femaleVoters = reportVoters.filter(v => v.gender === 'Female').length;
  const mobileVoters = reportVoters.filter(v => v.mobile && v.mobile.trim().length >= 5).length;
  const mobilePct = totalVoters > 0 ? Math.round((mobileVoters / totalVoters) * 100) : 0;

  const assignedSurveyIds = assignedSurveys.map(s => String(s.id));
  const relevantSentiments = allSentiments.filter(s => 
    isSuper || (s.surveyId && assignedSurveyIds.includes(String(s.surveyId))) ||
    userIdentifiers.includes(String(s.recordedBy || '').toLowerCase())
  );
  const userSentimentsCount = relevantSentiments.filter(s => 
    userIdentifiers.includes(String(s.recordedBy || '').toLowerCase())
  ).length;

  const favorableSentiments = relevantSentiments.filter(s => s.sentiment === 'Support' || s.sentimentStatus === 'Support' || (!s.sentiment && !s.sentimentStatus && Number(s.sentimentScore) >= 4)).length;
  const neutralSentiments = relevantSentiments.filter(s => s.sentiment === 'Neutral' || s.sentimentStatus === 'Neutral' || (!s.sentiment && !s.sentimentStatus && Number(s.sentimentScore) === 3)).length;
  const opposedSentiments = relevantSentiments.filter(s => s.sentiment === 'Oppose' || s.sentimentStatus === 'Oppose' || (!s.sentiment && !s.sentimentStatus && Number(s.sentimentScore) > 0 && Number(s.sentimentScore) <= 2)).length;
  const sentimentSampleTotal = relevantSentiments.length;
  const favorablePct = sentimentSampleTotal > 0 ? Math.round((favorableSentiments / sentimentSampleTotal) * 100) : 0;
  const neutralPct = sentimentSampleTotal > 0 ? Math.round((neutralSentiments / sentimentSampleTotal) * 100) : 0;
  const opposedPct = sentimentSampleTotal > 0 ? Math.round((opposedSentiments / sentimentSampleTotal) * 100) : 0;

  const activeVolunteers = volunteersList.filter(v => v.status === 'Active').length;
  const assignedVolunteers = volunteersList.filter(v => v.assignedBoothId).length;

  const totalBenefitsDisbursed = benefitsList.reduce((acc, b) => acc + (Number(b.amount) || 0), 0);
  const uniqueBeneficiariesCount = new Set(benefitsList.map(b => (b.voterId || b.voterName || '').trim()).filter(Boolean)).size;
  const uniqueSchemesCount = new Set(benefitsList.map(b => (b.benefitName || '').trim()).filter(Boolean)).size;
  const totalBudgetDisbursed = budgetsList.reduce((acc, b) => acc + (Number(b.totalBudget) || 0), 0);
  const totalBroadcastsSent = whatsappBroadcasts.reduce((acc, b) => acc + (b.successCount || 0), 0);

  // Check how many modules the user has access to
  const accessibleModuleIds = [
    'voters', 'surveys', 'volunteers', 'booths', 'mandals', 'benefits',
    'finance', 'whatsapp', 'predictions', 'survey_campaigns', 'demographics',
    'elections', 'users'
  ].filter(id => canAccess(id));

  const hasAssignedPermissions = isSuper || accessibleModuleIds.length > 0;

  // Domain groupings
  const hasGroundOps = canAccess('voters') || canAccess('volunteers') || canAccess('mandals') || canAccess('booths');
  const hasOutreachFinance = canAccess('whatsapp') || canAccess('benefits') || canAccess('finance');
  const hasStrategyAdmin = canAccess('surveys') || canAccess('predictions') || canAccess('survey_campaigns') || canAccess('demographics') || canAccess('elections') || canAccess('users');

  return (
    <div className="space-y-6 w-full">
      {/* Executive Command Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
              Command Center
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Live Operations
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isSuper 
              ? 'Campaign headquarters: ground cadre deployment, voter roll telemetry, and strategy intelligence.' 
              : 'Constituency operations workspace and real-time field reporting.'}
          </p>
        </div>

        {/* Quick Action Bar */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {canAccess('voters') && (
            <Link
              to="/voters"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-all shadow-xs"
            >
              <Plus size={13} strokeWidth={2.5} />
              <span>Register Voter</span>
            </Link>
          )}
          {canAccess('surveys') && (
            <Link
              to="/surveys"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-all shadow-2xs"
            >
              <Activity size={13} className="text-blue-500" />
              <span>Record Survey</span>
            </Link>
          )}
        </div>
      </div>

      {/* Guest / No Module Access View */}
      {!hasAssignedPermissions && !isSuper ? (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-white dark:bg-[#111113] border border-amber-500/30 rounded-xl space-y-3 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Shield size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Module Authorization Pending</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                No active modules have been assigned to your profile yet. Please contact the campaign administrator to assign your operational constituency and role permissions.
              </p>
            </div>
          </div>
        </motion.div>
      ) : loadingData ? (
        <div className="p-12 text-center space-y-2 bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xs">
          <Loader2 className="w-6 h-6 text-blue-500 animate-spin mx-auto" />
          <p className="text-xs font-medium text-zinc-400">Loading campaign telemetry…</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Executive KPI Metric Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* KPI 1: Electorate */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between row-hover hover:border-zinc-300 dark:hover:border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Electorate</span>
                <Users size={14} className="text-zinc-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {totalVoters.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 flex items-center gap-1.5 flex-wrap">
                  <span>M: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{maleVoters.toLocaleString()}</strong></span>
                  <span>·</span>
                  <span>F: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{femaleVoters.toLocaleString()}</strong></span>
                  <span>·</span>
                  <span className="text-blue-600 dark:text-blue-400 font-medium">{mobilePct}% Mobile</span>
                </div>
              </div>
            </div>

            {/* KPI 2: Ground Cadre */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between row-hover hover:border-zinc-300 dark:hover:border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Karyakartas</span>
                <ShieldCheck size={14} className="text-zinc-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {volunteersList.length.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 flex items-center gap-1.5 flex-wrap">
                  <span>Active: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{activeVolunteers}</strong></span>
                  <span>·</span>
                  <span>Booths: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{assignedVolunteers}</strong></span>
                </div>
              </div>
            </div>

            {/* KPI 3: Polling Booths */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between row-hover hover:border-zinc-300 dark:hover:border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Polling Booths</span>
                <Building2 size={14} className="text-zinc-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {boothsList.length.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 flex items-center gap-1.5 flex-wrap">
                  <span>Mandals: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{mandalsList.length}</strong></span>
                  <span>·</span>
                  <span className="text-zinc-600 dark:text-zinc-400">100% Station Map</span>
                </div>
              </div>
            </div>

            {/* KPI 4: Voter Sentiments */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between row-hover hover:border-zinc-300 dark:hover:border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Surveys Logged</span>
                <BarChart3 size={14} className="text-zinc-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {relevantSentiments.length.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 flex items-center gap-1.5 flex-wrap">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{favorablePct}% Favorable</span>
                  <span>·</span>
                  <span>By You: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{userSentimentsCount}</strong></span>
                </div>
              </div>
            </div>

            {/* KPI 5: Welfare & Aid Disbursed */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs flex flex-col justify-between col-span-2 md:col-span-1 row-hover hover:border-zinc-300 dark:hover:border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Welfare & Aid</span>
                <Wallet size={14} className="text-zinc-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums truncate">
                  ₹{totalBenefitsDisbursed.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 flex items-center gap-1.5 flex-wrap">
                  <span>Beneficiaries: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{uniqueBeneficiariesCount}</strong></span>
                  <span>·</span>
                  <span>Schemes: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{uniqueSchemesCount}</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Voter Sentiment Pulse & Field Readiness Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2 Cols: Sentiment Breakdown */}
            <div className="lg:col-span-2 bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <Activity size={15} className="text-blue-500" />
                    Voter Sentiment Pulse
                  </h2>
                  <p className="text-[11px] text-zinc-500">
                    Aggregated sample from {sentimentSampleTotal.toLocaleString()} field survey responses
                  </p>
                </div>
                <span className="text-[11px] font-mono text-zinc-400">
                  {sentimentSampleTotal > 0 ? `${sentimentSampleTotal} samples` : 'No samples'}
                </span>
              </div>

              {sentimentSampleTotal === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg">
                  No survey responses recorded yet. Dispatch volunteers to start collecting voter sentiment.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Segmented Progress Bar */}
                  <div className="h-3 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                    <div 
                      style={{ width: `${favorablePct}%` }} 
                      className="bg-emerald-500 transition-all duration-300"
                      title={`Favorable: ${favorablePct}% (${favorableSentiments})`}
                    />
                    <div 
                      style={{ width: `${neutralPct}%` }} 
                      className="bg-amber-400 transition-all duration-300"
                      title={`Neutral / Swing: ${neutralPct}% (${neutralSentiments})`}
                    />
                    <div 
                      style={{ width: `${opposedPct}%` }} 
                      className="bg-rose-500 transition-all duration-300"
                      title={`Opposed: ${opposedPct}% (${opposedSentiments})`}
                    />
                  </div>

                  {/* Legend Grid */}
                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <div className="flex items-center gap-2 p-1.5 -m-1.5 rounded-lg row-hover">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{favorablePct}%</span>
                        <span className="text-[10px] text-zinc-500 block">Favorable ({favorableSentiments})</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-1.5 -m-1.5 rounded-lg row-hover">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{neutralPct}%</span>
                        <span className="text-[10px] text-zinc-500 block">Neutral / Swing ({neutralSentiments})</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-1.5 -m-1.5 rounded-lg row-hover">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                      <div>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{opposedPct}%</span>
                        <span className="text-[10px] text-zinc-500 block">Opposed ({opposedSentiments})</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right 1 Col: Operations Health Index */}
            <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs flex flex-col justify-between space-y-3">
              <div>
                <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Radio size={15} className="text-emerald-500" />
                  Field Mobilization Health
                </h2>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Deployment density & communications readiness
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 row-hover hover:border-zinc-300/80 dark:hover:border-zinc-700/80">
                  <span className="text-zinc-600 dark:text-zinc-400">Cadre Density</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {(volunteersList.length / Math.max(1, boothsList.length)).toFixed(1)} workers / booth
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 row-hover hover:border-zinc-300/80 dark:hover:border-zinc-700/80">
                  <span className="text-zinc-600 dark:text-zinc-400">Broadcast Delivery</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {totalBroadcastsSent.toLocaleString('en-IN')} sent
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 row-hover hover:border-zinc-300/80 dark:hover:border-zinc-700/80">
                  <span className="text-zinc-600 dark:text-zinc-400">Assigned Campaigns</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {assignedSurveys.length} active
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-400">
                <span>Infrastructure Status</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  Operational
                </span>
              </div>
            </div>
          </div>

          {/* Structured Domain 1: Ground Operations & Field Cadre */}
          {hasGroundOps && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <div>
                  <h2 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                    Ground Operations & Field Cadre
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Voter registry, karyakarta deployment, mandal committees, and polling booths.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1. Voters */}
                {canAccess('voters') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Users size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">01</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Voter Registry</h3>
                        <p className="text-[11px] text-zinc-500">Comprehensive voter database</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{totalVoters.toLocaleString()}</span>
                          <span className="text-[10px] text-zinc-400">Enrolled</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>M: {maleVoters} · F: {femaleVoters}</span>
                          <span className="text-blue-600 dark:text-blue-400 font-medium">{mobilePct}% Phone</span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/voters"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Open Voters</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 2. Karyakartas */}
                {canAccess('volunteers') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <ShieldCheck size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">02</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Karyakartas & Cadre</h3>
                        <p className="text-[11px] text-zinc-500">Grassroot field mobilization</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{volunteersList.length.toLocaleString()}</span>
                          <span className="text-[10px] text-zinc-400">Workers</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>Active: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{activeVolunteers}</strong></span>
                          <span>Assigned: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{assignedVolunteers}</strong></span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/volunteers"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Manage Cadre</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 3. Mandals */}
                {canAccess('mandals') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Layers size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">03</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Mandal Committees</h3>
                        <p className="text-[11px] text-zinc-500">Sub-district administrative units</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{mandalsList.length.toLocaleString()}</span>
                          <span className="text-[10px] text-zinc-400">Units</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60 truncate">
                          Council and territory coverage
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/mandals"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Manage Mandals</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 4. Booths */}
                {canAccess('booths') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Building2 size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">04</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Booth Management</h3>
                        <p className="text-[11px] text-zinc-500">Polling station agents & logistics</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{boothsList.length.toLocaleString()}</span>
                          <span className="text-[10px] text-zinc-400">Booths</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60 truncate">
                          Agent assignment & station mapping
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/booths"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Manage Booths</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Structured Domain 2: Voter Outreach, Welfare & Finance */}
          {hasOutreachFinance && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <div>
                  <h2 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                    Voter Outreach, Welfare & Finance
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Direct voter communications, welfare distribution records, and expenditure tracking.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* 1. WhatsApp Broadcasts */}
                {canAccess('whatsapp') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <MessageSquare size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">05</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">WhatsApp Broadcasts</h3>
                        <p className="text-[11px] text-zinc-500">Automated voter messaging & alerts</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{whatsappBroadcasts.length}</span>
                          <span className="text-[10px] text-zinc-400">Campaigns</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>Delivered:</span>
                          <strong className="text-zinc-800 dark:text-zinc-200 font-mono">{totalBroadcastsSent.toLocaleString('en-IN')}</strong>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/whatsapp"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Open Broadcasts</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 2. Benefits & Welfare */}
                {canAccess('benefits') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Gift size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">06</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Benefits & Welfare</h3>
                        <p className="text-[11px] text-zinc-500">Government schemes & aid delivery</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums truncate">₹{totalBenefitsDisbursed.toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-zinc-400">{benefitsList.length} Records</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>Beneficiaries: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{uniqueBeneficiariesCount}</strong></span>
                          <span>Schemes: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{uniqueSchemesCount}</strong></span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/benefits"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Track Benefits</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 3. Finance */}
                {canAccess('finance') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Wallet size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">07</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Finance & Budget</h3>
                        <p className="text-[11px] text-zinc-500">Election expenditures & audit</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums truncate">₹{totalBudgetDisbursed.toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-zinc-400">Budget</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>Budgets: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{budgetsList.length}</strong></span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Allocated</span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/finance"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Open Finance</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Structured Domain 3: Intelligence, Strategy & Administration */}
          {hasStrategyAdmin && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <div>
                  <h2 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                    Intelligence, Demographics & Governance
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Field surveys, predictive analytics, territory setup, and administrative access control.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* 1. Surveys */}
                {canAccess('surveys') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <BarChart3 size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">08</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Field Surveys</h3>
                        <p className="text-[11px] text-zinc-500">Record voter responses and sentiment</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{assignedSurveys.length}</span>
                          <span className="text-[10px] text-zinc-400">Assigned</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>Logged: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{userSentimentsCount}</strong></span>
                          <span>Total: <strong className="text-zinc-700 dark:text-zinc-300 font-mono">{relevantSentiments.length}</strong></span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/surveys"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Record Survey</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 2. Analytics */}
                {canAccess('predictions') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <TrendingUp size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">09</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Predictive Analytics</h3>
                        <p className="text-[11px] text-zinc-500">Turnout modeling & seat projections</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">Active</span>
                          <span className="text-[10px] text-zinc-400">Models</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60 truncate">
                          Turnout, swing & sentiment forecasts
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/analytics"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>View Analytics</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 3. Survey Campaigns */}
                {canAccess('survey_campaigns') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <ClipboardList size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">10</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Survey Campaigns</h3>
                        <p className="text-[11px] text-zinc-500">Design surveys & cadre assignments</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{allSurveysCount}</span>
                          <span className="text-[10px] text-zinc-400">Campaigns</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60 truncate">
                          Templates & surveyor coordination
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/surveys"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Manage Campaigns</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 4. Demographics */}
                {canAccess('demographics') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Flag size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">11</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Demographics & Territories</h3>
                        <p className="text-[11px] text-zinc-500">States, districts & constituency boundaries</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{boothsList.length.toLocaleString()}</span>
                          <span className="text-[10px] text-zinc-400">Booths</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60 truncate">
                          State, district & booth mapping
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/demographics"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Configure Demographics</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 5. Elections */}
                {canAccess('elections') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <Database size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">12</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Election Cycles & Parties</h3>
                        <p className="text-[11px] text-zinc-500">Election timelines and party registry</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{electionsList.length}</span>
                          <span className="text-[10px] text-zinc-400">Cycles</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 flex justify-between pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60">
                          <span>Parties:</span>
                          <strong className="text-zinc-800 dark:text-zinc-200 font-mono">{partiesList.length}</strong>
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/elections"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Setup Elections</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}

                {/* 6. Users */}
                {canAccess('users') && (
                  <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs hover:bg-zinc-50/90 dark:hover:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between group">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          <UserCog size={16} />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">13</span>
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-white">User Access & Security</h3>
                        <p className="text-[11px] text-zinc-500">Roles, module permissions & admins</p>
                      </div>
                      <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/60 rounded-lg space-y-1 group-hover:bg-zinc-100/80 dark:group-hover:bg-zinc-800/60 transition-colors duration-150">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">{usersList.length}</span>
                          <span className="text-[10px] text-zinc-400">Users</span>
                        </div>
                        <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-200/40 dark:border-zinc-800/60 truncate">
                          Role-based access & admin control
                        </div>
                      </div>
                    </div>
                    <Link
                      to="/admin/users"
                      className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                    >
                      <span>Manage Users</span>
                      <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
