import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { authApi, bookApi, borrowApi } from './api';

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

const messageOf = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;

const dateText = (value) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const daysRemainingText = (row) => {
  if (row.status !== 'APPROVED' || !row.dueDate) return null;
  if (row.isOverdue) return `${row.overdueDays} day${row.overdueDays > 1 ? 's' : ''} overdue`;
  const due = new Date(`${row.dueDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Due today';
  return `${diff} day${diff > 1 ? 's' : ''} left`;
};

function LibraryGuidelinesCard({ compact = false }) {
  const rules = [
    {
      icon: '⏳',
      title: '15-Day Loan Period',
      desc: 'Every approved book is issued for 15 calendar days from the issue date. Check your due date in your dashboard.'
    },
    {
      icon: '💸',
      title: '₹10 / Day Late Fine',
      desc: 'Returning a book after the 15-day due date incurs an automatic late fine of ₹10 per overdue day.'
    },
    {
      icon: '📘',
      title: 'Book Care & Condition Policy',
      desc: 'Keep books clean and dry. Torn pages, water damage, spine breakage, or ink markings will attract a damage replacement penalty.'
    },
    {
      icon: '🔁',
      title: 'Fair Borrowing & Return',
      desc: 'Only one active copy per title is allowed per student. Return books on time so fellow students can access them.'
    }
  ];

  return (
    <section className={`guidelines-card ${compact ? 'compact' : ''}`}>
      <div className="guidelines-header">
        <div>
          <span className="pill-badge">STUDENT BORROWING GUIDELINES</span>
          <h2>Library Rules, Loan Duration &amp; Fine Policy</h2>
        </div>
        <span className="policy-tag">Standard 15-Day Cycle · ₹10/day Fine</span>
      </div>
      <div className="guidelines-grid">
        {rules.map((rule) => (
          <div className="guideline-item" key={rule.title}>
            <div className="guideline-icon">{rule.icon}</div>
            <div>
              <h4>{rule.title}</h4>
              <p>{rule.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Layout({ children }) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">📚</span>
          <span>BookBridge</span>
          <span className="brand-sub">Library</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Book Catalogue
          </NavLink>

          {isStudent && (
            <NavLink to="/my" className={({ isActive }) => (isActive ? 'active' : '')}>
              Student Dashboard
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <div className="user-chip">
                <span className="user-avatar">{user.name?.charAt(0)?.toUpperCase() || 'U'}</span>
                <div className="user-meta">
                  <span className="user-name">{user.name}</span>
                  <span className={`role-pill ${isAdmin ? 'admin' : 'student'}`}>{user.role}</span>
                </div>
              </div>
              <button className="btn-outline" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary">
                Student Register
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="main-container">{children}</main>

      <footer className="footer">
        <div className="footer-inner">
          <span>📚 <strong>BookBridge</strong> · Microservices Library Management System</span>
          <span>15-Day Standard Loan · ₹10/day Late Fine Policy</span>
        </div>
      </footer>
    </div>
  );
}

function Books() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [requestingId, setRequestingId] = useState(null);

  async function load(searchText = query) {
    setBusy(true);
    try {
      const response = await bookApi.get('/books', {
        params: searchText.trim() ? { search: searchText.trim() } : {}
      });
      setBooks(response.data || []);
      setNotice({ type: '', text: '' });
    } catch (e) {
      setNotice({
        type: 'error',
        text: messageOf(e, 'Could not load books. Please verify that Book Service (port 8082) is running.')
      });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load('');
  }, []);

  const categories = useMemo(() => {
    const unique = new Set(books.map((b) => (b.category || 'General').trim()));
    return ['ALL', ...Array.from(unique)];
  }, [books]);

  const filteredBooks = useMemo(() => {
    if (selectedCategory === 'ALL') return books;
    return books.filter((b) => (b.category || 'General').trim() === selectedCategory);
  }, [books, selectedCategory]);

  async function requestBook(bookId) {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'STUDENT') {
      setNotice({ type: 'info', text: 'Admin accounts manage inventory from the Admin Dashboard.' });
      return;
    }
    setRequestingId(bookId);
    try {
      await borrowApi.post('/borrowings', { userId: user.id, bookId });
      setNotice({
        type: 'success',
        text: 'Borrow request submitted! Track approval status and due dates in your Student Dashboard.'
      });
    } catch (e) {
      setNotice({ type: 'error', text: messageOf(e, 'Could not submit borrow request.') });
    } finally {
      setRequestingId(null);
    }
  }

  return (
    <>
      <section className="hero-banner">
        <div className="hero-content">
          <span className="pill-badge light">DIGITAL CAMPUS LIBRARY</span>
          <h1>
            Discover, borrow &amp; learn <br />
            <span>without limits.</span>
          </h1>
          <p>
            Browse curated academic textbooks and technical guides. Request books online, track your 15-day loan cycle, and manage returns effortlessly.
          </p>
          <div className="hero-cta-row">
            <a href="#catalogue" className="btn-primary">
              Explore Catalogue ↓
            </a>
            {user?.role === 'STUDENT' && (
              <Link to="/my" className="btn-secondary">
                Open Student Dashboard →
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link to="/admin" className="btn-secondary">
                Open Admin Dashboard →
              </Link>
            )}
          </div>
        </div>

        <div className="hero-stats-card">
          <div className="hero-stat">
            <strong>{books.length}</strong>
            <span>Catalogue Titles</span>
          </div>
          <div className="hero-stat">
            <strong>15 Days</strong>
            <span>Loan Duration</span>
          </div>
          <div className="hero-stat">
            <strong>₹10 / day</strong>
            <span>Overdue Fine</span>
          </div>
        </div>
      </section>

      {user?.role === 'STUDENT' && (
        <div className="quick-rule-strip">
          <span>📌 <strong>Reminder:</strong> Return issued books within <strong>15 days</strong> in undamaged condition to avoid a <strong>₹10/day</strong> late fine.</span>
          <Link to="/my">View full guidelines &amp; my books →</Link>
        </div>
      )}

      <section id="catalogue" className="catalogue-section">
        <div className="section-header">
          <div>
            <span className="eyebrow">CURATED COLLECTION</span>
            <h2>Library Book Catalogue</h2>
          </div>
          <span className="count-pill">{filteredBooks.length} of {books.length} books shown</span>
        </div>

        <form
          className="search-bar"
          onSubmit={(e) => {
            e.preventDefault();
            load(query);
          }}
        >
          <input
            placeholder="Search by book title or author name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setQuery('');
                load('');
              }}
            >
              Clear
            </button>
          )}
          <button type="submit" disabled={busy}>
            {busy ? 'Searching…' : 'Search'}
          </button>
        </form>

        {categories.length > 1 && (
          <div className="category-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        )}

        {notice.text && <div className={`alert ${notice.type}`}>{notice.text}</div>}

        <div className="book-grid">
          {filteredBooks.map((book) => {
            const available = book.quantity > 0;
            return (
              <article className="book-card" key={book.id}>
                <div className="book-card-top">
                  <span className="category-tag">{book.category || 'General'}</span>
                  <span className={`stock-badge ${available ? 'in-stock' : 'out-stock'}`}>
                    {available ? `${book.quantity} available` : 'Out of stock'}
                  </span>
                </div>
                <div className="book-cover">📖</div>
                <h3>{book.title}</h3>
                <p className="book-author">by {book.author}</p>

                <div className="book-card-footer">
                  {user?.role === 'ADMIN' ? (
                    <Link to="/admin" className="btn-outline full-btn">
                      Manage in Admin
                    </Link>
                  ) : (
                    <button
                      className="full-btn"
                      disabled={!available || requestingId === book.id}
                      onClick={() => requestBook(book.id)}
                    >
                      {!available
                        ? 'Currently Unavailable'
                        : requestingId === book.id
                        ? 'Submitting…'
                        : user
                        ? 'Request to Borrow'
                        : 'Login to Borrow'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {!filteredBooks.length && !busy && (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>No matching books found</h3>
            <p>Try clearing your search filter or check back once new titles are added.</p>
          </div>
        )}
      </section>
    </>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const response = await authApi.post('/auth/login', { email, password });
      setUser(response.data);
      localStorage.setItem('user', JSON.stringify(response.data));
      navigate(response.data.role === 'ADMIN' ? '/admin' : '/my');
    } catch (error) {
      setNotice(messageOf(error, 'Login failed. Please check your email and password.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <form className="panel auth-card" onSubmit={submit}>
        <span className="eyebrow">WELCOME BACK</span>
        <h2>Sign in to BookBridge</h2>
        <p className="muted">Access your student borrowing dashboard or admin control panel.</p>

        <label>
          Email Address
          <input
            required
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label>
          Password
          <input
            required
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {notice && <div className="alert error">{notice}</div>}

        <button className="full-btn" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign In'}
        </button>

        <p className="muted center">
          New student? <Link to="/register">Create a student account</Link>
        </p>
      </form>
    </div>
  );
}

function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await authApi.post('/auth/register', form);
      setDone(true);
      setNotice('Student account created successfully! You can now sign in.');
    } catch (error) {
      setNotice(messageOf(error, 'Registration failed. This email may already be registered.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <form className="panel auth-card" onSubmit={submit}>
        <span className="eyebrow">STUDENT ONBOARDING</span>
        <h2>Create your account</h2>
        <p className="muted">Register as a student to browse and borrow books for 15-day loan cycles.</p>

        <label>
          Full Name
          <input name="name" required placeholder="e.g. Ananya Sharma" value={form.name} onChange={change} />
        </label>

        <label>
          Email Address
          <input
            name="email"
            required
            type="email"
            placeholder="ananya@example.com"
            autoComplete="email"
            value={form.email}
            onChange={change}
          />
        </label>

        <label>
          Password
          <input
            name="password"
            required
            type="password"
            minLength="6"
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
            value={form.password}
            onChange={change}
          />
        </label>

        {notice && <div className={`alert ${done ? 'success' : 'error'}`}>{notice}</div>}

        {done ? (
          <button type="button" className="full-btn" onClick={() => navigate('/login')}>
            Proceed to Login →
          </button>
        ) : (
          <button className="full-btn" disabled={busy}>
            {busy ? 'Creating Account…' : 'Create Student Account'}
          </button>
        )}

        <p className="muted center">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}

function StudentDashboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [books, setBooks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);

  async function load() {
    setBusy(true);
    try {
      const [borrowResponse, bookResponse] = await Promise.all([
        borrowApi.get('/borrowings', { params: { userId: user.id } }),
        bookApi.get('/books')
      ]);
      setRows(borrowResponse.data || []);
      setBooks(bookResponse.data || []);
      setNotice('');
    } catch (e) {
      setNotice(messageOf(e, 'Could not load your borrowing history.'));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (user?.role === 'STUDENT') load();
  }, [user?.id]);

  const bookMap = useMemo(() => new Map(books.map((book) => [book.id, book])), [books]);

  const stats = useMemo(() => {
    const active = rows.filter((r) => r.status === 'APPROVED').length;
    const pending = rows.filter((r) => r.status === 'PENDING').length;
    const overdue = rows.filter((r) => r.isOverdue).length;
    const totalFine = rows
      .filter((r) => r.status === 'APPROVED' || r.status === 'RETURNED')
      .reduce((sum, r) => sum + (r.fineAmount || 0), 0);
    return { active, pending, overdue, totalFine };
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (statusFilter === 'ALL') return rows;
    if (statusFilter === 'OVERDUE') return rows.filter((r) => r.isOverdue);
    return rows.filter((r) => r.status === statusFilter);
  }, [rows, statusFilter]);

  if (user.role !== 'STUDENT') return <Navigate to="/admin" replace />;

  return (
    <section className="dashboard-page">
      <div className="section-header">
        <div>
          <span className="eyebrow">STUDENT PORTAL · WELCOME, {user.name.toUpperCase()}</span>
          <h1>My Borrowing Dashboard</h1>
        </div>
        <div className="header-actions">
          <Link to="/" className="btn-primary">
            + Borrow More Books
          </Link>
          <button className="btn-outline" onClick={load} disabled={busy}>
            {busy ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Active Issued Books</span>
          <strong className="kpi-value">{stats.active}</strong>
          <span className="kpi-sub">15-day loan window</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pending Approval</span>
          <strong className="kpi-value">{stats.pending}</strong>
          <span className="kpi-sub">Awaiting librarian review</span>
        </div>
        <div className={`kpi-card ${stats.overdue > 0 ? 'warn' : ''}`}>
          <span className="kpi-label">Overdue Books</span>
          <strong className="kpi-value">{stats.overdue}</strong>
          <span className="kpi-sub">{stats.overdue > 0 ? 'Return immediately!' : 'All loans on schedule'}</span>
        </div>
        <div className={`kpi-card ${stats.totalFine > 0 ? 'danger-card' : ''}`}>
          <span className="kpi-label">Calculated Late Fine</span>
          <strong className="kpi-value">₹{stats.totalFine}</strong>
          <span className="kpi-sub">₹10/day after due date</span>
        </div>
      </div>

      {/* Prominent Instructions & Guidelines Section */}
      <LibraryGuidelinesCard />

      {notice && <div className="alert error">{notice}</div>}

      <div className="section-header sub-header">
        <div>
          <span className="eyebrow">LOAN HISTORY &amp; DEADLINES</span>
          <h2>My Borrowed Books ({filteredRows.length})</h2>
        </div>
        <div className="filter-tabs">
          {['ALL', 'APPROVED', 'PENDING', 'OVERDUE', 'RETURNED', 'REJECTED'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {busy ? (
        <div className="panel center muted">Loading your borrowing records…</div>
      ) : filteredRows.length ? (
        <div className="records-list">
          {filteredRows.map((row) => {
            const book = bookMap.get(row.bookId);
            const countdown = daysRemainingText(row);
            return (
              <article className={`loan-card ${row.isOverdue ? 'overdue-border' : ''}`} key={row.id}>
                <div className="loan-icon">📘</div>
                <div className="loan-body">
                  <div className="loan-title-row">
                    <div>
                      <h3>{book?.title || `Book #${row.bookId}`}</h3>
                      <p className="loan-author">
                        {book ? `by ${book.author} · ${book.category || 'General'}` : 'Book details unavailable'}
                      </p>
                    </div>
                    <div className="loan-badges">
                      {countdown && (
                        <span className={`due-chip ${row.isOverdue ? 'late' : 'ok'}`}>
                          {row.isOverdue ? `⚠️ ${countdown}` : `🕒 ${countdown}`}
                        </span>
                      )}
                      <span className={`status-pill ${String(row.status).toLowerCase()}`}>{row.status}</span>
                    </div>
                  </div>

                  <div className="loan-meta-grid">
                    <div>
                      <span>Request Date</span>
                      <strong>{dateText(row.requestDate)}</strong>
                    </div>
                    <div>
                      <span>Issue Date</span>
                      <strong>{dateText(row.issueDate)}</strong>
                    </div>
                    <div>
                      <span>Due Date (15 Days)</span>
                      <strong>{dateText(row.dueDate)}</strong>
                    </div>
                    <div>
                      <span>Return Date</span>
                      <strong>{dateText(row.returnDate)}</strong>
                    </div>
                    <div>
                      <span>Overdue Days</span>
                      <strong className={row.overdueDays > 0 ? 'text-danger' : ''}>{row.overdueDays || 0} days</strong>
                    </div>
                    <div>
                      <span>Late Fine (₹10/day)</span>
                      <strong className={row.fineAmount > 0 ? 'text-danger' : ''}>₹{row.fineAmount || 0}</strong>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">📖</div>
          <h3>No borrowing records in this view</h3>
          <p>Browse the library catalogue and submit a request to start reading.</p>
          <Link to="/" className="btn-primary">
            Browse Catalogue
          </Link>
        </div>
      )}
    </section>
  );
}

