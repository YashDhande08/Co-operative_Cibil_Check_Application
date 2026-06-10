import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, formatDate, getStatusColor } from '@/lib/utils';
import type { LegalCase } from '@/types';

const CASE_TYPE_LABELS: Record<string, string> = {
  MCS_ACT_101: 'MCS Act §101',
  MCS_ACT_91: 'MCS Act §91',
  NI_ACT_138: 'NI Act §138',
  ARBITRATION: 'Arbitration',
  SUMMARY_SUIT: 'Summary Suit',
  OTHER_COURT: 'Other Court',
};

export function LegalPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['legal-cases'],
    queryFn: async () => {
      const { data } = await api.get('/legal-cases', { params: { limit: 50 } });
      return data;
    },
  });

  const cases: LegalCase[] = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Legal Recovery</h2>
        <p className="text-muted-foreground">Track legal proceedings and recovery cases</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Legal Cases ({data?.pagination?.total ?? 0})</CardTitle>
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
                  <TableHead>Case #</TableHead>
                  <TableHead>Borrower</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Court</TableHead>
                  <TableHead>Claim Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Next Hearing</TableHead>
                  <TableHead>Filed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cases.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-sm">{c.caseNumber}</TableCell>
                    <TableCell className="font-medium">{c.borrower.fullName}</TableCell>
                    <TableCell>{CASE_TYPE_LABELS[c.caseType] ?? c.caseType}</TableCell>
                    <TableCell>{c.courtName ?? '—'}</TableCell>
                    <TableCell>{formatCurrency(c.claimAmount)}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(c.status)}>{c.status}</Badge>
                    </TableCell>
                    <TableCell>{c.nextHearingDate ? formatDate(c.nextHearingDate) : '—'}</TableCell>
                    <TableCell>{formatDate(c.filingDate)}</TableCell>
                  </TableRow>
                ))}
                {cases.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      No legal cases found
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
