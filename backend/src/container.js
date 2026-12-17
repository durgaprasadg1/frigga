const UserRepository = require('./repositories/user.repository');
const BorrowerRepository = require('./repositories/borrower.repository');
const LoanRepository = require('./repositories/loan.repository');
const { AuthService } = require('./services/auth.service');
const UserService = require('./services/user.service');
const BorrowerService = require('./services/borrower.service');
const LoanService = require('./services/loan.service');
const DashboardService = require('./services/dashboard.service');

const userRepository = new UserRepository();
const borrowerRepository = new BorrowerRepository();
const loanRepository = new LoanRepository();

module.exports = {
  authService: new AuthService(userRepository),
  userService: new UserService(userRepository),
  borrowerService: new BorrowerService(borrowerRepository, loanRepository),
  loanService: new LoanService(loanRepository, borrowerRepository),
  dashboardService: new DashboardService(loanRepository),
};