function AdminDashboard() {
  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('REQUESTS');
  const [reqFilter, setReqFilter] = useState('ALL');
  const [form, setForm] = useState({ title: '', author: '', category: '', quantity: 1 });
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    try {
      const [bookResponse, borrowResponse, userResponse] = await Promise.all([
        bookApi.get('/books'),
        borrowApi.get('/borrowings'),
        authApi.get('/auth/users')
      ]);
      setBooks(bookResponse.data || []);
      setRequests(borrowResponse.data || []);
      setUsers(userResponse.data || []);
      setNotice({ type: '', text: '' });
    } catch (e) {
      setNotice({
        type: 'error',
        text: messageOf(e, 'Could not load admin dashboard data. Ensure all 3 backend services are running.')
      });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addBook(e) {
    e.preventDefault();
    try {
      await bookApi.post('/books', form);
      setForm({ title: '', author: '', category: '', quantity: 1 });
      setNotice({ type: 'success', text: 'New book added to the library catalogue.' });
      await load();
    } catch (e) {
      setNotice({ type: 'error', text: messageOf(e, 'Could not add book.') });
    }
  }

  async function updateStock(book, delta) {
    const nextQty = book.quantity + delta;
    if (nextQty < 0) return;
    try {
      await bookApi.put(`/books/${book.id}`, { ...book, quantity: nextQty });
      setNotice({ type: 'success', text: `Updated stock for "${book.title}" to ${nextQty}.` });
      await load();
    } catch (e) {
      setNotice({ type: 'error', text: messageOf(e, 'Could not update book stock.') });
    }
  }

  async function removeBook(id) {
    if (!window.confirm('Are you sure you want to delete this book from the catalogue?')) return;
    try {
      await bookApi.delete(`/books/${id}`);
      setNotice({ type: 'info', text: 'Book removed from catalogue.' });
      await load();
    } catch (e) {
      setNotice({ type: 'error', text: messageOf(e, 'Could not delete book.') });
    }
  }

  async function handleBorrowAction(id, actionName) {
    try {
      await borrowApi.put(`/borrowings/${id}/${actionName}`);
      const label =
        actionName === 'approve'
          ? 'Request approved and 15-day loan timer started.'
          : actionName === 'reject'
          ? 'Borrowing request rejected.'
          : 'Book marked as returned and inventory restored.';
      setNotice({ type: 'success', text: label });
      await load();
    } catch (e) {
      setNotice({ type: 'error', text: messageOf(e, 'Could not process borrowing request.') });
    }
  }

  const metrics = useMemo(() => {
    const totalCopies = books.reduce((sum, b) => sum + (b.quantity || 0), 0);
    const pending = requests.filter((r) => r.status === 'PENDING').length;
    const activeLoans = requests.filter((r) => r.status === 'APPROVED').length;
    const overdue = requests.filter((r) => r.isOverdue).length;
    const totalFines = requests
      .filter((r) => r.status === 'APPROVED' || r.status === 'RETURNED')
      .reduce((sum, r) => sum + (r.fineAmount || 0), 0);
    const studentCount = users.filter((u) => u.role === 'STUDENT').length;
    return { totalCopies, pending, activeLoans, overdue, totalFines, studentCount };
  }, [books, requests, users]);

  const filteredRequests = useMemo(() => {
    if (reqFilter === 'ALL') return requests;
    if (reqFilter === 'OVERDUE') return requests.filter((r) => r.isOverdue);
    return requests.filter((r) => r.status === reqFilter);
  }, [requests, reqFilter]);

  return (
    <section className="dashboard-page">
      <div className="section-header">
        <div>
          <span className="eyebrow">LIBRARIAN &amp; SYSTEM ADMINISTRATION</span>
          <h1>Admin Control Center</h1>
        </div>
        <button className="btn-outline" onClick={load} disabled={busy}>
          {busy ? 'Syncing…' : 'Sync All Services'}
        </button>
      </div>

      {notice.text && <div className={`alert ${notice.type || 'info'}`}>{notice.text}</div>}

      {/* Admin KPI Overview */}
      <div className="kpi-grid admin-kpis">
        <div className="kpi-card">
          <span className="kpi-label">Catalogue Titles</span>
          <strong className="kpi-value">{books.length}</strong>
          <span className="kpi-sub">{metrics.totalCopies} total copies in stock</span>
        </div>
        <div className={`kpi-card ${metrics.pending > 0 ? 'highlight' : ''}`}>
          <span className="kpi-label">Pending Requests</span>
          <strong className="kpi-value">{metrics.pending}</strong>
          <span className="kpi-sub">Awaiting issue approval</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active Issued Loans</span>
          <strong className="kpi-value">{metrics.activeLoans}</strong>
          <span className="kpi-sub">Currently with students</span>
        </div>
        <div className={`kpi-card ${metrics.overdue > 0 ? 'warn' : ''}`}>
          <span className="kpi-label">Overdue Loans</span>
          <strong className="kpi-value">{metrics.overdue}</strong>
          <span className="kpi-sub">Past 15-day deadline</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Calculated Fines</span>
          <strong className="kpi-value">₹{metrics.totalFines}</strong>
          <span className="kpi-sub">₹10/day overdue rate</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Registered Users</span>
          <strong className="kpi-value">{users.length}</strong>
          <span className="kpi-sub">{metrics.studentCount} students · {users.length - metrics.studentCount} admins</span>
        </div>
      </div>

      {/* Admin Workspace Navigation Tabs */}
      <div className="admin-workspace-tabs">
        <button
          type="button"
          className={`workspace-tab ${activeTab === 'REQUESTS' ? 'active' : ''}`}
          onClick={() => setActiveTab('REQUESTS')}
        >
          📋 Borrowing Requests &amp; Returns ({requests.length})
        </button>
        <button
          type="button"
          className={`workspace-tab ${activeTab === 'INVENTORY' ? 'active' : ''}`}
          onClick={() => setActiveTab('INVENTORY')}
        >
          📚 Book Inventory &amp; Catalogue ({books.length})
        </button>
        <button
          type="button"
          className={`workspace-tab ${activeTab === 'OVERDUE' ? 'active' : ''}`}
          onClick={() => setActiveTab('OVERDUE')}
        >
          ⚠️ Overdue &amp; Fine Audit ({metrics.overdue})
        </button>
        <button
          type="button"
          className={`workspace-tab ${activeTab === 'USERS' ? 'active' : ''}`}
          onClick={() => setActiveTab('USERS')}
        >
          👥 Library Members ({users.length})
        </button>
      </div>

      {/* TAB 1: BORROWING REQUESTS */}
      {activeTab === 'REQUESTS' && (
        <div className="panel table-panel">
          <div className="section-header">
            <div>
              <h2>Student Borrowing Requests &amp; Loan Lifecycle</h2>
              <p className="muted">Approve pending requests (starts 15-day loan), reject invalid requests, or mark issued books as returned.</p>
            </div>
            <div className="filter-tabs">
              {['ALL', 'PENDING', 'APPROVED', 'OVERDUE', 'RETURNED', 'REJECTED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`tab-btn ${reqFilter === st ? 'active' : ''}`}
                  onClick={() => setReqFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredRequests.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Book Title</th>
                    <th>Requested</th>
                    <th>Issued</th>
                    <th>Due Date</th>
                    <th>Returned</th>
                    <th>Fine</th>
                    <th>Status</th>
                    <th>Admin Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((r) => {
                    const student = users.find((u) => u.id === r.userId);
                    const book = books.find((b) => b.id === r.bookId);
                    return (
                      <tr key={r.id} className={r.isOverdue ? 'row-overdue' : ''}>
                        <td>#{r.id}</td>
                        <td>
                          <strong>{student?.name || `User #${r.userId}`}</strong>
                          <span className="table-sub">{student?.email || ''}</span>
                        </td>
                        <td>
                          <strong>{book?.title || `Book #${r.bookId}`}</strong>
                          <span className="table-sub">{book?.author || ''}</span>
                        </td>
                        <td>{dateText(r.requestDate)}</td>
                        <td>{dateText(r.issueDate)}</td>
                        <td>{dateText(r.dueDate)}</td>
                        <td>{dateText(r.returnDate)}</td>
                        <td className={r.fineAmount > 0 ? 'text-danger' : ''}>
                          <strong>₹{r.fineAmount || 0}</strong>
                        </td>
                        <td>
                          <span className={`status-pill ${String(r.status).toLowerCase()}`}>
                            {r.isOverdue ? 'OVERDUE' : r.status}
                          </span>
                        </td>
                        <td className="actions">
                          {r.status === 'PENDING' && (
                            <>
                              <button className="btn-sm btn-approve" onClick={() => handleBorrowAction(r.id, 'approve')}>
                                Approve
                              </button>
                              <button className="btn-sm btn-danger" onClick={() => handleBorrowAction(r.id, 'reject')}>
                                Reject
                              </button>
                            </>
                          )}
                          {r.status === 'APPROVED' && (
                            <button className="btn-sm btn-return" onClick={() => handleBorrowAction(r.id, 'return')}>
                              Mark Returned
                            </button>
                          )}
                          {['REJECTED', 'RETURNED'].includes(r.status) && <span className="muted">Completed</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <p>No borrowing records match this filter.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BOOK INVENTORY */}
      {activeTab === 'INVENTORY' && (
        <>
          <form className="panel admin-add-form" onSubmit={addBook}>
            <span className="eyebrow">ADD NEW TITLE</span>
            <h2>Add Book to Library Catalogue</h2>
            <div className="form-grid">
              <label>
                Book Title
                <input
                  required
                  placeholder="e.g. Spring Boot in Action"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </label>
              <label>
                Author Name
                <input
                  required
                  placeholder="e.g. Craig Walls"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                />
              </label>
              <label>
                Category
                <input
                  required
                  placeholder="e.g. Software Engineering"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </label>
              <label>
                Initial Copies
                <input
                  required
                  type="number"
                  min="0"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                />
              </label>
            </div>
            <button type="submit">+ Add Book to Catalogue</button>
          </form>

          <div className="panel table-panel">
            <div className="section-header">
              <h2>Manage Catalogue &amp; Stock Quantities</h2>
              <span className="count-pill">{books.length} books</span>
            </div>
            {books.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>Available Copies</th>
                      <th>Stock Controls</th>
                      <th>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((b) => (
                      <tr key={b.id}>
                        <td>#{b.id}</td>
                        <td><strong>{b.title}</strong></td>
                        <td>{b.author}</td>
                        <td><span className="category-tag">{b.category || 'General'}</span></td>
                        <td>
                          <span className={`stock-badge ${b.quantity > 0 ? 'in-stock' : 'out-stock'}`}>
                            {b.quantity} copies
                          </span>
                        </td>
                        <td className="actions">
                          <button type="button" className="btn-sm btn-outline" onClick={() => updateStock(b, -1)} disabled={b.quantity < 1}>
                            -1
                          </button>
                          <button type="button" className="btn-sm btn-outline" onClick={() => updateStock(b, 1)}>
                            +1
                          </button>
                        </td>
                        <td>
                          <button className="btn-sm btn-danger" onClick={() => removeBook(b.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">No books in the catalogue yet.</p>
            )}
          </div>
        </>
      )}

      {/* TAB 3: OVERDUE & FINES */}
      {activeTab === 'OVERDUE' && (
        <div className="panel table-panel">
          <div className="section-header">
            <div>
              <h2>Overdue Books &amp; Late Fine Audit</h2>
              <p className="muted">Books unreturned past their 15-day due date accrue ₹10 per calendar day.</p>
            </div>
            <span className="count-pill">{metrics.overdue} overdue loans</span>
          </div>

          {requests.some((r) => r.isOverdue) ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Loan ID</th>
                    <th>Student</th>
                    <th>Book</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Overdue Days</th>
                    <th>Accrued Fine</th>
                    <th>Quick Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests
                    .filter((r) => r.isOverdue)
                    .map((r) => {
                      const student = users.find((u) => u.id === r.userId);
                      const book = books.find((b) => b.id === r.bookId);
                      return (
                        <tr key={r.id} className="row-overdue">
                          <td>#{r.id}</td>
                          <td>
                            <strong>{student?.name || `User #${r.userId}`}</strong>
                            <span className="table-sub">{student?.email || ''}</span>
                          </td>
                          <td>{book?.title || `Book #${r.bookId}`}</td>
                          <td>{dateText(r.issueDate)}</td>
                          <td>{dateText(r.dueDate)}</td>
                          <td className="text-danger"><strong>{r.overdueDays || 0} days</strong></td>
                          <td className="text-danger"><strong>₹{r.fineAmount || 0}</strong></td>
                          <td>
                            <button className="btn-sm btn-return" onClick={() => handleBorrowAction(r.id, 'return')}>
                              Collect &amp; Return
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <div className="empty-icon">✅</div>
              <h3>No overdue books right now</h3>
              <p>All currently issued books are within their 15-day return window.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: USERS DIRECTORY */}
      {activeTab === 'USERS' && (
        <div className="panel table-panel">
          <div className="section-header">
            <div>
              <h2>Registered Library Members</h2>
              <p className="muted">Overview of registered student accounts and library administrators.</p>
            </div>
            <span className="count-pill">{users.length} accounts</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Full Name</th>
                  <th>Email Address</th>
                  <th>Account Role</th>
                  <th>Total Borrowings</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const userLoans = requests.filter((r) => r.userId === u.id).length;
                  return (
                    <tr key={u.id}>
                      <td>#{u.id}</td>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`role-pill ${u.role === 'ADMIN' ? 'admin' : 'student'}`}>{u.role}</span>
                      </td>
                      <td>{userLoans} records</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  function logout() {
    setUser(null);
    localStorage.removeItem('user');
  }

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      <Layout>
        <Routes>
          <Route path="/" element={<Books />} />
          <Route
            path="/login"
            element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/my'} replace /> : <Login />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/my'} replace /> : <Register />}
          />
          <Route
            path="/my"
            element={
              !user ? (
                <Navigate to="/login" replace />
              ) : user.role === 'ADMIN' ? (
                <Navigate to="/admin" replace />
              ) : (
                <StudentDashboard />
              )
            }
          />
          <Route
            path="/admin"
            element={
              !user ? (
                <Navigate to="/login" replace />
              ) : user.role === 'ADMIN' ? (
                <AdminDashboard />
              ) : (
                <Navigate to="/my" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthContext.Provider>
  );
}
