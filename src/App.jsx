import React, { useEffect, useMemo, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const PRODUCTS = {
  milk: { key: "milk", name: "Milk", unit: "liters", icon: "🥛" },
  ghee: { key: "ghee", name: "Ghee", unit: "kg", icon: "🧈" },
  honey: { key: "honey", name: "Honey", unit: "kg", icon: "🍯" },
};

const EXPENSE_CATEGORIES = ["Feed", "Medicine", "Staff Wages", "Maintenance", "Other"];
const STORAGE_KEY = "kruthika-farming-v2";

const initialData = {
  production: [],
  sales: [],
  expenses: [],
  complaints: [],
  notifications: [],
};

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...initialData, ...JSON.parse(saved) } : initialData;
  } catch {
    return initialData;
  }
}

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addNotification(list, type, message, createdBy = "System") {
  return [
    {
      id: uid(),
      type,
      message,
      createdBy,
      date: new Date().toLocaleString(),
      status: "Unread",
    },
    ...list,
  ];
}

function totalsForProduct(data, product) {
  const produced = data.production
    .filter((x) => x.product === product)
    .reduce((sum, x) => sum + Number(x.quantity || 0), 0);

  const sold = data.sales
    .filter((x) => x.product === product)
    .reduce((sum, x) => sum + Number(x.quantity || 0), 0);

  const income = data.sales
    .filter((x) => x.product === product)
    .reduce((sum, x) => sum + Number(x.quantity || 0) * Number(x.price || 0), 0);

  return { produced, sold, stock: Math.max(0, produced - sold), income };
}

