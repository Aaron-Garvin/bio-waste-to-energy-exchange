import React, { useState, useEffect } from 'react';
import { 
  Leaf, Shield, MapPin, Truck, Award, User, Settings, AlertTriangle, 
  IndianRupee, Activity, FileText, Plus, CheckCircle, RefreshCw, 
  Layers, LogOut, ChevronRight, Check, Eye, Trash, Bell, Download
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [userRole, setUserRole] = useState(localStorage.getItem('role') || '');
  const [userName, setUserName] = useState(localStorage.getItem('name') || '');
  const [authView, setAuthView] = useState('landing'); // landing, login, signup
  const [signupRole, setSignupRole] = useState('FARMER');
  
  // Auth Forms
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [lat, setLat] = useState('30.902');
  const [long, setLong] = useState('75.858');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // App states
  const [profile, setProfile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  // Sync token and role to local storage
  const login = (jwtToken, role, name) => {
    localStorage.setItem('token', jwtToken);
    localStorage.setItem('role', role);
    localStorage.setItem('name', name);
    setToken(jwtToken);
    setUserRole(role);
    setUserName(name);
    setAuthView('dashboard');
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('name');
    setToken('');
    setUserRole('');
    setUserName('');
    setProfile(null);
    setAuthView('landing');
  };

  // Fetch global profile & notifications when authenticated
  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchNotifications();
    }
  }, [token]);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_BASE}/users/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data);
      } else {
        logout();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setNotifications(data);
        setUnreadNotifications(data.filter(n => !n.read_bool).length);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markNotificationsRead = async () => {
    try {
      await fetch(`${API_BASE}/notifications/read`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 selection:bg-emerald-600 selection:text-white">
      {/* Top Government-Style Header */}
      <div className="bg-slate-100 border-b border-slate-200 px-6 py-1.5 flex justify-between items-center text-[11px] text-slate-500 font-medium">
        <div className="flex items-center space-x-3">
          <span>GOVERNMENT OF INDIA PILOT INITIATIVE</span>
          <span className="text-slate-300">|</span>
          <span>RURAL BIO-ENERGY INTEGRITY PORTAL</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>Language: English</span>
          <span>Screen Reader Access</span>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="sticky top-0 z-40 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => !token && setAuthView('landing')}>
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shadow-md">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center space-x-1.5">
              <span>Bio-Wealth Portal</span>
            </h1>
            <p className="text-[10px] text-emerald-700 font-bold tracking-wider uppercase">National Residue Exchange</p>
          </div>
        </div>

        {token ? (
          <div className="flex items-center space-x-6">
            {profile && (
              <div className="flex items-center space-x-2 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                <IndianRupee className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-semibold text-emerald-800">₹{profile.wallet_balance.toLocaleString()}</span>
              </div>
            )}

            {/* Notifications */}
            <div className="relative group">
              <button onClick={markNotificationsRead} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 relative transition">
                <Bell className="w-5 h-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
                )}
              </button>
              {/* Notifications Dropdown */}
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-4 hidden group-hover:block z-50">
                <h3 className="font-bold text-sm border-b border-slate-100 pb-2 mb-2 flex justify-between text-slate-800">
                  <span>Alerts & Notifications</span>
                  <span className="text-xs text-slate-500">{unreadNotifications} new</span>
                </h3>
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No new notifications.</p>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} className={`p-2 rounded-lg text-xs ${n.read_bool ? 'bg-slate-50 text-slate-500' : 'bg-emerald-50 text-emerald-800 border border-emerald-100/50'}`}>
                        {n.message}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-800">{userName}</p>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold tracking-wider border border-slate-200 uppercase">{userRole}</span>
              </div>
              <button 
                onClick={logout}
                className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 border border-slate-200 hover:border-rose-100 transition duration-200"
                title="Log Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-x-4">
            <button 
              onClick={() => setAuthView('login')}
              className="text-sm font-semibold text-slate-700 hover:text-slate-900 transition"
            >
              Sign In
            </button>
            <button 
              onClick={() => { setAuthView('signup'); setSignupRole('FARMER'); }}
              className="text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition shadow-sm"
            >
              Register Now
            </button>
          </div>
        )}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1">
        {authView === 'landing' && <LandingPage setAuthView={setAuthView} setSignupRole={setSignupRole} />}
        {authView === 'login' && <LoginForm login={login} setAuthView={setAuthView} setError={setError} setSuccess={setSuccess} error={error} success={success} />}
        {authView === 'signup' && <SignupForm login={login} role={signupRole} setAuthView={setAuthView} setError={setError} setSuccess={setSuccess} error={error} success={success} />}
        {authView === 'dashboard' && token && (
          <DashboardContainer role={userRole} token={token} profile={profile} fetchProfile={fetchProfile} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-6 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-600 mb-1">Ministry of New and Renewable Energy (MNRE) — Biofuel Initiative</p>
        <p>© 2026 Bio-Wealth National Marketplace. Fully Simulated Ledger and Payout Environment.</p>
      </footer>
    </div>
  );
}

// ----------------------------------------------------
// LANDING PAGE COMPONENT (Light themed, clear layout)
// ----------------------------------------------------
function LandingPage({ setAuthView, setSignupRole }) {
  const joinAs = (role) => {
    setSignupRole(role);
    setAuthView('signup');
  };

  return (
    <div className="px-6 py-16 max-w-7xl mx-auto space-y-20">
      {/* Banner / Hero Section */}
      <div className="text-center max-w-3xl mx-auto space-y-6">
        <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
          National Agricultural Waste Management Program
        </span>
        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight">
          Eliminate Crop Burning. <br/>
          <span className="text-emerald-600">Earn Fair Payouts & Profit Shares.</span>
        </h1>
        <p className="text-slate-600 text-base leading-relaxed">
          The Bio-Wealth National Exchange facilitates clean processing of crop residue into eco-fuels. Farmers receive standardized rates and transparent margin shares, fully tracked on a tamper-evident audit ledger.
        </p>
        <div className="flex justify-center space-x-4 pt-4">
          <button 
            onClick={() => { setSignupRole('FARMER'); setAuthView('signup'); }}
            className="px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-md flex items-center space-x-2"
          >
            <span>Register as Farmer / Seller</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setAuthView('login')}
            className="px-6 py-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold transition"
          >
            Portal Login
          </button>
        </div>
      </div>

      {/* Grid of Key Features */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center border border-emerald-100">
            <Activity className="w-5 h-5 text-emerald-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Yield Forecasting</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Get instant estimates of biofuel output (ethanol/biogas) from agricultural residue based on moisture levels.
          </p>
        </div>

        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100">
            <Layers className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Optimized Routes</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Automatic collection route building groups multiple farmer listings into optimized collection loops.
          </p>
        </div>

        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center border border-amber-100">
            <IndianRupee className="w-5 h-5 text-amber-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Dynamic Pricing</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Transparent pricing calculations based on quality, distance to processing centers, and current demand.
          </p>
        </div>

        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center border border-rose-100">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Fire Alerts</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Live NASA VIIRS active hotspots alerts prompt farmers to list residue immediately instead of burning.
          </p>
        </div>
      </div>

      {/* Role Selection / Action Panels */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-950 text-center">Select Your Portal Role</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 bg-white rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-600">AGRICULTURAL SECTOR</span>
              <h3 className="text-lg font-bold text-slate-900">Farmers & Residue Sellers</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                List residue (paddy/wheat straw, sugarcane bagasse), receive advance payouts on route booking, and track final profit-share top-ups.
              </p>
            </div>
            <button onClick={() => joinAs('FARMER')} className="mt-6 w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition">
              Register as Farmer
            </button>
          </div>

          <div className="p-6 bg-white rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <span className="text-[10px] uppercase tracking-wider font-bold text-blue-600">COLLECTION & PROCESSING</span>
              <h3 className="text-lg font-bold text-slate-900">NGOs & Biofuel Processors</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Locate local listings, aggregate collection routes, process biomass into bio-energy supplies, and manage ledger settlements.
              </p>
            </div>
            <button onClick={() => joinAs('NGO')} className="mt-6 w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs transition">
              Register as NGO / Processor
            </button>
          </div>

          <div className="p-6 bg-white rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm">
            <div className="space-y-3">
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-600">OFF-TAKER / ENTERPRISE</span>
              <h3 className="text-lg font-bold text-slate-900">Corporate Energy Buyers</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Source verified bio-energy fuels, place bulk contracts, and automatically generate verified ESG sustainability reports.
              </p>
            </div>
            <button onClick={() => joinAs('COMPANY')} className="mt-6 w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-xs transition">
              Register as Corporate Buyer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// AUTH FORM COMPONENTS (Light-themed Government Portal style)
// ----------------------------------------------------
function LoginForm({ login, setAuthView, setError, setSuccess, error, success }) {
  const [emailVal, setEmailVal] = useState('');
  const [passVal, setPassVal] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailVal, password: passVal })
      });
      const data = await res.json();
      if (res.ok) {
        login(data.token, data.role, data.name);
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Connection to server failed');
    }
  };

  return (
    <div className="max-w-md mx-auto my-16 p-8 bg-white border border-slate-200 rounded-xl shadow-md space-y-6">
      <div className="text-center space-y-1.5">
        <h2 className="text-xl font-bold text-slate-900">National Exchange Sign In</h2>
        <p className="text-xs text-slate-500">Access your role-based dashboard portal</p>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold">{error}</div>}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Register Email Address</label>
          <input 
            type="email" 
            required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={emailVal} 
            onChange={(e) => setEmailVal(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Password</label>
          <input 
            type="password" 
            required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={passVal} 
            onChange={(e) => setPassVal(e.target.value)}
          />
        </div>
        <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-sm">
          Enter Portal
        </button>
      </form>
      <p className="text-xs text-slate-500 text-center">
        New to the exchange? <span onClick={() => setAuthView('signup')} className="text-emerald-600 font-bold cursor-pointer underline">Register here</span>
      </p>
    </div>
  );
}

function SignupForm({ login, role, setAuthView, setError, setSuccess, error, success }) {
  const [emailVal, setEmailVal] = useState('');
  const [passVal, setPassVal] = useState('');
  const [nameVal, setNameVal] = useState('');
  const [phoneVal, setPhoneVal] = useState('');
  const [latVal, setLatVal] = useState(role === 'FARMER' ? '30.902' : '30.890');
  const [longVal, setLongVal] = useState(role === 'FARMER' ? '75.858' : '75.870');
  const [addressVal, setAddressVal] = useState('');
  const [districtVal, setDistrictVal] = useState('');
  const [stateVal, setStateVal] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          name: nameVal,
          email: emailVal,
          password: passVal,
          phone: phoneVal,
          lat: parseFloat(latVal),
          long: parseFloat(longVal),
          address: addressVal,
          district: districtVal,
          state: stateVal
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess('Registration successful! Please login.');
        setAuthView('login');
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (err) {
      setError('Connection to server failed');
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white border border-slate-200 rounded-xl shadow-md space-y-6">
      <div className="text-center space-y-1.5">
        <h2 className="text-xl font-bold text-slate-900">Exchange Registration</h2>
        <p className="text-xs text-slate-500">Signing up as: <strong className="text-emerald-700">{role}</strong></p>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold">{error}</div>}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Full Name / Organization Name</label>
          <input 
            type="text" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={nameVal} onChange={(e) => setNameVal(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Email Address</label>
          <input 
            type="email" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={emailVal} onChange={(e) => setEmailVal(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Password</label>
          <input 
            type="password" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={passVal} onChange={(e) => setPassVal(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Mobile Phone Number</label>
          <input 
            type="text" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={phoneVal} onChange={(e) => setPhoneVal(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1 text-slate-600">Latitude Coordinate</label>
            <input 
              type="text" required 
              className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
              value={latVal} onChange={(e) => setLatVal(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-slate-600">Longitude Coordinate</label>
            <input 
              type="text" required 
              className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
              value={longVal} onChange={(e) => setLongVal(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1 text-slate-600">District</label>
            <input 
              type="text" required placeholder="e.g. Ludhiana"
              className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
              value={districtVal} onChange={(e) => setDistrictVal(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-slate-600">State</label>
            <input 
              type="text" required placeholder="e.g. Punjab"
              className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
              value={stateVal} onChange={(e) => setStateVal(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Detailed Address / Landmark</label>
          <textarea 
            required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
            value={addressVal} onChange={(e) => setAddressVal(e.target.value)}
          />
        </div>
        <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-sm">
          Submit Registration
        </button>
      </form>
      <p className="text-xs text-slate-500 text-center">
        Already have an account? <span onClick={() => setAuthView('login')} className="text-emerald-600 font-bold cursor-pointer underline">Login here</span>
      </p>
    </div>
  );
}

// ----------------------------------------------------
// MAIN DASHBOARD ROUTER / CONTAINER
// ----------------------------------------------------
function DashboardContainer({ role, token, profile, fetchProfile }) {
  const [activeTab, setActiveTab] = useState('main'); // main, ledger, kyc, config, orders
  const [ledger, setLedger] = useState([]);

  useEffect(() => {
    fetchLedger();
  }, [token]);

  const fetchLedger = async () => {
    try {
      const res = await fetch(`${API_BASE}/ledger`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setLedger(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const verifyLedgerIntegrity = async () => {
    try {
      const res = await fetch(`${API_BASE}/ledger/verify`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.integrity) {
        alert('SUCCESS: Cryptographic Ledger Chain Verification PASSED! Integrity is secure.');
      } else {
        alert(`CRITICAL ALARM: Tampering detected! Chain integrity broken at transaction ID: ${data.failedEntryId}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex min-h-[82vh]">
      {/* Sidebar navigation */}
      <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col justify-between shadow-sm">
        <div className="space-y-6">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Portal Sections</span>
          <nav className="space-y-2">
            <button 
              onClick={() => setActiveTab('main')}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition flex items-center space-x-3 ${activeTab === 'main' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'hover:bg-slate-50 text-slate-600'}`}
            >
              <Activity className="w-4 h-4" />
              <span>Main Workspace</span>
            </button>
            <button 
              onClick={() => { setActiveTab('ledger'); fetchLedger(); }}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition flex items-center space-x-3 ${activeTab === 'ledger' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'hover:bg-slate-50 text-slate-600'}`}
            >
              <FileText className="w-4 h-4" />
              <span>Audit Ledger</span>
            </button>
            {role === 'ADMIN' && (
              <>
                <button 
                  onClick={() => setActiveTab('kyc')}
                  className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition flex items-center space-x-3 ${activeTab === 'kyc' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'hover:bg-slate-50 text-slate-600'}`}
                >
                  <Shield className="w-4 h-4" />
                  <span>KYC Verifications</span>
                </button>
                <button 
                  onClick={() => setActiveTab('config')}
                  className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition flex items-center space-x-3 ${activeTab === 'config' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'hover:bg-slate-50 text-slate-600'}`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Platform Config</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Info panel */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
          <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">System Information</h4>
          <div className="text-xs space-y-1 text-slate-500 font-medium">
            <p>Database: SQLite (Standard)</p>
            <p>Ledger Model: SHA-256 Audit</p>
            <p>Geospatial: Native Haversine</p>
          </div>
        </div>
      </aside>

      {/* Main Panel Content */}
      <section className="flex-1 p-8 space-y-8 bg-slate-50">
        {activeTab === 'main' && (
          <>
            {role === 'FARMER' && <FarmerDashboard token={token} profile={profile} fetchProfile={fetchProfile} />}
            {role === 'NGO' && <NgoDashboard token={token} profile={profile} fetchProfile={fetchProfile} />}
            {role === 'COMPANY' && <CompanyDashboard token={token} profile={profile} fetchProfile={fetchProfile} />}
            {role === 'ADMIN' && <AdminDashboard token={token} profile={profile} fetchProfile={fetchProfile} />}
          </>
        )}

        {activeTab === 'ledger' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">National Trust & Payout Ledger</h2>
                <p className="text-sm text-slate-600">Append-only audit trail logging all transaction splits and wallet settlements.</p>
              </div>
              {role === 'ADMIN' && (
                <button 
                  onClick={verifyLedgerIntegrity}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center space-x-2 shadow-sm"
                >
                  <Shield className="w-4 h-4" />
                  <span>Verify Ledger Integrity</span>
                </button>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-slate-600 font-mono text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4">TX ID</th>
                    <th className="px-6 py-4">Settle Type</th>
                    <th className="px-6 py-4">From Party</th>
                    <th className="px-6 py-4">To Party</th>
                    <th className="px-6 py-4">Amount (INR)</th>
                    <th className="px-6 py-4">Audit Signature Hash (SHA-256)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {ledger.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-8 text-slate-500 text-xs">No audit logs reported yet.</td>
                    </tr>
                  ) : (
                    ledger.map(entry => (
                      <tr key={entry.id} className="hover:bg-slate-50 text-slate-700">
                        <td className="px-6 py-4 font-mono text-emerald-600">#{entry.id}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            entry.entry_type === 'FARMER_PAYOUT' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                            entry.entry_type === 'PROFIT_SHARE_TOPUP' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            entry.entry_type === 'NGO_MARGIN' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                            'bg-slate-50 text-slate-700 border border-slate-200'
                          }`}>{entry.entry_type}</span>
                        </td>
                        <td className="px-6 py-4 text-slate-800">{entry.from_name || 'Escrow Vault'}</td>
                        <td className="px-6 py-4 text-slate-800">{entry.to_name}</td>
                        <td className="px-6 py-4 font-mono text-emerald-700">₹{entry.amount.toLocaleString()}</td>
                        <td className="px-6 py-4 font-mono text-[10px] text-slate-400 max-w-xs truncate" title={`Current Hash: ${entry.entry_hash}`}>
                          {entry.entry_hash.substring(0, 16)}...
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'kyc' && role === 'ADMIN' && <KycQueue token={token} />}
        {activeTab === 'config' && role === 'ADMIN' && <AdminConfig token={token} />}
      </section>
    </div>
  );
}

// ----------------------------------------------------
// FARMER DASHBOARD COMPONENT
// ----------------------------------------------------
function FarmerDashboard({ token, profile, fetchProfile }) {
  const [listings, setListings] = useState([]);
  const [fireAlerts, setFireAlerts] = useState([]);
  
  // Form states
  const [cropType, setCropType] = useState('Paddy straw');
  const [qty, setQty] = useState('');
  const [moisture, setMoisture] = useState(15);
  
  // Realtime estimation panel states
  const [estimates, setEstimates] = useState(null);

  useEffect(() => {
    fetchListings();
    fetchFireAlerts();
  }, []);

  // Recalculate estimates when input changes
  useEffect(() => {
    if (qty && parseFloat(qty) > 0) {
      calculateLiveEstimate();
    } else {
      setEstimates(null);
    }
  }, [cropType, qty, moisture]);

  const fetchListings = async () => {
    try {
      const res = await fetch(`${API_BASE}/listings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setListings(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchFireAlerts = async () => {
    try {
      const res = await fetch(`${API_BASE}/fire-alerts`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setFireAlerts(data);
    } catch (e) {
      console.error(e);
    }
  };

  const calculateLiveEstimate = async () => {
    try {
      const res = await fetch(`${API_BASE}/listings/estimate`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          crop_type: cropType,
          quantity_tonnes: parseFloat(qty),
          moisture_pct: parseFloat(moisture),
          lat: profile.lat,
          long: profile.long
        })
      });
      const data = await res.json();
      setEstimates(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    if (!qty) return;
    try {
      const res = await fetch(`${API_BASE}/listings`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          crop_type: cropType,
          quantity_tonnes: parseFloat(qty),
          moisture_pct: parseFloat(moisture),
          available_from: new Date().toISOString().split('T')[0],
          photo_url: '',
          lat: profile.lat,
          long: profile.long
        })
      });
      if (res.ok) {
        setQty('');
        setMoisture(15);
        fetchListings();
        fetchProfile();
        alert('Success: Listing submitted to the portal exchange.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8">
      {/* Alert banner for active FIRMS hotspots */}
      {fireAlerts.length > 0 && (
        <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start space-x-4 shadow-sm animate-pulse">
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-rose-600" />
          <div className="space-y-1">
            <h4 className="font-bold text-sm">Active Satellite Fire Detection Alert!</h4>
            <p className="text-xs text-rose-700 leading-relaxed">
              NASA FIRMS sensors reported active crop fire detection indexes near your locality. 
              Do not burn residue. Sell crop waste on the portal to obtain 30% advance on collection schedules.
            </p>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-8">
        {/* Create Listing Section */}
        <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Add Crop Residue Listing</h3>
            <p className="text-xs text-slate-500">Provide crop metrics to list your waste feedstock.</p>
          </div>

          <form onSubmit={handleCreateListing} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600">Crop Residue Category</label>
              <select 
                className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
                value={cropType} 
                onChange={(e) => setCropType(e.target.value)}
              >
                <option value="Paddy straw">Paddy straw</option>
                <option value="Sugarcane bagasse">Sugarcane bagasse</option>
                <option value="Cotton stalks">Cotton stalks</option>
                <option value="Wheat straw">Wheat straw</option>
                <option value="Maize stover">Maize stover</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600">Quantity (Tonnes)</label>
              <input 
                type="number" required placeholder="e.g. 15"
                className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900" 
                value={qty} 
                onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1 text-slate-600">
                <span>Moisture Ratio</span>
                <span className="text-emerald-700 font-bold">{moisture}%</span>
              </div>
              <input 
                type="range" min="5" max="80" 
                className="w-full accent-emerald-600" 
                value={moisture} 
                onChange={(e) => setMoisture(e.target.value)}
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center justify-center space-x-2 shadow-sm">
              <Plus className="w-4 h-4" />
              <span>Submit to Portal</span>
            </button>
          </form>
        </div>

        {/* Realtime Yield / Price Estimates */}
        <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Yield & Price Index Forecast</h3>
            <p className="text-xs text-slate-500">Live dynamic rates computed based on raw residue qualities.</p>

            {estimates ? (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Estimated Fuel Yield</span>
                  <p className="text-xl font-bold text-emerald-800 font-mono">
                    {estimates.yield_min.toLocaleString()} - {estimates.yield_max.toLocaleString()} <span className="text-xs text-slate-600">{estimates.unit}</span>
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Estimated Base Value Payout</span>
                  <p className="text-xl font-bold text-emerald-700 font-mono">
                    ₹{estimates.price_min.toLocaleString()} - ₹{estimates.price_max.toLocaleString()}
                  </p>
                </div>

                {/* Inspectable Formula details */}
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <p className="font-bold text-slate-700">Dynamic Pricing Formulation:</p>
                  <p className="font-mono text-emerald-800 text-xs">Payout = Base * Quality * Distance * Demand</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-500 font-mono text-[10px]">
                    <li>Regional Base Rate: ₹{estimates.breakdown.base_rate} / tonne</li>
                    <li>Quality Factor (Moisture): {estimates.breakdown.quality_factor}x</li>
                    <li>Depot Distance Multiplier: {estimates.breakdown.distance_factor}x ({estimates.breakdown.min_ngo_dist_km} km)</li>
                    <li>Market Demand Index: {estimates.breakdown.demand_multiplier}x</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500 font-medium bg-slate-50">
                Adjust quantity and category to query dynamic estimation tables.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Farmer Listings Table */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Your Agricultural Listings</h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 font-mono text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Crop category</th>
                <th className="px-6 py-4">Volume (T)</th>
                <th className="px-6 py-4">Moisture</th>
                <th className="px-6 py-4">Forecast Fuel Yield</th>
                <th className="px-6 py-4">Settle Base Payout</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {listings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-500 text-xs">No listings cataloged yet.</td>
                </tr>
              ) : (
                listings.map(l => (
                  <tr key={l.id} className="hover:bg-slate-50 text-slate-700">
                    <td className="px-6 py-4 font-mono text-emerald-700">#{l.id}</td>
                    <td className="px-6 py-4">{l.crop_type}</td>
                    <td className="px-6 py-4 font-mono">{l.quantity_tonnes} tonnes</td>
                    <td className="px-6 py-4 font-mono">{l.moisture_pct}%</td>
                    <td className="px-6 py-4 font-mono text-emerald-800">{l.yield_estimate_min} - {l.yield_estimate_max} units</td>
                    <td className="px-6 py-4 font-mono text-emerald-700">₹{l.price_estimate_min.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                        l.status === 'LISTED' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                        l.status === 'SCHEDULED' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        l.status === 'COLLECTED' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                        l.status === 'PROCESSED' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                        'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }`}>{l.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// NGO DASHBOARD COMPONENT
// ----------------------------------------------------
function NgoDashboard({ token, profile, fetchProfile }) {
  const [listings, setListings] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [conCropType, setConCropType] = useState('Paddy straw');
  const [conInputQty, setConInputQty] = useState('');
  const [conOutputQty, setConOutputQty] = useState('');
  const [logSelectedListings, setLogSelectedListings] = useState([]);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const res = await fetch(`${API_BASE}/listings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setListings(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectListing = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const runClustering = async () => {
    if (selectedIds.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/clusters/cluster-and-route`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ listing_ids: selectedIds })
      });
      const data = await res.json();
      setClusters(data);
    } catch (e) {
      console.error(e);
    }
  };

  const confirmRoute = async (cluster) => {
    try {
      const res = await fetch(`${API_BASE}/clusters/confirm`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          listing_ids: cluster.listings.map(l => l.id),
          route_order: cluster.route_order
        })
      });
      if (res.ok) {
        alert('Route Confirmed! 30% advance payout released.');
        setSelectedIds([]);
        setClusters([]);
        fetchListings();
        fetchProfile();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const collectListing = async (listingId) => {
    try {
      const res = await fetch(`${API_BASE}/listings/collect`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ listing_id: listingId })
      });
      if (res.ok) {
        alert('Residue collected! Remaining payout released.');
        fetchListings();
        fetchProfile();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogConversion = async (e) => {
    e.preventDefault();
    if (logSelectedListings.length === 0 || !conInputQty || !conOutputQty) return;
    try {
      const res = await fetch(`${API_BASE}/conversion/log`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          listing_ids: logSelectedListings.map(Number),
          crop_type: conCropType,
          input_tonnage: parseFloat(conInputQty),
          output_quantity: parseFloat(conOutputQty),
          output_unit: conCropType === 'Paddy straw' || conCropType === 'Wheat straw' ? 'litres' : 'm3'
        })
      });
      if (res.ok) {
        alert('Conversion recorded and Biofuel supply posted to marketplace!');
        setConInputQty('');
        setConOutputQty('');
        setLogSelectedListings([]);
        fetchListings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid md:grid-cols-3 gap-8">
        
        {/* Open listings map/radius search mockup */}
        <div className="md:col-span-2 p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Regional Listing Allocator Map</h3>
              <p className="text-xs text-slate-500">Group listings to construct optimal transport pickup paths.</p>
            </div>
            <button 
              onClick={runClustering}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition shadow-sm"
            >
              Run DBSCAN Clustering
            </button>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Nearby Listings (15km radius)</span>
            <div className="space-y-2">
              {listings.filter(l => l.status === 'LISTED').map(l => (
                <div key={l.id} className={`p-4 rounded-lg border flex items-center justify-between transition bg-white ${selectedIds.includes(l.id) ? 'border-emerald-500 bg-emerald-50/20' : 'border-slate-200 hover:border-slate-300'}`}>
                  <div className="flex items-center space-x-3">
                    <input 
                      type="checkbox" 
                      className="accent-emerald-600 h-4 w-4 rounded" 
                      checked={selectedIds.includes(l.id)} 
                      onChange={() => handleSelectListing(l.id)} 
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-800">{l.crop_type} ({l.quantity_tonnes} T) — {l.moisture_pct}% moisture</p>
                      <p className="text-xs text-slate-500 flex items-center space-x-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" />
                        <span>Lat: {l.lat}, Long: {l.long} (District: Ludhiana)</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-emerald-700">Est. ₹{l.price_estimate_min.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Suggested Route Output */}
        <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-900">Optimized Route Builder</h3>
          <p className="text-xs text-slate-500">Pickup loops configured using nearest-depot routing.</p>

          {clusters.length > 0 ? (
            <div className="space-y-4">
              {clusters.map((cluster) => (
                <div key={cluster.cluster_id} className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                  <div className="flex justify-between items-center text-xs font-bold text-emerald-800">
                    <span>Route Index #{cluster.cluster_id}</span>
                    <span>Total Weight: {cluster.total_tonnage} T</span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Optimal Stops Sequence:</p>
                    {cluster.listings.map((l, idx) => (
                      <div key={l.id} className="text-xs flex items-center space-x-2 text-slate-700 font-medium">
                        <span className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center font-bold text-[10px]">{idx + 1}</span>
                        <span>Farmer stop #{l.id} ({l.crop_type})</span>
                      </div>
                    ))}
                  </div>
                  <button 
                    onClick={() => confirmRoute(cluster)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition shadow-sm"
                  >
                    Confirm Route & Payout 30% Advance
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500 font-medium bg-slate-50">
              Select listings on the map and run route optimizer.
            </div>
          )}
        </div>
      </div>

      {/* Active Scheduled Routes checklist */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Active Collection Tasks</h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 font-mono text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Listing ID</th>
                <th className="px-6 py-4">Crop Category</th>
                <th className="px-6 py-4">Volume (T)</th>
                <th className="px-6 py-4">Coordinates</th>
                <th className="px-6 py-4">Current Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {listings.filter(l => l.status === 'SCHEDULED' || l.status === 'COLLECTED').length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500 text-xs">No active scheduled stops to collect.</td>
                </tr>
              ) : (
                listings.filter(l => l.status === 'SCHEDULED' || l.status === 'COLLECTED').map(l => (
                  <tr key={l.id} className="hover:bg-slate-50 text-slate-700">
                    <td className="px-6 py-4 font-mono text-emerald-700">#{l.id}</td>
                    <td className="px-6 py-4">{l.crop_type}</td>
                    <td className="px-6 py-4 font-mono">{l.quantity_tonnes} tonnes</td>
                    <td className="px-6 py-4 text-slate-500 font-mono">Lat: {l.lat}, Lng: {l.long}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${l.status === 'SCHEDULED' ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>{l.status}</span>
                    </td>
                    <td className="px-6 py-4">
                      {l.status === 'SCHEDULED' ? (
                        <button 
                          onClick={() => collectListing(l.id)}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded text-xs transition shadow-sm"
                        >
                          Confirm Collection
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500 flex items-center space-x-1 font-bold">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          <span>Collected</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Conversion Logging Form */}
      <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Record Processing & Conversion Output</h3>
          <p className="text-xs text-slate-500">Record the quantity of raw waste feedstock converted and post biofuel to buyers.</p>
        </div>

        <form onSubmit={handleLogConversion} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600">Select Collected Listings to Process</label>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 max-h-36 overflow-y-auto space-y-2">
                {listings.filter(l => l.status === 'COLLECTED').map(l => (
                  <div key={l.id} className="flex items-center space-x-2 text-xs text-slate-700 font-medium">
                    <input 
                      type="checkbox" 
                      className="accent-emerald-600" 
                      value={l.id} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setLogSelectedListings(prev => 
                          e.target.checked ? [...prev, val] : prev.filter(i => i !== val)
                        );
                      }} 
                    />
                    <span>Listing #{l.id} ({l.crop_type} - {l.quantity_tonnes} T)</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600">Crop category</label>
                <select 
                  className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                  value={conCropType} onChange={(e) => setConCropType(e.target.value)}
                >
                  <option value="Paddy straw">Paddy straw</option>
                  <option value="Sugarcane bagasse">Sugarcane bagasse</option>
                  <option value="Cotton stalks">Cotton stalks</option>
                  <option value="Wheat straw">Wheat straw</option>
                  <option value="Maize stover">Maize stover</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-600">Input Waste (T)</label>
                  <input 
                    type="number" required placeholder="e.g. 15"
                    className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                    value={conInputQty} onChange={(e) => setConInputQty(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-600">Output Biofuel Quantity</label>
                  <input 
                    type="number" required placeholder="Litres / m3"
                    className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                    value={conOutputQty} onChange={(e) => setConOutputQty(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center justify-center space-x-2 shadow-sm">
            <RefreshCw className="w-4 h-4" />
            <span>Process Residue & Publish Supplies</span>
          </button>
        </form>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// COMPANY DASHBOARD COMPONENT
// ----------------------------------------------------
function CompanyDashboard({ token, profile, fetchProfile }) {
  const [demand, setDemand] = useState([]);
  const [supplies, setSupplies] = useState([]);
  const [orders, setOrders] = useState([]);
  
  // Demand Form
  const [bioGrade, setBioGrade] = useState('Ethanol (2G)');
  const [volNeeded, setVolNeeded] = useState('');
  const [deadline, setDeadline] = useState('');
  const [delLocation, setDelLocation] = useState('');

  useEffect(() => {
    fetchDemand();
    fetchSupplies();
    fetchOrders();
  }, []);

  const fetchDemand = async () => {
    try {
      const res = await fetch(`${API_BASE}/demand`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setDemand(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSupplies = async () => {
    try {
      const res = await fetch(`${API_BASE}/supplies`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSupplies(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${API_BASE}/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setOrders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handlePostDemand = async (e) => {
    e.preventDefault();
    if (!volNeeded) return;
    try {
      const res = await fetch(`${API_BASE}/demand`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          biofuel_grade: bioGrade,
          volume_needed: parseFloat(volNeeded),
          delivery_deadline: deadline,
          delivery_location: delLocation
        })
      });
      if (res.ok) {
        setVolNeeded('');
        setDeadline('');
        setDelLocation('');
        fetchDemand();
        alert('Demand request posted successfully!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const placeOrder = async (supplyId, qty) => {
    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          demand_request_id: demand[0]?.id || 1, // fallback linkage
          supply_id: supplyId,
          quantity: qty
        })
      });
      if (res.ok) {
        alert('Order placed successfully! NGO notified.');
        fetchSupplies();
        fetchOrders();
      } else {
        const errorData = await res.json();
        alert(`Error: ${errorData.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const confirmDelivery = async (orderId) => {
    try {
      const updateStatus = async (statusVal) => {
        await fetch(`${API_BASE}/orders/update-status`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
          },
          body: JSON.stringify({ order_id: orderId, status: statusVal })
        });
      };

      await updateStatus('DELIVERED');
      await updateStatus('PAID');
      
      alert('Order marked DELIVERED and PAID. Downstream Profit split top-ups processed.');
      fetchOrders();
      fetchProfile();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Post demand form */}
        <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-900">Post Biofuel Demand Request</h3>
          <p className="text-xs text-slate-500">Alert processing partners of your required green energy feedstock.</p>

          <form onSubmit={handlePostDemand} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600">Biofuel Grade</label>
              <select 
                className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                value={bioGrade} onChange={(e) => setBioGrade(e.target.value)}
              >
                <option value="Ethanol (2G)">Ethanol (2G)</option>
                <option value="Biogas/CBG">Biogas/CBG</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600">Volume Required (Litres / m³)</label>
              <input 
                type="number" required placeholder="e.g. 5000"
                className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                value={volNeeded} onChange={(e) => setVolNeeded(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600">Delivery Deadline</label>
                <input 
                  type="date" required
                  className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                  value={deadline} onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600">Delivery Location</label>
                <input 
                  type="text" required placeholder="Plant Address"
                  className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
                  value={delLocation} onChange={(e) => setDelLocation(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center justify-center space-x-2 shadow-sm">
              <Plus className="w-4 h-4" />
              <span>Post Request</span>
            </button>
          </form>
        </div>

        {/* Matches / NGO Supply Pool */}
        <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-900">Available NGO Biofuel Supplies</h3>
          <p className="text-xs text-slate-500">Browse verified processing partners biofuel lots and place direct purchases.</p>

          <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
            {supplies.length === 0 ? (
              <div className="h-48 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500 font-medium bg-slate-50">
                No active supplies matching biofuel specifications are online.
              </div>
            ) : (
              supplies.map(s => (
                <div key={s.id} className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between transition hover:border-emerald-500 bg-white">
                  <div>
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{s.grade}</span>
                    <p className="text-sm font-bold mt-2 text-slate-800">{s.quantity_available} {s.unit} available</p>
                    <p className="text-xs text-slate-500">NGO Partner: {s.ngo_name}</p>
                  </div>
                  <div className="text-right space-y-2">
                    <p className="text-sm font-bold text-emerald-700">₹{s.price_per_unit}/{s.unit}</p>
                    <button 
                      onClick={() => placeOrder(s.id, s.quantity_available)}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition shadow-sm"
                    >
                      Buy All
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Orders List & Certificates download */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Your Biofuel Orders</h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 font-mono text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">NGO Supplier</th>
                <th className="px-6 py-4">Quantity</th>
                <th className="px-6 py-4">Cost</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Actions & Certs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500 text-xs">No orders placed yet.</td>
                </tr>
              ) : (
                orders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50 text-slate-700">
                    <td className="px-6 py-4 font-mono text-emerald-700">#ORD-{o.id}</td>
                    <td className="px-6 py-4">{o.ngo_name}</td>
                    <td className="px-6 py-4 font-mono">{o.quantity} units</td>
                    <td className="px-6 py-4 font-mono text-emerald-700">₹{o.agreed_price.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                        o.status === 'PLACED' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                        o.status === 'CONFIRMED' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        o.status === 'DELIVERED' ? 'bg-teal-50 text-teal-700 border-teal-100' :
                        'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }`}>{o.status}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        {o.status === 'PLACED' && (
                          <button 
                            onClick={() => confirmDelivery(o.id)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition shadow-sm"
                          >
                            Mark Delivered
                          </button>
                        )}
                        {(o.status === 'DELIVERED' || o.status === 'PAID') && (
                          <a 
                            href={`${API_BASE}/orders/${o.id}/certificate`} 
                            download 
                            className="text-xs bg-slate-100 hover:bg-slate-200 text-emerald-700 font-bold px-3 py-1 rounded border border-slate-300 transition flex items-center space-x-1 shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Impact PDF</span>
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// ADMIN DASHBOARD COMPONENT
// ----------------------------------------------------
function AdminDashboard({ token, profile, fetchProfile }) {
  const [kycQueue, setKycQueue] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    fetchKycQueue();
    fetchAnalytics();
  }, []);

  const fetchKycQueue = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/kyc-queue`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setKycQueue(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/analytics`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setAnalytics(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleKyc = async (userId, statusVal) => {
    try {
      const res = await fetch(`${API_BASE}/admin/kyc-verify`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ user_id: userId, status: statusVal })
      });
      if (res.ok) {
        alert(`KYC status updated successfully to ${statusVal}!`);
        fetchKycQueue();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-8">
      {/* Analytics Summary */}
      {analytics && (
        <div className="grid md:grid-cols-4 gap-6">
          <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-2">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Straw Diverted</span>
            <p className="text-2xl font-extrabold font-mono text-emerald-700">{analytics.diverted_tonnes} T</p>
            <p className="text-[10px] text-slate-400 font-medium">Prevented from open burning</p>
          </div>
          <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-2">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Avoided CO₂</span>
            <p className="text-2xl font-extrabold font-mono text-teal-700">{analytics.co2_offset} T</p>
            <p className="text-[10px] text-slate-400 font-medium">Estimated offset index</p>
          </div>
          <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-2">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Farmer Revenue</span>
            <p className="text-2xl font-extrabold font-mono text-amber-600">₹{analytics.farmer_income.toLocaleString()}</p>
            <p className="text-[10px] text-slate-400 font-medium">Earnings generated</p>
          </div>
          <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-2">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Fulfilled Orders</span>
            <p className="text-2xl font-extrabold font-mono text-indigo-700">{analytics.total_orders}</p>
            <p className="text-[10px] text-slate-400 font-medium">Transactions complete</p>
          </div>
        </div>
      )}

      {/* KYC Approvals queue */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">KYC Verification Queue</h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 font-mono text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">User ID</th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Verification documents</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {kycQueue.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500 text-xs">No pending KYC verifications.</td>
                </tr>
              ) : (
                kycQueue.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50 text-slate-700">
                    <td className="px-6 py-4 font-mono text-emerald-700">#{user.id}</td>
                    <td className="px-6 py-4 text-slate-800">{user.name}</td>
                    <td className="px-6 py-4 font-mono">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">{user.role}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs font-semibold">
                      <p>{user.email}</p>
                      <p>{user.phone}</p>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-500">
                      License & registration.pdf
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => handleKyc(user.id, 'VERIFIED')}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition shadow-sm"
                        >
                          Approve
                        </button>
                        <button 
                          onClick={() => handleKyc(user.id, 'REJECTED')}
                          className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 font-bold rounded text-xs transition"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// ADMIN CONFIG PANEL
// ----------------------------------------------------
function AdminConfig({ token }) {
  const [splitFarmer, setSplitFarmer] = useState(40);
  const [splitNgo, setSplitNgo] = useState(40);
  const [splitPlatform, setSplitPlatform] = useState(20);
  const [advancePct, setAdvancePct] = useState(30);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/config`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSplitFarmer(data.profit_split_farmer_pct);
        setSplitNgo(data.profit_split_ngo_pct);
        setSplitPlatform(data.profit_split_platform_pct);
        setAdvancePct(data.advance_payment_pct);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (splitFarmer + splitNgo + splitPlatform !== 100) {
      alert('ERROR: Profit Split Percentages must sum to exactly 100%');
      return;
    }

    try {
      const baseRates = {
        'Paddy straw': 2500,
        'Sugarcane bagasse': 3000,
        'Cotton stalks': 2200,
        'Wheat straw': 2700,
        'Maize stover': 2000
      };
      const emissionFactors = {
        'Paddy straw': 1.6,
        'Sugarcane bagasse': 1.5,
        'Cotton stalks': 1.7,
        'Wheat straw': 1.6,
        'Maize stover': 1.5
      };
      const moistureBaselines = {
        'Paddy straw': 15,
        'Sugarcane bagasse': 50,
        'Cotton stalks': 12,
        'Wheat straw': 12,
        'Maize stover': 15
      };

      const res = await fetch(`${API_BASE}/admin/config`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          profit_split_farmer_pct: parseFloat(splitFarmer),
          profit_split_ngo_pct: parseFloat(splitNgo),
          profit_split_platform_pct: parseFloat(splitPlatform),
          base_rate_per_crop: baseRates,
          emission_factor_per_crop: emissionFactors,
          advance_payment_pct: parseFloat(advancePct),
          default_moisture_baseline_per_crop: moistureBaselines
        })
      });

      if (res.ok) {
        alert('Configuration saved successfully!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-8 bg-white border border-slate-200 rounded-xl shadow-sm space-y-6">
      <h3 className="text-lg font-bold text-slate-900">Platform Configuration Panel</h3>
      <p className="text-xs text-slate-500">Configure global profit sharing, advance percentages, and rates live.</p>

      <form onSubmit={handleSaveConfig} className="space-y-4 max-w-md">
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Farmer Profit Split Ratio (%)</label>
          <input 
            type="number" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
            value={splitFarmer} onChange={(e) => setSplitFarmer(parseInt(e.target.value))}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">NGO Profit Split Ratio (%)</label>
          <input 
            type="number" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
            value={splitNgo} onChange={(e) => setSplitNgo(parseInt(e.target.value))}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Platform Split Commission (%)</label>
          <input 
            type="number" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
            value={splitPlatform} onChange={(e) => setSplitPlatform(parseInt(e.target.value))}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600">Escrow Advance Ratio (%)</label>
          <input 
            type="number" required 
            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-600 text-slate-900"
            value={advancePct} onChange={(e) => setAdvancePct(parseInt(e.target.value))}
          />
        </div>

        <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-sm">
          Save Configuration
        </button>
      </form>
    </div>
  );
}

// Simple KYC Queue list helper
function KycQueue({ token }) {
  const [kycQueue, setKycQueue] = useState([]);

  useEffect(() => {
    fetchKycQueue();
  }, []);

  const fetchKycQueue = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/kyc-queue`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setKycQueue(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleKyc = async (userId, statusVal) => {
    try {
      const res = await fetch(`${API_BASE}/admin/kyc-verify`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ user_id: userId, status: statusVal })
      });
      if (res.ok) {
        alert(`KYC status updated successfully to ${statusVal}!`);
        fetchKycQueue();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">KYC Verification Queue</h3>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 font-mono text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">User ID</th>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Contact</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {kycQueue.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-slate-500 text-xs">No pending KYC verifications.</td>
              </tr>
            ) : (
              kycQueue.map(user => (
                <tr key={user.id} className="hover:bg-slate-50 text-slate-700">
                  <td className="px-6 py-4 font-mono text-emerald-700">#{user.id}</td>
                  <td className="px-6 py-4 text-slate-800">{user.name}</td>
                  <td className="px-6 py-4 font-mono">
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">{user.role}</span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs font-semibold">
                    <p>{user.email}</p>
                    <p>{user.phone}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => handleKyc(user.id, 'VERIFIED')}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition shadow-sm"
                      >
                        Approve
                      </button>
                      <button 
                        onClick={() => handleKyc(user.id, 'REJECTED')}
                        className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 font-bold rounded text-xs transition"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
