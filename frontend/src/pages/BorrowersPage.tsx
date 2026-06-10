import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getRiskColor, formatDate } from '@/lib/utils';
import { Search, ShieldAlert } from 'lucide-react';
import type { Borrower } from '@/types';

export function BorrowersPage() {
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['borrowers', search],
    queryFn: async () => {
      const { data } = await api.get('/borrowers', { params: { search, limit: 50 } });
      return data;
    },
  });

  const borrowers: Borrower[] = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Borrowers</h2>
          <p className="text-muted-foreground">Cross-institution borrower intelligence</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name, mobile, or email..."
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Borrowers ({data?.pagination?.total ?? 0})</CardTitle>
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
                  <TableHead>Mobile</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Risk Score</TableHead>
                  <TableHead>Risk Category</TableHead>
                  <TableHead>Loans</TableHead>
                  <TableHead>Registered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {borrowers.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {b.isBlacklisted && <ShieldAlert className="h-4 w-4 text-red-500" />}
                        {b.fullName}
                      </div>
                    </TableCell>
                    <TableCell>{b.mobile}</TableCell>
                    <TableCell>{[b.city, b.state].filter(Boolean).join(', ') || '—'}</TableCell>
                    <TableCell>{b.riskScore}</TableCell>
                    <TableCell>
                      <Badge className={getRiskColor(b.riskCategory)}>{b.riskCategory}</Badge>
                    </TableCell>
                    <TableCell>{b._count?.loans ?? 0}</TableCell>
                    <TableCell>{formatDate(b.createdAt)}</TableCell>
                  </TableRow>
                ))}
                {borrowers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No borrowers found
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
