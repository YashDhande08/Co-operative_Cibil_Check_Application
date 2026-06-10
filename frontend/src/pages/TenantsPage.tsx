import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, getStatusColor } from '@/lib/utils';
import type { Tenant } from '@/types';

const TYPE_LABELS: Record<string, string> = {
  COOPERATIVE_CREDIT_SOCIETY: 'Credit Society',
  MULTI_STATE_COOPERATIVE: 'Multi-State Coop',
  CHIT_FUND: 'Chit Fund',
  MONEY_LENDER: 'Money Lender',
};

export function TenantsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['tenants'],
    queryFn: async () => {
      const { data } = await api.get('/tenants', { params: { limit: 50 } });
      return data;
    },
  });

  const tenants: Tenant[] = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Institutions</h2>
        <p className="text-muted-foreground">Manage registered financial institutions</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Institutions ({data?.pagination?.total ?? 0})</CardTitle>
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
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>Loans</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell>{TYPE_LABELS[t.type] ?? t.type}</TableCell>
                    <TableCell>{[t.city, t.state].filter(Boolean).join(', ') || '—'}</TableCell>
                    <TableCell>{t._count?.users ?? 0}</TableCell>
                    <TableCell>{t._count?.loans ?? 0}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(t.status)}>{t.status}</Badge>
                    </TableCell>
                    <TableCell>{formatDate(t.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
