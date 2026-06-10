import { prisma } from '../lib/prisma.js';

const NPA_THRESHOLD_DAYS = 90;

export async function detectAndCreateNpaRecords(tenantId?: string) {
  const overdueInstallments = await prisma.loanInstallment.findMany({
    where: {
      status: { in: ['OVERDUE', 'PENDING'] },
      dueDate: { lt: new Date(Date.now() - NPA_THRESHOLD_DAYS * 24 * 60 * 60 * 1000) },
      loan: {
        status: { in: ['ACTIVE', 'DISBURSED'] },
        ...(tenantId ? { tenantId } : {}),
      },
    },
    include: {
      loan: { include: { borrower: true } },
    },
  });

  const created = [];

  for (const installment of overdueInstallments) {
    const existing = await prisma.npaRecord.findFirst({
      where: { loanId: installment.loanId, status: 'ACTIVE' },
    });

    if (existing) continue;

    const overdueDays = Math.floor(
      (Date.now() - installment.dueDate.getTime()) / (24 * 60 * 60 * 1000)
    );

    const npa = await prisma.npaRecord.create({
      data: {
        tenantId: installment.loan.tenantId,
        borrowerId: installment.loan.borrowerId,
        loanId: installment.loanId,
        overdueAmount: installment.loan.outstandingAmount,
        overdueDays,
        notes: `Auto-classified NPA: installment #${installment.installmentNo} overdue ${overdueDays} days`,
      },
    });

    await prisma.loan.update({
      where: { id: installment.loanId },
      data: { status: 'DEFAULTED' },
    });

    created.push(npa);
  }

  return created;
}

export async function markOverdueInstallments() {
  const result = await prisma.loanInstallment.updateMany({
    where: {
      status: 'PENDING',
      dueDate: { lt: new Date() },
    },
    data: { status: 'OVERDUE' },
  });

  return result.count;
}
