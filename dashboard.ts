import Chart from 'chart.js/auto';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { BookService } from '../../services/book.service';
import { BorrowService } from '../../services/borrow.service';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';
import { PurchaseService } from '../../services/purchase.service';
import { WalletService } from '../../services/wallet.service';
import {
  BorrowRecord,
  CartItem,
  LibraryBook,
  PurchaseRecord,
  WalletTransaction
} from '../../models/library.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})

export class Dashboard implements OnInit {

  categories = [
    'Programming', 'Science', 'Mathematics', 'Engineering',
    'Technology', 'History', 'Fiction', 'Education',
    'Cybersecurity', 'Artificial Intelligence', 'Networking',
    'Database', 'Web Development', 'Mobile Development',
    'Business', 'Research', 'Thesis', 'Capstone', 'Literature'
  ];

  users: any[] = [
    { fullName: 'Juan Dela Cruz', role: 'Student', studentId: '2026-0001', sex: 'Male', city: 'Bukidnon', profileImage: '' },
    { fullName: 'Maria Santos', role: 'Student', studentId: '2026-0002', sex: 'Female', city: 'Cagayan de Oro', profileImage: '' },
    { fullName: 'Kevin Reyes', role: 'Student', studentId: '2026-0003', sex: 'Male', city: 'Valencia', profileImage: '' }
  ];

  contactSubject = '';
  contactMessage = '';
  userSearch = '';
  messageSearch = '';
  showAnnouncementForm = false;

  // ========================
  // ANNOUNCEMENTS
  // ========================
  announcements: any[] = JSON.parse(localStorage.getItem('announcements') || '[]');
  announcementTitle = '';
  announcementMessage = '';
  announcementCategory = 'General';
  announcementPinned = false;

  announcementFilter = 'All';
  readAnnouncementIds: string[] = JSON.parse(localStorage.getItem('readAnnouncementIds') || '[]');

  editingAnnouncement: any = null;
  showEditAnnouncementModal = false;
  editAnnouncementTitle = '';
  editAnnouncementMessage = '';
  editAnnouncementCategory = 'General';
  editAnnouncementPinned = false;

  get filteredAnnouncements() {
    let list = [...this.announcements];
    list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    if (this.announcementFilter === 'All') return list;
    return list.filter(a =>
      (a.category || '').toLowerCase() === this.announcementFilter.toLowerCase()
    );
  }

  get unreadAnnouncementCount() {
    return this.announcements.filter(a => !this.readAnnouncementIds.includes(String(a.id))).length;
  }

  markAnnouncementRead(ann: any) {
    const id = String(ann.id);
    if (!this.readAnnouncementIds.includes(id)) {
      this.readAnnouncementIds.push(id);
      localStorage.setItem('readAnnouncementIds', JSON.stringify(this.readAnnouncementIds));
    }
  }

  setAnnouncementFilter(filter: string) {
    this.announcementFilter = filter;
  }

  publishAnnouncement() {
    if (!this.announcementTitle.trim() || !this.announcementMessage.trim()) {
      alert('Please fill in the title and message.');
      return;
    }
    const ann = {
      id: Date.now(),
      title: this.announcementTitle.trim(),
      message: this.announcementMessage.trim(),
      category: this.announcementCategory,
      pinned: this.announcementPinned,
      author: this.currentUser?.fullName || 'Admin',
      createdAt: new Date().toISOString()
    };
    this.announcements.unshift(ann);
    localStorage.setItem('announcements', JSON.stringify(this.announcements));
    this.logActivity('Published announcement: ' + ann.title);
    this.announcementTitle = '';
    this.announcementMessage = '';
    this.announcementCategory = 'General';
    this.announcementPinned = false;
    this.showAnnouncementForm = false;
    alert('Announcement published successfully!');
  }

  openEditAnnouncement(ann: any) {
    this.editingAnnouncement = ann;
    this.editAnnouncementTitle = ann.title;
    this.editAnnouncementMessage = ann.message;
    this.editAnnouncementCategory = ann.category || 'General';
    this.editAnnouncementPinned = ann.pinned || false;
    this.showEditAnnouncementModal = true;
  }

