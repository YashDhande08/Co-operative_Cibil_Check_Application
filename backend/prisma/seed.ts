import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { encrypt } from '../src/utils/encryption.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('Admin@123', 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@ccip.platform' },
    update: {},
    create: {
      email: 'admin@ccip.platform',
      passwordHash,
      firstName: 'Platform',
      lastName: 'Admin',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    },
  });

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-society' },
    update: {},
    create: {
      name: 'Demo Cooperative Credit Society',
      slug: 'demo-society',
      type: 'COOPERATIVE_CREDIT_SOCIETY',
      status: 'ACTIVE',
      registrationNo: 'MCS/DEMO/2024/001',
      address: '123 MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      phone: '+91-9876543210',
      email: 'contact@demo-society.coop',
      subscriptions: {
        create: {
          plan: 'PROFESSIONAL',
          status: 'ACTIVE',
          maxUsers: 50,
          maxLoans: 5000,
          price: 25000,
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      },
    },
  });

  const instAdmin = await prisma.user.upsert({
    where: { email: 'admin@demo-society.coop' },
    update: {},
    create: {
      email: 'admin@demo-society.coop',
      passwordHash,
      firstName: 'Rajesh',
      lastName: 'Sharma',
      role: 'INSTITUTION_ADMIN',
      tenantId: tenant.id,
      status: 'ACTIVE',
    },
  });

  const loanOfficer = await prisma.user.upsert({
    where: { email: 'officer@demo-society.coop' },
    update: {},
    create: {
      email: 'officer@demo-society.coop',
      passwordHash: await bcrypt.hash('Officer@123', 12),
      firstName: 'Priya',
      lastName: 'Patel',
      role: 'LOAN_OFFICER',
      tenantId: tenant.id,
      status: 'ACTIVE',
    },
  });

  const recoveryOfficer = await prisma.user.upsert({
    where: { email: 'recovery@demo-society.coop' },
    update: {},
    create: {
      email: 'recovery@demo-society.coop',
      passwordHash: await bcrypt.hash('Recovery@123', 12),
      firstName: 'Amit',
      lastName: 'Desai',
      role: 'RECOVERY_OFFICER',
      tenantId: tenant.id,
      status: 'ACTIVE',
    },
  });

  const borrowers = await Promise.all([
    prisma.borrower.upsert({
      where: { aadhaarEncrypted: encrypt('123456789012') },
      update: {},
      create: {
        fullName: 'Vikram Singh',
        aadhaarEncrypted: encrypt('123456789012'),
        panEncrypted: encrypt('ABCDE1234F'),
        mobile: '9876500001',
        email: 'vikram@email.com',
        address: '45 Andheri West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400058',
        riskScore: 15,
        riskCategory: 'LOW',
      },
    }),
    prisma.borrower.upsert({
      where: { aadhaarEncrypted: encrypt('234567890123') },
      update: {},
      create: {
        fullName: 'Sunita Reddy',
        aadhaarEncrypted: encrypt('234567890123'),
        panEncrypted: encrypt('FGHIJ5678K'),
        mobile: '9876500002',
        email: 'sunita@email.com',
        address: '78 Baner Road',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411045',
        riskScore: 55,
        riskCategory: 'HIGH',
      },
    }),
    prisma.borrower.upsert({
      where: { aadhaarEncrypted: encrypt('345678901234') },
      update: {},
      create: {
        fullName: 'Ramesh Kumar',
        aadhaarEncrypted: encrypt('345678901234'),
        panEncrypted: encrypt('KLMNO9012P'),
        mobile: '9876500003',
        address: '12 Civil Lines',
        city: 'Nagpur',
        state: 'Maharashtra',
        pincode: '440001',
        riskScore: 80,
        riskCategory: 'CRITICAL',
        isBlacklisted: true,
      },
    }),
  ]);

  const loan1 = await prisma.loan.create({
    data: {
      tenantId: tenant.id,
      borrowerId: borrowers[0].id,
      createdById: loanOfficer.id,
      loanNumber: 'LNDEMO001',
      loanType: 'PERSONAL',
      amount: 500000,
      interestRate: 12,
      tenureMonths: 24,
      emiAmount: 23537,
      status: 'ACTIVE',
      outstandingAmount: 350000,
      disbursementDate: new Date('2024-06-01'),
      maturityDate: new Date('2026-06-01'),
      purpose: 'Home renovation',
    },
  });

  const loan2 = await prisma.loan.create({
    data: {
      tenantId: tenant.id,
      borrowerId: borrowers[1].id,
      createdById: loanOfficer.id,
      loanNumber: 'LNDEMO002',
      loanType: 'BUSINESS',
      amount: 1000000,
      interestRate: 14,
      tenureMonths: 36,
      emiAmount: 34183,
      status: 'DEFAULTED',
      outstandingAmount: 750000,
      disbursementDate: new Date('2023-01-15'),
      maturityDate: new Date('2026-01-15'),
      purpose: 'Business expansion',
    },
  });

  await prisma.npaRecord.create({
    data: {
      tenantId: tenant.id,
      borrowerId: borrowers[1].id,
      loanId: loan2.id,
      status: 'ACTIVE',
      overdueAmount: 750000,
      overdueDays: 120,
      notes: 'Borrower defaulted on 3 consecutive EMIs',
    },
  });

  await prisma.legalCase.create({
    data: {
      tenantId: tenant.id,
      borrowerId: borrowers[2].id,
      loanId: loan2.id,
      createdById: recoveryOfficer.id,
      caseNumber: 'LCDEMO001',
      caseType: 'NI_ACT_138',
      status: 'HEARING',
      courtName: 'District Court, Nagpur',
      filingDate: new Date('2024-03-01'),
      claimAmount: 750000,
      description: 'Cheque bounce case under NI Act Section 138',
      nextHearingDate: new Date('2025-07-15'),
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: instAdmin.id,
        type: 'NPA_ALERT',
        title: 'New NPA Detected',
        message: 'Loan LNDEMO002 for Sunita Reddy has been classified as NPA',
      },
      {
        userId: recoveryOfficer.id,
        type: 'LEGAL_UPDATE',
        title: 'Hearing Scheduled',
        message: 'NI Act case LCDEMO001 hearing on July 15, 2025',
      },
      {
        userId: loanOfficer.id,
        type: 'BORROWER_MATCH',
        title: 'Duplicate Borrower Alert',
        message: 'Potential duplicate detected for mobile 9876500001',
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: superAdmin.id,
      action: 'CREATE',
      entity: 'system',
      description: 'Database seeded with demo data',
    },
  });

  console.log('Seed completed successfully');
  console.log('Demo credentials:');
  console.log('  Super Admin: admin@ccip.platform / Admin@123');
  console.log('  Institution Admin: admin@demo-society.coop / Admin@123');
  console.log('  Loan Officer: officer@demo-society.coop / Officer@123');
  console.log('  Recovery Officer: recovery@demo-society.coop / Recovery@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
