import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ShoppingCart, Package, CreditCard, ShieldCheck, Menu, X, Plus, Trash2, CheckCircle, Clock, AlertCircle, Search, Filter, Settings as SettingsIcon, Zap, Route, Wallet, User as UserIcon, Truck, ZoomIn, ZoomOut, RefreshCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Three.js Background Component ---
const ThreeBackground = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    mountRef.current.appendChild(renderer.domElement);

    // Particles
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = 2000;
    const posArray = new Float32Array(particlesCount * 3);

    for (let i = 0; i < particlesCount * 3; i++) {
      posArray[i] = (Math.random() - 0.5) * 10;
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particlesMaterial = new THREE.PointsMaterial({
      size: 0.005,
      color: '#00f2ff',
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });

    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particlesMesh);

    camera.position.z = 2;

    const animate = () => {
      requestAnimationFrame(animate);
      particlesMesh.rotation.y += 0.001;
      particlesMesh.rotation.x += 0.0005;
      renderer.render(scene, camera);
    };

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} id="bg-canvas" />;
};

// --- Types ---
interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  tags: string;
}

interface Order {
  id: number;
  customer_name: string;
  customer_phone: string;
  contact_method: string;
  order_details: string;
  status: string;
  attachment: string;
  payment_proof: string;
  tracking_info?: string;
}

interface Category {
  id: number;
  name: string;
}

interface User {
  phone: string;
  name: string;
  balance: number;
  created_at: string;
}