  saveEditedAnnouncement() {
    if (!this.editAnnouncementTitle.trim() || !this.editAnnouncementMessage.trim()) {
      alert('Title and message are required.');
      return;
    }
    const idx = this.announcements.findIndex(a => a.id === this.editingAnnouncement.id);
    if (idx !== -1) {
      this.announcements[idx] = {
        ...this.announcements[idx],
        title: this.editAnnouncementTitle.trim(),
        message: this.editAnnouncementMessage.trim(),
        category: this.editAnnouncementCategory,
        pinned: this.editAnnouncementPinned,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('announcements', JSON.stringify(this.announcements));
      this.logActivity('Edited announcement: ' + this.editAnnouncementTitle);
    }
    this.closeEditAnnouncement();
    alert('Announcement updated!');
  }

  closeEditAnnouncement() {
    this.showEditAnnouncementModal = false;
    this.editingAnnouncement = null;
  }

  togglePinAnnouncement(ann: any) {
    const idx = this.announcements.findIndex(a => a.id === ann.id);
    if (idx !== -1) {
      this.announcements[idx].pinned = !this.announcements[idx].pinned;
      localStorage.setItem('announcements', JSON.stringify(this.announcements));
    }
  }

  deleteAnnouncement(id: number) {
    if (!confirm('Delete this announcement?')) return;
    this.announcements = this.announcements.filter(a => a.id !== id);
    localStorage.setItem('announcements', JSON.stringify(this.announcements));
    this.logActivity('Deleted an announcement');
  }

  getAnnouncementAge(ann: any): string {
    const created = new Date(ann.createdAt);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return diffMin + ' min ago';
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return diffH + 'h ago';
    const diffD = Math.floor(diffH / 24);
    if (diffD === 1) return 'Yesterday';
    return diffD + ' days ago';
  }

  getCategoryClass(cat: string): string {
    const map: any = {
      'Important': 'tag-important',
      'Event': 'tag-event',
      'Reminder': 'tag-reminder',
      'Emergency': 'tag-emergency',
      'General': 'tag-general'
    };
    return map[cat] || 'tag-general';
  }

  // ========================
  // ADMIN SETTINGS
  // ========================
  borrowLimit: number = Number(localStorage.getItem('borrowLimit') || '5');
  finePerDay: number = Number(localStorage.getItem('finePerDay') || '10');
  borrowDuration: number = Number(localStorage.getItem('borrowDuration') || '7');
  autoLogoutDuration: string = localStorage.getItem('autoLogoutDuration') || '30 Minutes';
  settingsSaved = false;

  saveAdminSettings() {
    localStorage.setItem('borrowLimit', String(this.borrowLimit));
    localStorage.setItem('finePerDay', String(this.finePerDay));
    localStorage.setItem('borrowDuration', String(this.borrowDuration));
    localStorage.setItem('autoLogoutDuration', this.autoLogoutDuration);
    this.logActivity('Updated admin settings');
    this.settingsSaved = true;
    setTimeout(() => { this.settingsSaved = false; }, 3000);
  }

  // ========================
  // STUDENT SETTINGS
  // ========================
  preferredCategory: string = localStorage.getItem('preferredCategory') || 'Programming';
  readingGoal: number = Number(localStorage.getItem('readingGoal') || '3');
  borrowReminders: boolean = localStorage.getItem('borrowReminders') !== 'false';
  libraryEventsNotif: boolean = localStorage.getItem('libraryEventsNotif') !== 'false';
  studentSettingsSaved = false;

  saveStudentSettings() {
    localStorage.setItem('preferredCategory', this.preferredCategory);
    localStorage.setItem('readingGoal', String(this.readingGoal));
    localStorage.setItem('borrowReminders', String(this.borrowReminders));
    localStorage.setItem('libraryEventsNotif', String(this.libraryEventsNotif));
    this.studentSettingsSaved = true;
    setTimeout(() => { this.studentSettingsSaved = false; }, 3000);
  }

  // ========================
  // ACTIVITY LOG
  // ========================
  activityLog: { text: string; time: string }[] = JSON.parse(localStorage.getItem('activityLog') || '[]');
  showActivityLog = false;

  logActivity(text: string) {
    const entry = {
      text,
      time: new Date().toLocaleString('en-PH', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })
    };
    this.activityLog.unshift(entry);
    if (this.activityLog.length > 20) this.activityLog = this.activityLog.slice(0, 20);
    localStorage.setItem('activityLog', JSON.stringify(this.activityLog));
  }

  clearActivityLog() {
    this.activityLog = [];
    localStorage.removeItem('activityLog');
  }

  // ========================
  // MESSAGING
  // ========================
  showBorrowModal = false;
  onlineUsers = ['Juan Dela Cruz', 'Maria Santos'];
  userMessages: any = {};
  chatUsers: any[] = [];
  activeChatUser: any = null;
  chatSearch = '';
  allMessages: any = {};
  messageText = '';
  borrowSearch = '';
  borrowStatusFilter = 'All';
  borrowStatusFilters = ['All', 'Active', 'Due Soon', 'Overdue', 'Returned'];
  totalFines = 0;
  overdueCount = 0;

