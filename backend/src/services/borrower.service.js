const AppError = require('../utils/AppError');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

class BorrowerService {
  constructor(borrowerRepository, loanRepository) {
    this.borrowerRepository = borrowerRepository;
    this.loanRepository = loanRepository;
  }

  async create(userId, data) {
    return this.borrowerRepository.create(userId, data);
  }

  async list(userId, query) {
    const pagination = getPagination(query.page, query.limit);
    const result = await this.borrowerRepository.list(userId, {
      ...pagination,
      q: query.q,
    });
    return {
      items: result.items,
      meta: getPaginationMeta(pagination.page, pagination.limit, result.total),
    };
  }

  async get(userId, borrowerId) {
    const borrower = await this.borrowerRepository.findById(userId, borrowerId);
    if (!borrower) {
      throw new AppError(404, 'BORROWER_NOT_FOUND', 'Borrower was not found');
    }
    return borrower;
  }

  async update(userId, borrowerId, data) {
    const borrower = await this.borrowerRepository.update(
      userId,
      borrowerId,
      data,
    );
    if (!borrower) {
      throw new AppError(404, 'BORROWER_NOT_FOUND', 'Borrower was not found');
    }
    return borrower;
  }

  async delete(userId, borrowerId) {
    const borrower = await this.borrowerRepository.findById(userId, borrowerId);
    if (!borrower) {
      throw new AppError(404, 'BORROWER_NOT_FOUND', 'Borrower was not found');
    }
    const activeLoans = await this.loanRepository.countActiveByBorrower(
      userId,
      borrowerId,
    );
    if (activeLoans > 0) {
      throw new AppError(
        409,
        'BORROWER_HAS_ACTIVE_LOANS',
        'Borrower cannot be deleted while active loans exist',
      );
    }
    await this.borrowerRepository.delete(userId, borrowerId);
    return { message: 'Borrower deleted successfully' };
  }
}

module.exports = BorrowerService;
