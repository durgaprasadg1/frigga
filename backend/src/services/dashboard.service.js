const { startOfUtcDay, addUtcDays } = require('../utils');

const DUE_SOON_DAYS = 7;

class DashboardService {
  constructor(loanRepository) {
    this.loanRepository = loanRepository;
  }

  async getSummary(userId, now = new Date()) {
    const startOfToday = startOfUtcDay(now);
    // Inclusive window: from the start of today to the end of the 7th day ahead.
    const endOfWindow = new Date(
      addUtcDays(startOfToday, DUE_SOON_DAYS + 1).getTime() - 1,
    );

    const [counts, dueSoon] = await Promise.all([
      this.loanRepository.getDashboardCounts(userId, startOfToday),
      this.loanRepository.listDueSoon(userId, startOfToday, endOfWindow),
    ]);

    return { ...counts, dueSoon };
  }
}

module.exports = DashboardService;