function App() {
  const [data, setData] = useState(loadData);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const unreadCount = data.notifications.filter((n) => n.status === "Unread").length;

  const api = {
    addProduction(product, quantity) {
      const item = {
        id: uid(),
        product,
        quantity: Number(quantity),
        date: new Date().toISOString(),
      };
      setData((d) => ({
        ...d,
        production: [item, ...d.production],
        notifications: addNotification(
          d.notifications,
          "Production Added",
          `${quantity} ${PRODUCTS[product].unit} of ${PRODUCTS[product].name} added`,
          "Production"
        ),
      }));
    },

    addSale(product, quantity, price, customer = "") {
      const q = Number(quantity);
      const p = Number(price);
      const current = totalsForProduct(data, product);
      if (q <= 0 || p < 0) return { ok: false, message: "Enter valid quantity and price." };
      if (q > current.stock) return { ok: false, message: "Not enough stock available." };

      const item = {
        id: uid(),
        product,
        quantity: q,
        price: p,
        customer,
        date: new Date().toISOString(),
      };

      setData((d) => ({
        ...d,
        sales: [item, ...d.sales],
        notifications: addNotification(
          d.notifications,
          "Sale Added",
          `${q} ${PRODUCTS[product].unit} of ${PRODUCTS[product].name} sold for ${money(q * p)}`,
          "Sales"
        ),
      }));
      return { ok: true };
    },

    addExpense(category, description, amount, date) {
      const item = {
        id: uid(),
        category,
        description,
        amount: Number(amount),
        date: date || new Date().toISOString().slice(0, 10),
      };
      setData((d) => ({
        ...d,
        expenses: [item, ...d.expenses],
        notifications: addNotification(
          d.notifications,
          "Expense Added",
          `${description} — ${money(amount)}`,
          "Finance"
        ),
      }));
    },

    updateExpense(id, category, description, amount, date) {
      setData((d) => ({
        ...d,
        expenses: d.expenses.map((x) =>
          x.id === id
            ? { ...x, category, description, amount: Number(amount), date }
            : x
        ),
        notifications: addNotification(
          d.notifications,
          "Expense Updated",
          `${description} updated`,
          "Finance"
        ),
      }));
    },

    deleteExpense(id) {
      const item = data.expenses.find((x) => x.id === id);
      setData((d) => ({
        ...d,
        expenses: d.expenses.filter((x) => x.id !== id),
        notifications: addNotification(
          d.notifications,
          "Expense Deleted",
          `${item?.description || "Expense"} deleted`,
          "Finance"
        ),
      }));
    },

    addComplaint(customer, text) {
      const item = {
        id: uid(),
        customer,
        text,
        status: "Open",
        date: new Date().toLocaleString(),
      };
      setData((d) => ({
        ...d,
        complaints: [item, ...d.complaints],
        notifications: addNotification(
          d.notifications,
          "Complaint Added",
          `${customer}: ${text}`,
          "Customer Service"
        ),
      }));
    },

    resolveComplaint(id) {
      setData((d) => ({
        ...d,
        complaints: d.complaints.map((x) =>
          x.id === id ? { ...x, status: "Resolved" } : x
        ),
      }));
    },

    deleteComplaint(id) {
      setData((d) => ({
        ...d,
        complaints: d.complaints.filter((x) => x.id !== id),
      }));
    },

    markRead(id) {
      setData((d) => ({
        ...d,
        notifications: d.notifications.map((x) =>
          x.id === id ? { ...x, status: "Read" } : x
        ),
      }));
    },

    deleteNotification(id) {
      setData((d) => ({
        ...d,
        notifications: d.notifications.filter((x) => x.id !== id),
      }));
    },

    reset() {
      setData(initialData);
      localStorage.removeItem(STORAGE_KEY);
    },
  };

  return (
    <div className="app-shell">
      <Sidebar unreadCount={unreadCount} />
      <main className="main-content">
        <Topbar unreadCount={unreadCount} />
        <Routes>
          <Route path="/" element={<Home data={data} />} />
          <Route path="/production" element={<Production data={data} api={api} />} />
          <Route path="/production/:product" element={<ProductDetail data={data} api={api} />} />
          <Route path="/sales" element={<Sales data={data} api={api} />} />
          <Route path="/expenses" element={<Expenses data={data} api={api} />} />
          <Route path="/expenses/:category" element={<Expenses data={data} api={api} />} />
          <Route path="/complaints" element={<Complaints data={data} api={api} />} />
          <Route
            path="/notifications"
            element={<Notifications data={data} api={api} />}
          />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Sidebar({ unreadCount }) {
  const links = [
    ["/", "🏠", "Dashboard"],
    ["/production", "🏭", "Production"],
    ["/sales", "💰", "Sales"],
    ["/expenses", "💸", "Expenses"],
    ["/complaints", "📢", "Complaints"],
    ["/notifications", "🔔", "Notifications"],
  ];

  return (
    <aside className="sidebar">
      <Link to="/" className="brand">
        <img src="/logo.jpg" alt="Kruthika Farming" />
        <div>
          <strong>Kruthika Farming</strong>
          <span>Honey • Milk • Ghee</span>
        </div>
      </Link>

      <nav className="nav-list">
        {links.map(([to, icon, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            <span>{icon}</span>
            <span>{label}</span>
            {label === "Notifications" && unreadCount > 0 && (
              <b className="notification-badge">{unreadCount}</b>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="status-dot" />
        <span>Local data mode</span>
      </div>
    </aside>
  );
}

function Topbar({ unreadCount }) {
  const location = useLocation();
  const title =
    location.pathname === "/"
      ? "Farm Overview"
      : location.pathname.split("/")[1]?.replace("-", " ") || "Dashboard";

  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">KRUTHIKA FARMING</p>
        <h1>{title.charAt(0).toUpperCase() + title.slice(1)}</h1>
      </div>
      <div className="topbar-right">
        <span className="live-pill"><i /> Live</span>
        <Link className="icon-button" to="/notifications" title="Notifications">
          🔔
          {unreadCount > 0 && <b>{unreadCount}</b>}
        </Link>
      </div>
    </header>
  );
}

function Home({ data }) {
  const productTotals = Object.values(PRODUCTS).map((p) => ({
    ...p,
    ...totalsForProduct(data, p.key),
  }));

  const totalIncome = productTotals.reduce((s, p) => s + p.income, 0);
  const totalExpenses = data.expenses.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalProduction = productTotals.reduce((s, p) => s + p.produced, 0);
  const openComplaints = data.complaints.filter((x) => x.status === "Open").length;

  const chart = productTotals.map((p) => ({
    name: p.name,
    produced: p.produced,
    sold: p.sold,
  }));

  return (
    <div className="page">
      <section className="hero-card">
        <div>
          <p className="hero-kicker">WELCOME TO YOUR FARM DASHBOARD</p>
          <h2>Manage your farm in one simple place.</h2>
          <p>
            Track milk, ghee and honey production, sales, expenses and customer
            issues without needing an account or login.
          </p>
          <Link className="primary-btn" to="/production">Open Production</Link>
        </div>
        <img src="/logo.jpg" alt="" className="hero-logo" />
      </section>

      <div className="stats-grid">
        <Stat icon="🏭" label="Total Production" value={totalProduction} />
        <Stat icon="📦" label="Available Stock" value={productTotals.reduce((s, p) => s + p.stock, 0)} />
        <Stat icon="💰" label="Sales Income" value={money(totalIncome)} />
        <Stat icon="💸" label="Expenses" value={money(totalExpenses)} />
      </div>

      <div className="two-column">
        <section className="panel">
          <PanelTitle title="Production vs Sales" subtitle="Current totals by product" />
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="produced" name="Produced" fill="#4f8f4f" radius={[6, 6, 0, 0]} />
                <Bar dataKey="sold" name="Sold" fill="#e3a62f" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <PanelTitle title="Farm Snapshot" subtitle="Quick operational status" />
          <div className="snapshot-list">
            {productTotals.map((p) => (
              <Link className="snapshot-row" key={p.key} to={`/production/${p.key}`}>
                <span className="product-icon">{p.icon}</span>
                <span>
                  <strong>{p.name}</strong>
                  <small>{p.stock} {p.unit} available</small>
                </span>
                <b>{money(p.income)}</b>
              </Link>
            ))}
            <div className="snapshot-row">
              <span className="product-icon">📢</span>
              <span><strong>Open complaints</strong><small>Customer service</small></span>
              <b>{openComplaints}</b>
            </div>
          </div>
        </section>
      </div>

      <section className="quick-actions">
        <QuickAction to="/production" icon="🏭" title="Production" text="Add stock and manage product sales." />
        <QuickAction to="/sales" icon="💰" title="Sales" text="View every sale and income." />
        <QuickAction to="/expenses" icon="💸" title="Expenses" text="Track and edit farm expenses." />
        <QuickAction to="/complaints" icon="📢" title="Complaints" text="Resolve customer issues." />
      </section>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat-card">
      <span className="stat-icon">{icon}</span>
      <div><small>{label}</small><strong>{value}</strong></div>
    </div>
  );
}

function QuickAction({ to, icon, title, text }) {
  return (
    <Link to={to} className="quick-card">
      <span>{icon}</span>
      <div><strong>{title}</strong><p>{text}</p></div>
      <b>→</b>
    </Link>
  );
}

function Production({ data, api }) {
  return (
    <div className="page">
      <PageIntro
        title="Production"
        text="Add production for milk, ghee and honey, then use the product dashboard to manage sales and stock."
      />
      <div className="product-grid">
        {Object.values(PRODUCTS).map((p) => (
          <ProductCard key={p.key} product={p} data={data} api={api} />
        ))}
      </div>
    </div>
  );
}

function ProductCard({ product, data, api }) {
  const [quantity, setQuantity] = useState("");
  const [saleQty, setSaleQty] = useState("");
  const [price, setPrice] = useState("");
  const totals = totalsForProduct(data, product.key);

  const addProduction = () => {
    if (Number(quantity) <= 0) return;
    api.addProduction(product.key, quantity);
    setQuantity("");
  };

  const sell = () => {
    const result = api.addSale(product.key, saleQty, price);
    if (!result.ok) alert(result.message);
    else {
      setSaleQty("");
      setPrice("");
    }
  };

  return (
    <div className="product-card">
      <div className="product-heading">
        <span className="big-emoji">{product.icon}</span>
        <div><h3>{product.name}</h3><small>Measured in {product.unit}</small></div>
      </div>

      <div className="mini-stats">
        <div><span>Produced</span><b>{totals.produced}</b></div>
        <div><span>Sold</span><b>{totals.sold}</b></div>
        <div><span>Stock</span><b>{totals.stock}</b></div>
      </div>

      <label className="field-label">Add production</label>
      <div className="input-row">
        <input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder={`Quantity (${product.unit})`} />
        <button className="success-btn" onClick={addProduction}>Add</button>
      </div>

      <label className="field-label">Add sale</label>
      <div className="input-grid">
        <input type="number" min="0" value={saleQty} onChange={(e) => setSaleQty(e.target.value)} placeholder="Sale quantity" />
        <input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price / unit" />
      </div>
      <button className="secondary-btn full" onClick={sell}>Sell Product</button>

      <Link className="text-link" to={`/production/${product.key}`}>View product dashboard →</Link>
    </div>
  );
}

function ProductDetail({ data, api }) {
  const { product } = useParams();
  const p = PRODUCTS[product];

  if (!p) return <Navigate to="/production" replace />;

  const totals = totalsForProduct(data, p.key);
  const sales = data.sales.filter((x) => x.product === p.key);
  const production = data.production.filter((x) => x.product === p.key);

  const weekly = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    sales: 0,
  }));

  sales.forEach((s) => {
    const d = new Date(s.date);
    const index = (d.getDay() + 6) % 7;
    weekly[index].sales += Number(s.quantity || 0);
  });

  const [quantity, setQuantity] = useState("");
  const [saleQty, setSaleQty] = useState("");
  const [price, setPrice] = useState("");

  const sell = () => {
    const result = api.addSale(p.key, saleQty, price);
    if (!result.ok) alert(result.message);
    else { setSaleQty(""); setPrice(""); }
  };

  return (
    <div className="page">
      <Link to="/production" className="back-link">← Back to Production</Link>
      <PageIntro title={`${p.icon} ${p.name} Dashboard`} text={`Manage ${p.name.toLowerCase()} production, stock and sales.`} />

      <div className="stats-grid">
        <Stat icon="📦" label="Available Stock" value={`${totals.stock} ${p.unit}`} />
        <Stat icon="🏭" label="Total Produced" value={`${totals.produced} ${p.unit}`} />
        <Stat icon="🛒" label="Total Sold" value={`${totals.sold} ${p.unit}`} />
        <Stat icon="💰" label="Income" value={money(totals.income)} />
      </div>

      <div className="two-column">
        <section className="panel">
          <PanelTitle title="Weekly Sales" subtitle="Units sold by day" />
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={weekly}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f8f4f" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#4f8f4f" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="sales" stroke="#4f8f4f" fill="url(#salesFill)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <PanelTitle title="Quick Sale" subtitle={`Available: ${totals.stock} ${p.unit}`} />
          <div className="form-stack">
            <input type="number" value={saleQty} onChange={(e) => setSaleQty(e.target.value)} placeholder="Quantity" />
            <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price per unit" />
            <button className="primary-btn" onClick={sell}>Record Sale</button>
          </div>
          <hr />
          <PanelTitle title="Add Production" subtitle={`Unit: ${p.unit}`} />
          <div className="input-row">
            <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Production quantity" />
            <button className="success-btn" onClick={() => {
              if (Number(quantity) > 0) { api.addProduction(p.key, quantity); setQuantity(""); }
            }}>Add</button>
          </div>
        </section>
      </div>

      <section className="panel">
        <PanelTitle title="Recent Activity" subtitle="Production and sales entries" />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Type</th><th>Quantity</th><th>Price</th><th>Date</th></tr></thead>
            <tbody>
              {[...production.map((x) => ({ ...x, type: "Production", price: "-" })),
                ...sales.map((x) => ({ ...x, type: "Sale", price: money(x.quantity * x.price) }))]
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, 12)
                .map((x) => (
                  <tr key={`${x.type}-${x.id}`}>
                    <td><span className={`status ${x.type === "Sale" ? "warning" : "success"}`}>{x.type}</span></td>
                    <td>{x.quantity} {p.unit}</td>
                    <td>{x.price}</td>
                    <td>{new Date(x.date).toLocaleString()}</td>
                  </tr>
                ))}
              {production.length + sales.length === 0 && <tr><td colSpan="4" className="empty-cell">No activity yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Sales({ data }) {
  const totalIncome = data.sales.reduce((s, x) => s + Number(x.quantity || 0) * Number(x.price || 0), 0);

  const chartData = Object.values(PRODUCTS).map((p) => ({
    name: p.name,
    income: data.sales.filter((x) => x.product === p.key)
      .reduce((s, x) => s + Number(x.quantity || 0) * Number(x.price || 0), 0),
  }));

  return (
    <div className="page">
      <PageIntro title="Sales" text="Review product sales, quantities, customers and total income." />
      <div className="stats-grid">
        <Stat icon="🛒" label="Total Orders" value={data.sales.length} />
        <Stat icon="📦" label="Units Sold" value={data.sales.reduce((s, x) => s + Number(x.quantity || 0), 0)} />
        <Stat icon="💰" label="Total Income" value={money(totalIncome)} />
      </div>

      <div className="two-column">
        <section className="panel">
          <PanelTitle title="Income by Product" subtitle="Total sales income" />
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(v) => money(v)} />
                <Bar dataKey="income" fill="#4f8f4f" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <PanelTitle title="Sales Summary" subtitle="Latest transactions" />
          <div className="activity-list">
            {data.sales.slice(0, 6).map((s) => (
              <div className="activity-row" key={s.id}>
                <span>{PRODUCTS[s.product]?.icon || "📦"}</span>
                <div><strong>{s.quantity} {PRODUCTS[s.product]?.unit}</strong><small>{PRODUCTS[s.product]?.name} {s.customer ? `• ${s.customer}` : ""}</small></div>
                <b>{money(s.quantity * s.price)}</b>
              </div>
            ))}
            {data.sales.length === 0 && <div className="empty-state">No sales recorded yet.</div>}
          </div>
        </section>
      </div>

      <section className="panel">
        <PanelTitle title="All Sales" subtitle="Every recorded sale" />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Product</th><th>Quantity</th><th>Price / Unit</th><th>Total</th><th>Customer</th><th>Date</th></tr></thead>
            <tbody>
              {data.sales.map((s) => (
                <tr key={s.id}>
                  <td>{PRODUCTS[s.product]?.icon} {PRODUCTS[s.product]?.name}</td>
                  <td>{s.quantity} {PRODUCTS[s.product]?.unit}</td>
                  <td>{money(s.price)}</td>
                  <td><strong>{money(s.quantity * s.price)}</strong></td>
                  <td>{s.customer || "—"}</td>
                  <td>{new Date(s.date).toLocaleString()}</td>
                </tr>
              ))}
              {data.sales.length === 0 && <tr><td colSpan="6" className="empty-cell">No sales yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Expenses({ data, api }) {
  const { category: routeCategory } = useParams();
  const [category, setCategory] = useState(routeCategory || "Feed");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (routeCategory) setCategory(routeCategory);
  }, [routeCategory]);

  const filtered = routeCategory
    ? data.expenses.filter((x) => x.category.toLowerCase() === routeCategory.toLowerCase())
    : data.expenses;

  const total = filtered.reduce((s, x) => s + Number(x.amount || 0), 0);
  const categoryChart = EXPENSE_CATEGORIES.map((c) => ({
    name: c,
    value: data.expenses.filter((x) => x.category === c).reduce((s, x) => s + Number(x.amount || 0), 0),
  })).filter((x) => x.value > 0);

  const save = () => {
    if (!description || Number(amount) <= 0) return;
    if (editingId) api.updateExpense(editingId, category, description, amount, date);
    else api.addExpense(category, description, amount, date);
    setDescription("");
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setEditingId(null);
  };

  const edit = (item) => {
    setEditingId(item.id);
    setCategory(item.category);
    setDescription(item.description);
    setAmount(item.amount);
    setDate(item.date);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="page">
      <PageIntro title="Expenses" text="Record feed, medicine, wages, maintenance and other farm costs." />

      <div className="category-tabs">
        <Link to="/expenses" className={!routeCategory ? "selected" : ""}>All</Link>
        {EXPENSE_CATEGORIES.map((c) => (
          <Link key={c} to={`/expenses/${encodeURIComponent(c)}`} className={routeCategory?.toLowerCase() === c.toLowerCase() ? "selected" : ""}>{c}</Link>
        ))}
      </div>

      <div className="two-column">
        <section className="panel">
          <PanelTitle title={editingId ? "Edit Expense" : "Add Expense"} subtitle="All fields are stored locally in your browser" />
          <div className="form-grid">
            <label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label className="span-2">Description<input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Cattle feed purchase" /></label>
            <label>Amount<input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹ Amount" /></label>
          </div>
          <div className="button-row">
            <button className="primary-btn" onClick={save}>{editingId ? "Update Expense" : "Add Expense"}</button>
            {editingId && <button className="ghost-btn" onClick={() => { setEditingId(null); setDescription(""); setAmount(""); }}>Cancel</button>}
          </div>
        </section>

        <section className="panel">
          <PanelTitle title="Expense Breakdown" subtitle={routeCategory ? `${routeCategory} total` : "By category"} />
          <div className="expense-total">{money(total)}</div>
          <div className="chart-box small">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={categoryChart.length ? categoryChart : [{ name: "No data", value: 1 }]} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={3}>
                  {(categoryChart.length ? categoryChart : [{ name: "No data", value: 1 }]).map((x, i) => <Cell key={i} fill={["#4f8f4f", "#e3a62f", "#8b6f47", "#6e9f8d", "#9a9a9a"][i % 5]} />)}
                </Pie>
                <Tooltip formatter={(v) => money(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="panel">
        <PanelTitle title={routeCategory ? `${routeCategory} Expenses` : "Expense History"} subtitle={`${filtered.length} record(s)`} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map((x) => (
                <tr key={x.id}>
                  <td>{x.date}</td><td>{x.category}</td><td>{x.description}</td><td><strong>{money(x.amount)}</strong></td>
                  <td><div className="table-actions"><button onClick={() => edit(x)}>Edit</button><button className="danger-text" onClick={() => api.deleteExpense(x.id)}>Delete</button></div></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="5" className="empty-cell">No expenses recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Complaints({ data, api }) {
  const [customer, setCustomer] = useState("");
  const [text, setText] = useState("");

  const add = () => {
    if (!customer || !text) return;
    api.addComplaint(customer, text);
    setCustomer("");
    setText("");
  };

  return (
    <div className="page">
      <PageIntro title="Complaints" text="Track customer issues and mark them resolved when handled." />
      <section className="panel">
        <PanelTitle title="New Complaint" subtitle="Create a customer issue" />
        <div className="form-grid">
          <label>Customer<input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name" /></label>
          <label className="span-2">Complaint<input value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe the issue" /></label>
        </div>
        <button className="primary-btn" onClick={add}>Add Complaint</button>
      </section>

      <div className="complaint-list">
        {data.complaints.map((c) => (
          <div className={`complaint-card ${c.status === "Resolved" ? "resolved" : ""}`} key={c.id}>
            <div>
              <div className="complaint-title"><span>📢</span><strong>{c.customer}</strong><span className={`status ${c.status === "Resolved" ? "success" : "danger"}`}>{c.status}</span></div>
              <p>{c.text}</p>
              <small>{c.date}</small>
            </div>
            <div className="button-row">
              {c.status !== "Resolved" && <button className="success-btn" onClick={() => api.resolveComplaint(c.id)}>Resolve</button>}
              <button className="ghost-btn" onClick={() => api.deleteComplaint(c.id)}>Delete</button>
            </div>
          </div>
        ))}
        {data.complaints.length === 0 && <div className="empty-state panel">No complaints yet.</div>}
      </div>
    </div>
  );
}

function Notifications({ data, api }) {
  return (
    <div className="page">
      <PageIntro title="Notifications" text="Updates generated by production, sales, expenses and customer activity." />
      <div className="notification-list">
        {data.notifications.map((n) => (
          <div className={`notification-card ${n.status === "Unread" ? "unread" : ""}`} key={n.id}>
            <div className="notification-icon">🔔</div>
            <div className="notification-body">
              <strong>{n.type}</strong>
              <p>{n.message}</p>
              <small>{n.date} • Created by {n.createdBy} • {n.status}</small>
            </div>
            <div className="button-row">
              {n.status === "Unread" && <button className="success-btn" onClick={() => api.markRead(n.id)}>Mark Read</button>}
              <button className="danger-btn" onClick={() => api.deleteNotification(n.id)}>Delete</button>
            </div>
          </div>
        ))}
        {data.notifications.length === 0 && <div className="empty-state panel">No notifications yet.</div>}
      </div>
    </div>
  );
}

function About() {
  return (
    <div className="page narrow">
      <section className="about-card">
        <img src="/logo.jpg" alt="Kruthika Farming" />
        <p className="eyebrow">ABOUT KRUTHIKA FARMING</p>
        <h2>Simple technology for better farm management.</h2>
        <p>
          Kruthika Farming is a farm management platform designed to help track
          dairy production, expenses, sales and overall growth. This new version
          keeps the useful ideas from the original application while removing
          authentication and external Firebase dependencies.
        </p>
        <Link className="primary-btn" to="/">Back to Dashboard</Link>
      </section>
    </div>
  );
}

function PageIntro({ title, text }) {
  return <div className="page-intro"><div><p className="eyebrow">KRUTHIKA FARMING</p><h2>{title}</h2><p>{text}</p></div></div>;
}

function PanelTitle({ title, subtitle }) {
  return <div className="panel-title"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div></div>;
}

export default App;