// --- Components ---
function MyOrdersView({ userPhone }: { userPhone: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/user/orders?phone=${userPhone}`)
      .then(res => res.json())
      .then(data => {
        setOrders(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [userPhone]);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-neon-blue"></div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-black text-white font-display mb-2">طلباتي <span className="text-neon-blue">الرقمية</span></h2>
        <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px]">Your Transaction History</p>
      </div>

      {orders.length === 0 ? (
        <div className="glass-card rounded-[3rem] p-20 text-center border-dashed border-white/10">
          <Package className="w-16 h-16 text-slate-700 mx-auto mb-6" />
          <p className="text-slate-400 font-bold">لا توجد طلبات سابقة مسجلة في بروتوكولك.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {orders.map(order => (
            <div key={order.id} className="glass-card rounded-[2.5rem] p-8 border-white/5 flex flex-col md:flex-row gap-6 items-center">
              <div className="bg-black/40 w-20 h-20 rounded-2xl flex items-center justify-center shrink-0 border border-white/10">
                <Zap className="text-neon-blue w-8 h-8" />
              </div>
              <div className="flex-1 text-center md:text-right">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                  <span className="text-neon-blue font-black text-sm">#{order.id}</span>
                  <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                    order.status === 'new' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 
                    order.status === 'approved' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    order.status === 'paid' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                    order.status === 'processing' ? 'bg-neon-blue/10 text-neon-blue border-neon-blue/20 shadow-[0_0_10px_rgba(0,242,255,0.2)]' :
                    order.status === 'shipped' ? 'bg-neon-blue/10 text-neon-blue border-neon-blue/20' :
                    order.status === 'rejected' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                    'bg-slate-500/10 text-slate-400 border-slate-500/20'
                  }`}>
                    {order.status === 'new' ? 'انتظار الموافقة' : 
                     order.status === 'approved' ? 'بانتظار الدفع' :
                     order.status === 'pending_confirmation' ? 'جاري تأكيد الدفع' :
                     order.status === 'paid' ? 'مدفوع' :
                     order.status === 'processing' ? 'جاري التجهيز' :
                     order.status === 'shipped' ? 'تم الشحن' : 
                     order.status === 'rejected' ? 'مرفوض' : 'مكتمل'}
                  </span>
                </div>
                <p className="text-white font-bold mb-1">{order.order_details.split('\n')[1] || order.order_details}</p>
                <p className="text-slate-500 text-[10px] font-bold">{new Date(order.created_at as any).toLocaleString()}</p>
              </div>
              
              {order.status === 'shipped' && order.tracking_info && (
                <div className="bg-neon-blue/10 border border-neon-blue/20 px-6 py-4 rounded-2xl flex flex-col gap-1 items-center md:items-end">
                  <span className="text-[8px] font-black text-neon-blue uppercase tracking-widest">كود التتبع</span>
                  <span className="text-white font-mono text-sm font-bold">{order.tracking_info}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Components ---

export default function App() {
  const [view, setView] = useState<'store' | 'admin' | 'payment' | 'orders'>('store');
  const [products, setProducts] = useState<Product[]>([]);
  const [adminKey, setAdminKey] = useState<string>('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [userPhone, setUserPhone] = useState<string | null>(localStorage.getItem('user_phone'));
  const [userName, setUserName] = useState<string | null>(localStorage.getItem('user_name'));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authData, setAuthData] = useState({ phone: '', password: '', name: '' });
  const [authError, setAuthError] = useState('');

  // Sync profile and balance
  useEffect(() => {
    if (userPhone) {
      fetch(`/api/user/profile?phone=${userPhone}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setBalance(data.user.balance);
            setUserName(data.user.name);
          } else {
            handleLogout();
          }
        })
        .catch(console.error);
    }
  }, [userPhone]);

  const handleLogout = () => {
    localStorage.removeItem('user_phone');
    localStorage.removeItem('user_name');
    setUserPhone(null);
    setUserName(null);
    setBalance(0);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      });
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('user_phone', data.user.phone);
        localStorage.setItem('user_name', data.user.name);
        setUserPhone(data.user.phone);
        setUserName(data.user.name);
        setBalance(data.user.balance);
        setIsAuthModalOpen(false);
        setAuthData({ phone: '', password: '', name: '' });
      } else {
        setAuthError(data.error);
      }
    } catch (err) {
      setAuthError('حدث خطأ في الاتصال بالسيرفر');
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg text-slate-100 font-sans selection:bg-neon-blue/30" dir="rtl">
      <ThreeBackground />
      
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-black/40 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView('store')}>
              <div className="bg-gradient-to-br from-neon-blue to-neon-purple p-2 rounded-xl shadow-[0_0_15px_rgba(0,242,255,0.4)] group-hover:scale-110 transition-transform">
                <Zap className="text-white w-6 h-6 fill-current" />
              </div>
              <span className="text-2xl font-black tracking-tight text-white font-display">Syper <span className="text-neon-blue">idleb x</span></span>
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-10">
              {userPhone ? (
                <div className="flex items-center gap-3 bg-neon-blue/10 border border-neon-blue/20 px-4 py-2 rounded-2xl shadow-[0_0_15px_rgba(0,242,255,0.1)] group/balance cursor-pointer" onClick={() => setView('orders')}>
                  <div className="bg-neon-blue/20 p-1.5 rounded-lg">
                    <UserIcon size={14} className="text-neon-blue group-hover/balance:scale-110 transition-transform" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">{userName}</span>
                    <span className="text-xs font-black text-white leading-none">{balance.toLocaleString()} <span className="text-[9px] text-neon-blue uppercase">SYP</span></span>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      fetch(`/api/user/balance?phone=${userPhone}`)
                        .then(res => res.json())
                        .then(data => setBalance(data.balance))
                        .catch(console.error);
                    }}
                    className="mr-2 p-1 hover:bg-white/10 rounded-lg transition-colors"
                    title="تحديث الرصيد"
                  >
                    <Clock size={12} className="text-slate-500 hover:text-neon-blue" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => { setAuthMode('login'); setIsAuthModalOpen(true); }}
                  className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-2xl text-xs font-black text-slate-400 hover:text-white hover:border-neon-blue/50 transition-all"
                >
                  <UserIcon size={14} />
                  <span>تسجيل الدخول</span>
                </button>
              )}
              <button onClick={() => setView('store')} className={`font-bold transition-all uppercase tracking-wider text-sm ${view === 'store' ? 'text-neon-blue drop-shadow-[0_0_8px_rgba(0,242,255,0.5)]' : 'text-slate-400 hover:text-white'}`}>المتجر</button>
              {userPhone && (
                <button onClick={() => setView('orders')} className={`font-bold transition-all uppercase tracking-wider text-sm ${view === 'orders' ? 'text-neon-blue drop-shadow-[0_0_8px_rgba(0,242,255,0.5)]' : 'text-slate-400 hover:text-white'}`}>طلباتي</button>
              )}
              <button onClick={() => setView('payment')} className={`font-bold transition-all uppercase tracking-wider text-sm ${view === 'payment' ? 'text-neon-blue drop-shadow-[0_0_8px_rgba(0,242,255,0.5)]' : 'text-slate-400 hover:text-white'}`}>تأكيد الدفع</button>
              <button className="bg-white/5 border border-white/10 text-white px-6 py-2.5 rounded-full font-bold hover:bg-white/10 transition-all flex items-center gap-2 glass-card neon-border">
                <ShoppingCart className="w-4 h-4 text-neon-blue" />
                <span>السلة (0)</span>
              </button>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-slate-600 p-2"
              >
                {isMenuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-black/90 backdrop-blur-2xl border-b border-white/10 overflow-hidden"
            >
              <div className="px-4 py-6 space-y-6">
                {userPhone ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between bg-neon-blue/10 border border-neon-blue/20 px-5 py-4 rounded-2xl">
                      <div className="flex items-center gap-3">
                        <Wallet size={20} className="text-neon-blue" />
                        <div className="flex flex-col">
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">{userName}</span>
                          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">المجموع الكلي</span>
                        </div>
                      </div>
                      <span className="text-xl font-black text-white">{balance.toLocaleString()} <span className="text-xs text-neon-blue">SYP</span></span>
                    </div>
                    <button 
                      onClick={() => { setView('orders'); setIsMenuOpen(false); }}
                      className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3"
                    >
                      <Package size={18} className="text-neon-blue" />
                      عرض مشترياتي
                    </button>
                    <button 
                      onClick={handleLogout}
                      className="w-full py-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-black text-xs uppercase tracking-widest"
                    >
                      تسجيل الخروج
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => { setAuthMode('login'); setIsAuthModalOpen(true); setIsMenuOpen(false); }}
                    className="w-full flex items-center justify-center gap-3 bg-white/5 border border-white/10 px-5 py-4 rounded-2xl text-sm font-black text-slate-300"
                  >
                    <UserIcon size={20} className="text-neon-blue" />
                    <span>تسجيل الدخول / إنشاء حساب</span>
                  </button>
                )}
                <button onClick={() => { setView('store'); setIsMenuOpen(false); }} className="block w-full text-right font-black uppercase tracking-widest text-sm text-slate-400 hover:text-neon-blue transition-colors py-2">المتجر</button>
                <button onClick={() => { setView('payment'); setIsMenuOpen(false); }} className="block w-full text-right font-black uppercase tracking-widest text-sm text-slate-400 hover:text-neon-blue transition-colors py-2">تأكيد الدفع</button>
                <button className="w-full bg-neon-blue text-black px-5 py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-[0_0_15px_rgba(0,242,255,0.3)]">
                  <ShoppingCart className="w-5 h-5" />
                  <span className="uppercase tracking-tighter">السلة (0)</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'store' && <StoreFront products={products} categories={categories} setUserPhone={setUserPhone} />}
        {view === 'payment' && <PaymentConfirmationPage />}
        {view === 'orders' && userPhone && <MyOrdersView userPhone={userPhone} />}
        {view === 'admin' && <AdminDashboard adminKey={adminKey} products={products} setProducts={setProducts} categories={categories} setCategories={setCategories} />}
      </main>

      <AnimatePresence>
        {isAuthModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card rounded-[2.5rem] w-full max-w-md p-8 border-white/10 relative overflow-hidden"
            >
              <button 
                onClick={() => setIsAuthModalOpen(false)}
                className="absolute left-6 top-6 text-slate-500 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>

              <div className="text-center mb-8">
                <div className="bg-neon-blue/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-neon-blue/20">
                  <UserIcon className="text-neon-blue w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-white font-display uppercase tracking-widest">
                  {authMode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}
                </h2>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-1">Access Protocol</p>
              </div>

              {authError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-xs font-bold mb-6 text-center">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuth} className="space-y-4">
                {authMode === 'register' && (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">الاسم الكامل</label>
                    <input 
                      required
                      className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all"
                      placeholder="أدخل اسمك"
                      value={authData.name}
                      onChange={e => setAuthData({...authData, name: e.target.value})}
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">رقم الهاتف</label>
                  <input 
                    required
                    type="tel"
                    className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all"
                    placeholder="09XXXXXXXX"
                    value={authData.phone}
                    onChange={e => setAuthData({...authData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">كلمة المرور</label>
                  <input 
                    required
                    type="password"
                    className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all"
                    placeholder="••••••••"
                    value={authData.password}
                    onChange={e => setAuthData({...authData, password: e.target.value})}
                  />
                </div>

                <button 
                  className="w-full bg-neon-blue text-black py-5 rounded-[1.5rem] font-black text-lg shadow-[0_0_20px_rgba(0,242,255,0.2)] hover:scale-[1.01] transition-all mt-4"
                >
                  {authMode === 'login' ? 'دخول النظام' : 'تفعيل الحساب'}
                </button>
              </form>

              <div className="mt-8 text-center">
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                  className="text-slate-400 text-xs font-bold hover:text-neon-blue transition-colors"
                >
                  {authMode === 'login' ? 'ليس لديك حساب؟ إنشاء حساب جديد' : 'لديك حساب بالفعل؟ تسجيل الدخول'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="relative z-10 bg-black/60 border-t border-white/10 py-16 mt-20 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="bg-neon-blue/10 p-2 rounded-lg">
              <Zap className="text-neon-blue w-5 h-5 fill-current" />
            </div>
            <span className="text-xl font-black text-white font-display tracking-widest uppercase">Syper <span className="text-neon-blue">idleb x</span></span>
          </div>
          <p className="text-slate-500 font-bold tracking-widest uppercase text-xs mb-4">The Future of Digital Payments in Syria</p>
          <div className="w-20 h-1 bg-gradient-to-r from-neon-blue to-neon-purple mx-auto rounded-full mb-8"></div>
          <p className="text-slate-600 text-[10px] font-black tracking-widest">© 2024 SYPER IDLEB X PROTOCOL. ALL SYSTEMS OPERATIONAL.</p>
        </div>
      </footer>
    </div>
  );
}

// --- Store View ---
function StoreFront({ products, categories, setUserPhone }: { products: Product[], categories: Category[], setUserPhone: any }) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const categoryNames = ['الكل', ...categories.map(c => c.name)];
  const allTags = Array.from(new Set(products.flatMap(p => p.tags ? p.tags.split(',').map(t => t.trim()).filter(t => t) : [])));

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'الكل' || p.category === selectedCategory;
    const matchesTag = !selectedTag || (p.tags && p.tags.split(',').map(t => t.trim()).includes(selectedTag));
    return matchesSearch && matchesCategory && matchesTag;
  });

  return (
    <div className="relative z-10">
      <div className="mb-16 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl md:text-7xl font-black text-white mb-6 font-display tracking-tight leading-tight"
        >
          مستقبل <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple drop-shadow-[0_0_20px_rgba(0,242,255,0.4)]">التجارة الرقمية</span>
        </motion.h1>
        <p className="text-slate-400 max-w-2xl mx-auto text-xl mb-12 font-medium">أسرع خدمة دفع في سوريا عبر Syper idleb x، بتصميم من المستقبل وأمان فائق.</p>
        
        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 max-w-4xl mx-auto glass-card p-4 rounded-[2.5rem] border-white/5 neon-border bg-white/5">
          <div className="flex-1 relative">
            <Search className="absolute right-5 top-1/2 -translate-y-1/2 text-neon-blue w-6 h-6" />
            <input 
              type="text" 
              placeholder="ابحث عن الشغف الرقمي القادم..." 
              className="w-full pr-14 pl-6 py-4 bg-white/5 rounded-3xl outline-none focus:ring-1 focus:ring-neon-blue transition-all font-bold text-white placeholder:text-slate-600"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2 md:pb-0 px-2">
            <Filter className="text-slate-500 w-5 h-5 shrink-0 ml-2" />
            {categoryNames.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-8 py-4 rounded-3xl whitespace-nowrap font-black text-xs uppercase tracking-widest transition-all ${selectedCategory === cat ? 'bg-neon-blue text-black shadow-[0_0_20px_rgba(0,242,255,0.6)]' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Tag Pills */}
        <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto mt-6">
          <button 
            onClick={() => setSelectedTag(null)}
            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${!selectedTag ? 'bg-white/20 text-white border border-white/30' : 'bg-white/5 text-slate-500 border border-white/5 hover:border-white/20'}`}
          >
            الكل
          </button>
          {allTags.map(tag => (
            <button 
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${selectedTag === tag ? 'bg-neon-blue/20 text-neon-blue border border-neon-blue/40' : 'bg-white/5 text-slate-500 border border-white/5 hover:border-neon-blue/20'}`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 glass-card rounded-[3rem] border border-dashed border-white/10">
          <Package className="w-20 h-20 text-slate-700 mx-auto mb-6" />
          <p className="text-slate-500 font-bold text-xl">لم نجد ما تبحث عنه في عالمنا بعد.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filteredProducts.map(product => (
            <motion.div 
              key={product.id}
              whileHover={{ y: -10, scale: 1.02 }}
              className="glass-card rounded-[2.5rem] overflow-hidden border border-white/5 group relative neon-border"
            >
              <div className="aspect-[4/5] bg-black/40 overflow-hidden relative">
                {product.image ? (
                  <img src={`/uploads/products/${product.image}`} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80 group-hover:opacity-100" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/10">
                    <Zap size={100} strokeWidth={0.5} />
                  </div>
                )}
                {/* Overlay Gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60"></div>
                
                <div className="absolute top-4 left-4">
                  <div className="bg-black/80 backdrop-blur-md px-5 py-2 rounded-2xl text-sm font-black text-neon-blue border border-neon-blue/20 shadow-lg shadow-black/50">
                    {product.price} <span className="text-[10px]">ل.س</span>
                  </div>
                </div>
                
                <div className="absolute bottom-5 right-5 left-5">
                  <div className="flex flex-wrap gap-1 mb-2">
                    {product.tags && product.tags.split(',').map(tag => (
                      <span key={tag} className="text-[7px] font-black uppercase tracking-tighter bg-neon-blue/20 text-neon-blue px-1.5 py-0.5 rounded border border-neon-blue/10">
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-neon-purple mb-1 block">{product.category}</span>
                  <h3 className="font-black text-xl text-white drop-shadow-md truncate">{product.name}</h3>
                </div>
              </div>
              <div className="p-6">
                <p className="text-slate-400 text-sm mb-6 line-clamp-2 leading-relaxed h-10 font-medium">{product.description}</p>
                <button 
                  onClick={() => setSelectedProduct(product)}
                  className="w-full bg-white/5 hover:bg-neon-blue hover:text-black py-4 rounded-[1.5rem] font-black transition-all flex items-center justify-center gap-3 border border-white/10 hover:border-neon-blue group/btn"
                >
                  <ShoppingCart size={20} className="group-hover/btn:scale-110 transition-transform" />
                  <span className="uppercase tracking-tighter">الحصول عليه الآن</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {selectedProduct && <OrderModal product={selectedProduct} onClose={() => setSelectedProduct(null)} setUserPhone={setUserPhone} />}
    </div>
  );
}

// --- Order Modal ---
function OrderModal({ product, onClose, setUserPhone }: { product: Product, onClose: () => void, setUserPhone: any }) {
  const [formData, setFormData] = useState({ 
    name: localStorage.getItem('user_name') || '', 
    phone: localStorage.getItem('user_phone') || '', 
    contactMethod: 'whatsapp', 
    details: '' 
  });
  const [attachment, setAttachment] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append('name', formData.name);
    data.append('phone', formData.phone);
    data.append('contactMethod', formData.contactMethod);
    data.append('details', `${formData.details}\nالمنتج: ${product.name} - السعر: ${product.price}`);
    data.append('totalPrice', product.price.toString());
    if (attachment) data.append('attachment', attachment);

    try {
      const res = await fetch('/api/orders', { method: 'POST', body: data });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.orderId);
        localStorage.setItem('user_phone', formData.phone);
        setUserPhone(formData.phone);
      }
    } catch (err) {
      alert('حدث خطأ أثناء إرسال الطلب.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-[3rem] w-full max-w-2xl p-10 shadow-3xl relative border-white/10"
      >
        <button onClick={onClose} className="absolute left-8 top-8 text-slate-500 hover:text-neon-blue transition-colors"><X size={32} /></button>
        
        {success ? (
          <div className="text-center py-6">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(34,197,94,0.3)] border border-green-500/30"
            >
              <CheckCircle className="text-green-500 w-12 h-12" />
            </motion.div>
            
            <h2 className="text-3xl font-black text-white mb-2 font-display uppercase tracking-widest">المعاملة ناجحة</h2>
            <p className="text-slate-400 mb-8 font-bold text-sm tracking-widest uppercase">Digital Order Processed Successfully</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="glass-card bg-white/5 p-6 rounded-3xl border border-white/10 text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">ملخص الطلب</p>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-xs">المنتج:</span>
                    <span className="text-white font-black text-xs">{product.name}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-white/5">
                    <span className="text-slate-400 text-xs">رقم الطلب:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-neon-blue font-mono font-bold">#{success}</span>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(success.toString());
                          alert('تم نسخ رقم الطلب!');
                        }}
                        className="p-1.5 bg-neon-blue/10 text-neon-blue rounded-lg hover:bg-neon-blue/20 transition-all"
                      >
                        <Package size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-white/5">
                    <span className="text-slate-400 text-xs">القيمة الرقمية:</span>
                    <span className="text-neon-purple font-black">{product.price.toLocaleString()} ل.س</span>
                  </div>
                </div>
              </div>

              <div className="glass-card bg-neon-blue/5 p-6 rounded-3xl border border-neon-blue/20 text-right">
                <p className="text-[10px] font-black text-neon-blue uppercase tracking-widest mb-3">الخطوات التالية</p>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-neon-blue/20 p-1.5 rounded-lg text-[10px] font-black text-neon-blue mt-0.5">01</div>
                    <p className="text-xs text-slate-300 font-bold leading-relaxed">قم بتشغيل بوت التيليجرام الخاص بنا لتلقي التحديثات.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="bg-neon-blue/20 p-1.5 rounded-lg text-[10px] font-black text-neon-blue mt-0.5">02</div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-300 font-bold mb-2">أرسل الكود التالي للبوت لربط حسابك:</p>
                      <div className="bg-black/40 p-2.5 rounded-xl border border-white/5 flex items-center justify-between">
                        <code className="text-neon-blue font-mono text-sm">/link {success}</code>
                        <Package size={14} className="text-slate-600" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex gap-4">
              <button onClick={onClose} className="flex-1 bg-white/5 text-white py-5 rounded-[1.5rem] font-black text-lg border border-white/10 hover:bg-white/10 transition-all">إغلاق</button>
              <button 
                onClick={() => window.location.href = '#orders'} 
                className="flex-[2] bg-neon-blue text-black py-5 rounded-[1.5rem] font-black text-lg shadow-[0_0_20px_rgba(0,242,255,0.3)] hover:scale-[1.02] active:scale-95 transition-all"
              >
                متابعة الطلب
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="hidden md:block">
              <h2 className="text-4xl font-black text-white mb-4 font-display">تأكيد <br/><span className="text-neon-blue">المعاملة</span></h2>
              <p className="text-slate-400 mb-8 font-bold">أنت على وشك الحصول على: <br/><span className="text-neon-purple text-xl leading-loose">{product.name}</span></p>
              <div className="aspect-square bg-white/5 rounded-3xl overflow-hidden border border-white/10">
                {product.image && <img src={`/uploads/products/${product.image}`} className="w-full h-full object-cover opacity-60" />}
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="md:hidden mb-6">
                <h2 className="text-2xl font-black text-white">تأكيد الطلب</h2>
                <p className="text-neon-blue text-sm font-bold">{product.name}</p>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">الاسم الكامل</label>
                <input required type="text" className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" placeholder="علي أحمد" onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">رقم الهاتف</label>
                <input required type="tel" value={formData.phone} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" placeholder="09XXXXXXXX" onChange={e => setFormData({...formData, phone: e.target.value})} />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">بروتوكول التواصل</label>
                <select className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all appearance-none" onChange={e => setFormData({...formData, contactMethod: e.target.value})}>
                  <option value="whatsapp" className="bg-[#0f172a]">واتساب</option>
                  <option value="telegram" className="bg-[#0f172a]">تيليجرام</option>
                  <option value="call" className="bg-[#0f172a]">اتصال مباشر</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">ملاحظات إضافية</label>
                <textarea className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all h-24 resize-none" placeholder="..." onChange={e => setFormData({...formData, details: e.target.value})}></textarea>
              </div>
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">بيانات إضافية (ملف)</label>
                <div className="relative">
                  <input type="file" className="hidden" id="modal-file" onChange={e => setAttachment(e.target.files?.[0] || null)} />
                  <label htmlFor="modal-file" className="flex items-center justify-center gap-3 w-full py-4 bg-white/5 border border-dashed border-white/20 rounded-2xl cursor-pointer hover:bg-white/10 transition-all font-bold text-slate-400">
                    <Plus size={18} /> {attachment ? attachment.name : 'اختر ملفاً'}
                  </label>
                </div>
              </div>
              <button disabled={loading} className="w-full bg-neon-blue text-black py-5 rounded-[1.5rem] font-black text-lg shadow-[0_0_20px_rgba(0,242,255,0.2)] hover:scale-[1.02] active:scale-95 transition-all disabled:bg-slate-800 disabled:text-slate-600 mt-4">
                {loading ? 'جاري التشفير والإرسال...' : 'إتمام العملية'}
              </button>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// --- Payment Confirmation Page ---
function PaymentConfirmationPage() {
  const [orderId, setOrderId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !file) return;
    setStatus('loading');
    const data = new FormData();
    data.append('orderId', orderId);
    data.append('payment_proof', file);

    try {
      const res = await fetch('/api/confirm-payment', { method: 'POST', body: data });
      if (res.ok) setStatus('success');
      else setStatus('error');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto relative z-10">
      <div className="glass-card rounded-[3rem] p-10 border-white/10 shadow-3xl">
        <div className="flex items-center gap-6 mb-10">
          <div className="bg-neon-blue/10 p-5 rounded-[2rem] shadow-[0_0_20px_rgba(0,242,255,0.2)]">
            <CreditCard className="text-neon-blue w-10 h-10" />
          </div>
          <div>
            <h2 className="text-3xl font-black text-white font-display">تأكيد <span className="text-neon-blue">الدفع</span></h2>
            <p className="text-slate-400 font-bold">نظام التحقق من معاملات Syper idleb x</p>
          </div>
        </div>

        {status === 'success' ? (
          <div className="text-center py-10">
            <div className="w-24 h-24 bg-neon-blue/10 rounded-full flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(0,242,255,0.2)]">
              <CheckCircle className="text-neon-blue w-12 h-12" />
            </div>
            <h3 className="text-2xl font-black mb-4">تم رفع البروتوكول بنجاح</h3>
            <p className="text-slate-400 mb-10 font-medium">نحن نقوم بمطابقة البيانات الآن. سيصلك إشعار عبر التليجرام فور التأكيد.</p>
            <button onClick={() => setStatus('idle')} className="bg-neon-blue text-black px-12 py-4 rounded-2xl font-black text-lg transition-transform hover:scale-105">العودة للرئيسية</button>
          </div>
        ) : (
          <form onSubmit={handleUpload} className="space-y-8">
            <div className="bg-white/5 border border-white/5 rounded-3xl p-6 flex gap-5 items-start">
              <Zap className="text-neon-purple shrink-0 mt-1 drop-shadow-[0_0_8px_rgba(188,19,254,0.5)]" />
              <p className="text-sm font-bold text-slate-400 leading-relaxed">
                بروتوكول التحقق: يرجى إدخال رقم الطلب ورفع صورة إثبات التحويل الرقمي بوضوح لضمان سرعة المعالجة.
              </p>
            </div>

            <div className="bg-neon-blue/5 border border-neon-blue/20 rounded-2xl p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-neon-blue">عنوان التحويل الرقمي</span>
                <span className="bg-neon-blue/20 text-neon-blue px-2 py-0.5 rounded text-[8px] font-bold">Verified</span>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex items-center justify-between group">
                <span className="font-mono text-sm text-white font-bold tracking-tighter overflow-hidden text-ellipsis">e6b15e5dcb1934930754fc5a27b983a9</span>
                <button 
                  type="button"
                  onClick={() => navigator.clipboard.writeText('e6b15e5dcb1934930754fc5a27b983a9')}
                  className="text-neon-blue hover:text-white transition-colors"
                >
                  <Package size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-3 pr-2">رقم الطلب (Order ID)</label>
              <input 
                required 
                type="text" 
                placeholder="105"
                className="w-full px-6 py-5 rounded-[1.5rem] bg-white/5 border border-white/10 text-white font-black text-xl outline-none focus:border-neon-blue transition-all"
                value={orderId}
                onChange={e => setOrderId(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-3 pr-2">وثيقة المعاملة (Image/PDF)</label>
              <div className="border-2 border-dashed border-white/10 rounded-[2rem] p-12 text-center hover:border-neon-blue hover:bg-white/5 transition-all cursor-pointer relative group">
                <input 
                  type="file" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={e => setFile(e.target.files?.[0] || null)}
                />
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <Package className="text-slate-500 group-hover:text-neon-blue transition-colors w-8 h-8" />
                  </div>
                  <p className="font-black text-white text-lg tracking-tight">{file ? file.name : 'اسحب أو اختر الملف هنا'}</p>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">تنسيقات مدعومة: PNG, JPG, PDF</p>
                </div>
              </div>
            </div>

            <button 
              disabled={status === 'loading'}
              className="w-full bg-gradient-to-r from-neon-blue to-neon-purple text-black py-5 rounded-[2rem] font-black text-xl shadow-[0_0_30px_rgba(0,242,255,0.3)] hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
            >
              {status === 'loading' ? 'جاري فحص الوثائق...' : 'بدء عملية التأكيد'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// --- Lightbox Component ---
function Lightbox({ src, onClose }: { src: string, onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement>(null);

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.5, 5));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.5, 0.5));
  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale(prev => Math.min(Math.max(prev + delta, 0.5), 5));
  };

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/95 backdrop-blur-2xl overflow-hidden touch-none"
      onWheel={handleWheel}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <button 
        onClick={onClose}
        className="absolute top-10 left-10 text-white/50 hover:text-white transition-colors z-50 p-2"
      >
        <X size={32} />
      </button>

      {/* Controls Overlay */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center bg-black/40 backdrop-blur-xl border border-white/10 p-2 rounded-2xl gap-2 z-50">
        <button onClick={handleZoomOut} className="p-3 text-white/70 hover:text-neon-blue transition-colors">
          <ZoomOut size={20} />
        </button>
        <div className="w-16 text-center text-white font-black text-xs">
          {Math.round(scale * 100)}%
        </div>
        <button onClick={handleZoomIn} className="p-3 text-white/70 hover:text-neon-blue transition-colors">
          <ZoomIn size={20} />
        </button>
        <div className="w-px h-6 bg-white/10 mx-1"></div>
        <button onClick={handleReset} className="p-3 text-white/70 hover:text-red-400 transition-colors">
          <RefreshCcw size={20} />
        </button>
      </div>

      <div 
        className={`relative w-full h-full flex items-center justify-center ${scale > 1 ? 'cursor-grab' : 'cursor-default'} ${isDragging ? 'cursor-grabbing' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        <motion.img 
          ref={imgRef}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ 
            opacity: 1, 
            scale: scale,
            x: position.x,
            y: position.y
          }}
          transition={{ type: 'spring', damping: 25, stiffness: 200, mass: 0.5 }}
          src={src} 
          className="max-w-full max-h-[90vh] rounded-2xl shadow-4xl border border-white/10 select-none pointer-events-none" 
          draggable={false}
        />
      </div>

      <div className="absolute top-10 right-10 text-slate-500 font-bold text-[10px] uppercase tracking-[0.3em]">
        Pan: Drag • Zoom: Scroll
      </div>
    </div>
  );
}

// --- Admin Dashboard ---
function AdminDashboard({ adminKey, products, setProducts, categories, setCategories }: { adminKey: string, products: Product[], setProducts: any, categories: Category[], setCategories: any }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'categories' | 'users' | 'tags' | 'settings'>('orders');
  const [users, setUsers] = useState<User[]>([]);
  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: '', category: 'عام', tags: '' });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [productImage, setProductImage] = useState<File | null>(null);
  const [botSettings, setBotSettings] = useState<any>({});
  const [trackingModal, setTrackingModal] = useState<{ id: number, info: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [imageLightbox, setImageLightbox] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/orders?key=${adminKey}`)
      .then(res => res.json())
      .then(setOrders);

    fetch(`/api/admin/settings?key=${adminKey}`)
      .then(res => res.json())
      .then(data => {
        const s: any = {};
        data.forEach((item: any) => s[item.key] = item.value);
        setBotSettings(s);
      });

    fetch(`/api/admin/users?key=${adminKey}`)
      .then(res => res.json())
      .then(setUsers);
  }, [adminKey]);

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = new FormData();
    data.append('key', adminKey);
    data.append('name', newProduct.name);
    data.append('description', newProduct.description);
    data.append('price', newProduct.price);
    data.append('category', newProduct.category);
    data.append('tags', newProduct.tags);
    if (productImage) data.append('product_image', productImage);

    const res = await fetch('/api/admin/products', { method: 'POST', body: data });
    if (res.ok) {
      alert('تمت الإضافة');
      setNewProduct({ name: '', description: '', price: '', category: 'عام', tags: '' });
      window.location.reload();
    }
  };

  const updateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    
    const data = new FormData();
    data.append('key', adminKey);
    data.append('name', editingProduct.name);
    data.append('description', editingProduct.description);
    data.append('price', editingProduct.price.toString());
    data.append('category', editingProduct.category);
    data.append('tags', editingProduct.tags);
    if (productImage) data.append('product_image', productImage);

    const res = await fetch(`/api/admin/products/${editingProduct.id}`, { method: 'PATCH', body: data });
    if (res.ok) {
      alert('تم التحديث');
      setIsEditModalOpen(false);
      setEditingProduct(null);
      setProductImage(null);
      window.location.reload();
    }
  };

  const renameTag = async (oldTag: string) => {
    const newTag = prompt('أدخل الاسم الجديد للوسم:', oldTag);
    if (!newTag || newTag === oldTag) return;
    
    const res = await fetch('/api/admin/tags/rename', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: adminKey, oldTag, newTag })
    });
    if (res.ok) window.location.reload();
  };

  const deleteTag = async (tag: string) => {
    if (!confirm(`هل أنت متأكد من حذف الوسم "${tag}" من جميع المنتجات؟`)) return;
    const res = await fetch('/api/admin/tags/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: adminKey, tag })
    });
    if (res.ok) window.location.reload();
  };

  const updateStatus = async (id: number, status: string, trackingInfo?: string) => {
    await fetch('/api/admin/update-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: adminKey, orderId: id, status, trackingInfo })
    });
    setOrders(orders.map(o => o.id === id ? { ...o, status, tracking_info: trackingInfo } : o));
    setTrackingModal(null);
  };

  const saveSettings = async () => {
    await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: adminKey, settings: botSettings })
    });
    alert('تم حفظ الإعدادات');
  };

  const deleteProduct = async (id: number) => {
    await fetch(`/api/admin/products/${id}?key=${adminKey}`, { method: 'DELETE' });
    setProducts(products.filter((p: any) => p.id !== id));
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-10 relative z-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 glass-card p-8 rounded-[2.5rem] border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        <div>
          <h2 className="text-3xl font-black text-white font-display tracking-tight">بروتوكول <span className="text-neon-blue">المسؤول</span></h2>
          <p className="text-slate-500 font-bold mt-2">اتصال آمن • لوحة التحكم المركزية</p>
        </div>
        <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5 overflow-x-auto no-scrollbar">
          <button onClick={() => setActiveTab('orders')} className={`px-8 py-3 rounded-xl font-black transition-all text-sm uppercase tracking-widest ${activeTab === 'orders' ? 'bg-neon-blue text-black shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'text-slate-400 hover:text-white'}`}>الطلبات</button>
          <button onClick={() => setActiveTab('products')} className={`px-8 py-3 rounded-xl font-black transition-all text-sm uppercase tracking-widest ${activeTab === 'products' ? 'bg-neon-blue text-black shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'text-slate-400 hover:text-white'}`}>المنتجات</button>
          <button onClick={() => setActiveTab('categories')} className={`px-8 py-3 rounded-xl font-black transition-all text-sm uppercase tracking-widest ${activeTab === 'categories' ? 'bg-neon-blue text-black shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'text-slate-400 hover:text-white'}`}>الأصناف</button>
          <button onClick={() => setActiveTab('tags')} className={`px-8 py-3 rounded-xl font-black transition-all text-sm uppercase tracking-widest ${activeTab === 'tags' ? 'bg-neon-blue text-black shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'text-slate-400 hover:text-white'}`}>الوسوم</button>
          <button onClick={() => setActiveTab('users')} className={`px-8 py-3 rounded-xl font-black transition-all text-sm uppercase tracking-widest ${activeTab === 'users' ? 'bg-neon-blue text-black shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'text-slate-400 hover:text-white'}`}>العملاء</button>
          <button onClick={() => setActiveTab('settings')} className={`px-8 py-3 rounded-xl font-black transition-all text-sm uppercase tracking-widest ${activeTab === 'settings' ? 'bg-neon-blue text-black shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'text-slate-400 hover:text-white'}`}>الإعدادات</button>
        </div>
      </div>

      {activeTab === 'orders' ? (
        <div className="grid gap-8">
          {orders.map(order => (
            <div key={order.id} className="glass-card rounded-[2.5rem] p-8 border-white/5 shadow-2xl flex flex-col md:flex-row gap-8 hover:border-white/20 transition-all group">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                  <span className="bg-black/60 text-neon-blue px-4 py-1.5 rounded-xl text-xs font-black border border-neon-blue/20">#{order.id}</span>
                  <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                    order.status === 'new' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 
                    order.status === 'approved' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    order.status === 'paid' ? 'bg-green-500/10 text-green-400 border-green-500/20 shadow-[0_0_10px_rgba(74,222,128,0.2)]' :
                    order.status === 'processing' ? 'bg-neon-blue/10 text-neon-blue border-neon-blue/20 shadow-[0_0_10px_rgba(0,242,255,0.2)]' :
                    order.status === 'shipped' ? 'bg-neon-blue/10 text-neon-blue border-neon-blue/20' :
                    order.status === 'pending_confirmation' ? 'bg-neon-purple/10 text-neon-purple border-neon-purple/20' :
                    order.status === 'rejected' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                    'bg-slate-500/10 text-slate-400 border-slate-500/20'
                  }`}>
                    {order.status === 'new' ? 'جديد' : 
                     order.status === 'approved' ? 'تمت الموافقة' :
                     order.status === 'pending_confirmation' ? 'تأكيد الدفع' :
                     order.status === 'paid' ? 'مدفوع' :
                     order.status === 'processing' ? 'جاري التجهيز' :
                     order.status === 'shipped' ? <span className="flex items-center gap-1.5"><Truck size={12} /> مشحون</span> : 
                     order.status === 'rejected' ? 'مرفوض' : 'مكتمل'}
                  </span>
                  <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10 ml-2">
                    <Wallet size={12} className="text-neon-blue" />
                    <span className="text-[10px] font-black text-white">{users.find(u => u.phone === order.customer_phone)?.balance.toLocaleString() || 0} <span className="text-neon-blue">ل.س</span></span>
                  </div>
                  <span className="text-slate-600 text-[10px] font-bold flex items-center gap-1.5 ml-auto"><Clock size={14} /> {new Date(order.created_at as any).toLocaleDateString()}</span>
                </div>
                <h3 className="text-xl font-black text-white mb-2">{order.customer_name}</h3>
                <p className="text-slate-400 text-sm mb-6 leading-relaxed bg-white/5 p-4 rounded-2xl border border-white/5">{order.order_details}</p>
                
                {order.status === 'new' && (
                  <div className="bg-orange-500/5 border border-orange-500/20 rounded-[2.5rem] p-8 mb-6">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="bg-orange-500/20 p-3 rounded-2xl border border-orange-500/30">
                        <Zap size={20} className="text-orange-500" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-white uppercase tracking-wider">طلب جديد بانتظار المراجعة</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Awaiting Administrative Approval</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => updateStatus(order.id, 'approved')} 
                      className="w-full bg-orange-500 text-black px-6 py-4 rounded-2xl text-xs font-black shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle size={16} /> الموافقة على الطلب وتنبيه العميل
                    </button>
                  </div>
                )}

                {order.status === 'pending_confirmation' && order.payment_proof && (
                  <div className="bg-neon-purple/5 border border-neon-purple/20 rounded-[2.5rem] p-8 mb-6 relative overflow-hidden group/proof">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-neon-purple/10 blur-[60px] -z-10 group-hover/proof:bg-neon-purple/20 transition-all"></div>
                    
                    <div className="flex items-center gap-4 mb-6">
                      <div className="bg-neon-purple/20 p-3 rounded-2xl border border-neon-purple/30">
                        <CreditCard size={20} className="text-neon-purple" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-white uppercase tracking-wider">التحقق من الدفع</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Verification Protocol Required</p>
                      </div>
                    </div>

                    <div className="mb-6 rounded-3xl overflow-hidden border border-white/10 bg-black/40 group/img relative cursor-zoom-in" onClick={() => setImageLightbox(`/uploads/payments/${order.payment_proof}`)}>
                      <img 
                        src={`/uploads/payments/${order.payment_proof}`} 
                        alt="Payment Proof" 
                        className="w-full h-auto max-h-[300px] object-contain opacity-80 group-hover/img:opacity-100 transition-opacity"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity flex items-end justify-center p-4">
                        <span className="text-[10px] font-black text-white bg-white/10 border border-white/20 px-4 py-2 rounded-full backdrop-blur-md hover:bg-white/20 transition-all">توسيع الوثيقة</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button 
                        onClick={() => updateStatus(order.id, 'processing')} 
                        className="bg-neon-blue text-black px-6 py-4 rounded-2xl text-xs font-black shadow-[0_0_20px_rgba(0,242,255,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <Clock size={16} /> جاري التجهيز
                      </button>
                      <button 
                        onClick={() => updateStatus(order.id, 'paid')} 
                        className="bg-green-500 text-black px-6 py-4 rounded-2xl text-xs font-black shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <CheckCircle size={16} /> قبول المعاملة الرقمية
                      </button>
                    </div>

                    {(order.status === 'paid' || order.status === 'processing') && (
                      <button 
                        onClick={() => setTrackingModal({ id: order.id, info: '' })} 
                        className="w-full mt-4 bg-white text-black px-6 py-4 rounded-2xl text-xs font-black shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <Truck size={16} /> شحن الطلب وتزويد التتبع
                      </button>
                    )}

                    <button 
                      onClick={() => updateStatus(order.id, 'rejected')} 
                      className="w-full mt-4 bg-red-500/10 text-red-400 border border-red-500/20 px-6 py-4 rounded-2xl text-xs font-black hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2"
                    >
                      <X size={16} /> رفض وتجاهل الإثبات
                    </button>
                  </div>
                )}

                {order.status === 'shipped' && order.tracking_info && (
                  <div className="bg-neon-blue/5 border border-neon-blue/20 rounded-2xl p-4 mb-6 text-xs font-bold text-neon-blue flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="bg-neon-blue/20 p-2 rounded-lg">
                          <Route size={16} className="text-neon-blue" />
                        </div>
                        <span>بروتوكول التتبع: {order.tracking_info}</span>
                      </div>
                      <button 
                        onClick={() => setTrackingModal({ id: order.id, info: order.tracking_info || '' })}
                        className="text-[9px] bg-neon-blue/10 hover:bg-neon-blue/20 px-3 py-1 rounded-lg transition-all"
                      >
                        تعديل التتبع
                      </button>
                    </div>
                    <div className="flex items-center gap-3 border-t border-neon-blue/10 pt-2 opacity-60">
                      <Zap size={14} className="text-neon-blue" />
                      <span className="font-mono text-[9px] uppercase tracking-tighter">Sham Cash ID: e6b15e5dcb1934930754fc5a27b983a9</span>
                    </div>
                  </div>
                )}

                <div className="flex gap-6 text-[10px] font-black uppercase tracking-widest text-slate-500">
                  <div className="flex items-center gap-2"><div className="w-1 h-1 bg-neon-blue rounded-full"></div> {order.customer_phone}</div>
                  <div className="flex items-center gap-2"><div className="w-1 h-1 bg-neon-purple rounded-full"></div> {order.contact_method}</div>
                </div>
              </div>
              <div className="flex flex-col gap-3 min-w-[220px]">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 block pr-2">تحديث الحالة</label>
                  <select 
                    className="w-full bg-black/60 border border-white/10 p-4 rounded-2xl text-xs font-black text-white outline-none focus:border-neon-blue transition-all appearance-none cursor-pointer"
                    value={order.status}
                    onChange={e => {
                      if (e.target.value === 'shipped') setTrackingModal({ id: order.id, info: order.tracking_info || '' });
                      else updateStatus(order.id, e.target.value);
                    }}
                  >
                    <option value="new" className="bg-slate-900">جديد • NEW</option>
                    <option value="approved" className="bg-slate-900">تمت الموافقة • APPROVED</option>
                    <option value="pending_confirmation" className="bg-slate-900">تأكيد الدفع • CONFIRM</option>
                    <option value="paid" className="bg-slate-900">مدفوع • PAID</option>
                    <option value="processing" className="bg-slate-900">جاري التجهيز • PROCESSING</option>
                    <option value="shipped" className="bg-slate-900">مشحون • SHIPPED</option>
                    <option value="completed" className="bg-slate-900">مكتمل • DONE</option>
                    <option value="rejected" className="bg-slate-900">مرفوض • FAIL</option>
                  </select>
                </div>
                
                {order.attachment && (
                  <a href={`/uploads/orders/${order.attachment}`} target="_blank" className="flex items-center justify-center gap-3 w-full py-4 bg-white/5 border border-white/5 rounded-2xl text-[10px] font-black text-slate-300 uppercase tracking-widest hover:bg-white/10 transition-all border-dashed mt-2">
                    <Package size={16} className="text-neon-blue" /> عرض المرفقات الرقمية
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'products' ? (
        <div className="space-y-12">
          <form onSubmit={addProduct} className="glass-card p-10 rounded-[3rem] border-white/10 lg:w-3/4 mx-auto shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-neon-blue/5 blur-[100px] -z-10 group-hover:bg-neon-blue/10 transition-all"></div>
            <h3 className="text-2xl font-black mb-8 font-display uppercase tracking-tighter">إضافة <span className="text-neon-blue">أصول رقمية</span></h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">اسم الوحدة</label>
                <input required className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">القوة السعرية (ل.س)</label>
                <input required type="number" className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" onChange={e => setNewProduct({...newProduct, price: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">الفصيلة الرقمية (Category)</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all appearance-none cursor-pointer"
                  value={newProduct.category}
                  onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.name} className="bg-slate-900">{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-1 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">الوسوم (comma separated)</label>
                <input className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" placeholder="tag1, tag2" onChange={e => setNewProduct({...newProduct, tags: e.target.value})} value={newProduct.tags} />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">مواصفات الوحدة</label>
                <textarea required className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all h-32 resize-none" onChange={e => setNewProduct({...newProduct, description: e.target.value})}></textarea>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">البصمة المرئية (Image)</label>
                <div className="relative">
                  <input id="prod-img" type="file" className="hidden" onChange={e => setProductImage(e.target.files?.[0] || null)} />
                  <label htmlFor="prod-img" className="flex items-center justify-center gap-4 w-full py-6 bg-white/5 border border-dashed border-white/10 rounded-2xl cursor-pointer hover:bg-white/10 transition-all font-black text-slate-400 text-sm">
                    {productImage ? productImage.name : 'تحميل صورة الأيقونة'}
                  </label>
                </div>
              </div>
            </div>
            <button className="mt-10 w-full bg-neon-blue text-black py-5 rounded-[2rem] font-black text-lg shadow-[0_10px_30px_rgba(0,242,255,0.3)] hover:scale-[1.01] transition-all flex items-center justify-center gap-3">
              <Plus size={24} /> حقن البيانات في المتجر
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map(p => (
              <div key={p.id} className="glass-card p-5 rounded-[2rem] border-white/5 flex gap-5 items-center group relative overflow-hidden">
                <div className="absolute inset-0 bg-neon-blue/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-20 h-20 bg-black/40 rounded-2xl overflow-hidden shrink-0 border border-white/10 relative z-10">
                  {p.image && <img src={`/uploads/products/${p.image}`} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />}
                </div>
                <div className="flex-1 min-w-0 relative z-10">
                  <h4 className="font-black text-white truncate text-sm">{p.name}</h4>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {p.tags && p.tags.split(',').map(tag => (
                      <span key={tag} className="text-[7px] font-bold text-neon-blue bg-neon-blue/10 px-1 rounded">{tag.trim()}</span>
                    ))}
                  </div>
                  <p className="text-slate-500 text-[10px] font-bold truncate mt-1 flex items-center gap-2">
                    <span className="text-neon-blue">{p.price} ل.س</span>
                    <span className="w-1 h-1 bg-white/10 rounded-full"></span>
                    <span className="text-slate-600 uppercase tracking-tighter">{p.category}</span>
                  </p>
                  <button onClick={() => { setEditingProduct(p); setIsEditModalOpen(true); }} className="mt-2 text-neon-blue hover:text-white flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors">
                    <SettingsIcon size={14} /> تعديل البيانات
                  </button>
                  <button onClick={() => setDeleteConfirm(p.id)} className="mt-3 text-red-400 hover:text-red-300 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors">
                    <Trash2 size={14} /> تدمير المصدر
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : activeTab === 'categories' ? (
        <div className="space-y-12">
          <div className="glass-card p-10 rounded-[3rem] border-white/10 lg:w-3/4 mx-auto shadow-2xl relative overflow-hidden group">
            <h3 className="text-2xl font-black mb-8 font-display uppercase tracking-tighter">إضافة <span className="text-neon-purple">صنف جديد</span></h3>
            <div className="flex flex-col md:flex-row gap-4">
              <input 
                required 
                placeholder="اسم الصنف (مثلاً: بطاقات شحن)" 
                className="flex-1 px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-purple transition-all"
                value={newCategoryName}
                onChange={e => setNewCategoryName(e.target.value)}
              />
              <button 
                onClick={async () => {
                  if (!newCategoryName) return;
                  const res = await fetch('/api/admin/categories', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ key: adminKey, name: newCategoryName })
                  });
                  if (res.ok) {
                    setNewCategoryName('');
                    fetch('/api/categories').then(r => r.json()).then(setCategories);
                  } else {
                    const err = await res.json();
                    alert(err.error || 'خطأ في الإضافة');
                  }
                }}
                className="bg-neon-purple text-white px-8 py-4 rounded-2xl font-black transition-all hover:scale-105 shadow-[0_0_15px_rgba(188,19,254,0.3)]"
              >
                إضافة الصنف
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map(cat => (
              <div key={cat.id} className="glass-card p-6 rounded-[2rem] border-white/5 flex justify-between items-center group">
                <span className="font-black text-white">{cat.name}</span>
                <button 
                  onClick={async () => {
                    if (!confirm('سيؤدي هذا لحذف الصنف، هل أنت متأكد؟')) return;
                    await fetch(`/api/admin/categories/${cat.id}?key=${adminKey}`, { method: 'DELETE' });
                    setCategories(categories.filter(c => c.id !== cat.id));
                  }}
                  className="p-3 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20 transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : activeTab === 'tags' ? (
        <div className="space-y-12">
          <div className="glass-card p-10 rounded-[3rem] border-white/10 lg:w-3/4 mx-auto shadow-2xl relative overflow-hidden group text-center">
            <div className="absolute top-0 left-0 w-64 h-64 bg-neon-blue/5 blur-[100px] -z-10 group-hover:bg-neon-blue/10 transition-all"></div>
            <h3 className="text-2xl font-black mb-4 font-display uppercase tracking-tighter">إدارة <span className="text-neon-blue">الوسوم الرقمية</span></h3>
            <p className="text-slate-400 text-sm font-bold mb-8">يتم استخراج الوسوم تلقائياً من المنتجات لتحسين عمليات البحث والتنظيم.</p>
            
            <div className="flex flex-wrap justify-center gap-4">
              {Array.from(new Set(products.flatMap(p => p.tags ? p.tags.split(',').map(t => t.trim()).filter(t => t) : []))).map(tag => (
                <div key={tag} className="glass-card bg-white/5 border border-white/10 px-6 py-3 rounded-2xl flex items-center gap-3 group/tag hover:border-neon-blue/50 transition-all shadow-lg">
                  <span className="font-black text-white text-xs uppercase tracking-widest">{tag}</span>
                  <span className="bg-neon-blue/10 text-neon-blue text-[9px] font-black px-2 py-1 rounded-lg border border-neon-blue/20">
                    {products.filter(p => p.tags && p.tags.split(',').map(t => t.trim()).includes(tag)).length} وحدة
                  </span>
                  <div className="flex gap-2">
                    <button onClick={() => renameTag(tag)} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-500 hover:text-neon-blue transition-all"><SettingsIcon size={12} /></button>
                    <button onClick={() => deleteTag(tag)} className="p-1.5 hover:bg-red-500/10 rounded-lg text-slate-500 hover:text-red-500 transition-all"><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
              {products.every(p => !p.tags) && (
                <div className="py-10 text-slate-600 font-black uppercase tracking-[0.3em] text-[10px]">لا توجد وسوم نشطة حالياً</div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from(new Set(products.flatMap(p => p.tags ? p.tags.split(',').map(t => t.trim()).filter(t => t) : []))).map(tag => (
              <div key={tag} className="glass-card p-8 rounded-[2.5rem] border-white/5 space-y-6">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-white text-sm uppercase tracking-widest flex items-center gap-2">
                    <div className="w-2 h-2 bg-neon-blue rounded-full"></div>
                    {tag}
                  </h4>
                  <span className="text-[10px] font-bold text-slate-500">{products.filter(p => p.tags && p.tags.split(',').map(t => t.trim()).includes(tag)).length} منتج مرتبط</span>
                </div>
                <div className="space-y-3">
                  {products.filter(p => p.tags && p.tags.split(',').map(t => t.trim()).includes(tag)).map(p => (
                    <div key={p.id} className="bg-black/40 p-3 rounded-xl border border-white/5 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-white/10">
                        {p.image ? <img src={`/uploads/products/${p.image}`} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-slate-800" />}
                      </div>
                      <span className="text-[10px] font-bold text-slate-300 truncate">{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : activeTab === 'users' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {users.map(u => (
            <div key={u.phone} className="glass-card p-8 rounded-[2.5rem] border-white/5 space-y-6">
              <div className="flex items-center gap-4">
                <div className="bg-neon-blue/10 p-4 rounded-2xl">
                  <UserIcon className="text-neon-blue" />
                </div>
                <div>
                  <h4 className="font-black text-white">{u.name}</h4>
                  <p className="text-[10px] font-bold text-slate-500">{u.phone}</p>
                </div>
              </div>
              <div className="bg-black/40 p-5 rounded-2xl border border-white/5 flex justify-between items-center">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">الرصيد الحالي</span>
                <span className="text-xl font-black text-neon-blue">{u.balance} <span className="text-[10px]">ل.س</span></span>
              </div>
              <button 
                onClick={() => {
                  const newBal = prompt('أدخل الرصيد الجديد:', u.balance.toString());
                  if (newBal !== null) {
                    fetch('/api/admin/users/update-balance', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ key: adminKey, phone: u.phone, balance: Number(newBal) })
                    }).then(() => {
                      setUsers(users.map(user => user.phone === u.phone ? { ...user, balance: Number(newBal) } : user));
                    });
                  }
                }}
                className="w-full bg-white/5 hover:bg-white/10 text-white font-black py-4 rounded-2xl border border-white/5 transition-all text-xs uppercase tracking-widest"
              >
                تعديل الرصيد
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-card p-10 rounded-[3.5rem] border-white/10 shadow-3xl max-w-4xl mx-auto space-y-10 relative overflow-hidden group">
          <div className="absolute -top-32 -left-32 w-80 h-80 bg-neon-purple/5 blur-[100px] -z-10 group-hover:bg-neon-purple/10 transition-all"></div>
          <div className="flex items-center gap-5 mb-4">
            <div className="bg-neon-purple/10 p-4 rounded-2xl border border-neon-purple/20">
              <SettingsIcon className="text-neon-purple animate-spin-slow" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white font-display uppercase tracking-widest">تكوين <span className="text-neon-purple">البوت</span></h3>
              <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.3em] mt-1">Bot Neural Settings</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2 space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">معرف محفظة شام كاش (Sham Cash Wallet ID)</label>
              <input 
                className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-purple transition-all"
                value={botSettings.sham_cash_number || ''}
                onChange={e => setBotSettings({...botSettings, sham_cash_number: e.target.value})}
                placeholder="e6b15e5dcb19349307..."
              />
              <p className="text-[9px] text-slate-600 font-bold pr-2 mt-1">هذا المعرف سيحل محل {'{sham_cash}'} في الرسائل.</p>
            </div>
            
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">بوابة الموافقة (Approved)</label>
              <textarea 
                className="w-full p-5 bg-white/5 border border-white/10 rounded-3xl text-white font-medium outline-none focus:border-neon-purple transition-all h-32 resize-none text-sm leading-relaxed"
                value={botSettings.msg_approved || ''}
                onChange={e => setBotSettings({...botSettings, msg_approved: e.target.value})}
              ></textarea>
              <div className="flex items-center gap-2 pr-2">
                <span className="text-[9px] text-slate-600 font-black uppercase px-2 py-0.5 bg-white/5 rounded">متغيرات: {'{sham_cash}'}, {'{order_id}'}, {'{customer_name}'}, {'{total_price}'}</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">بروتوكول التأكيد (Paid)</label>
              <textarea 
                className="w-full p-5 bg-white/5 border border-white/10 rounded-3xl text-white font-medium outline-none focus:border-neon-purple transition-all h-32 resize-none text-sm leading-relaxed"
                value={botSettings.msg_paid || ''}
                onChange={e => setBotSettings({...botSettings, msg_paid: e.target.value})}
              ></textarea>
              <div className="flex items-center gap-2 pr-2">
                <span className="text-[9px] text-slate-600 font-black uppercase px-2 py-0.5 bg-white/5 rounded">متغيرات: {'{order_id}'}, {'{customer_name}'}, {'{total_price}'}</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">نظام الشحن (Shipped)</label>
              <textarea 
                className="w-full p-5 bg-white/5 border border-white/10 rounded-3xl text-white font-medium outline-none focus:border-neon-purple transition-all h-32 resize-none text-sm leading-relaxed"
                value={botSettings.msg_shipped || ''}
                onChange={e => setBotSettings({...botSettings, msg_shipped: e.target.value})}
              ></textarea>
              <div className="flex items-center gap-2 pr-2">
                <span className="text-[9px] text-slate-600 font-black uppercase px-2 py-0.5 bg-white/5 rounded">متغيرات: {'{tracking}'}, {'{order_id}'}, {'{customer_name}'}, {'{total_price}'}</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">جاري التجهيز (Processing)</label>
              <textarea 
                className="w-full p-5 bg-white/5 border border-white/10 rounded-3xl text-white font-medium outline-none focus:border-neon-purple transition-all h-32 resize-none text-sm leading-relaxed"
                value={botSettings.msg_processing || ''}
                onChange={e => setBotSettings({...botSettings, msg_processing: e.target.value})}
              ></textarea>
              <div className="flex items-center gap-2 pr-2">
                <span className="text-[9px] text-slate-600 font-black uppercase px-2 py-0.5 bg-white/5 rounded">متغيرات: {'{order_id}'}, {'{customer_name}'}, {'{total_price}'}</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">منطق الرفض (Rejected)</label>
              <textarea 
                className="w-full p-5 bg-white/5 border border-white/10 rounded-3xl text-white font-medium outline-none focus:border-neon-purple transition-all h-32 resize-none text-sm leading-relaxed"
                value={botSettings.msg_rejected || ''}
                onChange={e => setBotSettings({...botSettings, msg_rejected: e.target.value})}
              ></textarea>
              <div className="flex items-center gap-2 pr-2">
                <span className="text-[9px] text-slate-600 font-black uppercase px-2 py-0.5 bg-white/5 rounded">متغيرات: {'{order_id}'}, {'{customer_name}'}, {'{total_price}'}</span>
              </div>
            </div>
          </div>
          
          <button onClick={saveSettings} className="w-full bg-neon-purple text-white py-5 rounded-[2rem] font-black text-xl shadow-[0_10px_30px_rgba(188,19,254,0.3)] hover:scale-[1.01] transition-all uppercase tracking-widest">مزامنة الخلايا العصبية للمتجر</button>
        </div>
      )}

      {/* Edit Product Modal */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-10 rounded-[3rem] w-full max-w-3xl shadow-[0_0_100px_rgba(0,242,255,0.2)] border-white/10 overflow-y-auto max-h-[90vh]"
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-white font-display">تعديل <span className="text-neon-blue">بيانات المنتج</span></h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-500 hover:text-white"><X size={32} /></button>
            </div>
            
            <form onSubmit={updateProduct} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">اسم الوحدة</label>
                <input required className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" value={editingProduct.name} onChange={e => setEditingProduct({...editingProduct, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">القوة السعرية (ل.س)</label>
                <input required type="number" className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" value={editingProduct.price} onChange={e => setEditingProduct({...editingProduct, price: Number(e.target.value)})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">الفصيلة الرقمية (Category)</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all appearance-none cursor-pointer"
                  value={editingProduct.category}
                  onChange={e => setEditingProduct({...editingProduct, category: e.target.value})}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.name} className="bg-slate-900">{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-1 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">الوسوم (comma separated)</label>
                <input className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all" placeholder="tag1, tag2" value={editingProduct.tags} onChange={e => setEditingProduct({...editingProduct, tags: e.target.value})} />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">مواصفات الوحدة</label>
                <textarea required className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold outline-none focus:border-neon-blue transition-all h-32 resize-none" value={editingProduct.description} onChange={e => setEditingProduct({...editingProduct, description: e.target.value})}></textarea>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 pr-2">تحديث البصمة المرئية (اختياري)</label>
                <div className="relative">
                  <input id="edit-prod-img" type="file" className="hidden" onChange={e => setProductImage(e.target.files?.[0] || null)} />
                  <label htmlFor="edit-prod-img" className="flex items-center justify-center gap-4 w-full py-6 bg-white/5 border border-dashed border-white/10 rounded-2xl cursor-pointer hover:bg-white/10 transition-all font-black text-slate-400 text-sm">
                    {productImage ? productImage.name : 'تغيير صورة الأيقونة'}
                  </label>
                </div>
              </div>
              <button className="md:col-span-2 bg-neon-blue text-black py-5 rounded-[2rem] font-black text-xl shadow-[0_0_20px_rgba(0,242,255,0.3)] hover:scale-[1.01] transition-all">تحديث الخلايا الرقمية للمنتج</button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Lightbox Modal */}
      {imageLightbox && (
        <Lightbox src={imageLightbox} onClose={() => setImageLightbox(null)} />
      )}

      {/* Tracking Modal */}
      {trackingModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-10 rounded-[3rem] w-full max-w-lg shadow-[0_0_100px_rgba(0,242,255,0.2)] border-white/10"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="bg-neon-blue/10 p-4 rounded-2xl border border-neon-blue/20">
                <Package className="text-neon-blue animate-pulse" />
              </div>
              <h3 className="text-2xl font-black text-white font-display">لوجستيات <span className="text-neon-blue">الشحن</span></h3>
            </div>
            
            <p className="text-slate-400 mb-8 font-bold text-sm leading-relaxed">أنت الآن تقوم بتفعيل كود التتبع للطلب <span className="text-neon-blue">#{trackingModal.id}</span>. سيتم بث هذه المعلومات مباشرة إلى جهازه.</p>
            
            <div className="space-y-2 mb-10">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-600 pr-2">كود التتبع أو رابط البث</label>
              <input 
                autoFocus
                className="w-full p-5 bg-white/5 border border-white/10 rounded-2xl text-white font-black text-lg outline-none focus:border-neon-blue transition-all"
                placeholder="Ex: DHL-78923-TRK"
                value={trackingModal.info}
                onChange={e => setTrackingModal({...trackingModal, info: e.target.value})}
              />
            </div>
            
            <div className="flex gap-4">
              <button onClick={() => updateStatus(trackingModal.id, 'shipped', trackingModal.info)} className="flex-1 bg-neon-blue text-black py-5 rounded-3xl font-black text-lg transition-transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(0,242,255,0.3)]">إرسال وبدء الشحن</button>
              <button onClick={() => setTrackingModal(null)} className="flex-1 bg-white/5 text-slate-400 py-5 rounded-3xl font-black text-lg border border-white/10 hover:bg-white/10 transition-colors uppercase tracking-tight">إلغاء</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-10 rounded-[3rem] w-full max-w-md shadow-[0_0_100px_rgba(239,68,68,0.2)] border-red-500/10"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="bg-red-500/10 p-4 rounded-2xl border border-red-500/20">
                <AlertCircle className="text-red-500" />
              </div>
              <h3 className="text-2xl font-black text-white font-display">تأكيد <span className="text-red-500">الحذف</span></h3>
            </div>
            
            <p className="text-slate-400 mb-8 font-bold text-sm leading-relaxed">أنت على وشك حذف هذا المنتج نهائياً من قاعدة البيانات الرقمية. لا يمكن التراجع عن هذا الإجراء.</p>
            
            <div className="flex gap-4">
              <button 
                onClick={() => deleteProduct(deleteConfirm)} 
                className="flex-1 bg-red-500 text-white py-5 rounded-3xl font-black text-lg transition-transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(239,68,68,0.3)]"
              >
                تأكيد الحذف
              </button>
              <button 
                onClick={() => setDeleteConfirm(null)} 
                className="flex-1 bg-white/5 text-slate-400 py-5 rounded-3xl font-black text-lg border border-white/10 hover:bg-white/10 transition-colors"
              >
                تراجع
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