  conversations = [
    { id: 1, name: 'Library Support', role: 'Support Team', avatar: 'https://cdn-icons-png.flaticon.com/512/4712/4712109.png', unread: 2, online: true },
    { id: 2, name: 'Admin Office', role: 'Administrator', avatar: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png', unread: 0, online: false }
  ];
  selectedConversation = this.conversations[0];
  notifications = ['📚 New books added', '⏰ Borrow due tomorrow', '📢 New announcement posted'];
  quickReplies = ['Hello!', 'Thank you!', 'Can I borrow this book?', 'I need assistance.'];
  ticketTitle = '';
  ticketMessage = '';
  tickets: any[] = [];
  selectedFileName = '';
  messages: any[] = [];
  newMessage = '';

  // ========================
  // DELETE MESSAGE FEATURE
  // ========================
  deleteMessage(index: number) {
    if (!confirm('Delete this message?')) return;
    this.messages.splice(index, 1);
    if (this.activeChatUser) {
      const currentUsername = this.currentUser?.username || this.currentUser?.fullName;
      const targetUsername = this.activeChatUser?.username || this.activeChatUser?.fullName;
      const roomId = [currentUsername, targetUsername].sort().join('_');
      localStorage.setItem('messages_' + roomId, JSON.stringify(this.messages));
    }
  }

  clearChat() {
    if (!this.activeChatUser) return;
    if (!confirm('Clear all messages in this chat?')) return;
    const currentUsername = this.currentUser?.username || this.currentUser?.fullName;
    const targetUsername = this.activeChatUser?.username || this.activeChatUser?.fullName;
    const roomId = [currentUsername, targetUsername].sort().join('_');
    localStorage.removeItem('messages_' + roomId);
    this.messages = [];
  }

  // ========================
  // DELETE USER (admin)
  // ========================
  deleteUser(user: any) {
    if (!confirm('Remove user ' + user.fullName + '? This cannot be undone.')) return;
    this.users = this.users.filter((u: any) => u !== user);
    const storedUsers = JSON.parse(localStorage.getItem('users') || '[]');
    const updated = storedUsers.filter((u: any) => u.fullName !== user.fullName);
    localStorage.setItem('users', JSON.stringify(updated));
    this.logActivity('Removed user: ' + user.fullName);
  }

  // ========================
  // PURCHASE HISTORY DELETE (student)
  // ========================
  deletePurchaseRecord(purchase: any) {
    if (!confirm('Remove this purchase record from history?')) return;
    const userId = this.getCurrentUserId();
    this.purchaseRecords = this.purchaseRecords.filter(p => p !== purchase);
    const allPurchases = JSON.parse(localStorage.getItem('purchases') || '[]');
    const updated = allPurchases.filter((p: any) =>
      !(p.buyerId === userId && p.purchasedAt === purchase.purchasedAt)
    );
    localStorage.setItem('purchases', JSON.stringify(updated));
  }

  // ========================
  // FIND USERS — USER PROFILE MODAL
  // ========================
  showUserProfileModal = false;
  selectedUserProfile: any = null;

  openUserProfile(user: any) {
    this.selectedUserProfile = user;
    this.showUserProfileModal = true;
  }

  closeUserProfile() {
    this.showUserProfileModal = false;
    this.selectedUserProfile = null;
  }

  get totalUsers() { return this.users.length; }

  viewUser(user: any) { this.selectedUser = user; this.showProfileModal = true; }
  messageUser(user: any) { this.activePage = 'messages'; this.newMessage = 'Hello ' + user.fullName + '!'; }
  removeUser(user: any) { this.users = this.users.filter((u: any) => u !== user); }

  get filteredBooks() {
    return this.books.filter(book => {
      const search = (this.catalogSearch || this.searchText || '').toLowerCase();
      const matchSearch =
        (book.title || '').toLowerCase().includes(search) ||
        (book.author || '').toLowerCase().includes(search) ||
        (book.category || '').toLowerCase().includes(search);
      const matchCategory = this.selectedCategory === 'All' || book.category === this.selectedCategory;
      return matchSearch && matchCategory;
    });
  }

  get filteredUsers() {
    return this.users.filter((user: any) => {
      const search = this.userSearch.toLowerCase();
      return (
        (user.fullName || '').toLowerCase().includes(search) ||
        (user.username || '').toLowerCase().includes(search) ||
        (user.studentId || '').toLowerCase().includes(search) ||
        (user.city || '').toLowerCase().includes(search)
      );
    });
  }

  get filteredChatUsers() {
    return this.users.filter((user: any) => {
      const search = this.chatSearch.toLowerCase();
      return (
        (user.fullName || '').toLowerCase().includes(search) ||
        (user.username || '').toLowerCase().includes(search)
      );
    });
  }

  openChat(user: any) {
    this.activePage = 'messages';
    this.activeChatUser = user;
    const currentUsername = this.currentUser?.username || this.currentUser?.fullName;
    const targetUsername = user?.username || user?.fullName;
    const roomId = [currentUsername, targetUsername].sort().join('_');
    const saved = localStorage.getItem('messages_' + roomId);
    this.messages = saved ? JSON.parse(saved) : [];
  }

  get filteredBorrowedBooks() {
    const search = this.borrowSearch.toLowerCase();
    return this.visibleBorrowRecords.filter(b => {
      const matchSearch =
        (b.borrower || '').toLowerCase().includes(search) ||
        (b.bookTitle || '').toLowerCase().includes(search);
      const status = this.getBorrowStatus(b);
      const matchStatus =
        this.borrowStatusFilter === 'All' ||
        status === this.borrowStatusFilter ||
        (this.borrowStatusFilter === 'Active' && status === 'Due Today');
      return matchSearch && matchStatus;
    });
  }

  get activeBorrowedBooks() { return this.borrowedBooks.filter(r => r.status === 'borrowed'); }

  get visibleBorrowedBooks() {
    if (this.isAdmin) return this.activeBorrowedBooks;
    const userId = this.getCurrentUserId();
    return this.activeBorrowedBooks.filter(r => r.borrowerId === userId || r.borrower === this.currentUser?.fullName);
  }

  get visibleBorrowRecords() {
    if (this.isAdmin) return this.borrowedBooks;
    const userId = this.getCurrentUserId();
    return this.borrowedBooks.filter(r => r.borrowerId === userId || r.borrower === this.currentUser?.fullName);
  }

  get activeVisibleBorrowRecords() { return this.visibleBorrowRecords.filter(r => r.status === 'borrowed'); }

  get dueSoonBorrowRecords() {
    return this.activeVisibleBorrowRecords.filter(r => { const d = this.getDaysLeft(r); return d >= 0 && d <= 2; });
  }

  get overdueBorrowRecords() { return this.activeVisibleBorrowRecords.filter(r => this.getDaysLeft(r) < 0); }

  get returnedTodayRecords() {
    const today = new Date().toDateString();
    return this.visibleBorrowRecords.filter(r =>
      r.status === 'returned' && r.returnedAt && new Date(r.returnedAt).toDateString() === today
    );
  }

  get totalCopies() { return this.books.reduce((t, b) => t + (Number(b.totalCopies) || 0), 0); }
  get totalAvailableCopies() { return this.books.reduce((t, b) => t + (Number(b.availableCopies) || 0), 0); }
  get totalBorrowedCopies() { return this.books.reduce((t, b) => t + (Number(b.borrowedCopies) || 0), 0); }
  get totalSoldCopies() { return this.books.reduce((t, b) => t + (Number(b.soldCopies) || 0), 0); }
  get lowStockBooks() { return this.books.filter(b => b.availableCopies > 0 && b.availableCopies <= 2); }

  get cartTotal() { return this.cartBooks.reduce((t, i) => t + Number(i.price) * Number(i.quantity), 0); }
  get cartItemCount() { return this.cartBooks.reduce((t, i) => t + Number(i.quantity), 0); }
  get totalSales() { return this.purchaseRecords.reduce((t, p) => t + p.total, 0); }

  get userPurchaseRecords() {
    const userId = this.getCurrentUserId();
    return this.purchaseRecords.filter(p => p.buyerId === userId);
  }

  get userWalletTransactions() {
    const userId = this.getCurrentUserId();
    return this.walletTransactions.filter(t => t.userId === userId);
  }

  get totalTopUps() {
    return this.walletTransactions.filter(t => t.type === 'top-up').reduce((total, t) => total + t.amount, 0);
  }

  get balanceAfterCheckout() { return this.walletBalance - this.cartTotal; }
  get topUpPreviewBalance() { return this.walletBalance + (Number(this.topUpAmount) || 0); }

  // ========================
  // STATS FOR HOME PAGE
  // ========================
  get availableBookCount() {
    return this.books.filter(b => b.availableCopies > 0).reduce((t, b) => t + b.availableCopies, 0);
  }

  get popularBooks() {
    return [...this.books]
      .sort((a, b) => (b.borrowedCopies || 0) - (a.borrowedCopies || 0))
      .slice(0, 6);
  }

  get newArrivals() {
    return this.books.slice(-4).reverse();
  }

  sidebarOpen = false;
  toggleMenu() { this.sidebarOpen = !this.sidebarOpen; }

  activePage = 'home';
  showModal = false;
  changePage(page: string) {
    this.activePage = page;
    this.sidebarOpen = false;
  }

  searchText = '';
  bookTitle = '';
  bookAuthor = '';
  bookImage = '';
  catalogSearch = '';

  showReadModal = false;
  selectedReadBook: any = null;
  readingProgress = 0;
  darkReaderMode = false;

  books: LibraryBook[] = [];

  borrowedBooks: BorrowRecord[] = [];
  cartBooks: CartItem[] = [];
  purchaseRecords: PurchaseRecord[] = [];
  walletBalance = 0;
  walletTransactions: WalletTransaction[] = [];
  showWalletModal = false;
  topUpAmount: any = '';
  topUpMethod = 'Demo Top-Up';
  walletMethods = ['Demo Top-Up', 'Cash', 'GCash', 'Card'];

  chart: any;
  showLoader = true;
  currentUser: any = null;
  showProfileModal = false;
  selectedUser: any = null;

  defaultMaleAvatar = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
  defaultFemaleAvatar = 'https://cdn-icons-png.flaticon.com/512/6997/6997662.png';
  isAdmin = false;
  borrowerName = '';
  borrowerId = '';
  selectedBook: any = null;

  showAddBookModal = false;
  showBookModal = false;
  selectedBookData: any = null;
  showBorrowDetailModal = false;
  selectedBorrowRecord: BorrowRecord | null = null;
  notifiedBorrowIds: string[] = [];

  selectedCategory = 'All';
  favorites: string[] = [];

  bookDescription = '';
  bookCategory = '';
  bookPrice: any = '';
  bookCopies: any = 1;
  previewImage = '';
  editingBookIndex: number | null = null;

  constructor(
    private bookService: BookService,
    private borrowService: BorrowService,
    private cartService: CartService,
    private purchaseService: PurchaseService,
    private walletService: WalletService,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    this.cartBooks = this.cartService.getCart();
    this.purchaseRecords = this.purchaseService.getPurchases();

    this.currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    this.walletBalance = this.walletService.getBalance(this.currentUser);
    this.walletTransactions = this.walletService.getTransactions();

    if (this.currentUser && !this.currentUser.profileImage) {
      this.currentUser.profileImage = this.currentUser.sex === 'female'
        ? this.defaultFemaleAvatar : this.defaultMaleAvatar;
    }

    this.isAdmin = this.currentUser?.role === 'admin';
    this.users = JSON.parse(localStorage.getItem('users') || '[]');
    this.selectedUser = this.currentUser;

    this.borrowLimit = Number(localStorage.getItem('borrowLimit') || '5');
    this.finePerDay = Number(localStorage.getItem('finePerDay') || '10');
    this.borrowDuration = Number(localStorage.getItem('borrowDuration') || '7');
    this.autoLogoutDuration = localStorage.getItem('autoLogoutDuration') || '30 Minutes';
    this.preferredCategory = localStorage.getItem('preferredCategory') || 'Programming';
    this.readingGoal = Number(localStorage.getItem('readingGoal') || '3');
    this.borrowReminders = localStorage.getItem('borrowReminders') !== 'false';
    this.libraryEventsNotif = localStorage.getItem('libraryEventsNotif') !== 'false';
    this.activityLog = JSON.parse(localStorage.getItem('activityLog') || '[]');
    this.readAnnouncementIds = JSON.parse(localStorage.getItem('readAnnouncementIds') || '[]');

    // Restore theme/accent
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') document.body.classList.add('dark');
    const savedAccent = localStorage.getItem('accent');
    if (savedAccent) document.documentElement.style.setProperty('--accent', savedAccent);

    this.loadBooks();
    this.loadBorrowedBooks();
    this.refreshStats();
    this.createChart();
    setTimeout(() => { this.createBorrowChart(); }, 500);

    this.favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    this.notifiedBorrowIds = JSON.parse(localStorage.getItem('notifiedBorrowIds') || '[]');

    setTimeout(() => {
      this.showLoader = false;
      const loader = document.getElementById('loading-screen');
      if (loader) {
        loader.classList.add('hide-loader');
        setTimeout(() => { loader.remove(); }, 600);
      }
    }, 1500);
  }

  loadBooks() { this.books = this.bookService.getBooks(); }
  loadBorrowedBooks() { this.borrowedBooks = this.borrowService.getBorrowedBooks(); }

  refreshLibraryData() {
    this.loadBooks();
    this.loadBorrowedBooks();
    this.cartBooks = this.cartService.getCart();
    this.purchaseRecords = this.purchaseService.getPurchases();
    this.walletBalance = this.walletService.getBalance(this.currentUser);
    this.walletTransactions = this.walletService.getTransactions();
    this.refreshStats();
  }

  refreshStats() {
    this.overdueCount = this.overdueBorrowRecords.length;
    this.totalFines = this.activeVisibleBorrowRecords.reduce(
      (total, b) => total + this.calculateFine(b.dueDate), 0
    );
  }

  returnBook(recordOrIndex: BorrowRecord | number) {
    const record = typeof recordOrIndex === 'number'
      ? this.filteredBorrowedBooks[recordOrIndex] : recordOrIndex;
    if (!record) return;
    const returned = this.borrowService.returnBook(record.id);
    if (returned) {
      this.refreshLibraryData();
      this.logActivity('Returned book: ' + record.bookTitle);
      alert('Book returned successfully.');
    }
  }

  isOverdue(dueDate: string): boolean { return new Date(dueDate) < new Date(); }

  getDaysLeft(record: BorrowRecord) {
    const due = new Date(record.dueDate);
    const today = new Date();
    due.setHours(23, 59, 59, 999);
    today.setHours(0, 0, 0, 0);
    return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }

  getDaysLabel(record: BorrowRecord) {
    if (record.status === 'returned') return 'Returned';
    const days = this.getDaysLeft(record);
    if (days < 0) return Math.abs(days) + ' day(s) overdue';
    if (days === 0) return 'Due today';
    if (days <= 2) return days + ' day(s) left';
    return days + ' days left';
  }

  getBorrowStatus(record: BorrowRecord) {
    if (record.status === 'returned') return 'Returned';
    const days = this.getDaysLeft(record);
    if (days < 0) return 'Overdue';
    if (days === 0) return 'Due Today';
    if (days <= 2) return 'Due Soon';
    return 'Active';
  }

  getBorrowStatusClass(record: BorrowRecord) {
    const status = this.getBorrowStatus(record);
    return {
      'borrow-status-active': status === 'Active',
      'borrow-status-soon': status === 'Due Soon' || status === 'Due Today',
      'borrow-status-overdue': status === 'Overdue',
      'borrow-status-returned': status === 'Returned'
    };
  }

  getDueProgress(record: BorrowRecord) {
    if (record.status === 'returned') return 100;
    const borrowedAt = new Date(record.borrowedAt).getTime();
    const dueAt = new Date(record.dueDate).getTime();
    const now = Date.now();
    const total = dueAt - borrowedAt;
    if (total <= 0) return 100;
    const progress = ((now - borrowedAt) / total) * 100;
    return Math.min(100, Math.max(8, Math.round(progress)));
  }

  getBorrowBookImage(record: BorrowRecord) {
    return (
      this.books.find(b => b.id === record.bookId)?.image ||
      this.books.find(b => b.title === record.bookTitle)?.image ||
      'https://picsum.photos/300/400?random=99'
    );
  }

  viewBorrowBook(record: BorrowRecord) { this.selectedBorrowRecord = record; this.showBorrowDetailModal = true; }
  closeBorrowDetails() { this.showBorrowDetailModal = false; this.selectedBorrowRecord = null; }

  openBorrowBookPreview(record: BorrowRecord | null) {
    if (!record) return;
    const book = this.books.find(b => b.id === record.bookId) || this.books.find(b => b.title === record.bookTitle);
    if (book) { this.closeBorrowDetails(); this.openReadModal(book); }
  }

  messageBorrower(record: BorrowRecord) {
    this.activePage = 'messages';
    this.newMessage = 'Hello ' + record.borrower + ', reminder for "' + record.bookTitle + '".';
  }

  markBorrowerNotified(record: BorrowRecord) {
    if (this.notifiedBorrowIds.includes(record.id)) {
      this.notifiedBorrowIds = this.notifiedBorrowIds.filter(id => id !== record.id);
      localStorage.setItem('notifiedBorrowIds', JSON.stringify(this.notifiedBorrowIds));
      alert('Reminder removed.');
      return;
    }
    this.notifiedBorrowIds.push(record.id);
    localStorage.setItem('notifiedBorrowIds', JSON.stringify(this.notifiedBorrowIds));
    this.newMessage = 'Reminder: ' + record.bookTitle + ' is ' + this.getDaysLabel(record) + '.';
    alert('Reminder noted for ' + record.borrower + '. Record now shows Notified.');
  }

  isBorrowerNotified(record: BorrowRecord) { return this.notifiedBorrowIds.includes(record.id); }

  calculateFine(dueDate: string): number {
    const due = new Date(dueDate);
    const today = new Date();
    const diffDays = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    const perDay = Number(localStorage.getItem('finePerDay') || '10');
    return diffDays > 0 ? diffDays * perDay : 0;
  }

  createChart() {
    this.chart = new Chart('libraryChart', {
      type: 'bar',
      data: {
        labels: ['Total Books', 'Borrowed', 'Available', 'Overdue'],
        datasets: [{
          label: 'Library Statistics',
          data: [this.totalCopies, this.totalBorrowedCopies, this.totalAvailableCopies, this.overdueBorrowRecords.length],
          backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#ef4444'],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  createBorrowChart() {
    new Chart('borrowChart', {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Borrow Activity',
          data: [4, 7, 5, 10, 8, 6, 12],
          tension: 0.4,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59,130,246,0.1)',
          fill: true
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } } }
    });
  }

  addBook() {
    if (!this.bookTitle || !this.bookAuthor || !this.bookCategory || !this.bookDescription || !this.bookPrice || !this.bookCopies) {
      alert('Please complete all fields.');
      return;
    }
    this.bookService.addBook({
      title: this.bookTitle, author: this.bookAuthor, category: this.bookCategory,
      description: this.bookDescription, price: Number(this.bookPrice) || 0,
      image: this.previewImage || 'https://picsum.photos/300/400?random=' + Math.floor(Math.random() * 1000),
      totalCopies: Math.max(1, Number(this.bookCopies) || 1),
      availableCopies: Math.max(1, Number(this.bookCopies) || 1),
      borrowedCopies: 0, soldCopies: 0
    });
    this.refreshLibraryData();
    this.logActivity('Added book: ' + this.bookTitle);
    alert('Book Added Successfully');
    this.resetBookForm();
    this.showAddBookModal = false;
  }

  resetBookForm() {
    this.bookTitle = ''; this.bookAuthor = ''; this.bookPrice = '';
    this.bookCopies = 1; this.bookDescription = ''; this.bookCategory = '';
    this.previewImage = '';
  }

  deleteBook(book: any) {
    if (!confirm('Delete this book?')) return;
    this.bookService.deleteBook(book.id);
    this.refreshLibraryData();
    this.logActivity('Deleted book: ' + book.title);
  }

  editBook(book: any) {
    const index = this.books.indexOf(book);
    this.editingBookIndex = index;
    this.bookTitle = book.title; this.bookAuthor = book.author;
    this.bookPrice = book.price; this.bookCopies = book.totalCopies;
    this.bookCategory = book.category; this.bookDescription = book.description;
    this.previewImage = book.image;
    this.showAddBookModal = true;
  }

  saveEditedBook() {
    if (this.editingBookIndex === null) return;
    const currentBook = this.books[this.editingBookIndex];
    const nextTotalCopies = Math.max(0, Number(this.bookCopies) || 0);
    const copyDifference = nextTotalCopies - currentBook.totalCopies;
    this.bookService.updateBook(currentBook.id, {
      title: this.bookTitle, author: this.bookAuthor, category: this.bookCategory,
      description: this.bookDescription, price: Number(this.bookPrice) || 0,
      image: this.previewImage || currentBook.image, totalCopies: nextTotalCopies,
      availableCopies: Math.max(0, currentBook.availableCopies + copyDifference)
    });
    this.refreshLibraryData();
    this.logActivity('Updated book: ' + this.bookTitle);
    this.showAddBookModal = false;
    this.resetBookForm();
    this.editingBookIndex = null;
    alert('Book updated!');
  }

  openAddBookModal() { this.resetBookForm(); this.editingBookIndex = null; this.showAddBookModal = true; }

  logout() { localStorage.removeItem('currentUser'); window.location.href = '/login'; }

  toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }

  setAccent(color: string) {
    document.documentElement.style.setProperty('--accent', color);
    localStorage.setItem('accent', color);
  }

  setLanguage(lang: string) { alert('Language set to ' + lang + '.'); }
  showFeatureMessage(feature: string) { alert(feature + ' action completed in demo mode.'); }
  scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  resetDemo() { localStorage.clear(); location.reload(); }

  exportAllData() {
    const data = { books: this.books, borrowed: this.borrowedBooks, cart: this.cartBooks, purchases: this.purchaseRecords };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'library-data.json'; a.click();
    window.URL.revokeObjectURL(url);
  }

  closeModal() { const modal = document.getElementById('modal'); if (modal) modal.style.display = 'none'; }

  onProfileImageSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.currentUser.profileImage = reader.result as string;
      localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const index = users.findIndex((u: any) => u.username === this.currentUser.username);
      if (index !== -1) { users[index] = this.currentUser; localStorage.setItem('users', JSON.stringify(users)); }
    };
    reader.readAsDataURL(file);
  }

  openProfile() { this.selectedUser = this.currentUser; this.showProfileModal = true; }
  closeProfileModal() { this.showProfileModal = false; }

  defaultAvatar(gender: string) {
    return gender === 'Female' ? this.defaultFemaleAvatar : this.defaultMaleAvatar;
  }

  saveProfile() {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const index = users.findIndex((u: any) => u.username === this.currentUser.username);
    if (index !== -1) {
      users[index] = this.selectedUser;
      localStorage.setItem('users', JSON.stringify(users));
      localStorage.setItem('currentUser', JSON.stringify(this.selectedUser));
      this.currentUser = this.selectedUser;
      alert('Profile Updated');
    }
  }

  sendMessage() {
    if (!this.newMessage.trim() || !this.activeChatUser) return;
    const currentUsername = this.currentUser?.username || this.currentUser?.fullName;
    const targetUsername = this.activeChatUser?.username || this.activeChatUser?.fullName;
    const roomId = [currentUsername, targetUsername].sort().join('_');
    const savedMessages = JSON.parse(localStorage.getItem('messages_' + roomId) || '[]');
    savedMessages.push({
      text: this.newMessage, sender: currentUsername, receiver: targetUsername,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      id: Date.now()
    });
    localStorage.setItem('messages_' + roomId, JSON.stringify(savedMessages));
    this.messages = savedMessages;
    this.newMessage = '';
  }

  selectConversation(convo: any) { this.selectedConversation = convo; convo.unread = 0; }
  sendQuickReply(text: string) { this.newMessage = text; this.sendMessage(); }

  createTicket() {
    if (!this.ticketTitle || !this.ticketMessage) { alert('Complete fields'); return; }
    this.tickets.push({ title: this.ticketTitle, message: this.ticketMessage, status: 'Pending', date: new Date() });
    this.ticketTitle = ''; this.ticketMessage = '';
    alert('Ticket Submitted');
  }

  onFileSelected(event: any) { const file = event.target.files[0]; if (file) this.selectedFileName = file.name; }

  onBookImageSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { this.previewImage = reader.result as string; };
    reader.readAsDataURL(file);
  }

  toggleFavorite(book: any) {
    const index = this.favorites.indexOf(book.title);
    if (index === -1) this.favorites.push(book.title); else this.favorites.splice(index, 1);
    localStorage.setItem('favorites', JSON.stringify(this.favorites));
  }

  openBookModal(book: any) { this.selectedBookData = book; this.showBookModal = true; }
  closeBookModal() { this.showBookModal = false; }

  sendContactMessage() {
    if (!this.contactSubject || !this.contactMessage) { alert('Please complete the form.'); return; }
    alert('Message sent successfully!');
    this.contactSubject = ''; this.contactMessage = '';
  }

  openSupportChat(name: string) { this.activePage = 'messages'; this.newMessage = 'Replying to ' + name; }

  addToCart(book: any) {
    if (book.availableCopies <= 0) { alert('This book is out of stock.'); return; }
    const existing = this.cartBooks.find(item => item.bookId === book.id);
    if (existing && existing.quantity >= book.availableCopies) { alert('You already added all available copies to cart.'); return; }
    this.cartBooks = this.cartService.addToCart(book);
    alert(book.title + ' added to cart');
  }

  updateCartQuantity(item: CartItem, quantity: any) {
    const book = this.books.find(r => r.id === item.bookId);
    const nextQuantity = Math.max(1, Number(quantity) || 1);
    if (book && nextQuantity > book.availableCopies) {
      alert('Only ' + book.availableCopies + ' copies available.');
      this.cartBooks = this.cartService.updateQuantity(item.bookId, book.availableCopies);
      return;
    }
    this.cartBooks = this.cartService.updateQuantity(item.bookId, nextQuantity);
  }

  removeFromCart(item: CartItem) { this.cartBooks = this.cartService.removeFromCart(item.bookId); }

  checkoutCart() {
    if (this.cartBooks.length === 0) { alert('Your cart is empty.'); return; }
    if (this.walletBalance < this.cartTotal) { alert('Insufficient wallet balance.'); this.openWalletModal(); return; }
    const result = this.purchaseService.checkout(this.cartBooks, this.currentUser);
    if (!result.ok) { alert(result.message); return; }
    const payment = this.walletService.spend(this.currentUser, this.cartTotal, 'Book purchase');
    if (!payment.ok) { alert(payment.message); return; }
    this.cartService.clearCart();
    this.refreshLibraryData();
    alert('Purchase successful. Total: ₱' + this.cartTotal);
  }

  openWalletModal() { this.topUpAmount = ''; this.topUpMethod = 'Demo Top-Up'; this.showWalletModal = true; }
  closeWalletModal() { this.showWalletModal = false; }

  addWalletMoney() {
    const result = this.walletService.addMoney(this.currentUser, Number(this.topUpAmount), this.topUpMethod);
    if (!result.ok) { alert(result.message); return; }
    this.refreshLibraryData();
    this.closeWalletModal();
    alert(result.message);
  }

  getStockLabel(book: LibraryBook) {
    if (book.availableCopies <= 0) return 'Out of Stock';
    if (book.availableCopies <= 2) return 'Low Stock';
    return 'Available';
  }

  getStockClass(book: LibraryBook) {
    if (book.availableCopies <= 0) return 'stock-out';
    if (book.availableCopies <= 2) return 'stock-low';
    return 'stock-ok';
  }

  getCurrentUserId() {
    return this.currentUser?.studentId || this.currentUser?.username || this.currentUser?.fullName || 'student';
  }

  openReadModal(book: any) { this.selectedBook = book; this.showReadModal = true; }

  openBookReader(book: any) {
    const borrowed = this.borrowedBooks.find((b: any) => b.bookId === book.id && b.status === 'borrowed');
    if (!borrowed) { alert('Borrow this book first'); return; }
    this.selectedReadBook = book;
    this.readingProgress = 15;
    this.showReadModal = true;
  }

  toggleReaderTheme() { this.darkReaderMode = !this.darkReaderMode; }
  closeBookReader() { this.showReadModal = false; this.selectedReadBook = null; }
  closeReadModal() { this.showReadModal = false; }

  borrowBook(book: any) {
    const result = this.borrowService.borrowBook(book, this.currentUser);
    if (!result.ok) { alert(result.message); return; }
    this.refreshLibraryData();
    this.logActivity('Borrowed book: ' + book.title);
    this.closeReadModal();
    alert(result.message);
  }

  viewBook(book: any) {
    book.views++;
    this.selectedBookData = book;
    this.showBookModal = true;
    localStorage.setItem('books', JSON.stringify(this.books));
  }
}