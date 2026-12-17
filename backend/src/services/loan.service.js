const AppError = require('../utils/AppError');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

class LoanService {
  constructor(loanRepository, borrowerRepository) {
    this.loanRepository = loanRepository;
    this.borrowerRepository = borrowerRepository;
  }

  async assertBorrowerOwned(userId, borrowerId) {
    const borrower = await this.borrowerRepository.findById(userId, borrowerId);
    if (!borrower) {
      throw new AppError(404, 'BORROWER_NOT_FOUND', 'Borrower was not found');
    }
  }

  assertDateRange(lentOn, dueOn) {
    if (new Date(dueOn) < new Date(lentOn)) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'Due date must be on or after the lent date',
      );
    }
  }

  async create(userId, data) {
    await this.assertBorrowerOwned(userId, data.borrowerId);
    this.assertDateRange(data.lentOn, data.dueOn);
    return this.loanRepository.create(userId, data);
  }

  async list(userId, query) {
    const pagination = getPagination(query.page, query.limit);
    const result = await this.loanRepository.list(userId, {
      ...pagination,
      q: query.q,
      status: query.status,
      borrowerId: query.borrowerId,
    });
    return {
      items: result.items,
      meta: getPaginationMeta(pagination.page, pagination.limit, result.total),
    };
  }

  async get(userId, loanId) {
    const loan = await this.loanRepository.findById(userId, loanId);
    if (!loan) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan was not found');
    }
    return loan;
  }

  async update(userId, loanId, data) {
    const loan = await this.loanRepository.findById(userId, loanId);
    if (!loan) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan was not found');
    }
    if (loan.status !== 'ACTIVE') {
      throw new AppError(
        409,
        'LOAN_ALREADY_RETURNED',
        'Returned loans cannot be updated',
      );
    }

    if (data.borrowerId) {
      await this.assertBorrowerOwned(userId, data.borrowerId);
    }
    this.assertDateRange(data.lentOn || loan.lentOn, data.dueOn || loan.dueOn);

    const updated = await this.loanRepository.update(userId, loanId, data);
    if (!updated) {
      // Deleted or returned by a concurrent request after the read above.
      throw new AppError(
        409,
        'LOAN_CHANGED',
        'Loan was modified by another request',
      );
    }
    return updated;
  }

  async markReturned(userId, loanId) {
    const loan = await this.loanRepository.markReturned(userId, loanId);
    if (loan) {
      return loan;
    }
    const existing = await this.loanRepository.findById(userId, loanId);
    if (!existing) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan was not found');
    }
    throw new AppError(
      409,
      'LOAN_ALREADY_RETURNED',
      'Loan has already been returned',
    );
  }

  async delete(userId, loanId) {
    const loan = await this.loanRepository.delete(userId, loanId);
    if (!loan) {
      throw new AppError(404, 'LOAN_NOT_FOUND', 'Loan was not found');
    }
    return { message: 'Loan deleted successfully' };
  }
}

module.exports = LoanService;
