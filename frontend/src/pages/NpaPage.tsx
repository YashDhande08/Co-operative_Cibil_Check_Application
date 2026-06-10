import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { MetricCard } from '@/components/MetricCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, formatDate, getRiskColor } from '@/lib/utils';
import { AlertTriangle, HandCoins, Clock, CheckCircle, RefreshCw } from 'lucide-react';
import type { NpaRecord } from '@/types';

export function NpaPage() {
  const queryClient = useQueryClient();

  const { data: dashboard } = useQuery({
    queryKey: ['npa-dashboard'],
    queryFn: async () => {
      const { data } = await api.get('/npa/dashboard');
      return data.data;
    },
  });

  const { data: records, isLoading } = useQuery({
    queryKey: ['npa-records'],
    queryFn: async () => {
      const { data } = await api.get('/npa', { params: { limit: 50 } });
      return data;
    },
  });

  const detectMutation = useMutation({
    mutationFn: () => api.post('/npa/detect'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['npa-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['npa-records'] });
    },
  });

  const npaList: NpaRecord[] = records?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">NPA Monitoring</h2>
          <p className="text-muted-foreground">Track non-performing assets and recovery status</p>
        </div>
        <Button onClick={() => detectMutation.mutate()} disabled={detectMutation.isPending}>
          <RefreshCw className={`h-4 w-4 ${detectMutation.isPending ? 'animate-spin' : ''}`} />
          Run NPA Detection
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Active NPAs" value={dashboard?.activeNpa ?? 0} icon={AlertTriangle} />
        <MetricCard title="Total Active Loans" value={dashboard?.totalLoans ?? 0} icon={HandCoins} />
        <MetricCard title="Overdue Installments" value={dashboard?.overdueInstallments ?? 0} icon={Clock} />
        <MetricCard title="Recovered This Month" value={dashboard?.recoveredThisMonth ?? 0} icon={CheckCircle} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>NPA Records ({records?.pagination?.total ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Loan #</TableHead>
                  <TableHead>Overdue Amount</TableHead>
                  <TableHead>Overdue Days</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Classified</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {npaList.map((npa) => (
                  <TableRow key={npa.id}>
                    <TableCell className="font-medium">{npa.borrower.fullName}</TableCell>
                    <TableCell className="font-mono text-sm">{npa.loan.loanNumber}</TableCell>
                    <TableCell className="text-red-600 font-medium">{formatCurrency(npa.overdueAmount)}</TableCell>
                    <TableCell>{npa.overdueDays} days</TableCell>
                    <TableCell>
                      <Badge className={getRiskColor(npa.borrower.riskCategory)}>{npa.borrower.riskCategory}</Badge>
                    </TableCell>
                    <TableCell>{formatDate(npa.classifiedAt)}</TableCell>
                    <TableCell>
                      <Badge className="bg-red-100 text-red-800">{npa.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {npaList.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No NPA records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
