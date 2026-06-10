import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { MetricCard } from '@/components/MetricCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import {
  Building2,
  Users,
  HandCoins,
  AlertTriangle,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const RISK_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

export function DashboardPage() {
  const { isSuperAdmin } = useAuth();

  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['dashboard', isSuperAdmin],
    queryFn: async () => {
      const endpoint = isSuperAdmin ? '/dashboard/super-admin' : '/dashboard/institution';
      const { data } = await api.get(endpoint);
      return data.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isSuperAdmin) {
    const metrics = dashboard?.metrics;
    const chartData = dashboard?.loansByStatus ?? [];

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Platform Overview</h2>
          <p className="text-muted-foreground">Real-time metrics across all institutions</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Total Institutions" value={metrics?.totalTenants ?? 0} icon={Building2} subtitle={`${metrics?.activeTenants ?? 0} active`} />
          <MetricCard title="Total Borrowers" value={metrics?.totalBorrowers ?? 0} icon={Users} />
          <MetricCard title="Total Loans" value={metrics?.totalLoans ?? 0} icon={HandCoins} subtitle={formatCurrency(metrics?.totalLoanAmount ?? 0)} />
          <MetricCard title="Active NPAs" value={metrics?.totalNpa ?? 0} icon={AlertTriangle} subtitle={`${metrics?.npaRate ?? 0}% NPA rate`} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Loans by Status</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="status" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1e40af" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Platform Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between border-b border-border pb-3">
                <span className="text-muted-foreground">Total Outstanding</span>
                <span className="font-semibold">{formatCurrency(metrics?.totalOutstanding ?? 0)}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-3">
                <span className="text-muted-foreground">Active Legal Cases</span>
                <span className="font-semibold">{metrics?.totalLegalCases ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">NPA Rate</span>
                <span className="font-semibold text-red-600">{metrics?.npaRate ?? 0}%</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const metrics = dashboard?.metrics;
  const riskData = dashboard?.riskDistribution ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Institution Dashboard</h2>
        <p className="text-muted-foreground">Your institution's performance at a glance</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Active Loans" value={metrics?.activeLoans ?? 0} icon={HandCoins} />
        <MetricCard title="Borrowers" value={metrics?.totalBorrowers ?? 0} icon={Users} />
        <MetricCard title="Active NPAs" value={metrics?.activeNpa ?? 0} icon={AlertTriangle} subtitle={`${metrics?.npaPercentage ?? 0}% of loans`} />
        <MetricCard title="Pending Recoveries" value={metrics?.pendingRecoveries ?? 0} icon={Scale} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Outstanding Amount
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatCurrency(metrics?.outstandingAmount ?? 0)}</p>
            <p className="mt-2 text-sm text-muted-foreground">Total outstanding across active loans</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Borrower Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {riskData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={riskData}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ category, count }) => `${category}: ${count}`}
                  >
                    {riskData.map((_: unknown, i: number) => (
                      <Cell key={i} fill={RISK_COLORS[i % RISK_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">No risk data available</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
