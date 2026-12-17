class DashboardService {
  constructor(loanRepository) {
    this.loanRepository = loanRepository;
  }

  async getSummary(userId, now = new Date()) {
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const sevenDaysFromToday = new Date(startOfToday);
    sevenDaysFromToday.setDate(sevenDaysFromToday.getDate() + 8);
    sevenDaysFromToday.setMilliseconds(-1);

    const [counts, dueSoon] = await Promise.all([
      this.loanRepository.getDashboardCounts(userId, startOfToday),
      this.loanRepository.listDueSoon(
        userId,
        startOfToday,
        sevenDaysFromToday,
      ),
    ]);

    return { ...counts, dueSoon };
  }
}

module.exports = DashboardService;
