import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown,
  CircleHelp, Clock3, Code2, Database, Download, FileText, Gauge, GitCompareArrows,
  Layers3, LoaderCircle, Menu, Network, Play, RefreshCw, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, X,
} from 'lucide-react';
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';

const NAV = [
  { id: 'dashboard', label: 'Ringkasan', icon: Layers3 },
  { id: 'analysis', label: 'Analisis kemiripan', icon: GitCompareArrows },
  { id: 'benchmark', label: 'Benchmark', icon: Gauge },
  { id: 'dataset', label: 'Dataset', icon: Database },
  { id: 'about', label: 'Tentang proyek', icon: BookOpen },
];

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.error || 'Permintaan tidak berhasil.');
  }
  return payload;
}

function App() {
  const [page, setPage] = useState('dashboard');
  const [mobileNav, setMobileNav] = useState(false);
  const [datasets, setDatasets] = useState([]);
  const [health, setHealth] = useState('checking');
  const [datasetError, setDatasetError] = useState('');

  const loadDatasets = useCallback(async () => {
    try {
      const [datasetData, healthData] = await Promise.all([
        request('/api/datasets'), request('/api/health'),
      ]);
      setDatasets(datasetData.datasets || []);
      setHealth(healthData.success ? 'online' : 'offline');
      setDatasetError('');
    } catch (error) {
      setHealth('offline');
      setDatasetError(error.message);
    }
  }, []);

  useEffect(() => { loadDatasets(); }, [loadDatasets]);

  const activeNav = NAV.find((item) => item.id === page) || NAV[0];
  const navigate = (next) => {
    setPage(next);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell min-h-screen">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon"><Network size={20} strokeWidth={2.2} /></div>
          <div><div className="brand-name">circle<span>similarity</span></div><div className="brand-sub">RUANG RISET AKA</div></div>
          <button className="icon-button mobile-close" onClick={() => setMobileNav(false)} aria-label="Tutup navigasi"><X size={19} /></button>
        </div>

        <div className="workspace-label">RUANG KERJA</div>
        <nav className="side-nav" aria-label="Navigasi utama">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-link ${page === id ? 'active' : ''}`} onClick={() => navigate(id)}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
              {id === 'analysis' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="note-icon"><ShieldCheck size={17} /></div>
            <div><strong>Metodologi terukur</strong><p>Kemiripan circle bukan deteksi bot.</p></div>
          </div>
          <div className="profile-row">
            <div className="avatar">AKA</div>
            <div className="profile-copy"><strong>Tim TUBES AKA</strong><span>Analisis Kompleksitas</span></div>
            <ChevronDown size={16} className="muted" />
          </div>
        </div>
      </aside>

      {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label="Tutup navigasi" />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Buka navigasi"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{activeNav.label}</strong></div>
          <div className="topbar-actions">
            <div className={`api-indicator ${health}`}><span className="status-pip" />{health === 'online' ? 'API terhubung' : health === 'checking' ? 'Menghubungkan' : 'API offline'}</div>
            <div className="topbar-date">PROYEK TUGAS BESAR</div>
          </div>
        </header>

        {datasetError && <div className="page-wrap"><div className="alert error-alert"><CircleHelp size={17} /><span>{datasetError} Pastikan backend aktif dengan <code>npm start</code>.</span><button className="text-button" onClick={loadDatasets}>Coba lagi</button></div></div>}

        <div className="page-wrap">
          {page === 'dashboard' && <Dashboard datasets={datasets} health={health} onNavigate={navigate} />}
          {page === 'analysis' && <AnalysisPage datasets={datasets} />}
          {page === 'benchmark' && <BenchmarkPage />}
          {page === 'dataset' && <DatasetPage datasets={datasets} />}
          {page === 'about' && <AboutPage />}
          <footer className="footer"><span>Circle Similarity <span className="footer-dot">·</span> Tugas Besar Analisis Kompleksitas Algoritma</span><span>Perhitungan LCS dijalankan oleh C++</span></footer>
        </div>
      </main>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Dashboard({ datasets, health, onNavigate }) {
  return <>
    <PageHeading eyebrow="DASHBOARD ANALITIK" title="Pahami irisan circle, dengan jelas." description="Bandingkan keanggotaan circle dua akun Facebook menggunakan Longest Common Subsequence." action={<div className="date-chip"><Activity size={15} /> Eksperimen AKA</div>} />
    <section className="hero-panel">
      <div className="hero-copy">
        <div className="hero-kicker"><span className="hero-kicker-dot" /> STUDI KEMIRIPAN JARINGAN SOSIAL</div>
        <h2>Apakah dua akun<br />berbagi <em>lingkaran</em> yang sama?</h2>
        <p>Ukur kemiripan keanggotaan dari Stanford Facebook Ego Network dengan algoritma LCS. Hasil dihitung langsung oleh implementasi C++.</p>
        <div className="hero-actions"><button className="button button-light" onClick={() => onNavigate('analysis')}>Mulai analisis <ArrowRight size={17} /></button><button className="button button-ghost" onClick={() => onNavigate('about')}>Pelajari metodologi</button></div>
        <div className="hero-footnote"><ShieldCheck size={14} /> Analisis keanggotaan · bukan deteksi bot</div>
      </div>
      <HeroGraphic />
    </section>

    <section className="stat-grid">
      <StatCard icon={Database} label="Dataset tersedia" value={health === 'online' ? String(datasets.length).padStart(2, '0') : '—'} suffix="ego network" hint="File .circles terdeteksi di workspace" tone="blue" />
      <StatCard icon={Code2} label="Algoritma inti" value="02" suffix="metode LCS" hint="Iteratif DP dan rekursif naif" tone="violet" />
      <StatCard icon={Gauge} label="Batas input" value="1.000" suffix="elemen / akun" hint="Sesuai validasi pada backend C++" tone="mint" />
      <StatCard icon={ShieldCheck} label="Inti perhitungan" value="C++" suffix="terintegrasi" hint="Hasil berasal dari source code proyek" tone="amber" />
    </section>

    <div className="section-title-row"><div><div className="eyebrow">ALUR PENELITIAN</div><h2>Mulai dari data, sampai perbandingan</h2></div><button className="text-link" onClick={() => onNavigate('dataset')}>Lihat dataset <ArrowRight size={15} /></button></div>
    <section className="feature-grid">
      <FeatureCard number="01" icon={GitCompareArrows} title="Bandingkan dua akun" text="Pilih ego network, lalu muat ID circle setiap akun dari file .circles yang tersedia." action="Buka analisis" onClick={() => onNavigate('analysis')} />
      <FeatureCard number="02" icon={Activity} title="Uji performa algoritma" text="Amati waktu komputasi pada pasangan sintetis yang sama untuk setiap ukuran input." action="Buka benchmark" onClick={() => onNavigate('benchmark')} />
      <FeatureCard number="03" icon={BookOpen} title="Pahami metodologi" text="Pelajari pembentukan sekuens, metrik Dice dan Jaccard, serta batas interpretasi." action="Baca metodologi" onClick={() => onNavigate('about')} />
    </section>
    <section className="bottom-info-grid">
      <div className="info-card dataset-summary"><div className="card-heading"><div className="card-icon soft-blue"><Database size={17} /></div><div><h3>Stanford Facebook Ego Network</h3><p>Sumber data penelitian</p></div><span className="source-badge">SNAP</span></div><p className="info-body">Setiap file <code>.circles</code> menyimpan grup sosial ego network. Loader menyusun ID circle unik secara menaik sebelum analisis.</p><div className="dataset-chip-row">{datasets.slice(0, 8).map((item) => <span className="dataset-chip" key={item.id}>ego {item.id}</span>)}{datasets.length > 8 && <span className="dataset-chip">+{datasets.length - 8}</span>}{datasets.length === 0 && <span className="muted">Menunggu koneksi backend</span>}</div></div>
      <div className="info-card"><div className="card-heading"><div className="card-icon soft-violet"><Sparkles size={17} /></div><div><h3>Dua cara membaca irisan</h3><p>Metrik kemiripan</p></div></div><div className="metric-mini-row"><span className="metric-mini-icon">D</span><div><strong>Dice Similarity</strong><small>Berbasis panjang LCS terhadap total anggota.</small></div><ArrowUpRight size={16} className="muted" /></div><div className="metric-mini-row"><span className="metric-mini-icon jaccard">J</span><div><strong>Jaccard Similarity</strong><small>Perbandingan irisan dengan gabungan circle.</small></div><ArrowUpRight size={16} className="muted" /></div></div>
    </section>
  </>;
}

function HeroGraphic() {
  return <div className="hero-art" aria-hidden="true"><div className="art-grid" /><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-circle circle-a"><span>A</span><i>circle 02</i><i>circle 07</i><i>circle 11</i></div><div className="art-circle circle-b"><span>B</span><i>circle 04</i><i>circle 07</i><i>circle 11</i></div><div className="art-shared"><div className="shared-icon"><GitCompareArrows size={19} /></div><b>irisan</b><small>LCS</small></div><div className="art-label label-a">akun A</div><div className="art-label label-b">akun B</div><div className="art-glow" /></div>;
}

function StatCard({ icon: Icon, label, value, suffix, hint, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}<small>{suffix}</small></div><div className="stat-hint">{hint}</div></div>;
}

function FeatureCard({ number, icon: Icon, title, text, action, onClick }) {
  return <button className="feature-card" onClick={onClick}><div className="feature-top"><span>{number} / METODE</span><Icon size={19} /></div><h3>{title}</h3><p>{text}</p><div className="feature-action">{action}<ArrowRight size={15} /></div></button>;
}

function AnalysisPage({ datasets }) {
  const [egoId, setEgoId] = useState('0');
  const [accounts, setAccounts] = useState([]);
  const [accountA, setAccountA] = useState('71');
  const [accountB, setAccountB] = useState('54');
  const [algorithm, setAlgorithm] = useState('iterative');
  const [inputSize, setInputSize] = useState('1000');
  const [threshold, setThreshold] = useState('75');
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accountsError, setAccountsError] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!egoId) return;
    let cancelled = false;
    setLoadingAccounts(true);
    setAccountsError('');
    setResult(null);
    request(`/api/datasets/${egoId}/accounts`).then((payload) => {
      if (cancelled) return;
      const next = payload.accounts || [];
      setAccounts(next);
      if (!next.includes(Number(accountA))) setAccountA(next.length ? String(next[0]) : '');
      if (!next.includes(Number(accountB))) setAccountB(next.length > 1 ? String(next[1]) : next.length ? String(next[0]) : '');
    }).catch((err) => { if (!cancelled) { setAccounts([]); setAccountsError(err.message); } }).finally(() => { if (!cancelled) setLoadingAccounts(false); });
    return () => { cancelled = true; };
  }, [egoId]);

  const validation = useMemo(() => {
    if (!datasets.some((dataset) => dataset.id === egoId)) return 'Pilih ego network .circles yang tersedia.';
    if (loadingAccounts) return 'Daftar akun sedang dimuat.';
    if (!accounts.includes(Number(accountA))) return 'ID Akun A tidak ditemukan pada file .circles ini.';
    if (!accounts.includes(Number(accountB))) return 'ID Akun B tidak ditemukan pada file .circles ini.';
    const size = Number(inputSize);
    if (!Number.isInteger(size) || size < 1 || size > 1000) return 'Ukuran input harus berada pada rentang 1 sampai 1.000.';
    const cut = Number(threshold);
    if (!Number.isFinite(cut) || cut < 0 || cut > 100) return 'Ambang Dice harus berada pada rentang 0 sampai 100%.';
    return '';
  }, [datasets, egoId, accounts, accountA, accountB, inputSize, threshold, loadingAccounts]);

  async function runAnalysis(event) {
    event?.preventDefault();
    setError('');
    setResult(null);
    if (validation) { setError(validation); return; }
    setLoading(true);
    try {
      const payload = await request('/api/analyze', {
        method: 'POST',
        body: JSON.stringify({ egoId, accountA: Number(accountA), accountB: Number(accountB), algorithm, inputSize: Number(inputSize), threshold: Number(threshold) }),
      });
      setResult(payload);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  const accountSetA = result?.sequenceA || [];
  const accountSetB = result?.sequenceB || [];
  const shared = useMemo(() => new Set(accountSetA.filter((id) => accountSetB.includes(id))), [result]);
  const selectedDataset = datasets.find((dataset) => dataset.id === egoId);

  return <>
    <PageHeading eyebrow="ANALISIS KEMIRIPAN" title="Bandingkan dua akun" description="Pilih dataset dan parameter. Hasil sekuens serta metrik dihitung dari backend C++." action={<div className="date-chip"><GitCompareArrows size={15} /> Analisis .circles</div>} />
    <div className="analysis-layout">
      <form className="panel analysis-form" onSubmit={runAnalysis}>
        <div className="panel-title"><div className="panel-title-icon"><SlidersHorizontal size={18} /></div><div><h2>Parameter analisis</h2><p>Tentukan pasangan dan metode pembanding.</p></div></div>
        <div className="form-section-label">DATASET & AKUN</div>
        <label className="field-label" htmlFor="ego-id">Ego network</label>
        <div className="select-wrap"><select id="ego-id" value={egoId} onChange={(event) => setEgoId(event.target.value)} disabled={!datasets.length}><option value="">Pilih dataset</option>{datasets.map((dataset) => <option key={dataset.id} value={dataset.id}>Ego network {dataset.id} · {dataset.filename}</option>)}</select><ChevronDown size={16} /></div>
        <div className="field-hint">Sumber: <code>facebook/{selectedDataset?.filename || '—'}</code></div>
        <div className="account-fields">
          <div><label className="field-label" htmlFor="account-a">ID Akun A</label><div className="select-wrap"><select id="account-a" value={accountA} onChange={(event) => setAccountA(event.target.value)} disabled={loadingAccounts || accounts.length === 0}>{accounts.map((id) => <option value={id} key={id}>{id}</option>)}</select><ChevronDown size={16} /></div></div>
          <div className="account-vs">VS</div>
          <div><label className="field-label" htmlFor="account-b">ID Akun B</label><div className="select-wrap"><select id="account-b" value={accountB} onChange={(event) => setAccountB(event.target.value)} disabled={loadingAccounts || accounts.length === 0}>{accounts.map((id) => <option value={id} key={id}>{id}</option>)}</select><ChevronDown size={16} /></div></div>
        </div>
        <div className="field-hint account-hint">{loadingAccounts ? <><LoaderCircle size={13} className="spin" /> Memuat ID akun dari dataset...</> : `${accounts.length.toLocaleString('id-ID')} ID akun tersedia di dataset ini`}</div>
        {accountsError && <div className="inline-error">{accountsError}</div>}
        <div className="form-divider" />
        <div className="form-section-label">METODE & PARAMETER</div>
        <label className="field-label" htmlFor="algorithm">Algoritma LCS</label>
        <div className="select-wrap"><select id="algorithm" value={algorithm} onChange={(event) => setAlgorithm(event.target.value)}><option value="iterative">LCS Iteratif · Dynamic Programming</option><option value="recursive">LCS Rekursif Naif · tanpa memoization</option></select><ChevronDown size={16} /></div>
        <div className="field-hint">{algorithm === 'iterative' ? 'Kompleksitas waktu O(m × n), ruang O(n).' : 'Batas aman 26 elemen gabungan; maksimum 50 juta langkah.'}</div>
        <div className="two-fields">
          <div><label className="field-label" htmlFor="input-size">Ukuran input</label><div className="input-suffix"><input id="input-size" type="number" min="1" max="1000" step="1" value={inputSize} onChange={(event) => setInputSize(event.target.value)} /><span>maks. 1.000</span></div></div>
          <div><label className="field-label" htmlFor="threshold">Ambang Dice</label><div className="input-suffix"><input id="threshold" type="number" min="0" max="100" step="0.1" value={threshold} onChange={(event) => setThreshold(event.target.value)} /><span>%</span></div></div>
        </div>
        <div className="threshold-track"><span style={{ width: `${Math.max(0, Math.min(100, Number(threshold) || 0))}%` }} /></div>
        <div className="form-footnote"><ShieldCheck size={15} /> Ambang hanya mengelompokkan nilai kemiripan.</div>
        {error && <div className="alert error-alert compact-alert"><CircleHelp size={16} /><span>{error}</span></div>}
        <button className="button button-primary run-button" type="submit" disabled={loading || Boolean(validation)}>{loading ? <><LoaderCircle size={17} className="spin" /> Menghitung di C++...</> : <><Play size={16} fill="currentColor" /> Jalankan analisis <ArrowRight size={16} /></>}</button>
        {validation && !error && <div className="disabled-hint">{validation}</div>}
      </form>

      <div className="analysis-output">
        {!result && !loading && !error && <div className="panel empty-result"><div className="empty-illustration"><GitCompareArrows size={26} /><span className="empty-node one" /><span className="empty-node two" /></div><div className="eyebrow">HASIL ANALISIS</div><h2>Ruang untuk sebuah perbandingan</h2><p>Atur parameter di samping dan jalankan analisis untuk melihat circle bersama, panjang LCS, serta metrik kemiripan.</p><div className="empty-checks"><span><Check size={14} /> Data dari file .circles</span><span><Check size={14} /> Perhitungan C++</span></div></div>}
        {loading && <div className="panel loading-result"><div className="loading-ring"><LoaderCircle size={26} className="spin" /></div><h2>Algoritma sedang berjalan</h2><p>Backend C++ sedang memuat sekuens dan menghitung hasil LCS.</p><div className="loading-line"><span /></div></div>}
        {error && !loading && <div className="panel failure-result"><div className="failure-icon"><CircleHelp size={23} /></div><div className="eyebrow">ANALISIS BELUM SELESAI</div><h2>Periksa kembali permintaan</h2><p>{error}</p><button className="button button-secondary" onClick={runAnalysis}><RefreshCw size={15} /> Coba lagi</button></div>}
        {result && <AnalysisResult result={result} shared={shared} onRetry={runAnalysis} />}
      </div>
    </div>
  </>;
}

function AnalysisResult({ result, shared, onRetry }) {
  const completed = result.status === 'completed';
  const skipped = result.status === 'skipped';
  const dice = completed ? result.dice : null;
  const commonCount = completed ? shared.size : null;
  return <div className="result-stack">
    <div className={`result-status ${completed ? 'success' : skipped ? 'skipped' : 'failed'}`}><span className="status-pip" />{completed ? 'Analisis selesai' : skipped ? 'Eksekusi rekursif dilewati' : 'Analisis gagal'}<button className="text-button" onClick={onRetry}><RefreshCw size={14} /> Jalankan ulang</button></div>
    {completed ? <>
      <section className="panel score-panel"><div className="score-heading"><div><div className="eyebrow">DICE SIMILARITY</div><h2>Tingkat kemiripan</h2></div><span className={`threshold-badge ${result.similarityStatus === 'meets_threshold' ? 'meets' : 'below'}`}>{result.similarityStatus === 'meets_threshold' ? 'Memenuhi ambang' : 'Di bawah ambang'}</span></div><div className="score-main"><div className="score-number">{Number(dice).toFixed(2)}<span>%</span></div><div className="score-meter"><div className="score-meter-top"><span>0%</span><span>Ambang {Number(result.threshold).toFixed(1)}%</span><span>100%</span></div><div className="score-meter-track"><span style={{ width: `${Math.max(0, Math.min(100, dice))}%` }} /><i style={{ left: `${Math.max(0, Math.min(100, result.threshold))}%` }} /></div><div className="score-equation">2 × {result.lcsLength} / ({result.lengthA} + {result.lengthB})</div></div></div></section>
      <section className="metric-grid"><MetricCard label="Panjang LCS" value={result.lcsLength} unit="circle bersama" icon={GitCompareArrows} accent="blue" /><MetricCard label="Jaccard" value={`${Number(result.jaccard).toFixed(2)}%`} unit="irisan / gabungan" icon={Activity} accent="violet" /><MetricCard label="Waktu komputasi" value={`${Number(result.executionTimeMs).toFixed(4)}`} unit="milidetik · C++" icon={Clock3} accent="mint" /></section>
    </> : <section className="panel skipped-panel"><div className="skipped-icon"><ShieldCheck size={20} /></div><div><div className="eyebrow">BATAS KEAMANAN REKURSIF</div><h2>{skipped ? 'Hasil LCS tidak dihitung' : 'Perhitungan tidak selesai'}</h2><p>{result.reason || 'Backend tidak dapat menyelesaikan perhitungan.'}</p>{result.timeToLimitMs != null && <small>Waktu hingga batas: {Number(result.timeToLimitMs).toFixed(4)} ms · {Number(result.steps).toLocaleString('id-ID')} langkah</small>}</div></section>}

    <section className="panel sequence-panel"><div className="panel-title sequence-title"><div><div className="eyebrow">PECAHAN SEKUENS</div><h2>Circle yang sama dan berbeda</h2></div>{completed ? <span className="shared-count"><span /> {commonCount} circle sama</span> : <span className="shared-count skipped-count"><CircleHelp size={12} /> LCS tidak dihitung</span>}</div><div className="sequence-legend"><span><i className="legend-common" /> Sama</span><span><i className="legend-only" /> Hanya ada di akun</span></div><div className="sequence-row"><div className="sequence-label"><span className="account-mark a-mark">A</span><div><strong>Akun {result.accountA}</strong><small>{result.lengthA} circle</small></div></div><div className="circle-list">{result.sequenceA.map((id) => <span key={id} className={`circle-pill ${shared.has(id) ? 'common' : ''}`}><span>{shared.has(id) ? '●' : '○'}</span> circle {id}</span>)}</div></div><div className="sequence-row"><div className="sequence-label"><span className="account-mark b-mark">B</span><div><strong>Akun {result.accountB}</strong><small>{result.lengthB} circle</small></div></div><div className="circle-list">{result.sequenceB.map((id) => <span key={id} className={`circle-pill ${shared.has(id) ? 'common' : ''}`}><span>{shared.has(id) ? '●' : '○'}</span> circle {id}</span>)}</div></div><div className="sequence-footnote"><FileText size={14} /> Urutan ID menaik · circle unik · kesamaan keanggotaan, bukan urutan waktu</div></section>
    <section className="detail-strip"><div><span>METODE</span><strong>{result.algorithm === 'iterative' ? 'LCS Iteratif' : 'LCS Rekursif Naif'}</strong></div><div><span>INPUT DIPAKAI</span><strong>{result.lengthA} elemen A · {result.lengthB} elemen B</strong></div><div><span>STATUS</span><strong className="detail-ok"><Check size={14} /> Berhasil dihitung</strong></div></section>
  </div>;
}

function MetricCard({ label, value, unit, icon: Icon, accent }) {
  return <div className="metric-card"><div className={`metric-card-icon ${accent}`}><Icon size={17} /></div><div className="metric-card-label">{label}</div><div className="metric-card-value">{value}<small>{unit}</small></div></div>;
}

function BenchmarkPage() {
  const [sizes, setSizes] = useState([10, 100, 250, 500, 1000]);
  const [newSize, setNewSize] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function addSize(event) {
    event.preventDefault();
    const value = Number(newSize);
    if (!Number.isInteger(value) || value < 1 || value > 1000) { setError('Ukuran benchmark harus berupa bilangan bulat 1–1.000.'); return; }
    if (sizes.includes(value)) { setNewSize(''); return; }
    if (sizes.length >= 20) { setError('Maksimal 20 variasi dalam satu benchmark.'); return; }
    setSizes([...sizes, value].sort((a, b) => a - b));
    setNewSize(''); setError(''); setResult(null);
  }

  async function runBenchmark() {
    setError(''); setLoading(true); setResult(null);
    try { setResult(await request('/api/benchmark', { method: 'POST', body: JSON.stringify({ sizes, recursiveLimit: 26 }) })); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  const chartData = result?.sizes?.map((item) => ({ inputSize: item.inputSize, iterative: item.iterativeTimeMs, recursive: item.recursiveTimeMs })) || [];
  return <>
    <PageHeading eyebrow="UJI KINERJA" title="Melihat biaya setiap langkah" description="Bandingkan waktu komputasi LCS iteratif dan rekursif pada pasangan data sintetis yang sama." action={<div className="date-chip"><Gauge size={15} /> Benchmark C++</div>} />
    <section className="benchmark-intro"><div className="benchmark-intro-icon"><Activity size={20} /></div><div><strong>Benchmark sintetis, dihitung oleh backend</strong><p>A berisi 0 sampai N−1; B berisi N sampai 2N−1. Kedua algoritma memakai pasangan sekuens yang sama persis.</p></div><div className="iteration-badges"><span><b>5×</b> Iteratif</span><span><b>3×</b> Rekursif</span></div></section>
    <div className="benchmark-layout"><section className="panel benchmark-controls"><div className="panel-title"><div className="panel-title-icon"><SlidersHorizontal size={18} /></div><div><h2>Ukuran benchmark</h2><p>Pilih panjang pasangan sekuens sintetis.</p></div></div><div className="form-section-label">PRESET YANG DISARANKAN</div><div className="size-chip-list">{[10, 100, 250, 500, 1000].map((size) => <button key={size} className={`size-chip ${sizes.includes(size) ? 'selected' : ''}`} onClick={() => { setSizes(sizes.includes(size) ? sizes : [...sizes, size].sort((a, b) => a - b)); setResult(null); }}>{size}</button>)}</div><div className="form-divider" /><label className="field-label" htmlFor="custom-size">Tambah ukuran lain</label><form className="add-size-form" onSubmit={addSize}><input id="custom-size" type="number" min="1" max="1000" placeholder="Contoh: 32" value={newSize} onChange={(event) => setNewSize(event.target.value)} /><button type="submit" className="button button-secondary">Tambah</button></form><div className="field-hint">1–1.000 elemen · maksimal 20 variasi</div><div className="chosen-sizes"><div className="form-section-label">UKURAN TERPILIH <span>{sizes.length}/20</span></div>{sizes.map((size) => <span className="chosen-size" key={size}>{size}<button onClick={() => { setSizes(sizes.filter((item) => item !== size)); setResult(null); }} aria-label={`Hapus ukuran ${size}`}><X size={12} /></button></span>)}</div><div className="recursive-note"><ShieldCheck size={16} /><span>Rekursif naif hanya berjalan saat total elemen ≤ 26 dan berhenti jika mencapai 50.000.000 langkah.</span></div>{error && <div className="alert error-alert compact-alert"><CircleHelp size={16} />{error}</div>}<button className="button button-primary run-button" onClick={runBenchmark} disabled={loading || sizes.length === 0}>{loading ? <><LoaderCircle size={17} className="spin" /> Benchmark berjalan...</> : <><Play size={16} fill="currentColor" /> Jalankan benchmark <ArrowRight size={16} /></>}</button></section>

    <div className="benchmark-results">{!result && !loading && <div className="panel empty-result benchmark-empty"><div className="empty-illustration small-empty"><Activity size={25} /></div><div className="eyebrow">HASIL PERFORMA</div><h2>Grafik menunggu pengukuran</h2><p>Jalankan benchmark untuk mengirim data sintetis ke algoritma C++ dan melihat waktu yang terukur.</p></div>}{loading && <div className="panel loading-result"><div className="loading-ring"><LoaderCircle size={26} className="spin" /></div><h2>Mengukur waktu komputasi</h2><p>Setiap ukuran input sedang dijalankan oleh adapter C++.</p><div className="loading-line"><span /></div></div>}{result && <><section className="panel chart-panel"><div className="chart-heading"><div><div className="eyebrow">WAKTU KOMPUTASI TERUKUR</div><h2>Iteratif vs rekursif naif</h2></div><div className="chart-units"><span className="chart-dot iterative-dot" /> Iteratif <span className="chart-dot recursive-dot" /> Rekursif</div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 14, right: 14, left: 1, bottom: 2 }}><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e8edf4" /><XAxis dataKey="inputSize" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#8290a5' }} tickFormatter={(value) => `${value}`} label={{ value: 'Ukuran input (N)', position: 'insideBottom', offset: -1, fontSize: 11, fill: '#8290a5' }} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#8290a5' }} width={54} label={{ value: 'Waktu (ms)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#8290a5' }} /><Tooltip content={<BenchmarkTooltip />} /><Legend verticalAlign="top" align="right" height={24} iconType="circle" wrapperStyle={{ fontSize: 11, color: '#627189' }} /><Line connectNulls={false} type="monotone" dataKey="iterative" name="LCS Iteratif" stroke="#4361ee" strokeWidth={2.5} dot={{ r: 4, fill: '#4361ee', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} /><Line connectNulls={false} type="monotone" dataKey="recursive" name="LCS Rekursif Naif" stroke="#e3a64a" strokeWidth={2.5} dot={{ r: 4, fill: '#e3a64a', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer></div><div className="chart-note"><CircleHelp size={14} /> Waktu rekursif yang dilewati tidak digambar sebagai 0 ms.</div></section>
      <section className="panel table-panel"><div className="table-heading"><div><div className="eyebrow">RINCIAN PENGUKURAN</div><h2>Tabel perbandingan</h2></div><span className="source-badge">DARI C++</span></div><div className="table-scroll"><table><thead><tr><th>Ukuran N</th><th>LCS Iteratif</th><th>Waktu Iteratif</th><th>LCS Rekursif</th><th>Waktu Rekursif</th><th>Status Rekursif</th></tr></thead><tbody>{result.sizes.map((row) => <tr key={row.inputSize}><td><strong>{row.inputSize}</strong></td><td>{row.lcsIterative ?? '—'}</td><td>{row.iterativeTimeMs == null ? '—' : `${Number(row.iterativeTimeMs).toFixed(4)} ms`}</td><td>{row.lcsRecursive ?? '—'}</td><td>{row.recursiveTimeMs == null ? '—' : `${Number(row.recursiveTimeMs).toFixed(4)} ms`}</td><td><span className={`table-status ${row.recursiveStatus === 'Selesai' ? 'done' : 'skip'}`}>{row.recursiveStatus}</span>{row.recursiveTimeToLimitMs != null && <small className="table-substatus">Batas tercapai dalam {Number(row.recursiveTimeToLimitMs).toFixed(4)} ms</small>}</td></tr>)}</tbody></table></div><div className="benchmark-table-foot"><span>Rata-rata dari {result.iterations.iterative} pengulangan iteratif dan hingga {result.iterations.recursive} pengulangan rekursif yang selesai.</span><button className="text-link" onClick={() => { const text = ['Ukuran N,LCS Iteratif,Waktu Iteratif (ms),LCS Rekursif,Waktu Rekursif (ms),Status Rekursif', ...result.sizes.map((r) => [r.inputSize, r.lcsIterative ?? '', r.iterativeTimeMs ?? '', r.lcsRecursive ?? '', r.recursiveTimeMs ?? '', r.recursiveStatus].join(','))].join('\n'); const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); link.download = 'benchmark-circle-similarity.csv'; link.click(); URL.revokeObjectURL(link.href); }}><Download size={14} /> Ekspor CSV</button></div></section></>}</div></div>
    <div className="complexity-grid"><div className="complexity-card"><div className="complexity-icon soft-blue"><Code2 size={17} /></div><div><span>METODE 01</span><h3>LCS Iteratif</h3><p>Dynamic Programming menyimpan dua baris tabel untuk menghemat ruang.</p><div className="complexity-formula">O(m × n)<small>Waktu · O(n) ruang</small></div></div></div><div className="complexity-card"><div className="complexity-icon soft-amber"><RefreshCw size={17} /></div><div><span>METODE 02</span><h3>LCS Rekursif Naif</h3><p>Tanpa memoization, cabang rekursi berkembang eksponensial pada kasus umum.</p><div className="complexity-formula exponential">Eksponensial<small>Kasus terburuk · dibatasi keamanan</small></div></div></div><div className="complexity-card synthetic-card"><div className="complexity-icon soft-mint"><Network size={17} /></div><div><span>DATA UJI</span><h3>Pasangan sintetis</h3><p>Nilai LCS yang dilaporkan harus konsisten untuk pasangan yang sama.</p><div className="synthetic-example"><span>A = 0 … N−1</span><span>B = N … 2N−1</span></div></div></div></div>
  </>;
}

function BenchmarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>Ukuran {label}</strong>{payload.map((item) => <div key={item.dataKey}><i style={{ background: item.color }} />{item.name}: {item.value == null ? 'dilewati' : `${Number(item.value).toFixed(5)} ms`}</div>)}</div>;
}

function DatasetPage({ datasets }) {
  return <>
    <PageHeading eyebrow="SUMBER DATA" title="Mengenal dataset penelitian" description="Informasi bersumber dari file .circles yang benar-benar ada di workspace proyek." action={<div className="date-chip"><Database size={15} /> {datasets.length} file tersedia</div>} />
    <section className="dataset-hero panel"><div className="dataset-hero-copy"><div className="eyebrow">DATASET UTAMA · SNAP</div><h2>Stanford Facebook<br /><span>Ego Network</span></h2><p>Dataset jaringan sosial yang memuat ego network dan lingkaran sosial yang telah diberi label. Penelitian ini memakai berkas keanggotaan <code>.circles</code>.</p><div className="dataset-source-line"><span className="source-check"><Check size={14} /></span><code>facebook/*.circles</code><span>{datasets.length} file ditemukan</span></div></div><div className="dataset-orb"><div className="orb-ring r1" /><div className="orb-ring r2" /><div className="orb-center"><Network size={34} /></div><i className="orb-dot d1" /><i className="orb-dot d2" /><i className="orb-dot d3" /><i className="orb-dot d4" /><span className="orb-label">EGO NETWORK</span></div></section>
    <div className="dataset-two-col"><section className="panel format-panel"><div className="panel-title"><div className="panel-title-icon"><FileText size={18} /></div><div><h2>Format file .circles</h2><p>Satu baris menyatakan satu circle dan anggotanya.</p></div></div><div className="code-sample"><div className="code-top"><span><i /> <i /> <i /></span><span>contoh struktur</span><button className="copy-code" onClick={() => navigator.clipboard?.writeText('circle0 71 215 54 61\ncircle1 173 125 71')}><Download size={13} /> Salin</button></div><pre><span className="code-purple">circle0</span> <span className="code-blue">71 215 54 61</span>{'\n'}<span className="code-purple">circle1</span> <span className="code-blue">173 125 71</span></pre><div className="code-explanation"><span><b>circle0</b> nama circle</span><span><b>71 215 ...</b> ID anggota</span></div></div><div className="process-title">BAGAIMANA SEKUENS DIBENTUK</div><ol className="process-list"><li><span>1</span><div><strong>Baca file ego network</strong><p>Loader membaca seluruh baris dari file .circles yang dipilih.</p></div></li><li><span>2</span><div><strong>Temukan circle milik akun</strong><p>ID akun dicari pada daftar anggota setiap circle.</p></div></li><li><span>3</span><div><strong>Urutkan dan buat unik</strong><p>ID circle diurutkan menaik dan duplikasi dihapus.</p></div></li><li><span>4</span><div><strong>Bandingkan sekuens</strong><p>Sekuens hasil diteruskan ke implementasi LCS di C++.</p></div></li></ol></section>
      <section className="panel file-list-panel"><div className="panel-title"><div className="panel-title-icon"><Database size={18} /></div><div><h2>Ego network tersedia</h2><p>Hasil pemindaian folder dataset lokal.</p></div><span className="count-badge">{datasets.length}</span></div><div className="file-list">{datasets.map((dataset, index) => <div className="file-row" key={dataset.id}><div className="file-index">{String(index + 1).padStart(2, '0')}</div><div className="file-icon"><FileText size={16} /></div><div className="file-info"><strong>Ego network {dataset.id}</strong><span>{dataset.filename}</span></div><span className="file-ready"><i /> Tersedia</span></div>)}{datasets.length === 0 && <div className="empty-files"><Database size={21} /><p>Belum ada file .circles terdeteksi. Jalankan API dari direktori proyek.</p></div>}</div><div className="file-list-note"><ShieldCheck size={15} /> Daftar ini dibuat dari nama file <code>*.circles</code> aktual, bukan nilai statis.</div></section></div>
  </>;
}

function AboutPage() {
  return <>
    <PageHeading eyebrow="TENTANG PENELITIAN" title="Ruang lingkup yang terukur" description="Metodologi, rumusan tujuan, dan batas interpretasi untuk tugas besar AKA." action={<div className="date-chip"><BookOpen size={15} /> Metodologi</div>} />
    <section className="about-hero"><div className="about-mark"><Network size={23} /></div><div className="eyebrow">TUGAS BESAR ANALISIS KOMPLEKSITAS ALGORITMA</div><h2>Analisis Kemiripan Keanggotaan<br />Circle Pengguna Facebook</h2><p>Menggunakan algoritma Longest Common Subsequence (LCS)</p><div className="about-tags"><span><Database size={14} /> Stanford SNAP</span><span><Code2 size={14} /> C++</span><span><GitCompareArrows size={14} /> LCS</span></div></section>
    <div className="about-grid"><section className="panel about-card"><div className="about-card-number">01</div><div className="about-card-icon soft-blue"><Search size={18} /></div><h3>Latar belakang</h3><p>Circle menggambarkan kelompok sosial yang dibentuk berdasarkan koneksi pengguna. Membandingkan keanggotaan circle dapat memberi gambaran seberapa banyak kelompok yang dimiliki bersama oleh dua akun.</p></section><section className="panel about-card"><div className="about-card-number">02</div><div className="about-card-icon soft-violet"><Sparkles size={18} /></div><h3>Tujuan penelitian</h3><p>Mengimplementasikan dan membandingkan LCS iteratif dengan rekursif naif, lalu mengukur kemiripan keanggotaan menggunakan koefisien Dice dan Jaccard.</p></section><section className="panel about-card"><div className="about-card-number">03</div><div className="about-card-icon soft-mint"><GitCompareArrows size={18} /></div><h3>Representasi & LCS</h3><p>Data .circles tidak memiliki urutan waktu. ID circle diurutkan menaik dan dibuat unik; pada representasi ini, LCS setara dengan jumlah circle yang dimiliki bersama.</p><div className="about-formula">LCS(A, B) = |A ∩ B|</div></section><section className="panel about-card"><div className="about-card-number">04</div><div className="about-card-icon soft-amber"><Activity size={18} /></div><h3>Metrik kemiripan</h3><p>Dice membagi dua kali panjang LCS dengan total ukuran kedua sekuens. Jaccard membandingkan jumlah anggota irisan dengan jumlah anggota gabungan.</p><div className="about-formula">Dice = 2 × LCS / (|A| + |B|)</div><div className="about-formula">Jaccard = |A ∩ B| / |A ∪ B|</div></section></div>
    <section className="scope-note"><div className="scope-icon"><ShieldCheck size={19} /></div><div><div className="eyebrow">BATASAN INTERPRETASI</div><h3>Kemiripan circle bukan kesimpulan tentang perilaku akun.</h3><p>Circle tidak menyimpan urutan perilaku temporal. Penelitian ini hanya mengukur kesamaan keanggotaan circle; hasilnya tidak digunakan untuk deteksi bot. Ambang Dice hanya mengelompokkan tingkat kemiripan. Jika kedua sekuens kosong, implementasi memberi nilai 0%.</p></div></section>
    <section className="about-complexity"><div><span className="complexity-pill blue-pill">ITERATIF</span><strong>O(m × n)</strong><small>Waktu · Dynamic Programming</small></div><div><span className="complexity-pill amber-pill">REKURSIF NAIF</span><strong>Eksponensial</strong><small>Kasus terburuk · tanpa memoization</small></div><div><span className="complexity-pill slate-pill">KEAMANAN</span><strong>26 elemen / 50 juta langkah</strong><small>Batas eksekusi rekursif dari source code</small></div></section>
  </>;
}

export default App;
