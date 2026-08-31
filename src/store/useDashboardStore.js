import { create } from 'zustand';
import { dashboardService } from '../services/dashboardService';

const useDashboardStore = create((set) => ({
  summary: null,
  teamMatrix: [],
  groupPerformance: [],
  projectMatrix: [],
  upcoming: [],
  overdue: [],
  trends: [],
  isLoading: true,
  error: null,

  fetchDashboard: async () => {
    set({ isLoading: true, error: null });
    try {
      const [
        summaryRes,
        teamRes,
        groupPerfRes,
        clientRes,
        upcomingRes,
        overdueRes,
        trendsRes
      ] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getByTeam(),
        dashboardService.getGroupPerformance(),
        dashboardService.getByClient(),
        dashboardService.getUpcoming(),
        dashboardService.getOverdue(),
        dashboardService.getTrends(),
      ]);

      set({
        summary: summaryRes.data,
        teamMatrix: teamRes.data || [],
        groupPerformance: groupPerfRes.data || [],
        projectMatrix: clientRes.data || [],
        upcoming: upcomingRes.data || [],
        overdue: overdueRes.data || [],
        trends: trendsRes.data || [],
        isLoading: false,
      });
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      set({
        error: err.response?.data?.message || 'Failed to load dashboard data',
        isLoading: false,
      });
    }
  },
}));

export default useDashboardStore;
