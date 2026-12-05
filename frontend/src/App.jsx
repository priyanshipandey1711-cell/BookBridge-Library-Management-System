import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useLocation
} from 'react-router-dom';

import { authApi, bookApi, borrowApi } from './api';

const AuthContext = createContext(null);

const useAuth = () => useContext(AuthContext);

const messageOf = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  fallback;

const dateText = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString();
};

/* =========================
   LAYOUT / NAVIGATION
========================= */

function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <>
      <header>
        <Link to="/" className="brand">
          📚 BookBridge
        </Link>

        <nav>
          {user?.role !== 'ADMIN' && (
            <Link to="/">Books</Link>
          )}

          {user?.role === 'STUDENT' && (
            <Link to="/my">My Borrowings</Link>
          )}

          {user?.role === 'ADMIN' && (
            <>
              <Link to="/admin/books">Manage Books</Link>
              <Link to="/admin/borrowings">Manage Borrowings</Link>
              <Link to="/admin">Dashboard</Link>
            </>
          )}

          {user ? (
            <>
              <span className="welcome">
                Hi, {user.name}
              </span>

              <button
                type="button"
                className="outline"
                onClick={logout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>

              <Link to="/register" className="nav-cta">
                Register
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>{children}</main>

      <footer>
        BookBridge · Online Library Management System
      </footer>
    </>
  );
}

/* =========================
   BOOKS PAGE
========================= */

function Books() {
  const { user } = useAuth();

  const [books, setBooks] = useState([]);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);

    try {
      const response = await bookApi.get('/books', {
        params: query.trim()
          ? { search: query.trim() }
          : {}
      });

      setBooks(response.data || []);
      setNotice('');
    } catch (error) {
      setNotice(
        messageOf(
          error,
          'Could not load books. Make sure the book service is running.'
        )
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function request(bookId) {
    if (!user) {
      setNotice('Please login as a student to request a book.');
      return;
    }

    if (user.role !== 'STUDENT') {
      setNotice('Only student accounts can request books.');
      return;
    }

    try {
      await borrowApi.post('/borrowings', {
        userId: user.id,
        bookId: bookId
      });

      setNotice(
        'Borrow request submitted. You can track it in My Borrowings.'
      );
    } catch (error) {
      setNotice(
        messageOf(error, 'Could not submit borrow request.')
      );
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">YOUR DIGITAL LIBRARY</p>

          <h1>
            Find your next
            <br />
            <span>great read.</span>
          </h1>

          <p>
            Explore the catalogue, request books and keep track
            of your borrowing history.
          </p>

          <a href="#catalogue" className="hero-link">
            Explore catalogue ↓
          </a>
        </div>

        <div className="heroIcon">📚</div>
      </section>

      <section id="catalogue">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>Browse Books</h2>
          </div>

          <span>{books.length} titles</span>
        </div>

        <form
          className="toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            load();
          }}
        >
          <input
            type="text"
            placeholder="Search by title or author..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <button type="submit" disabled={busy}>
            {busy ? 'Searching...' : 'Search'}
          </button>
        </form>

        {notice && (
          <p className="notice">{notice}</p>
        )}

        <div className="grid">
          {books.map((book) => (
            <article className="book" key={book.id}>
              <div className="cover">📖</div>

              <span className="category">
                {book.category || 'General'}
              </span>

              <h3>{book.title}</h3>

              <p>by {book.author}</p>

              <div className="book-bottom">
                <small>{book.quantity} available</small>

                <button
                  type="button"
                  disabled={book.quantity < 1}
                  onClick={() => request(book.id)}
                >
                  {book.quantity < 1
                    ? 'Unavailable'
                    : 'Request book'}
                </button>
              </div>
            </article>
          ))}
        </div>

        {!books.length && !busy && (
          <div className="empty">
            <div>📚</div>
            <h3>No books found</h3>
            <p>
              Try another search, or ask an administrator
              to add books.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

/* =========================
   LOGIN PAGE
========================= */

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const { setUser } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();

    setBusy(true);
    setNotice('');

    try {
      const response = await authApi.post('/auth/login', {
        email,
        password
      });

      setUser(response.data);

      localStorage.setItem(
        'user',
        JSON.stringify(response.data)
      );

      navigate(
        response.data.role === 'ADMIN'
          ? '/admin'
          : '/'
      );
    } catch (error) {
      setNotice(
        messageOf(
          error,
          'Login failed. Check your email and password.'
        )
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="panel auth-panel"
      onSubmit={submit}
    >
      <p className="eyebrow">WELCOME BACK</p>

      <h2>Login to BookBridge</h2>

      <label>
        Email

        <input
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>

      <label>
        Password

        <input
          required
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>

      {notice && (
        <p className="error">{notice}</p>
      )}

      <button
        type="submit"
        className="full"
        disabled={busy}
      >
        {busy ? 'Signing in...' : 'Login'}
      </button>

      <p className="muted center">
        New to BookBridge?{' '}
        <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}

/* =========================
   REGISTER PAGE
========================= */

function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();

  function change(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function submit(event) {
    event.preventDefault();

    setBusy(true);
    setNotice('');

    try {
      await authApi.post('/auth/register', form);

      setDone(true);
      setNotice(
        'Student account created. You can now login.'
      );
    } catch (error) {
      setNotice(
        messageOf(
          error,
          'Registration failed. This email may already be registered.'
        )
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="panel auth-panel"
      onSubmit={submit}
    >
      <p className="eyebrow">JOIN THE LIBRARY</p>

      <h2>Create your account</h2>

      <p className="muted">
        Student accounts are created through public registration.
      </p>

      <label>
        Full name

        <input
          name="name"
          required
          value={form.name}
          onChange={change}
        />
      </label>

      <label>
        Email

        <input
          name="email"
          required
          type="email"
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
          autoComplete="new-password"
          value={form.password}
          onChange={change}
        />

        <small>Use at least 6 characters.</small>
      </label>

      {notice && (
        <p className={done ? 'success' : 'error'}>
          {notice}
        </p>
      )}

      {done ? (
        <button
          type="button"
          className="full"
          onClick={() => navigate('/login')}
        >
          Go to Login
        </button>
      ) : (
        <button
          type="submit"
          className="full"
          disabled={busy}
        >
          {busy ? 'Creating...' : 'Create student account'}
        </button>
      )}

      <p className="muted center">
        Already registered? <Link to="/login">Login</Link>
      </p>
    </form>
  );
}

/* =========================
   STUDENT BORROWINGS PAGE
========================= */

function MyBorrowings() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [books, setBooks] = useState([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);

  async function load() {
    setBusy(true);

    try {
      const [borrowResponse, bookResponse] =
        await Promise.all([
          borrowApi.get('/borrowings', {
            params: { userId: user.id }
          }),

          bookApi.get('/books')
        ]);

      setRows(borrowResponse.data || []);
      setBooks(bookResponse.data || []);
      setNotice('');
    } catch (error) {
      setNotice(
        messageOf(error, 'Could not load borrowing history.')
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
  }, [user.id]);

  const bookMap = useMemo(() => {
    return new Map(
      books.map((book) => [book.id, book])
    );
  }, [books]);

  if (user.role !== 'STUDENT') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <section>
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1>My Borrowings</h1>
        </div>

        <button
          type="button"
          className="outline"
          onClick={load}
        >
          Refresh
        </button>
      </div>

      {notice && (
        <p className="error">{notice}</p>
      )}

      {busy ? (
        <p>Loading your records...</p>
      ) : rows.length > 0 ? (
        <div className="records">
          {rows.map((row) => {
            const book = bookMap.get(row.bookId);

            return (
              <article className="record" key={row.id}>
                <div className="record-icon">📘</div>

                <div className="record-main">
                  <h3>
                    {book?.title || `Book #${row.bookId}`}
                  </h3>

                  <p>
                    {book
                      ? `by ${book.author}`
                      : 'Book details unavailable'}
                  </p>

                  <div className="date-grid">
                    <span>
                      Request date
                      <strong>
                        {dateText(row.requestDate)}
                      </strong>
                    </span>

                    <span>
                      Issue date
                      <strong>
                        {dateText(row.issueDate)}
                      </strong>
                    </span>

                    <span>
                      Return date
                      <strong>
                        {dateText(row.returnDate)}
                      </strong>
                    </span>
                  </div>
                </div>

                <span
                  className={`status ${String(
                    row.status
                  ).toLowerCase()}`}
                >
                  {row.status}
                </span>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <div>📖</div>

          <h3>No borrowing records yet</h3>

          <p>
            Browse the catalogue and request a book
            to see it here.
          </p>

          <Link to="/">Browse books</Link>
        </div>
      )}
    </section>
  );
}

/* =========================
   ADMIN PAGE
========================= */

function Admin() {
  const location = useLocation();
  const page = location.pathname;

  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);

  const [form, setForm] = useState({
    title: '',
    author: '',
    category: '',
    quantity: 1
  });

  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);

    try {
      const [
        bookResponse,
        borrowResponse,
        userResponse
      ] = await Promise.all([
        bookApi.get('/books'),
        borrowApi.get('/borrowings'),
        authApi.get('/auth/users')
      ]);

      setBooks(bookResponse.data || []);
      setRequests(borrowResponse.data || []);
      setUsers(userResponse.data || []);

      setNotice('');
    } catch (error) {
      setNotice(
        messageOf(
          error,
          'Could not load admin data. Check all backend services.'
        )
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
  }, [page]);

  async function add(event) {
    event.preventDefault();

    try {
      await bookApi.post('/books', form);

      setForm({
        title: '',
        author: '',
        category: '',
        quantity: 1
      });

      setNotice('Book added successfully.');

      await load();
    } catch (error) {
      setNotice(
        messageOf(error, 'Could not add book.')
      );
    }
  }

  async function remove(id) {
    const confirmed = window.confirm(
      'Delete this book from the catalogue?'
    );

    if (!confirmed) return;

    try {
      await bookApi.delete(`/books/${id}`);

      setNotice('Book deleted successfully.');

      await load();
    } catch (error) {
      setNotice(
        messageOf(error, 'Could not delete book.')
      );
    }
  }

  async function action(id, actionName) {
    try {
      await borrowApi.put(
        `/borrowings/${id}/${actionName}`
      );

      setNotice(
        `Request ${actionName} successful.`
      );

      await load();
    } catch (error) {
      setNotice(
        messageOf(error, 'Could not update this request.')
      );
    }
  }

  const pending = requests.filter(
    (request) => request.status === 'PENDING'
  ).length;

  return (
    <section>
      <div className="section-heading">
        <div>
          <p className="eyebrow">LIBRARY MANAGEMENT</p>

          <h1>
            {page === '/admin/books'
              ? 'Manage Books'
              : page === '/admin/borrowings'
                ? 'Manage Borrowings'
                : 'Admin Dashboard'}
          </h1>
        </div>

        <button
          type="button"
          className="outline"
          onClick={load}
          disabled={busy}
        >
          {busy ? 'Refreshing...' : 'Refresh data'}
        </button>
      </div>

      {notice && (
        <p className="notice">{notice}</p>
      )}

      {/* ADMIN DASHBOARD */}

      {page === '/admin' && (
        <div className="stats">
          <div>
            <span>Total books</span>
            <strong>{books.length}</strong>
          </div>

          <div>
            <span>Borrowing requests</span>
            <strong>{requests.length}</strong>
          </div>

          <div>
            <span>Pending requests</span>
            <strong>{pending}</strong>
          </div>

          <div>
            <span>Registered users</span>
            <strong>{users.length}</strong>
          </div>
        </div>
      )}

      {/* MANAGE BOOKS */}

      {page === '/admin/books' && (
        <>
          <form
            className="panel admin-form"
            onSubmit={add}
          >
            <div>
              <p className="eyebrow">CATALOGUE</p>
              <h2>Add a new book</h2>
            </div>

            <div className="form-grid">
              <label>
                Book title

                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      title: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Author

                <input
                  required
                  value={form.author}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      author: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Category

                <input
                  required
                  value={form.category}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Quantity

                <input
                  required
                  type="number"
                  min="0"
                  value={form.quantity}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      quantity: Number(event.target.value)
                    })
                  }
                />
              </label>
            </div>

            <button type="submit">
              Add book
            </button>
          </form>

          <div className="panel table-panel">
            <div className="section-heading">
              <h2>Book Catalogue</h2>
              <span>{books.length} books</span>
            </div>

            {books.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>Available</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {books.map((book) => (
                      <tr key={book.id}>
                        <td>{book.title}</td>
                        <td>{book.author}</td>
                        <td>{book.category}</td>
                        <td>{book.quantity}</td>

                        <td>
                          <button
                            type="button"
                            className="danger small"
                            onClick={() => remove(book.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">
                No books in the catalogue.
              </p>
            )}
          </div>
        </>
      )}

      {/* MANAGE BORROWINGS */}

      {page === '/admin/borrowings' && (
        <div className="panel table-panel">
          <div className="section-heading">
            <h2>Complete Borrowing Records</h2>
            <span>{requests.length} records</span>
          </div>

          {requests.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Student</th>
                    <th>Book</th>
                    <th>Request date</th>
                    <th>Issue date</th>
                    <th>Return date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => {
                    const student = users.find(
                      (user) => user.id === request.userId
                    );

                    const book = books.find(
                      (item) => item.id === request.bookId
                    );

                    return (
                      <tr key={request.id}>
                        <td>#{request.id}</td>

                        <td>
                          {student?.name || 'Unknown'}

                          <small className="table-sub">
                            {student?.email || ''}
                          </small>
                        </td>

                        <td>
                          {book?.title ||
                            `Book #${request.bookId}`}

                          <small className="table-sub">
                            {book?.author || ''}
                          </small>
                        </td>

                        <td>
                          {dateText(request.requestDate)}
                        </td>

                        <td>
                          {dateText(request.issueDate)}
                        </td>

                        <td>
                          {dateText(request.returnDate)}
                        </td>

                        <td>
                          <span
                            className={`status ${String(
                              request.status
                            ).toLowerCase()}`}
                          >
                            {request.status}
                          </span>
                        </td>

                        <td className="actions">
                          {request.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                className="small"
                                onClick={() =>
                                  action(request.id, 'approve')
                                }
                              >
                                Approve
                              </button>

                              <button
                                type="button"
                                className="danger small"
                                onClick={() =>
                                  action(request.id, 'reject')
                                }
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {request.status === 'APPROVED' && (
                            <button
                              type="button"
                              className="small"
                              onClick={() =>
                                action(request.id, 'return')
                              }
                            >
                              Mark returned
                            </button>
                          )}

                          {['REJECTED', 'RETURNED'].includes(
                            request.status
                          ) && '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">
              No borrowing records found yet.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/* =========================
   MAIN APP / ROUTES
========================= */

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('user') || 'null'
      );
    } catch {
      return null;
    }
  });

  function logout() {
    setUser(null);
    localStorage.removeItem('user');
  }

  return (
    <AuthContext.Provider
      value={{ user, setUser, logout }}
    >
      <Layout>
        <Routes>
          <Route
            path="/"
            element={
              user?.role === 'ADMIN'
                ? <Navigate to="/admin" replace />
                : <Books />
            }
          />

          <Route
            path="/login"
            element={
              user
                ? (
                  <Navigate
                    to={
                      user.role === 'ADMIN'
                        ? '/admin'
                        : '/'
                    }
                    replace
                  />
                )
                : <Login />
            }
          />

          <Route
            path="/register"
            element={
              user
                ? <Navigate to="/" replace />
                : <Register />
            }
          />

          <Route
            path="/my"
            element={
              user
                ? <MyBorrowings />
                : <Navigate to="/login" replace />
            }
          />

          <Route
            path="/admin"
            element={
              user?.role === 'ADMIN'
                ? <Admin />
                : (
                  <Navigate
                    to={user ? '/' : '/login'}
                    replace
                  />
                )
            }
          />

          <Route
            path="/admin/books"
            element={
              user?.role === 'ADMIN'
                ? <Admin />
                : (
                  <Navigate
                    to={user ? '/' : '/login'}
                    replace
                  />
                )
            }
          />

          <Route
            path="/admin/borrowings"
            element={
              user?.role === 'ADMIN'
                ? <Admin />
                : (
                  <Navigate
                    to={user ? '/' : '/login'}
                    replace
                  />
                )
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </Layout>
    </AuthContext.Provider>
  );
}