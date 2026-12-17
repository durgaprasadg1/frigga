const {
  getPagination,
  getPaginationMeta,
} = require('../../src/utils/pagination');
const escapeRegex = require('../../src/utils/escapeRegex');
const { getLoanFilter } = require('../../src/repositories/loan.repository');
const LoanService = require('../../src/services/loan.service');
const BorrowerService = require('../../src/services/borrower.service');
const DashboardService = require('../../src/services/dashboard.service');

describe('pagination and search utilities', () => {
  test('applies defaults, computes offsets, and returns page metadata', () => {
    expect(getPagination()).toEqual({ page: 1, limit: 10, skip: 0 });
    expect(getPagination('3', '10')).toEqual({ page: 3, limit: 10, skip: 20 });
    expect(getPaginationMeta(3, 10, 25)).toEqual({
      page: 3,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
    expect(() => getPagination(1, 51)).toThrow(RangeError);
    expect(() => getPagination(Number.MAX_SAFE_INTEGER + 1, 10)).toThrow(RangeError);
  });

  test('escapes regex metacharacters in user search strings', () => {
    const expression = new RegExp(escapeRegex('book.*(one)'), 'i');
    expect(expression.test('book.*(one)')).toBe(true);
    expect(expression.test('bookZZZone')).toBe(false);
  });
});

describe('loan repository status filters', () => {
  test('translates overdue into active loans due before local start of today', () => {
    const now = new Date('2026-03-19T15:45:00');
    const filter = getLoanFilter('owner-id', { status: 'OVERDUE' }, now);

    expect(filter).toMatchObject({
      userId: 'owner-id',
      status: 'ACTIVE',
    });
    expect(filter.dueOn.$lt.getHours()).toBe(0);
    expect(filter.dueOn.$lt.getMinutes()).toBe(0);
  });
});

describe('domain service rules', () => {
  test('rejects a loan linked to another user or with an invalid date range', async () => {
    const borrowerRepository = {
      findById: jest.fn().mockResolvedValue(null),
    };
    const loanRepository = { create: jest.fn() };
    const service = new LoanService(loanRepository, borrowerRepository);

    await expect(
      service.create('owner-id', {
        borrowerId: 'foreign-borrower',
        lentOn: new Date('2026-01-03'),
        dueOn: new Date('2026-01-04'),
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'BORROWER_NOT_FOUND' });

    borrowerRepository.findById.mockResolvedValue({ _id: 'borrower-id' });
    await expect(
      service.create('owner-id', {
        borrowerId: 'borrower-id',
        lentOn: new Date('2026-01-05'),
        dueOn: new Date('2026-01-04'),
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_DATE_RANGE' });
    expect(loanRepository.create).not.toHaveBeenCalled();
  });

  test('returns a conflict when an active-loan borrower is deleted', async () => {
    const borrowerRepository = {
      findById: jest.fn().mockResolvedValue({ _id: 'borrower-id' }),
      delete: jest.fn(),
    };
    const loanRepository = {
      countActiveByBorrower: jest.fn().mockResolvedValue(1),
    };
    const service = new BorrowerService(borrowerRepository, loanRepository);

    await expect(service.delete('owner-id', 'borrower-id')).rejects.toMatchObject({
      statusCode: 409,
      code: 'BORROWER_HAS_ACTIVE_LOANS',
    });
    expect(borrowerRepository.delete).not.toHaveBeenCalled();
  });

  test('rejects a second return and does not expose another user loan', async () => {
    const loanRepository = {
      markReturned: jest.fn().mockResolvedValue(null),
      findById: jest.fn().mockResolvedValueOnce({ _id: 'loan-id', status: 'RETURNED' })
        .mockResolvedValueOnce(null),
    };
    const service = new LoanService(loanRepository, {});

    await expect(service.markReturned('owner-id', 'loan-id')).rejects.toMatchObject({
      statusCode: 409,
      code: 'LOAN_ALREADY_RETURNED',
    });
    await expect(service.markReturned('other-user', 'loan-id')).rejects.toMatchObject({
      statusCode: 404,
      code: 'LOAN_NOT_FOUND',
    });
  });

  test('returns scoped dashboard counts and the due-soon window', async () => {
    const loanRepository = {
      getDashboardCounts: jest.fn().mockResolvedValue({
        active: 3,
        overdue: 1,
        returned: 2,
      }),
      listDueSoon: jest.fn().mockResolvedValue([]),
    };
    const service = new DashboardService(loanRepository);
    const now = new Date('2026-03-19T15:45:00');

    await expect(service.getSummary('owner-id', now)).resolves.toMatchObject({
      active: 3,
      overdue: 1,
      returned: 2,
      dueSoon: [],
    });
    const [userId, startOfToday, sevenDaysFromToday] =
      loanRepository.listDueSoon.mock.calls[0];
    expect(userId).toBe('owner-id');
    expect(startOfToday.getHours()).toBe(0);
    expect(sevenDaysFromToday.getDate()).toBe(26);
  });
});
